import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import Swal from 'sweetalert2';
import HistoryTable from '../../../components/UI/HistoryTable';
import Modal from '../../../components/UI/Modal';
import Table from '../../../components/UI/Table';
import { openTravelOrderFormWindow } from '../../../components/UI/TravelorderForm';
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
const createDefaultTravelOrderForm = () => ({
  appropriations: '',
  assistanceOrLaborAllowed: '',
  destination: '',
  employeeEmail: '',
  employeeId: '',
  employeeSelection: '',
  endDate: '',
  purpose: '',
  remarks: '',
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

async function fetchTravelOrdersFromApi(employeeEmail) {
  const response = await api.get('/travel-orders.php', {
    params: employeeEmail ? { employee_email: employeeEmail } : undefined,
  });

  return {
    employee: response.data?.employee ?? null,
    travelOrders: Array.isArray(response.data?.travelOrders) ? response.data.travelOrders : [],
  };
}

function getTravelOrderErrorMessage(error, fallbackMessage) {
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

function getTodayDateInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function isBeforeDate(value, minimumDate) {
  return Boolean(value && minimumDate && value < minimumDate);
}

async function showTravelDateValidationAlert() {
  await Swal.fire({
    confirmButtonColor: '#2563eb',
    confirmButtonText: 'Got it',
    icon: 'warning',
    text: 'Start date and end date cannot be earlier than today.',
    title: 'Invalid travel dates',
  });
}

function calculateTravelDays(startDate, endDate) {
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

function buildTravelOrderFormSignatories(request, users, employees) {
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
  const regionalDirector = findSignatoryByRole(users, employees, 'Regional Director');
  const approverRole = normalizeComparableValue(approver?.role);
  const recommenderRecord =
    approverRole === 'chief'
      ? approver
      : chief || (approverRole && approverRole !== 'regional director' ? approver : null);
  const finalApproverRecord =
    approverRole === 'regional director' ? approver : regionalDirector || approver;

  return {
    approver: finalApproverRecord
      ? {
          ...finalApproverRecord,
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
    document: {
      officialStation: 'MGB-X',
      perDiemsExpenseAllowed: 'Yes',
    },
    employee: {
      name: employeeRecord?.full_name || request.employee_name || '',
      signature: request.employee_signature || employeeRecord?.e_signature || '',
      title: employeeRecord?.designation || request.designation || 'Official Employee',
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

function getStatusTone(travelOrder) {
  const status = Number(travelOrder.status);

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

function TravelOrderStatusPill({ travelOrder }) {
  return (
    <span className={`request-status-pill ${getStatusTone(travelOrder)}`}>
      {travelOrder.status_label || 'Pending'}
    </span>
  );
}

export default function TravelOrdersPage({ forceSelfService = false, user }) {
  const isSelfServiceView = forceSelfService;
  const requestorEmail = isSelfServiceView ? user?.email?.trim() || '' : '';
  const [employees, setEmployees] = useState([]);
  const [managedUsers, setManagedUsers] = useState([]);
  const [travelOrders, setTravelOrders] = useState([]);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [travelOrderForm, setTravelOrderForm] = useState(createDefaultTravelOrderForm());
  const [editingTravelOrder, setEditingTravelOrder] = useState(null);
  const [selectedTravelOrder, setSelectedTravelOrder] = useState(null);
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
    (employee) => employee.employeeSelection === travelOrderForm.employeeSelection,
  );
  const isEditingTravelOrder = editingTravelOrder !== null;
  const minimumTravelDate = getTodayDateInputValue();
  const plannedTravelDays = calculateTravelDays(
    travelOrderForm.startDate,
    travelOrderForm.endDate,
  );
  const filteredTravelOrders = travelOrders.filter((travelOrder) => {
    const searchValue = searchTerm.trim().toLowerCase();

    const matchesSearch = !searchValue || [
      travelOrder.request_code,
      travelOrder.employee_name,
      travelOrder.division,
      travelOrder.designation,
      travelOrder.destination,
      travelOrder.purpose,
      travelOrder.assistance_or_labor_allowed,
      travelOrder.appropriations,
      travelOrder.remarks,
      travelOrder.status_label,
      travelOrder.start_date,
      travelOrder.end_date,
    ]
      .join(' ')
      .toLowerCase()
      .includes(searchValue);

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Pending' && Number(travelOrder.status) === STATUS_PENDING) ||
      (statusFilter === 'Approved' && Number(travelOrder.status) === STATUS_APPROVED) ||
      (statusFilter === 'Rejected' && Number(travelOrder.status) === STATUS_REJECTED);

    return matchesSearch && matchesStatus;
  });

  const paginatedTravelOrders = filteredTravelOrders.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const totalPages = Math.ceil(filteredTravelOrders.length / rowsPerPage);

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
  const isOwnTravelOrder = (travelOrder) => isRequestOwnedByUser(travelOrder, user);
  const selfTravelOrderApprovalMessage = getSelfApprovalErrorMessage('travel order');
  const canLoadManagedUsers = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const isAdminApprovalView = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const showPageLevelCreateError = !isCreateModalOpen;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    const loadTravelOrderData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [travelOrderData, nextEmployees, nextUsers] = await Promise.all([
          isSelfServiceView && !requestorEmail
            ? Promise.resolve({ employee: null, travelOrders: [] })
            : fetchTravelOrdersFromApi(requestorEmail || null),
          isSelfServiceView ? Promise.resolve([]) : fetchEmployeesFromApi(),
          canLoadManagedUsers ? fetchUsersFromApi() : Promise.resolve([]),
        ]);

        if (!isMounted) {
          return;
        }

        setTravelOrders(travelOrderData.travelOrders);
        setEmployeeProfile(travelOrderData.employee);
        setEmployees(nextEmployees);
        setManagedUsers(nextUsers);
        if (isSelfServiceView && !requestorEmail) {
          setPageError('Your account does not have an email address yet.');
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getTravelOrderErrorMessage(error, 'Unable to load travel orders right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadTravelOrderData();

    return () => {
      isMounted = false;
    };
  }, [canLoadManagedUsers, isSelfServiceView, requestorEmail]);

  // Real-time sync: auto-refetch when another tab/window modifies travel order data.
  useDataSync(
    [DATA_CHANNELS.TRAVEL_ORDERS],
    () => { void reloadTravelOrders(); },
    { enabled: Boolean(user?.id) },
  );

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadTravelOrders(); },
    { enabled: Boolean(user?.id) },
  );

  const reloadTravelOrders = async () => {
    if (isSelfServiceView && !requestorEmail) {
      return;
    }

    setPageError('');

    try {
      const travelOrderData = await fetchTravelOrdersFromApi(requestorEmail || null);
      setTravelOrders(travelOrderData.travelOrders);
      setEmployeeProfile(travelOrderData.employee);
    } catch (error) {
      setPageError(getTravelOrderErrorMessage(error, 'Unable to refresh travel orders.'));
    }
  };

  const handleTravelOrderFormChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employeeSelection') {
      const selectedOption = adminEmployeeOptions.find(
        (employeeOption) => employeeOption.employeeSelection === value,
      );

      setTravelOrderForm((currentForm) => ({
        ...currentForm,
        employeeEmail: selectedOption?.employeeEmail || '',
        employeeId: selectedOption?.employeeId || '',
        employeeSelection: value,
      }));
      setCreateError('');
      setFeedbackMessage('');
      return;
    }

    setTravelOrderForm((currentForm) => ({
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
      setEditingTravelOrder(null);
      setTravelOrderForm(createDefaultTravelOrderForm());
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateError('');
    setEditingTravelOrder(null);
    setTravelOrderForm(createDefaultTravelOrderForm());
  };

  const handleCreateSubmit = async (event) => {
    event.preventDefault();

    if (isSelfServiceView && !requestorEmail) {
      setCreateError('Your account does not have an email address yet.');
      return;
    }

    if (!isSelfServiceView && !travelOrderForm.employeeId && !travelOrderForm.employeeEmail) {
      setCreateError('Please select an employee before creating a travel order.');
      return;
    }

    if (
      !travelOrderForm.destination.trim() ||
      !travelOrderForm.startDate ||
      !travelOrderForm.endDate
    ) {
      setCreateError('Please complete the employee, destination, and travel dates.');
      return;
    }

    if (
      isBeforeDate(travelOrderForm.startDate, minimumTravelDate) ||
      isBeforeDate(travelOrderForm.endDate, minimumTravelDate)
    ) {
      setCreateError('');
      await showTravelDateValidationAlert();
      return;
    }

    if (plannedTravelDays <= 0) {
      setCreateError('End date must be on or after start date.');
      return;
    }

    const confirmation = await confirmRequestSubmission({
      isEditing: isEditingTravelOrder,
      requestLabel: 'travel order',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsCreateSaving(true);
    setCreateError('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = isEditingTravelOrder
        ? await api.put(`/travel-orders.php?id=${editingTravelOrder.to_id}`, {
            appropriations: travelOrderForm.appropriations.trim(),
            assistance_or_labor_allowed: travelOrderForm.assistanceOrLaborAllowed.trim(),
            destination: travelOrderForm.destination.trim(),
            employee_email: isSelfServiceView
              ? requestorEmail
              : travelOrderForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && travelOrderForm.employeeId
              ? Number(travelOrderForm.employeeId)
              : undefined,
            end_date: travelOrderForm.endDate,
            mode: 'edit',
            purpose: travelOrderForm.purpose.trim(),
            remarks: travelOrderForm.remarks.trim(),
            start_date: travelOrderForm.startDate,
          })
        : await api.post('/travel-orders.php', {
            appropriations: travelOrderForm.appropriations.trim(),
            assistance_or_labor_allowed: travelOrderForm.assistanceOrLaborAllowed.trim(),
            destination: travelOrderForm.destination.trim(),
            employee_email: isSelfServiceView
              ? requestorEmail
              : travelOrderForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && travelOrderForm.employeeId
              ? Number(travelOrderForm.employeeId)
              : undefined,
            end_date: travelOrderForm.endDate,
            purpose: travelOrderForm.purpose.trim(),
            remarks: travelOrderForm.remarks.trim(),
            start_date: travelOrderForm.startDate,
          });
      const savedTravelOrder = response.data?.travelOrder ?? null;

      if (savedTravelOrder) {
        setTravelOrders((currentTravelOrders) =>
          isEditingTravelOrder
            ? currentTravelOrders.map((travelOrder) =>
                travelOrder.to_id === savedTravelOrder.to_id ? savedTravelOrder : travelOrder,
              )
            : [savedTravelOrder, ...currentTravelOrders],
        );
      } else {
        await reloadTravelOrders();
      }

      const successMessage = isEditingTravelOrder
        ? savedTravelOrder
          ? `Travel order ${savedTravelOrder.request_code} updated successfully.`
          : 'Travel order updated successfully.'
        : savedTravelOrder
          ? `Travel order ${savedTravelOrder.request_code} created for ${savedTravelOrder.employee_name}.`
          : 'Travel order created successfully.';

      closeCreateModal();
      setFeedbackMessage(successMessage);
      await showRequestSuccessToast(successMessage);
    } catch (error) {
      setCreateError(
        getTravelOrderErrorMessage(error, 'Unable to create the travel order right now.'),
      );
    } finally {
      setIsCreateSaving(false);
    }
  };

  const openReviewModal = (travelOrder) => {
    setSelectedTravelOrder(travelOrder);
    setReviewError('');
    setFeedbackMessage('');
    setPageError('');
  };

  const closeReviewModal = () => {
    setSelectedTravelOrder(null);
    setReviewError('');
  };

  const submitTravelOrderDecision = async (
    targetTravelOrder,
    nextStatus,
    setErrorMessage = setReviewError,
  ) => {
    if (!targetTravelOrder) {
      return;
    }

    if (
      (nextStatus === STATUS_APPROVED || nextStatus === STATUS_REJECTED) &&
      isOwnTravelOrder(targetTravelOrder)
    ) {
      setErrorMessage(selfTravelOrderApprovalMessage);
      return false;
    }

    setIsReviewSaving(true);
    setErrorMessage('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = await api.put(`/travel-orders.php?id=${targetTravelOrder.to_id}`, {
        admin_user_id: user?.id,
        status: nextStatus,
      });
      const updatedTravelOrder = response.data?.travelOrder ?? null;

      if (updatedTravelOrder) {
        setTravelOrders((currentTravelOrders) =>
          currentTravelOrders.map((travelOrder) =>
            travelOrder.to_id === updatedTravelOrder.to_id ? updatedTravelOrder : travelOrder,
          ),
        );
      } else {
        await reloadTravelOrders();
      }

      setFeedbackMessage(
        `Travel order ${targetTravelOrder.request_code} marked as ${getActionLabel(nextStatus)}.`,
      );

      if (selectedTravelOrder?.to_id === targetTravelOrder.to_id) {
        closeReviewModal();
      }

      return true;
    } catch (error) {
      setErrorMessage(
        getTravelOrderErrorMessage(error, 'Unable to update the travel order right now.'),
      );
      return false;
    } finally {
      setIsReviewSaving(false);
    }
  };

  const handleReviewAction = async (nextStatus) => {
    if (!selectedTravelOrder) {
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      selectedTravelOrder.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitTravelOrderDecision(selectedTravelOrder, nextStatus, setReviewError);
  };

  const handleQuickAction = async (travelOrder, nextStatus) => {
    if (!travelOrder || Number(travelOrder.status) !== STATUS_PENDING) {
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      travelOrder.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitTravelOrderDecision(travelOrder, nextStatus, setPageError);
  };

  const handleViewTravelOrderForm = async (travelOrder) => {
    if (!travelOrder) {
      return;
    }

    let signatories = buildTravelOrderFormSignatories(travelOrder, [], []);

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

      signatories = buildTravelOrderFormSignatories(
        travelOrder,
        formUsers,
        formEmployees,
      );
    } catch {
      // Fall back to request data when related signatory records cannot be loaded.
    }
    openTravelOrderFormWindow(travelOrder, signatories);
  };

  const renderStatusPill = (travelOrder) => <TravelOrderStatusPill travelOrder={travelOrder} />;

  if (isSelfServiceView) {
    return (
      <section className="request-page">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-kicker">Travel Order Request</p>
            <h2>File travel order</h2>
          </div>
        </div>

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
                <span>File Travel Order</span>
              </button>
            }
            isLoading={isLoading}
            items={travelOrders}
            kind="travelOrder"
            onCancel={(travelOrder) => handleQuickAction(travelOrder, STATUS_CANCELLED)}
            onReview={openReviewModal}
            onViewForm={handleViewTravelOrderForm}
            pendingStatus={STATUS_PENDING}
            renderStatusPill={renderStatusPill}
            totalCount={travelOrders.length}
          />
        </div>

        <Modal
          createKicker="Travel Order"
          createError={createError}
          createSubmitLabel="Submit Travel Order"
          createTitle="Request Travel Order"
          formValues={travelOrderForm}
          formatDayCount={formatDayCount}
          isOpen={isCreateModalOpen}
          isSaving={isCreateSaving}
          kind="travelOrder"
          onChange={handleTravelOrderFormChange}
          onClose={closeCreateModal}
          onSubmit={handleCreateSubmit}
          rangeDays={plannedTravelDays}
          showEmployeeSelection={false}
          variant="create"
        />

        <Modal
          errorMessage={reviewError}
          formatDayCount={formatDayCount}
          formatDisplayDate={formatDisplayDate}
          isSaving={isReviewSaving}
          kind="travelOrder"
          onCancel={(travelOrder) => handleQuickAction(travelOrder, STATUS_CANCELLED)}
          onClose={closeReviewModal}
          onViewForm={handleViewTravelOrderForm}
          selectedItem={selectedTravelOrder}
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

      <Table
        autoFit={isAdminApprovalView}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        getDecisionDisabledReason={() => selfTravelOrderApprovalMessage}
        isLoading={isLoading}
        isDecisionDisabled={isOwnTravelOrder}
        items={paginatedTravelOrders}
        kind="travelOrder"
        onApprove={(travelOrder) => handleQuickAction(travelOrder, STATUS_APPROVED)}
        onCancel={(travelOrder) => handleQuickAction(travelOrder, STATUS_CANCELLED)}
        onReview={openReviewModal}
        onReject={(travelOrder) => handleQuickAction(travelOrder, STATUS_REJECTED)}
        onViewForm={handleViewTravelOrderForm}
        pendingStatus={STATUS_PENDING}
        renderStatusPill={renderStatusPill}
        searchTerm={searchTerm}
        totalCount={filteredTravelOrders.length}
        toolbar={
          <div className="loan-toolbar request-table-toolbar request-table-toolbar-compact">
            <div className="user-management-search loan-search">
              <Search size={16} strokeWidth={2.2} />
              <input
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search employee, destination, purpose, or status..."
                type="text"
                value={searchTerm}
              />
            </div>

            <label
              className="payroll-filter-field loan-filter-field"
              htmlFor="travel-order-status-filter"
            >
              <select
                id="travel-order-status-filter"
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
              <button
                className="user-management-add"
                disabled={isCreateSaving || adminEmployeeOptions.length === 0}
                onClick={openCreateModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>File Travel Order</span>
              </button>
            ) : null}
          </div>
        }
      />

      {totalPages > 1 && (
        <div className="payroll-pagination request-pagination request-pagination-compact">
          <div className="payroll-pagination-info">
            Showing {(currentPage - 1) * rowsPerPage + 1} to{' '}
            {Math.min(currentPage * rowsPerPage, filteredTravelOrders.length)} of{' '}
            {filteredTravelOrders.length} records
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
        createKicker="Travel Order"
        createError={createError}
        createSubmitLabel={isEditingTravelOrder ? 'Save Changes' : 'Submit Travel Order'}
        createTitle={isEditingTravelOrder ? 'Edit Travel Order' : 'Create Travel Order'}
        employeeOptions={adminEmployeeOptions}
        formValues={travelOrderForm}
        formatDayCount={formatDayCount}
        isOpen={isCreateModalOpen}
        isSaving={isCreateSaving}
        kind="travelOrder"
        onChange={handleTravelOrderFormChange}
        onClose={closeCreateModal}
        onSubmit={handleCreateSubmit}
        rangeDays={plannedTravelDays}
        selectedEmployee={selectedEmployee}
        variant="create"
      />

      <Modal
        errorMessage={reviewError}
        formatDayCount={formatDayCount}
        formatDisplayDate={formatDisplayDate}
        isSaving={isReviewSaving}
        kind="travelOrder"
        decisionDisabled={isOwnTravelOrder(selectedTravelOrder)}
        decisionDisabledMessage={
          isOwnTravelOrder(selectedTravelOrder) ? selfTravelOrderApprovalMessage : ''
        }
        onApprove={handleReviewAction}
        onClose={closeReviewModal}
        onReject={handleReviewAction}
        onViewForm={handleViewTravelOrderForm}
        selectedItem={selectedTravelOrder}
        statusApproved={STATUS_APPROVED}
        statusRejected={STATUS_REJECTED}
        variant="review"
      />
    </section>
  );
}
