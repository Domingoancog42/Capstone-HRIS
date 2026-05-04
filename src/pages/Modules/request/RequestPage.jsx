import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import HistoryTable from '../../../components/UI/HistoryTable';
import { openLeaveFormWindow } from '../../../components/UI/LeaveFormView';
import Modal from '../../../components/UI/Modal';
import Table from '../../../components/UI/Table';
import { buildRequestorContext } from '../../../components/UI/requestUserContext';
import useAutoRefresh from '../../../hooks/useAutoRefresh';
import useDataSync from '../../../hooks/useDataSync';
import { api } from '../../../services/api';
import { DATA_CHANNELS } from '../../../utils/dataBroadcast';
import {
  confirmRequestSubmission,
  confirmRequestAction,
  getSelfApprovalErrorMessage,
  isRequestOwnedByUser,
  showRequestSuccessToast,
} from '../../../utils/requestApproval';

const STATUS_PENDING = 1;
const STATUS_APPROVED = 2;
const STATUS_REJECTED = 3;
const STATUS_CANCELLED = 4;
const STATUS_AWAITING_REGIONAL_DIRECTOR = 5;
const PAY_TYPE_OPTIONS = ['With Pay', 'Without Pay', 'Mixed'];
const ROLE_ADMIN = 'admin';
const ROLE_HR_HEAD = 'hr head';
const ROLE_REGIONAL_DIRECTOR = 'regional director';
const LEAVE_MONETIZATION_TYPE = 'Leave Monetization';
const defaultRequestForm = {
  endDate: '',
  leaveType: '',
  reason: '',
  startDate: '',
};
const createDefaultAdminRequestForm = (defaultLeaveType = '') => ({
  employeeEmail: '',
  employeeId: '',
  employeeSelection: '',
  endDate: '',
  leaveType: defaultLeaveType,
  reason: '',
  startDate: '',
});
const defaultDecisionForm = {
  approvalPayType: 'With Pay',
  approvedDaysWithPay: '',
  approvedDaysWithoutPay: '0',
  decisionNote: '',
};

async function fetchLeaveTypesFromApi() {
  const response = await api.get('/leave-types.php');
  return Array.isArray(response.data?.leaveTypes)
    ? response.data.leaveTypes.map((leaveType) => ({
        ...leaveType,
        is_archived: Number(leaveType.is_archived) === 1,
      }))
    : [];
}

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

async function fetchLeaveRequestsFromApi(employeeEmail) {
  const response = await api.get('/leave-requests.php', {
    params: employeeEmail ? { employee_email: employeeEmail } : undefined,
  });

  return {
    employee: response.data?.employee ?? null,
    requests: Array.isArray(response.data?.requests) ? response.data.requests : [],
  };
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatDisplayDate(value) {
  if (!value) {
    return 'Not set';
  }

  const parsedDate = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsedDate);
}

function calculateRequestedDays(startDate, endDate) {
  if (!startDate || !endDate) {
    return 0;
  }

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }

  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((end - start) / millisecondsPerDay) + 1;
}

function formatDayValue(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '0';
  }

  return Number.isInteger(numericValue)
    ? String(numericValue)
    : numericValue.toFixed(2).replace(/\.?0+$/, '');
}

function formatDayCount(value) {
  return `${formatDayValue(value)} day(s)`;
}

function normalizeComparableValue(value) {
  return String(value || '').trim().toLowerCase();
}

function findEmployeeByEmail(employees, email) {
  const normalizedEmail = normalizeComparableValue(email);

  if (!normalizedEmail) {
    return null;
  }

  return (
    employees.find(
      (employee) => normalizeComparableValue(employee.email) === normalizedEmail,
    ) || null
  );
}

function buildSignatoryRecord(
  userRecord,
  employeeRecord,
  fallbackName = '',
  fallbackRecord = {},
) {
  if (
    !userRecord &&
    !employeeRecord &&
    !fallbackName &&
    !fallbackRecord.email &&
    !fallbackRecord.role &&
    !fallbackRecord.signature
  ) {
    return null;
  }

  return {
    email: userRecord?.email || employeeRecord?.email || fallbackRecord.email || '',
    name:
      userRecord?.username ||
      employeeRecord?.full_name ||
      fallbackName ||
      fallbackRecord.email ||
      userRecord?.email ||
      '',
    role: userRecord?.role || fallbackRecord.role || '',
    signature: fallbackRecord.signature || employeeRecord?.e_signature || '',
  };
}

function findSignatoryByRole(users, employees, roleName) {
  const normalizedRoleName = normalizeComparableValue(roleName);
  const matchedUser =
    users.find((userRecord) => normalizeComparableValue(userRecord.role) === normalizedRoleName) ||
    null;

  if (!matchedUser) {
    return null;
  }

  return buildSignatoryRecord(
    matchedUser,
    findEmployeeByEmail(employees, matchedUser.email),
  );
}

function buildLeaveFormSignatories(request, users, employees) {
  const employeeRecord = findEmployeeByEmail(employees, request.employee_email);
  const hrHeadApproverUser =
    users.find((userRecord) => Number(userRecord.id) === Number(request.hr_head_approved_by)) ||
    null;
  const hrHeadApproverEmployee = hrHeadApproverUser
    ? findEmployeeByEmail(employees, hrHeadApproverUser.email)
    : findEmployeeByEmail(employees, request.hr_head_approved_by_email);
  const approverUser =
    users.find((userRecord) => Number(userRecord.id) === Number(request.approved_by)) || null;
  const approverEmployee = approverUser
    ? findEmployeeByEmail(employees, approverUser.email)
    : findEmployeeByEmail(employees, request.approved_by_email);
  const hrHeadApprovalRecord = buildSignatoryRecord(
    hrHeadApproverUser,
    hrHeadApproverEmployee,
    request.hr_head_approved_by_name || '',
    {
      email: request.hr_head_approved_by_email || '',
      role: request.hr_head_approved_by_role || '',
      signature: request.hr_head_approved_by_signature || '',
    },
  );
  const finalApproverRecord = buildSignatoryRecord(
    approverUser,
    approverEmployee,
    request.approved_by_name || '',
    {
      email: request.approved_by_email || '',
      role: request.approved_by_role || '',
      signature: request.approved_by_signature || '',
    },
  );

  return {
    approver: finalApproverRecord,
    employee: {
      email: employeeRecord?.email || request.employee_email || '',
      name: employeeRecord?.full_name || request.employee_name || '',
      role: employeeRecord?.designation || request.designation || '',
      signature: request.employee_signature || employeeRecord?.e_signature || '',
    },
    hrHead: hrHeadApprovalRecord || findSignatoryByRole(users, employees, 'HR Head'),
    regionalDirector:
      normalizeComparableValue(finalApproverRecord?.role) === 'regional director'
        ? finalApproverRecord
        : findSignatoryByRole(users, employees, 'Regional Director'),
  };
}

function isOpenLeaveRequestStatus(status) {
  return status === STATUS_PENDING || status === STATUS_AWAITING_REGIONAL_DIRECTOR;
}

function canUserReviewLeaveRequest(request, normalizedRole) {
  const status = Number(request?.status);

  if (normalizedRole === ROLE_ADMIN) {
    return isOpenLeaveRequestStatus(status);
  }

  if (normalizedRole === ROLE_HR_HEAD) {
    return status === STATUS_PENDING;
  }

  if (normalizedRole === ROLE_REGIONAL_DIRECTOR) {
    return status === STATUS_AWAITING_REGIONAL_DIRECTOR;
  }

  return false;
}

function getLeaveDecisionUnavailableReason(request, normalizedRole) {
  const status = Number(request?.status);

  if (normalizedRole === ROLE_REGIONAL_DIRECTOR && status === STATUS_PENDING) {
    return 'This leave request must be approved by the HR Head first.';
  }

  if (normalizedRole === ROLE_HR_HEAD && status === STATUS_AWAITING_REGIONAL_DIRECTOR) {
    return 'This leave request is already waiting for Regional Director approval.';
  }

  if (!normalizedRole || ![ROLE_ADMIN, ROLE_HR_HEAD, ROLE_REGIONAL_DIRECTOR].includes(normalizedRole)) {
    return 'You do not have permission to review leave requests.';
  }

  return 'Only leave requests awaiting review can be acted on.';
}

function getStatusLabel(request) {
  return request.status_label || 'Pending';
}

function getStatusTone(request) {
  const status = Number(request.status);

  if (status === STATUS_APPROVED) {
    return 'tone-approved';
  }

  if (status === STATUS_REJECTED) {
    return 'tone-rejected';
  }

  if (status === STATUS_CANCELLED) {
    return 'tone-cancelled';
  }

  return 'tone-pending';
}

function RequestStatusPill({ request }) {
  return (
    <span className={`request-status-pill ${getStatusTone(request)}`}>
      {getStatusLabel(request)}
    </span>
  );
}

function createInitialDecisionForm(request) {
  const requestedDays = Number(request?.requested_days || 0);

  return {
    approvalPayType: request?.approval_pay_type || 'With Pay',
    approvedDaysWithPay:
      request?.approved_days_with_pay !== null && request?.approved_days_with_pay !== undefined
        ? String(request.approved_days_with_pay)
        : requestedDays > 0
          ? String(requestedDays)
          : '',
    approvedDaysWithoutPay:
      request?.approved_days_without_pay !== null &&
      request?.approved_days_without_pay !== undefined
        ? String(request.approved_days_without_pay)
        : '0',
    decisionNote: request?.decision_note || '',
  };
}

function buildPaginationItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => ({
      key: `page-${index + 1}`,
      type: 'page',
      value: index + 1,
    }));
  }

  const visiblePages = new Set([
    1,
    2,
    totalPages - 1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);

  const sortedPages = Array.from(visiblePages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((leftPage, rightPage) => leftPage - rightPage);

  return sortedPages.reduce((items, page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) {
      items.push({
        key: `ellipsis-${previousPage}-${page}`,
        type: 'ellipsis',
      });
    }

    items.push({
      key: `page-${page}`,
      type: 'page',
      value: page,
    });

    return items;
  }, []);
}

export default function RequestPage({ forceSelfService = false, requestKind = 'leave', user }) {
  const isLeaveMonetizationMode = requestKind === 'monetization';
  const isSelfServiceView = forceSelfService || user?.role === 'Employee';
  const employeeEmail = isSelfServiceView ? user?.email?.trim() || '' : '';
  const normalizedUserRole = normalizeComparableValue(user?.role);
  const [employees, setEmployees] = useState([]);
  const [managedUsers, setManagedUsers] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [requestForm, setRequestForm] = useState(defaultRequestForm);
  const [adminCreateForm, setAdminCreateForm] = useState(createDefaultAdminRequestForm());
  const [decisionForm, setDecisionForm] = useState(defaultDecisionForm);
  const [editingRequest, setEditingRequest] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [createError, setCreateError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreateSaving, setIsCreateSaving] = useState(false);
  const [isReviewSaving, setIsReviewSaving] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const employeeContext = buildRequestorContext(user, employeeProfile);
  const activeLeaveTypes = isLeaveMonetizationMode
    ? [{ id: 'leave-monetization', is_archived: false, name: LEAVE_MONETIZATION_TYPE }]
    : leaveTypes.filter((leaveType) => !leaveType.is_archived);
  const employeeEmails = new Set(
    employees
      .map((employee) => String(employee.email || '').trim().toLowerCase())
      .filter((email) => email !== ''),
  );
  const normalizedUserEmail = normalizeComparableValue(user?.email);
  const employeeRecordOptions = employees
    .filter(
      (employee) =>
        !(
          !isSelfServiceView &&
          normalizedUserRole === ROLE_ADMIN &&
          normalizeComparableValue(employee.email) === normalizedUserEmail
        ),
    )
    .slice()
    .sort((leftEmployee, rightEmployee) =>
      (leftEmployee.full_name || '').localeCompare(rightEmployee.full_name || '', 'en'),
    )
    .map((employee) => ({
      designation: employee.designation || 'Employee',
      division: employee.division || 'Unassigned',
      employeeEmail: employee.email || '',
      employeeId: String(employee.id),
      employeeSelection: `employee:${employee.id}`,
      label: employee.full_name || employee.email || 'Unnamed employee',
      status: employee.status || 'Active',
    }));
  const employeeUserOptions = managedUsers
    .filter(
      (managedUser) =>
        managedUser.role === 'Employee' &&
        managedUser.email?.trim() &&
        normalizeComparableValue(managedUser.email) !== normalizedUserEmail &&
        !employeeEmails.has(managedUser.email.trim().toLowerCase()),
    )
    .sort((leftUser, rightUser) =>
      (leftUser.username || leftUser.email || '').localeCompare(
        rightUser.username || rightUser.email || '',
        'en',
      ),
    )
    .map((managedUser) => ({
      designation: managedUser.role || 'Employee',
      division: 'Unassigned',
      employeeEmail: managedUser.email,
      employeeId: '',
      employeeSelection: `user:${managedUser.id}`,
      label: managedUser.username || managedUser.email,
      status: managedUser.status || 'Active',
    }));
  const adminEmployeeOptions = [...employeeRecordOptions, ...employeeUserOptions].sort(
    (leftOption, rightOption) =>
      leftOption.label.localeCompare(rightOption.label, 'en'),
    );
  const requestedDays = calculateRequestedDays(requestForm.startDate, requestForm.endDate);
  const adminRequestedDays = calculateRequestedDays(
    adminCreateForm.startDate,
    adminCreateForm.endDate,
  );
  const selectedAdminEmployee = adminEmployeeOptions.find(
    (employee) => employee.employeeSelection === adminCreateForm.employeeSelection,
  );
  const isEditingRequest = editingRequest !== null;
  const visibleRequests = isLeaveMonetizationMode
    ? requests.filter(
        (request) =>
          normalizeComparableValue(request.leave_type) ===
          normalizeComparableValue(LEAVE_MONETIZATION_TYPE),
      )
    : requests;
  const filteredRequests = visibleRequests.filter((request) => {
    const searchValue = searchTerm.trim().toLowerCase();

    const matchesSearch = !searchValue || [
      request.request_code,
      request.employee_name,
      request.division,
      request.leave_type,
      request.employee_email,
      request.status_label,
      request.start_date,
      request.end_date,
    ]
      .join(' ')
      .toLowerCase()
      .includes(searchValue);

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Open' && isOpenLeaveRequestStatus(Number(request.status))) ||
      (statusFilter === 'Awaiting HR Head' && Number(request.status) === STATUS_PENDING) ||
      (statusFilter === 'Awaiting Regional Director' &&
        Number(request.status) === STATUS_AWAITING_REGIONAL_DIRECTOR) ||
      (statusFilter === 'On Leave' && Number(request.status) === STATUS_APPROVED) ||
      (statusFilter === 'Rejected' && Number(request.status) === STATUS_REJECTED);

    return matchesSearch && matchesStatus;
  });

  const paginatedRequests = filteredRequests.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / rowsPerPage));
  const paginationItems = buildPaginationItems(currentPage, totalPages);

  const getActionLabel = (status) => {
    if (status === STATUS_AWAITING_REGIONAL_DIRECTOR) {
      return 'Awaiting Regional Director Approval';
    }

    if (status === STATUS_APPROVED) {
      return 'On Leave';
    }

    if (status === STATUS_REJECTED) {
      return 'Rejected';
    }

    if (status === STATUS_CANCELLED) {
      return 'Cancelled';
    }

    return 'Updated';
  };

  const getActionVerb = (status) => {
    if (status === STATUS_APPROVED) {
      return 'approve';
    }

    if (status === STATUS_REJECTED) {
      return 'reject';
    }

    if (status === STATUS_CANCELLED) {
      return 'cancel';
    }

    return 'update';
  };
  const isOwnLeaveRequest = (request) => isRequestOwnedByUser(request, user);
  const selfLeaveApprovalMessage = getSelfApprovalErrorMessage('leave request');
  const isAdminApprovalView = !isSelfServiceView && normalizedUserRole === ROLE_ADMIN;
  const canCurrentUserReviewRequest = (request) =>
    canUserReviewLeaveRequest(request, normalizedUserRole);
  const getDecisionDisabledReason = (request) => {
    if (isOwnLeaveRequest(request)) {
      return selfLeaveApprovalMessage;
    }

    if (!canCurrentUserReviewRequest(request)) {
      return getLeaveDecisionUnavailableReason(request, normalizedUserRole);
    }

    return '';
  };
  const canLoadManagedUsers = !isSelfServiceView && normalizedUserRole === 'admin';
  const showPageLevelFormError = !selectedRequest && !isCreateModalOpen;
  const requestNoun = isLeaveMonetizationMode ? 'leave monetization request' : 'leave request';
  const pageKicker = isLeaveMonetizationMode ? 'Leave Monetization' : 'Leave Request';
  const pageTitle = isLeaveMonetizationMode ? 'File leave monetization' : 'File leave request';
  const fileButtonLabel = isLeaveMonetizationMode ? 'File Monetization' : 'File Leave';
  const createTitle = isLeaveMonetizationMode ? 'Request Leave Monetization' : 'Request Leave';
  const createSubmitLabel = isLeaveMonetizationMode
    ? 'Submit Leave Monetization'
    : 'Submit Leave Request';

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage, statusFilter]);

  useEffect(() => {
    setCurrentPage((previousPage) => Math.min(previousPage, totalPages));
  }, [totalPages]);

  useEffect(() => {
    let isMounted = true;

    const loadRequestData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [nextLeaveTypes, requestData, nextEmployees, nextUsers] = await Promise.all([
          fetchLeaveTypesFromApi(),
          isSelfServiceView && !employeeEmail
            ? Promise.resolve({ employee: null, requests: [] })
            : fetchLeaveRequestsFromApi(employeeEmail || null),
          isSelfServiceView ? Promise.resolve([]) : fetchEmployeesFromApi(),
          canLoadManagedUsers ? fetchUsersFromApi() : Promise.resolve([]),
        ]);

        if (!isMounted) {
          return;
        }

        const firstActiveLeaveType = nextLeaveTypes.find((leaveType) => !leaveType.is_archived);
        const defaultLeaveType = isLeaveMonetizationMode
          ? LEAVE_MONETIZATION_TYPE
          : firstActiveLeaveType?.name || '';

        setEmployees(nextEmployees);
        setManagedUsers(nextUsers);
        setLeaveTypes(nextLeaveTypes);
        setRequests(requestData.requests);
        setEmployeeProfile(requestData.employee);

        if (isSelfServiceView && !employeeEmail) {
          setPageError('Your employee account does not have an email address yet.');
        }

        if (defaultLeaveType) {
          setRequestForm((currentForm) => ({
            ...currentForm,
            leaveType: isLeaveMonetizationMode
              ? defaultLeaveType
              : currentForm.leaveType || defaultLeaveType,
          }));
          setAdminCreateForm((currentForm) => ({
            ...currentForm,
            leaveType: isLeaveMonetizationMode
              ? defaultLeaveType
              : currentForm.leaveType || defaultLeaveType,
          }));
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load leave request data right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadRequestData();

    return () => {
      isMounted = false;
    };
  }, [canLoadManagedUsers, employeeEmail, isLeaveMonetizationMode, isSelfServiceView]);

  // Real-time sync: auto-refetch when another tab/window modifies leave request data.
  useDataSync(
    [DATA_CHANNELS.LEAVE_REQUESTS, DATA_CHANNELS.LEAVE_BALANCE],
    () => { void reloadRequests(); },
    { enabled: Boolean(user?.id) },
  );

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadRequests(); },
    { enabled: Boolean(user?.id) },
  );

  const reloadRequests = async () => {
    if (isSelfServiceView && !employeeEmail) {
      return;
    }

    setPageError('');

    try {
      const requestData = await fetchLeaveRequestsFromApi(employeeEmail || null);
      setRequests(requestData.requests);
      setEmployeeProfile(requestData.employee);
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to refresh leave requests.'));
    }
  };

  const handleRequestFormChange = (event) => {
    const { name, value } = event.target;
    setRequestForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setFormError('');
    setFeedbackMessage('');
  };

  const handleDecisionFormChange = (event) => {
    const { name, value } = event.target;
    setDecisionForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setFormError('');
  };

  const handleAdminCreateFormChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employeeSelection') {
      const selectedOption = adminEmployeeOptions.find(
        (employeeOption) => employeeOption.employeeSelection === value,
      );

      setAdminCreateForm((currentForm) => ({
        ...currentForm,
        employeeEmail: selectedOption?.employeeEmail || '',
        employeeId: selectedOption?.employeeId || '',
        employeeSelection: value,
      }));
      setCreateError('');
      setFeedbackMessage('');
      return;
    }

    setAdminCreateForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setCreateError('');
    setFeedbackMessage('');
  };

  const openCreateModal = () => {
    setIsCreateModalOpen(true);
    setCreateError('');
    setFormError('');

    if (isAdminApprovalView) {
      setEditingRequest(null);
      setAdminCreateForm(createDefaultAdminRequestForm(activeLeaveTypes[0]?.name || ''));
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateError('');
    setFormError('');
    setEditingRequest(null);
    setAdminCreateForm(createDefaultAdminRequestForm(activeLeaveTypes[0]?.name || ''));
  };

  const handleRequestSubmit = async (event) => {
    event.preventDefault();

    if (!employeeContext.email) {
      setFormError(`Your employee account needs a valid email before filing ${isLeaveMonetizationMode ? 'leave monetization' : 'leave'}.`);
      return;
    }

    if (!requestForm.leaveType || !requestForm.startDate || !requestForm.endDate) {
      setFormError('Please select a leave type and complete the leave dates.');
      return;
    }

    if (requestedDays <= 0) {
      setFormError('End date must be on or after start date.');
      return;
    }

    const confirmation = await confirmRequestSubmission({
      requestLabel: requestNoun,
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    setPageError('');
    setFeedbackMessage('');

    try {
      await api.post('/leave-requests.php', {
        employee_email: employeeContext.email,
        end_date: requestForm.endDate,
        leave_type: isLeaveMonetizationMode ? LEAVE_MONETIZATION_TYPE : requestForm.leaveType,
        reason: requestForm.reason.trim(),
        start_date: requestForm.startDate,
      });

      await reloadRequests();
      setRequestForm((currentForm) => ({
        ...defaultRequestForm,
        leaveType: isLeaveMonetizationMode ? LEAVE_MONETIZATION_TYPE : currentForm.leaveType,
      }));
      const successMessage = `Your ${requestNoun} has been submitted and is waiting for review.`;
      setIsCreateModalOpen(false);
      setFeedbackMessage(successMessage);
      await showRequestSuccessToast(successMessage);
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, `Unable to submit your ${requestNoun} right now.`),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openReviewModal = (request) => {
    setSelectedRequest(request);
    setDecisionForm(createInitialDecisionForm(request));
    setFormError('');
    setFeedbackMessage('');
    setPageError('');
  };

  const closeReviewModal = () => {
    setSelectedRequest(null);
    setDecisionForm(defaultDecisionForm);
    setFormError('');
  };

  const submitDecisionUpdate = async (
    targetRequest,
    nextStatus,
    nextDecisionForm,
    setErrorMessage = setFormError,
  ) => {
    if (!targetRequest) {
      return;
    }

    if (
      (nextStatus === STATUS_APPROVED || nextStatus === STATUS_REJECTED) &&
      !canCurrentUserReviewRequest(targetRequest)
    ) {
      setErrorMessage(getLeaveDecisionUnavailableReason(targetRequest, normalizedUserRole));
      return false;
    }

    if (
      (nextStatus === STATUS_APPROVED || nextStatus === STATUS_REJECTED) &&
      isOwnLeaveRequest(targetRequest)
    ) {
      setErrorMessage(selfLeaveApprovalMessage);
      return false;
    }

    const selectedRequestedDays = Number(targetRequest.requested_days || 0);
    let approvalPayType = null;
    let approvedDaysWithPay = null;
    let approvedDaysWithoutPay = null;

    if (nextStatus === STATUS_APPROVED) {
      approvalPayType = nextDecisionForm.approvalPayType;

      if (!approvalPayType) {
        setErrorMessage('Please select the approval pay type before approving.');
        return false;
      }

      if (approvalPayType === 'With Pay') {
        approvedDaysWithPay =
          nextDecisionForm.approvedDaysWithPay !== ''
            ? Number(nextDecisionForm.approvedDaysWithPay)
            : selectedRequestedDays;
        approvedDaysWithoutPay = 0;
      } else if (approvalPayType === 'Without Pay') {
        approvedDaysWithPay = 0;
        approvedDaysWithoutPay =
          nextDecisionForm.approvedDaysWithoutPay !== ''
            ? Number(nextDecisionForm.approvedDaysWithoutPay)
            : selectedRequestedDays;
      } else {
        approvedDaysWithPay = Number(nextDecisionForm.approvedDaysWithPay);
        approvedDaysWithoutPay = Number(nextDecisionForm.approvedDaysWithoutPay);

        if (!Number.isFinite(approvedDaysWithPay) || !Number.isFinite(approvedDaysWithoutPay)) {
          setErrorMessage('Please enter both approved day values for mixed pay.');
          return false;
        }

        if (
          Math.abs(
            approvedDaysWithPay + approvedDaysWithoutPay - selectedRequestedDays,
          ) > 0.01
        ) {
          setErrorMessage('Mixed pay days must equal the total requested leave days.');
          return false;
        }
      }

      if (
        !Number.isFinite(approvedDaysWithPay) ||
        !Number.isFinite(approvedDaysWithoutPay) ||
        approvedDaysWithPay < 0 ||
        approvedDaysWithoutPay < 0
      ) {
        setErrorMessage('Approved leave day values must be valid non-negative numbers.');
        return false;
      }
    }

    setIsReviewSaving(true);
    setErrorMessage('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = await api.put(`/leave-requests.php?id=${targetRequest.leave_id}`, {
        admin_user_id: user?.id,
        approval_pay_type: approvalPayType,
        approved_days_with_pay:
          nextStatus === STATUS_APPROVED ? approvedDaysWithPay : null,
        approved_days_without_pay:
          nextStatus === STATUS_APPROVED ? approvedDaysWithoutPay : null,
        decision_note: nextDecisionForm.decisionNote.trim(),
        status: nextStatus,
      });
      const updatedRequest = response.data?.request ?? null;

      if (updatedRequest) {
        setRequests((currentRequests) =>
          currentRequests.map((request) =>
            request.leave_id === updatedRequest.leave_id ? updatedRequest : request,
          ),
        );
      } else {
        await reloadRequests();
      }

      setFeedbackMessage(
        `Leave request ${targetRequest.request_code} marked as ${
          updatedRequest ? getStatusLabel(updatedRequest) : getActionLabel(nextStatus)
        }.`,
      );

      if (selectedRequest?.leave_id === targetRequest.leave_id) {
        closeReviewModal();
      }

      return true;
    } catch (error) {
      setErrorMessage(
        getRequestErrorMessage(error, 'Unable to update the leave request right now.'),
      );
      return false;
    } finally {
      setIsReviewSaving(false);
    }
  };

  const handleReviewAction = async (nextStatus) => {
    if (!selectedRequest) {
      return;
    }

    if (!canCurrentUserReviewRequest(selectedRequest) || isOwnLeaveRequest(selectedRequest)) {
      setFormError(getDecisionDisabledReason(selectedRequest));
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      selectedRequest.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitDecisionUpdate(selectedRequest, nextStatus, decisionForm, setFormError);
  };

  const handleQuickAction = async (request, nextStatus) => {
    if (!request) {
      return;
    }

    if (nextStatus === STATUS_CANCELLED) {
      if (Number(request.status) !== STATUS_PENDING) {
        return;
      }
    } else if (!canCurrentUserReviewRequest(request) || isOwnLeaveRequest(request)) {
      setFormError(getDecisionDisabledReason(request));
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      request.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitDecisionUpdate(
      request,
      nextStatus,
      nextStatus === STATUS_APPROVED ? createInitialDecisionForm(request) : defaultDecisionForm,
      setFormError,
    );
  };

  const handleViewLeaveForm = async (request) => {
    if (!request) return;

    let balances = [];
    let signatories = buildLeaveFormSignatories(request, [], []);

    try {
      const email = request.employee_email;
      const balancesPromise = email
        ? api.get('/leave-balance.php', {
            params: { employee_email: email },
          })
        : Promise.resolve({ data: { balances: [] } });
      const employeesPromise = employees.length
        ? Promise.resolve(employees)
        : fetchEmployeesFromApi();
      const usersPromise = managedUsers.length
        ? Promise.resolve(managedUsers)
        : canLoadManagedUsers
          ? fetchUsersFromApi()
          : Promise.resolve([]);

      const [balanceResponse, formEmployees, formUsers] = await Promise.all([
        balancesPromise,
        employeesPromise,
        usersPromise,
      ]);

      balances = Array.isArray(balanceResponse.data?.balances) ? balanceResponse.data.balances : [];
      signatories = buildLeaveFormSignatories(request, formUsers, formEmployees);
    } catch {
      // Fall back to the request data if the related signatory records cannot be loaded.
    }
    openLeaveFormWindow(request, balances, signatories);
  };

  const handleAdminCreateSubmit = async (event) => {
    event.preventDefault();

    if (!adminCreateForm.employeeId && !adminCreateForm.employeeEmail) {
      setCreateError('Please select an employee before creating a leave request.');
      return;
    }

    if (
      !adminCreateForm.leaveType ||
      !adminCreateForm.startDate ||
      !adminCreateForm.endDate
    ) {
      setCreateError('Please select the employee, leave type, and leave dates.');
      return;
    }

    if (adminRequestedDays <= 0) {
      setCreateError('End date must be on or after start date.');
      return;
    }

    const confirmation = await confirmRequestSubmission({
      isEditing: isEditingRequest,
      requestLabel: 'leave request',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsCreateSaving(true);
    setCreateError('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = isEditingRequest
        ? await api.put(`/leave-requests.php?id=${editingRequest.leave_id}`, {
            employee_email: adminCreateForm.employeeEmail || undefined,
            employee_id: adminCreateForm.employeeId
              ? Number(adminCreateForm.employeeId)
              : undefined,
            end_date: adminCreateForm.endDate,
            leave_type: adminCreateForm.leaveType,
            mode: 'edit',
            reason: adminCreateForm.reason.trim(),
            start_date: adminCreateForm.startDate,
          })
        : await api.post('/leave-requests.php', {
            employee_email: adminCreateForm.employeeEmail || undefined,
            employee_id: adminCreateForm.employeeId
              ? Number(adminCreateForm.employeeId)
              : undefined,
            end_date: adminCreateForm.endDate,
            leave_type: adminCreateForm.leaveType,
            reason: adminCreateForm.reason.trim(),
            start_date: adminCreateForm.startDate,
          });
      const savedRequest = response.data?.request ?? null;

      if (savedRequest) {
        setRequests((currentRequests) =>
          isEditingRequest
            ? currentRequests.map((request) =>
                request.leave_id === savedRequest.leave_id ? savedRequest : request,
              )
            : [savedRequest, ...currentRequests],
        );
      } else {
        await reloadRequests();
      }

      const successMessage = isEditingRequest
        ? savedRequest
          ? `Leave request ${savedRequest.request_code} updated successfully.`
          : 'Leave request updated successfully.'
        : savedRequest
          ? `Leave request ${savedRequest.request_code} created for ${savedRequest.employee_name}.`
          : 'Leave request created successfully.';

      closeCreateModal();
      setFeedbackMessage(successMessage);
      await showRequestSuccessToast(successMessage);
    } catch (error) {
      setCreateError(
        getRequestErrorMessage(error, 'Unable to create the leave request right now.'),
      );
    } finally {
      setIsCreateSaving(false);
    }
  };

  const renderStatusPill = (request) => <RequestStatusPill request={request} />;

  if (isSelfServiceView) {
    return (
      <section className="request-page">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-kicker">{pageKicker}</p>
            <h2>{pageTitle}</h2>
          </div>
        </div>

        <div className="request-employee-grid">
          <HistoryTable
            formatDayCount={formatDayCount}
            formatDisplayDate={formatDisplayDate}
            headerAction={
              <button
                className="user-management-add request-history-add-button"
                disabled={
                  isSubmitting ||
                  activeLeaveTypes.length === 0 ||
                  !employeeContext.email
                }
                onClick={openCreateModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>{fileButtonLabel}</span>
              </button>
            }
            isLoading={isLoading}
            items={visibleRequests}
            kind="leave"
            onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
            onReview={openReviewModal}
            onViewForm={handleViewLeaveForm}
            pendingStatus={STATUS_PENDING}
            renderStatusPill={renderStatusPill}
          />
        </div>

        <Modal
          activeLeaveTypes={activeLeaveTypes}
          createError={formError}
          createKicker={pageKicker}
          createSubmitLabel={createSubmitLabel}
          createTitle={createTitle}
          formValues={requestForm}
          isOpen={isCreateModalOpen}
          isSaving={isSubmitting}
          kind="leave"
          onChange={handleRequestFormChange}
          onClose={closeCreateModal}
          onSubmit={handleRequestSubmit}
          showEmployeeSelection={false}
          variant="create"
        />

        <Modal
          errorMessage={formError}
          formatDayCount={formatDayCount}
          formatDisplayDate={formatDisplayDate}
          isSaving={isReviewSaving}
          kind="leave"
          onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
          onClose={closeReviewModal}
          onViewForm={handleViewLeaveForm}
          selectedItem={selectedRequest}
          statusPending={STATUS_PENDING}
          variant="view"
        />

        {feedbackMessage ? (
          <p className="attendance-feedback attendance-feedback-success request-message">
            {feedbackMessage}
          </p>
        ) : null}
        {pageError ? <p className="auth-error request-message">{pageError}</p> : null}
        {showPageLevelFormError && formError ? (
          <p className="auth-error request-message">{formError}</p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="request-page request-page-compact">
      {showPageLevelFormError && formError ? (
        <p className="auth-error request-message">{formError}</p>
      ) : null}

      <Table
        autoFit={isAdminApprovalView}
        canDecideItem={canCurrentUserReviewRequest}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        getDecisionDisabledReason={getDecisionDisabledReason}
        isLoading={isLoading}
        isDecisionDisabled={isOwnLeaveRequest}
        items={paginatedRequests}
        kind="leave"
        onApprove={(request) => handleQuickAction(request, STATUS_APPROVED)}
        onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
        onReview={openReviewModal}
        onReject={(request) => handleQuickAction(request, STATUS_REJECTED)}
        onViewForm={handleViewLeaveForm}
        pendingStatus={STATUS_PENDING}
        renderStatusPill={renderStatusPill}
        searchTerm={searchTerm}
        totalCount={filteredRequests.length}
        toolbar={
          <div className="loan-toolbar request-table-toolbar request-table-toolbar-compact">
            <div className="user-management-search loan-search">
              <Search size={16} strokeWidth={2.2} />
              <input
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search employee, leave type, division, or status..."
                type="text"
                value={searchTerm}
              />
            </div>

            <label
              className="payroll-filter-field loan-filter-field"
              htmlFor="leave-request-status-filter"
            >
              <select
                id="leave-request-status-filter"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="All">All Status</option>
                <option value="Open">Open Workflow</option>
                <option value="Awaiting HR Head">Awaiting HR Head</option>
                <option value="Awaiting Regional Director">Awaiting Regional Director</option>
                <option value="On Leave">On Leave</option>
                <option value="Rejected">Rejected</option>
              </select>
            </label>

            <label
              className="payroll-filter-field loan-filter-field"
              htmlFor="leave-balance-rows-per-page"
            >
              <select
                id="leave-balance-rows-per-page"
                onChange={(event) => setRowsPerPage(Number(event.target.value))}
                value={rowsPerPage}
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </label>

            {isAdminApprovalView ? (
              <button
                className="user-management-add"
                disabled={
                  isCreateSaving ||
                  activeLeaveTypes.length === 0 ||
                  adminEmployeeOptions.length === 0
                }
                onClick={openCreateModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>File Leave</span>
              </button>
            ) : null}
          </div>
        }
      />

      {filteredRequests.length > rowsPerPage && (
        <div className="payroll-pagination request-pagination request-pagination-compact">
          <div className="payroll-pagination-info">
            Showing {(currentPage - 1) * rowsPerPage + 1} to{' '}
            {Math.min(currentPage * rowsPerPage, filteredRequests.length)} of{' '}
            {filteredRequests.length} records
          </div>

          <div className="payroll-pagination-controls">
            <button
              className="user-action-button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              type="button"
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
            </button>

            <div className="payroll-pagination-pages">
              {paginationItems.map((item) =>
                item.type === 'ellipsis' ? (
                  <span
                    aria-hidden="true"
                    className="payroll-pagination-page is-gap"
                    key={item.key}
                  >
                    ...
                  </span>
                ) : (
                  <button
                    aria-current={currentPage === item.value ? 'page' : undefined}
                    className={`payroll-pagination-page${currentPage === item.value ? ' is-active' : ''}`}
                    key={item.key}
                    onClick={() => setCurrentPage(item.value)}
                    type="button"
                  >
                    {item.value}
                  </button>
                ),
              )}
            </div>

            <button
              className="user-action-button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              type="button"
            >
              <ChevronRight size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      )}

      <Modal
        activeLeaveTypes={activeLeaveTypes}
        createKicker="Leave Request"
        createError={createError}
        createSubmitLabel={isEditingRequest ? 'Save Changes' : 'Submit Leave Request'}
        createTitle={isEditingRequest ? 'Edit Leave Request' : 'Create Leave Request'}
        employeeOptions={adminEmployeeOptions}
        formValues={adminCreateForm}
        formatDayCount={formatDayCount}
        isOpen={isCreateModalOpen}
        isSaving={isCreateSaving}
        kind="leave"
        onChange={handleAdminCreateFormChange}
        onClose={closeCreateModal}
        onSubmit={handleAdminCreateSubmit}
        selectedEmployee={selectedAdminEmployee}
        variant="create"
      />

      <Modal
        decisionForm={decisionForm}
        decisionDisabled={
          Boolean(selectedRequest) &&
          (isOwnLeaveRequest(selectedRequest) || !canCurrentUserReviewRequest(selectedRequest))
        }
        decisionDisabledMessage={selectedRequest ? getDecisionDisabledReason(selectedRequest) : ''}
        errorMessage={formError}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        isSaving={isReviewSaving}
        kind="leave"
        onApprove={handleReviewAction}
        onChange={handleDecisionFormChange}
        onClose={closeReviewModal}
        onReject={handleReviewAction}
        onViewForm={handleViewLeaveForm}
        payTypeOptions={PAY_TYPE_OPTIONS}
        selectedItem={selectedRequest}
        statusApproved={STATUS_APPROVED}
        statusRejected={STATUS_REJECTED}
        variant="review"
      />
    </section>
  );
}
