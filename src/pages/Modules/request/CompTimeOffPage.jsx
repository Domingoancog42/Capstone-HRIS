import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { openCompensatoryFormWindow } from '../../../components/UI/CTOForm';
import HistoryTable from '../../../components/UI/HistoryTable';
import Modal from '../../../components/UI/Modal';
import Table from '../../../components/UI/Table';
import { buildRequestorContext } from '../../../components/UI/requestUserContext';
import useAutoRefresh from '../../../hooks/useAutoRefresh';
import useDataSync from '../../../hooks/useDataSync';
import { api } from '../../../services/api';
import { DATA_CHANNELS } from '../../../utils/dataBroadcast';
import Swal from 'sweetalert2';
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
const createDefaultCompensatoryForm = () => ({
  employeeEmail: '',
  employeeId: '',
  employeeSelection: '',
  endDate: '',
  hoursApplied: '',
  startDate: '',
});

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

async function fetchCompensatoryRequestsFromApi(employeeEmail) {
  const response = await api.get('/compensatory.php', {
    params: employeeEmail ? { employee_email: employeeEmail } : undefined,
  });

  return {
    compensatoryRequests: Array.isArray(response.data?.compensatoryRequests)
      ? response.data.compensatoryRequests
      : [],
    employee: response.data?.employee ?? null,
    ctoBalance: response.data?.ctoBalance ?? null,
  };
}

function getCompensatoryErrorMessage(error, fallbackMessage) {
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

function calculateInclusiveDays(startDate, endDate) {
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
    designation: employeeRecord?.designation || fallbackRecord.designation || '',
    division: employeeRecord?.division || fallbackRecord.division || '',
    email: userRecord?.email || employeeRecord?.email || fallbackRecord.email || '',
    fullName: employeeRecord?.full_name || fallbackRecord.fullName || '',
    firstName: employeeRecord?.first_name || fallbackRecord.firstName || '',
    lastName: employeeRecord?.last_name || fallbackRecord.lastName || '',
    middleName: employeeRecord?.middle_name || fallbackRecord.middleName || '',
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

function buildCompensatoryFormSignatories(request, users, employees) {
  const approverUser =
    users.find((userRecord) => Number(userRecord.id) === Number(request.approved_by)) || null;
  const approverEmployee = approverUser
    ? findEmployeeByEmail(employees, approverUser.email)
    : null;
  const employeeRecord = findEmployeeByEmail(employees, request.employee_email);
  const approver = buildSignatoryRecord(
    approverUser,
    approverEmployee,
    request.approved_by_name || '',
    {
      email: request.approved_by_email || '',
      role: request.approved_by_role || '',
      signature: request.approved_by_signature || '',
    },
  );
  const chief = findSignatoryByRole(users, employees, 'Chief');
  const hrHead = findSignatoryByRole(users, employees, 'HR Head');
  const regionalDirector = findSignatoryByRole(users, employees, 'Regional Director');
  const approverRole = normalizeComparableValue(approver?.role);
  const recommenderRecord =
    approverRole === 'chief'
      ? approver
      : chief || (approverRole && approverRole !== 'regional director' ? approver : null);
  const certifierRecord =
    approverRole === 'hr head' ? approver : hrHead || chief || approver;
  const finalApproverRecord =
    approverRole === 'regional director' ? approver : regionalDirector || approver;

  return {
    approver: finalApproverRecord
      ? {
          ...finalApproverRecord,
          subtitle: 'Authorized Official',
          title: finalApproverRecord.role || finalApproverRecord.designation || '',
        }
      : null,
    assets: {
      bagongPilipinasLogoUrl:
        typeof window !== 'undefined'
          ? new URL('/bagopilipinas.png', window.location.origin).href
          : '',
      mgbLogoUrl:
        typeof window !== 'undefined'
          ? new URL('/MGB-logo.png', window.location.origin).href
          : '',
    },
    certifier: certifierRecord
      ? {
          ...certifierRecord,
          title: certifierRecord.role || certifierRecord.designation || '',
        }
      : null,
    employee: employeeRecord
      ? {
          designation: employeeRecord.designation || request.designation || '',
          division: employeeRecord.division || request.division || '',
          firstName: employeeRecord.first_name || '',
          fullName: employeeRecord.full_name || request.employee_name || '',
          lastName: employeeRecord.last_name || '',
          middleName: employeeRecord.middle_name || '',
          signature: request.employee_signature || employeeRecord.e_signature || '',
        }
      : {
          designation: request.designation || '',
          division: request.division || '',
          fullName: request.employee_name || '',
          signature: request.employee_signature || '',
        },
    recommender: recommenderRecord
      ? {
          ...recommenderRecord,
          title:
            recommenderRecord.role === 'Chief' && recommenderRecord.division
              ? `Chief, ${recommenderRecord.division}`
              : recommenderRecord.role || recommenderRecord.designation || '',
        }
      : null,
  };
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

function CompensatoryStatusPill({ request }) {
  return (
    <span className={`request-status-pill ${getStatusTone(request)}`}>
      {request.status_label || 'Pending'}
    </span>
  );
}

export default function CompTimeOffPage({ forceSelfService = false, user }) {
  const isSelfServiceView = forceSelfService;
  const requestorEmail = isSelfServiceView ? user?.email?.trim() || '' : '';
  const [employees, setEmployees] = useState([]);
  const [managedUsers, setManagedUsers] = useState([]);
  const [compensatoryRequests, setCompensatoryRequests] = useState([]);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [compensatoryForm, setCompensatoryForm] = useState(createDefaultCompensatoryForm());
  const [editingRequest, setEditingRequest] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pageError, setPageError] = useState('');
  const [createError, setCreateError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreateSaving, setIsCreateSaving] = useState(false);
  const [isReviewSaving, setIsReviewSaving] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [ctoBalance, setCtoBalance] = useState(null);
  const [showCreditForm, setShowCreditForm] = useState(false);
  const [creditForm, setCreditForm] = useState({
    employeeSelection: '',
    employeeId: '',
    employeeEmail: '',
    otDate: '',
    otHours: '',
    dayType: '',
    notes: '',
  });
  const [creditError, setCreditError] = useState('');
  const [isCreditSaving, setIsCreditSaving] = useState(false);

  const employeeContext = buildRequestorContext(user, employeeProfile);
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
          normalizeComparableValue(user?.role) === 'admin' &&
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
    (leftOption, rightOption) => leftOption.label.localeCompare(rightOption.label, 'en'),
  );
  const selectedEmployee = adminEmployeeOptions.find(
    (employee) => employee.employeeSelection === compensatoryForm.employeeSelection,
  );
  const isEditingRequest = editingRequest !== null;
  const inclusiveDays = calculateInclusiveDays(
    compensatoryForm.startDate,
    compensatoryForm.endDate,
  );
  const filteredRequests = compensatoryRequests.filter((request) => {
    const searchValue = searchTerm.trim().toLowerCase();

    const matchesSearch = !searchValue || [
      request.request_code,
      request.employee_name,
      request.division,
      request.designation,
      request.hours_applied,
      request.status_label,
      request.start_date,
      request.end_date,
    ]
      .join(' ')
      .toLowerCase()
      .includes(searchValue);

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Pending' && Number(request.status) === STATUS_PENDING) ||
      (statusFilter === 'Approved' && Number(request.status) === STATUS_APPROVED) ||
      (statusFilter === 'Rejected' && Number(request.status) === STATUS_REJECTED);

    return matchesSearch && matchesStatus;
  });

  const paginatedRequests = filteredRequests.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const totalPages = Math.ceil(filteredRequests.length / rowsPerPage);

  const getActionLabel = (status) => {
    if (status === STATUS_APPROVED) {
      return 'Approved';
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
  const isOwnCompensatoryRequest = (request) => isRequestOwnedByUser(request, user);
  const selfCompensatoryApprovalMessage = getSelfApprovalErrorMessage(
    'compensatory request',
  );
  const canLoadManagedUsers = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const isAdminApprovalView = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const showPageLevelCreateError = !isCreateModalOpen;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage, statusFilter]);

  useEffect(() => {let isMounted = true;

    const loadCompensatoryData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [requestData, nextEmployees, nextUsers] = await Promise.all([
          isSelfServiceView && !requestorEmail
            ? Promise.resolve({ compensatoryRequests: [], employee: null })
            : fetchCompensatoryRequestsFromApi(requestorEmail || null),
          isSelfServiceView ? Promise.resolve([]) : fetchEmployeesFromApi(),
          canLoadManagedUsers ? fetchUsersFromApi() : Promise.resolve([]),
        ]);

        if (!isMounted) {
          return;
        }

      setCompensatoryRequests(requestData.compensatoryRequests);
        setEmployeeProfile(requestData.employee);
        setCtoBalance(requestData.ctoBalance);
        setEmployees(nextEmployees);
        setManagedUsers(nextUsers);
        if (isSelfServiceView && !requestorEmail) {
          setPageError('Your account does not have an email address yet.');
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getCompensatoryErrorMessage(
              error,
              'Unable to load compensatory requests right now.',
            ),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadCompensatoryData();

    return () => {
      isMounted = false;
    };
  }, [canLoadManagedUsers, isSelfServiceView, requestorEmail]);

  // Real-time sync: auto-refetch when another tab/window modifies compensatory data.
  useDataSync(
    [DATA_CHANNELS.COMPENSATORY],
    () => { void reloadCompensatoryRequests(); },
    { enabled: Boolean(user?.id) },
  );

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadCompensatoryRequests(); },
    { enabled: Boolean(user?.id) },
  );

  const reloadCompensatoryRequests = async () => {
    if (isSelfServiceView && !requestorEmail) {
      return;
    }

    setPageError('');

    try {
      const requestData = await fetchCompensatoryRequestsFromApi(requestorEmail || null);
      setCompensatoryRequests(requestData.compensatoryRequests);
      setEmployeeProfile(requestData.employee);
      setCtoBalance(requestData.ctoBalance);
    } catch (error) {
      setPageError(
        getCompensatoryErrorMessage(error, 'Unable to refresh compensatory requests.'),
      );
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employeeSelection') {
      const selectedOption = adminEmployeeOptions.find(
        (employeeOption) => employeeOption.employeeSelection === value,
      );

      setCompensatoryForm((currentForm) => ({
        ...currentForm,
        employeeEmail: selectedOption?.employeeEmail || '',
        employeeId: selectedOption?.employeeId || '',
        employeeSelection: value,
      }));
      setCreateError('');
      setFeedbackMessage('');
      return;
    }

    setCompensatoryForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setCreateError('');
    setFeedbackMessage('');
  };

  const openCreateModal = () => {
    setIsCreateModalOpen(true);
    setCreateError('');

    if (isAdminApprovalView) {
      setEditingRequest(null);
      setCompensatoryForm(createDefaultCompensatoryForm());
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateError('');
    setEditingRequest(null);
    setCompensatoryForm(createDefaultCompensatoryForm());
  };

  const handleCreateSubmit = async (event) => {
    event.preventDefault();

    if (isSelfServiceView && !requestorEmail) {
      setCreateError('Your account does not have an email address yet.');
      return;
    }

    if (!isSelfServiceView && !compensatoryForm.employeeId && !compensatoryForm.employeeEmail) {
      setCreateError('Please select an employee before creating a compensatory request.');
      return;
    }

    if (
      !compensatoryForm.hoursApplied.trim() ||
      !compensatoryForm.startDate ||
      !compensatoryForm.endDate
    ) {
      setCreateError('Please complete the employee, hours applied, and inclusive dates.');
      return;
    }

    const hoursValue = parseFloat(compensatoryForm.hoursApplied);
    if (hoursValue > 4) {
      setCreateError('CTO filing is limited to a maximum of 4 hours per request.');
      return;
    }

    if (inclusiveDays <= 0) {
      setCreateError('End date must be on or after start date.');
      return;
    }

    const confirmation = await confirmRequestSubmission({
      isEditing: isEditingRequest,
      requestLabel: 'compensatory request',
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
        ? await api.put(`/compensatory.php?id=${editingRequest.cto_id}`, {
            employee_email: isSelfServiceView
              ? requestorEmail
              : compensatoryForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && compensatoryForm.employeeId
              ? Number(compensatoryForm.employeeId)
              : undefined,
            end_date: compensatoryForm.endDate,
            hours_applied: compensatoryForm.hoursApplied.trim(),
            mode: 'edit',
            start_date: compensatoryForm.startDate,
          })
        : await api.post('/compensatory.php', {
            employee_email: isSelfServiceView
              ? requestorEmail
              : compensatoryForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && compensatoryForm.employeeId
              ? Number(compensatoryForm.employeeId)
              : undefined,
            end_date: compensatoryForm.endDate,
            hours_applied: compensatoryForm.hoursApplied.trim(),
            start_date: compensatoryForm.startDate,
          });
      const savedRequest = response.data?.compensatoryRequest ?? null;

      if (savedRequest) {
        setCompensatoryRequests((currentRequests) =>
          isEditingRequest
            ? currentRequests.map((request) =>
                request.cto_id === savedRequest.cto_id ? savedRequest : request,
              )
            : [savedRequest, ...currentRequests],
        );
      } else {
        await reloadCompensatoryRequests();
      }

      const successMessage = isEditingRequest
        ? savedRequest
          ? `Compensatory request ${savedRequest.request_code} updated successfully.`
          : 'Compensatory request updated successfully.'
        : savedRequest
          ? `Compensatory request ${savedRequest.request_code} created for ${savedRequest.employee_name}.`
          : 'Compensatory request created successfully.';

      closeCreateModal();
      setFeedbackMessage(successMessage);
      await showRequestSuccessToast(successMessage);
    } catch (error) {
      setCreateError(
        getCompensatoryErrorMessage(
          error,
          'Unable to create the compensatory request right now.',
        ),
      );
    } finally {
      setIsCreateSaving(false);
    }
  };

  const openReviewModal = (request) => {
    setSelectedRequest(request);
    setReviewError('');
    setFeedbackMessage('');
    setPageError('');
  };

  const closeReviewModal = () => {
    setSelectedRequest(null);
    setReviewError('');
  };

  const submitCompensatoryDecision = async (
    targetRequest,
    nextStatus,
    setErrorMessage = setReviewError,
  ) => {
    if (!targetRequest) {
      return;
    }

    if (
      (nextStatus === STATUS_APPROVED || nextStatus === STATUS_REJECTED) &&
      isOwnCompensatoryRequest(targetRequest)
    ) {
      setErrorMessage(selfCompensatoryApprovalMessage);
      return false;
    }

    setIsReviewSaving(true);
    setErrorMessage('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = await api.put(`/compensatory.php?id=${targetRequest.cto_id}`, {
        admin_user_id: user?.id,
        status: nextStatus,
      });
      const updatedRequest = response.data?.compensatoryRequest ?? null;

      if (updatedRequest) {
        setCompensatoryRequests((currentRequests) =>
          currentRequests.map((request) =>
            request.cto_id === updatedRequest.cto_id ? updatedRequest : request,
          ),
        );
      } else {
        await reloadCompensatoryRequests();
      }

      setFeedbackMessage(
        `Compensatory request ${targetRequest.request_code} marked as ${getActionLabel(nextStatus)}.`,
      );

      if (selectedRequest?.cto_id === targetRequest.cto_id) {
        closeReviewModal();
      }

      return true;
    } catch (error) {
      setErrorMessage(
        getCompensatoryErrorMessage(
          error,
          'Unable to update the compensatory request right now.',
        ),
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

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      selectedRequest.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitCompensatoryDecision(selectedRequest, nextStatus, setReviewError);
  };

  const handleQuickAction = async (request, nextStatus) => {
    if (!request || Number(request.status) !== STATUS_PENDING) {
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

    await submitCompensatoryDecision(request, nextStatus, setPageError);
  };

  const handleViewCompensatoryForm = async (request) => {
    if (!request) {
      return;
    }

    let signatories = buildCompensatoryFormSignatories(request, [], []);

    try {
      const employeesPromise = employees.length
        ? Promise.resolve(employees)
        : fetchEmployeesFromApi();
      const usersPromise = managedUsers.length
        ? Promise.resolve(managedUsers)
        : canLoadManagedUsers
          ? fetchUsersFromApi()
          : Promise.resolve([]);
      const [formEmployees, formUsers] = await Promise.all([
        employeesPromise,
        usersPromise,
      ]);

      signatories = buildCompensatoryFormSignatories(
        request,
        formUsers,
        formEmployees,
      );
    } catch {
      // Fall back to request data when related signatory records cannot be loaded.
    }
    openCompensatoryFormWindow(request, signatories);
  };

  const handleCreditFormChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employeeSelection') {
      const selectedOption = adminEmployeeOptions.find(
        (opt) => opt.employeeSelection === value,
      );
      setCreditForm((prev) => ({
        ...prev,
        employeeSelection: value,
        employeeId: selectedOption?.employeeId || '',
        employeeEmail: selectedOption?.employeeEmail || '',
      }));
      setCreditError('');
      return;
    }

    setCreditForm((prev) => ({ ...prev, [name]: value }));
    setCreditError('');
  };

  const handleAddCredit = async (event) => {
    event.preventDefault();

    if (!creditForm.employeeId && !creditForm.employeeEmail) {
      setCreditError('Please select an employee.');
      return;
    }

    if (!creditForm.otDate || !creditForm.otHours) {
      setCreditError('Please enter overtime date and hours.');
      return;
    }

    const otHoursVal = parseFloat(creditForm.otHours);
    if (isNaN(otHoursVal) || otHoursVal <= 0) {
      setCreditError('Overtime hours must be greater than zero.');
      return;
    }

    if (otHoursVal > 24) {
      setCreditError('Overtime hours cannot exceed 24 in a single day.');
      return;
    }

    setIsCreditSaving(true);
    setCreditError('');

    try {
      const response = await api.post('/compensatory.php?action=add_credit', {
        employee_id: creditForm.employeeId
          ? Number(creditForm.employeeId)
          : undefined,
        ot_date: creditForm.otDate,
        ot_hours: creditForm.otHours,
        day_type: creditForm.dayType || undefined,
        notes: creditForm.notes || undefined,
        created_by: user?.id,
      });

      if (response.data?.balance) {
        setCtoBalance(response.data.balance);
      }

      setShowCreditForm(false);
      setCreditForm({
        employeeSelection: '',
        employeeId: '',
        employeeEmail: '',
        otDate: '',
        otHours: '',
        dayType: '',
        notes: '',
      });

      await Swal.fire({
        icon: 'success',
        title: 'Credit Recorded',
        text: response.data?.message || 'CTO credit recorded successfully.',
        timer: 2500,
        showConfirmButton: false,
      });
    } catch (error) {
      setCreditError(
        error.response?.data?.message || 'Unable to record CTO credit.',
      );
    } finally {
      setIsCreditSaving(false);
    }
  };

  const renderBalanceCard = () => {
    if (!ctoBalance) {
      return null;
    }

    return (
      <div className="request-balance-card" style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
        borderRadius: '12px',
        padding: '20px 24px',
        marginBottom: '16px',
        color: '#f1f5f9',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '16px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Available Balance</div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#4ade80' }}>{ctoBalance.available_balance ?? 0} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Total Earned</div>
          <div style={{ fontSize: '20px', fontWeight: 600 }}>{ctoBalance.total_earned ?? 0} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Used (Approved)</div>
          <div style={{ fontSize: '20px', fontWeight: 600 }}>{ctoBalance.total_used ?? 0} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Pending</div>
          <div style={{ fontSize: '20px', fontWeight: 600, color: '#fbbf24' }}>{ctoBalance.pending_hours ?? 0} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Monthly Accrued</div>
          <div style={{ fontSize: '20px', fontWeight: 600 }}>{ctoBalance.monthly_accrued ?? 0} / {ctoBalance.monthly_limit ?? 40} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.7, marginBottom: '4px' }}>Max Per Request</div>
          <div style={{ fontSize: '20px', fontWeight: 600 }}>{ctoBalance.max_hours_per_request ?? 4} <span style={{ fontSize: '12px', fontWeight: 400 }}>hrs</span></div>
        </div>
      </div>
    );
  };

  const renderCreditForm = () => {
    if (!showCreditForm) {
      return null;
    }

    const selectedCreditEmployee = adminEmployeeOptions.find(
      (opt) => opt.employeeSelection === creditForm.employeeSelection,
    );

    return (
      <div className="user-modal-backdrop cto-credit-modal-backdrop" onClick={() => setShowCreditForm(false)}>
        <div
          className="user-modal request-create-modal cto-credit-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="user-modal-kicker">CTO Credit Accrual</div>
          <h3 className="user-modal-title">Record Overtime → CTO Credit</h3>

          <form onSubmit={handleAddCredit}>
            <div className="user-modal-fields">
              <label className="user-modal-field request-create-field-wide" htmlFor="credit-employee">
                <span>Employee <strong className="request-required">*</strong></span>
                <select
                  id="credit-employee"
                  name="employeeSelection"
                  onChange={handleCreditFormChange}
                  value={creditForm.employeeSelection}
                >
                  <option value="">Select employee</option>
                  {adminEmployeeOptions.map((emp) => (
                    <option key={emp.employeeSelection} value={emp.employeeSelection}>
                      {emp.label}
                    </option>
                  ))}
                </select>
              </label>

              {selectedCreditEmployee && (
                <p className="request-create-helper request-create-field-wide">
                  {selectedCreditEmployee.division} - {selectedCreditEmployee.designation}
                </p>
              )}

              <label className="user-modal-field" htmlFor="credit-ot-date">
                <span>Overtime Date <strong className="request-required">*</strong></span>
                <input
                  id="credit-ot-date"
                  name="otDate"
                  onChange={handleCreditFormChange}
                  type="date"
                  value={creditForm.otDate}
                />
              </label>

              <label className="user-modal-field" htmlFor="credit-ot-hours">
                <span>OT Hours Worked <strong className="request-required">*</strong></span>
                <input
                  id="credit-ot-hours"
                  inputMode="decimal"
                  max="24"
                  min="0.01"
                  name="otHours"
                  onChange={handleCreditFormChange}
                  placeholder="e.g. 3"
                  step="0.01"
                  type="number"
                  value={creditForm.otHours}
                />
              </label>

              <label className="user-modal-field" htmlFor="credit-day-type">
                <span>Day Type</span>
                <select
                  id="credit-day-type"
                  name="dayType"
                  onChange={handleCreditFormChange}
                  value={creditForm.dayType}
                >
                  <option value="">Auto-detect from date</option>
                  <option value="weekday">Weekday (×1.0)</option>
                  <option value="weekend">Weekend (×1.5)</option>
                  <option value="holiday">Holiday (×1.5)</option>
                </select>
              </label>

              <label className="user-modal-field request-create-field-wide" htmlFor="credit-notes">
                <span>Notes</span>
                <input
                  id="credit-notes"
                  name="notes"
                  onChange={handleCreditFormChange}
                  placeholder="Optional notes about this OT entry"
                  value={creditForm.notes}
                />
              </label>

              {creditForm.otHours && parseFloat(creditForm.otHours) > 0 && (
                <p className="request-create-helper request-create-field-wide" style={{ fontWeight: 600, color: '#4ade80' }}>
                  CTO Credit Preview: {parseFloat(creditForm.otHours) * (
                    (creditForm.dayType === 'weekend' || creditForm.dayType === 'holiday') ? 1.5 : 1.0
                  )} hours
                </p>
              )}

              {creditError && (
                <p className="auth-error request-create-field-wide">{creditError}</p>
              )}
            </div>

            <div className="user-modal-actions">
              <button
                className="user-modal-cancel"
                onClick={() => setShowCreditForm(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="user-modal-save"
                disabled={isCreditSaving}
                type="submit"
              >
                {isCreditSaving ? 'Recording...' : 'Record CTO Credits'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const renderStatusPill = (request) => <CompensatoryStatusPill request={request} />;

  if (isSelfServiceView) {
    return (
      <section className="request-page">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-kicker">Compensatory Request</p>
            <h2>File compensatory request</h2>
          </div>
        </div>

        {renderBalanceCard()}

        <div className="request-employee-grid">
          <HistoryTable
            formatDayCount={formatDayCount}
            formatDisplayDate={formatDisplayDate}
            headerAction={
              <button
                className="user-management-add request-history-add-button"
                disabled={isCreateSaving || !employeeContext.email}
                onClick={openCreateModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>File Compensatory</span>
              </button>
            }
            isLoading={isLoading}
            items={compensatoryRequests}
            kind="compensatory"
            onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
            onReview={openReviewModal}
            onViewForm={handleViewCompensatoryForm}
            pendingStatus={STATUS_PENDING}
            renderStatusPill={renderStatusPill}
            totalCount={compensatoryRequests.length}
          />
        </div>

        <Modal
          createKicker="Compensatory Time Off"
          createError={createError}
          createSubmitLabel="Submit Compensatory Time Off"
          createTitle="Request Compensatory Time Off"
          formValues={compensatoryForm}
          formatDayCount={formatDayCount}
          isOpen={isCreateModalOpen}
          isSaving={isCreateSaving}
          kind="compensatory"
          onChange={handleFormChange}
          onClose={closeCreateModal}
          onSubmit={handleCreateSubmit}
          rangeDays={inclusiveDays}
          showEmployeeSelection={false}
          variant="create"
        />

        <Modal
          errorMessage={reviewError}
          formatDayCount={formatDayCount}
          formatDisplayDate={formatDisplayDate}
          isSaving={isReviewSaving}
          kind="compensatory"
          onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
          onClose={closeReviewModal}
          onViewForm={handleViewCompensatoryForm}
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
        {showPageLevelCreateError && createError ? (
          <p className="auth-error request-message">{createError}</p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="request-page request-page-compact">
      {pageError ? <p className="auth-error request-message">{pageError}</p> : null}

      {renderBalanceCard()}
      {renderCreditForm()}

      <Table
        autoFit={isAdminApprovalView}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        getDecisionDisabledReason={() => selfCompensatoryApprovalMessage}
        isLoading={isLoading}
        isDecisionDisabled={isOwnCompensatoryRequest}
        items={paginatedRequests}
        kind="compensatory"
        onApprove={(request) => handleQuickAction(request, STATUS_APPROVED)}
        onCancel={(request) => handleQuickAction(request, STATUS_CANCELLED)}
        onReview={openReviewModal}
        onReject={(request) => handleQuickAction(request, STATUS_REJECTED)}
        onViewForm={handleViewCompensatoryForm}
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
                placeholder="Search employee, hours, dates, or status..."
                type="text"
                value={searchTerm}
              />
            </div>

            <label
              className="payroll-filter-field loan-filter-field"
              htmlFor="comp-time-off-status-filter"
            >
              <select
                id="comp-time-off-status-filter"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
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
              <>
                <button
                  className="user-management-add"
                  disabled={isCreditSaving || adminEmployeeOptions.length === 0}
                  onClick={() => setShowCreditForm(true)}
                  style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}
                  type="button"
                >
                  <Plus size={16} strokeWidth={2.2} />
                  <span>Add CTO Credits</span>
                </button>
                <button
                  className="user-management-add"
                  disabled={isCreateSaving || adminEmployeeOptions.length === 0}
                  onClick={openCreateModal}
                  type="button"
                >
                  <Plus size={16} strokeWidth={2.2} />
                  <span>File Compensatory</span>
                </button>
              </>
            ) : null}
          </div>
        }
      />

      {totalPages > 1 && (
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  className={`payroll-pagination-page${currentPage === page ? ' is-active' : ''}`}
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  type="button"
                >
                  {page}
                </button>
              ))}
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
        createKicker="Compensatory Time Off"
        createError={createError}
        createSubmitLabel={isEditingRequest ? 'Save Changes' : 'Submit Compensatory Time Off'}
        createTitle={isEditingRequest ? 'Edit Compensatory Request' : 'Create Compensatory Request'}
        employeeOptions={adminEmployeeOptions}
        formValues={compensatoryForm}
        formatDayCount={formatDayCount}
        isOpen={isCreateModalOpen}
        isSaving={isCreateSaving}
        kind="compensatory"
        onChange={handleFormChange}
        onClose={closeCreateModal}
        onSubmit={handleCreateSubmit}
        rangeDays={inclusiveDays}
        selectedEmployee={selectedEmployee}
        variant="create"
      />

      <Modal
        errorMessage={reviewError}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        isSaving={isReviewSaving}
        kind="compensatory"
        decisionDisabled={isOwnCompensatoryRequest(selectedRequest)}
        decisionDisabledMessage={
          isOwnCompensatoryRequest(selectedRequest)
            ? selfCompensatoryApprovalMessage
            : ''
        }
        onApprove={handleReviewAction}
        onClose={closeReviewModal}
        onReject={handleReviewAction}
        onViewForm={handleViewCompensatoryForm}
        selectedItem={selectedRequest}
        statusApproved={STATUS_APPROVED}
        statusRejected={STATUS_REJECTED}
        variant="review"
      />
    </section>
  );
}
