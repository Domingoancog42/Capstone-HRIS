import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import HistoryTable from '../../../components/UI/HistoryTable';
import Modal from '../../../components/UI/Modal';
import { openPassSlipFormWindow } from '../../../components/UI/PassSlipForm';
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
const createDefaultPassSlipForm = () => ({
  departureTime: '',
  destination: '',
  employeeEmail: '',
  employeeId: '',
  employeeSelection: '',
  passDate: '',
  purpose: '',
  timeReturned: '',
});

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

async function fetchPassSlipsFromApi(employeeEmail) {
  const response = await api.get('/pass-slips.php', {
    params: employeeEmail ? { employee_email: employeeEmail } : undefined,
  });

  return {
    employee: response.data?.employee ?? null,
    passSlips: Array.isArray(response.data?.passSlips) ? response.data.passSlips : [],
  };
}

function getPassSlipErrorMessage(error, fallbackMessage) {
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

function formatDisplayTime(value) {
  if (!value) {
    return 'Not set';
  }

  const [hoursValue, minutesValue] = String(value).split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const parsedTime = new Date(2000, 0, 1, hours, minutes, 0, 0);

  return new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsedTime);
}

function getTimeValueInMinutes(value) {
  if (!value) {
    return null;
  }

  const [hoursValue, minutesValue] = String(value).split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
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
    title:
      fallbackRecord.title ||
      userRecord?.role ||
      employeeRecord?.designation ||
      fallbackRecord.role ||
      '',
  };
}

function buildPassSlipFormSignatories(request, users, employees) {
  const approverUser =
    users.find((userRecord) => Number(userRecord.id) === Number(request.approved_by)) || null;
  const approverEmployee = approverUser
    ? findEmployeeByEmail(employees, approverUser.email)
    : null;
  const employeeRecord = findEmployeeByEmail(employees, request.employee_email);

  return {
    approver: buildSignatoryRecord(
      approverUser,
      approverEmployee,
      request.approved_by_name || '',
      {
        email: request.approved_by_email || '',
        role: request.approved_by_role || '',
        signature: request.approved_by_signature || '',
        title: request.approved_by_role || '',
      },
    ),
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
    employee: {
      name: employeeRecord?.full_name || request.employee_name || '',
      signature: request.employee_signature || employeeRecord?.e_signature || '',
    },
  };
}

function getStatusTone(passSlip) {
  const status = Number(passSlip.status);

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

function PassSlipStatusPill({ passSlip }) {
  return (
    <span className={`request-status-pill ${getStatusTone(passSlip)}`}>
      {passSlip.status_label || 'Pending'}
    </span>
  );
}

export default function PassSlipsPage({ forceSelfService = false, user }) {
  const isSelfServiceView = forceSelfService;
  const [employees, setEmployees] = useState([]);
  const [managedUsers, setManagedUsers] = useState([]);
  const [passSlips, setPassSlips] = useState([]);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [passSlipForm, setPassSlipForm] = useState(createDefaultPassSlipForm());
  const [editingPassSlip, setEditingPassSlip] = useState(null);
  const [selectedPassSlip, setSelectedPassSlip] = useState(null);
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
  const requestorEmail = isSelfServiceView ? user?.email?.trim() || '' : '';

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
    (employee) => employee.employeeSelection === passSlipForm.employeeSelection,
  );
  const isEditingPassSlip = editingPassSlip !== null;
  const filteredPassSlips = passSlips.filter((passSlip) => {
    const searchValue = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      [
        passSlip.request_code,
        passSlip.employee_name,
        passSlip.division,
        passSlip.designation,
        passSlip.pass_date,
        passSlip.departure_time,
        passSlip.time_returned,
        passSlip.destination,
        passSlip.purpose,
        passSlip.status_label,
      ]
        .join(' ')
        .toLowerCase()
        .includes(searchValue);

    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Pending' && Number(passSlip.status) === STATUS_PENDING) ||
      (statusFilter === 'Approved' && Number(passSlip.status) === STATUS_APPROVED) ||
      (statusFilter === 'Rejected' && Number(passSlip.status) === STATUS_REJECTED);

    return matchesSearch && matchesStatus;
  });

  const paginatedPassSlips = filteredPassSlips.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const totalPages = Math.ceil(filteredPassSlips.length / rowsPerPage);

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
  const isOwnPassSlip = (passSlip) => isRequestOwnedByUser(passSlip, user);
  const selfPassSlipApprovalMessage = getSelfApprovalErrorMessage('pass slip');
  const canLoadManagedUsers = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const isAdminApprovalView = !isSelfServiceView && normalizeComparableValue(user?.role) === 'admin';
  const showPageLevelCreateError = !isCreateModalOpen;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    const loadPassSlipData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [passSlipData, nextEmployees, nextUsers] = await Promise.all([
          isSelfServiceView && !requestorEmail
            ? Promise.resolve({ employee: null, passSlips: [] })
            : fetchPassSlipsFromApi(requestorEmail || null),
          isSelfServiceView ? Promise.resolve([]) : fetchEmployeesFromApi(),
          canLoadManagedUsers ? fetchUsersFromApi() : Promise.resolve([]),
        ]);

        if (!isMounted) {
          return;
        }

        setPassSlips(passSlipData.passSlips);
        setEmployeeProfile(passSlipData.employee);
        setEmployees(nextEmployees);
        setManagedUsers(nextUsers);
        if (isSelfServiceView && !requestorEmail) {
          setPageError('Your account does not have an email address yet.');
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getPassSlipErrorMessage(error, 'Unable to load pass slips right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPassSlipData();

    return () => {
      isMounted = false;
    };
  }, [canLoadManagedUsers, isSelfServiceView, requestorEmail]);

  // Real-time sync: auto-refetch when another tab/window modifies pass slip data.
  useDataSync(
    [DATA_CHANNELS.PASS_SLIPS],
    () => { void reloadPassSlips(); },
    { enabled: Boolean(user?.id) },
  );

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadPassSlips(); },
    { enabled: Boolean(user?.id) },
  );

  const reloadPassSlips = async () => {
    if (isSelfServiceView && !requestorEmail) {
      return;
    }

    setPageError('');

    try {
      const passSlipData = await fetchPassSlipsFromApi(requestorEmail || null);
      setPassSlips(passSlipData.passSlips);
      setEmployeeProfile(passSlipData.employee);
    } catch (error) {
      setPageError(getPassSlipErrorMessage(error, 'Unable to refresh pass slips.'));
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    if (name === 'employeeSelection') {
      const selectedOption = adminEmployeeOptions.find(
        (employeeOption) => employeeOption.employeeSelection === value,
      );

      setPassSlipForm((currentForm) => ({
        ...currentForm,
        employeeEmail: selectedOption?.employeeEmail || '',
        employeeId: selectedOption?.employeeId || '',
        employeeSelection: value,
      }));
      setCreateError('');
      setFeedbackMessage('');
      return;
    }

    setPassSlipForm((currentForm) => ({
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
      setEditingPassSlip(null);
      setPassSlipForm(createDefaultPassSlipForm());
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateError('');
    setEditingPassSlip(null);
    setPassSlipForm(createDefaultPassSlipForm());
  };

  const handleCreateSubmit = async (event) => {
    event.preventDefault();

    if (isSelfServiceView && !requestorEmail) {
      setCreateError('Your account does not have an email address yet.');
      return;
    }

    if (!isSelfServiceView && !passSlipForm.employeeId && !passSlipForm.employeeEmail) {
      setCreateError('Please select an employee before creating a pass slip.');
      return;
    }

    if (
      !passSlipForm.passDate ||
      !passSlipForm.departureTime ||
      !passSlipForm.timeReturned ||
      !passSlipForm.destination.trim()
    ) {
      setCreateError(
        'Please complete the employee, pass date, time schedule, and destination.',
      );
      return;
    }

    const departureTimeValue = getTimeValueInMinutes(passSlipForm.departureTime);
    const returnedTimeValue = getTimeValueInMinutes(passSlipForm.timeReturned);

    if (
      departureTimeValue === null ||
      returnedTimeValue === null ||
      returnedTimeValue <= departureTimeValue
    ) {
      setCreateError('Time returned must be later than departure time.');
      return;
    }

    const confirmation = await confirmRequestSubmission({
      isEditing: isEditingPassSlip,
      requestLabel: 'pass slip',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsCreateSaving(true);
    setCreateError('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = isEditingPassSlip
        ? await api.put(`/pass-slips.php?id=${editingPassSlip.ps_id}`, {
            departure_time: passSlipForm.departureTime,
            destination: passSlipForm.destination.trim(),
            employee_email: isSelfServiceView
              ? requestorEmail
              : passSlipForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && passSlipForm.employeeId
              ? Number(passSlipForm.employeeId)
              : undefined,
            mode: 'edit',
            pass_date: passSlipForm.passDate,
            purpose: passSlipForm.purpose.trim(),
            time_returned: passSlipForm.timeReturned,
          })
        : await api.post('/pass-slips.php', {
            departure_time: passSlipForm.departureTime,
            destination: passSlipForm.destination.trim(),
            employee_email: isSelfServiceView
              ? requestorEmail
              : passSlipForm.employeeEmail || undefined,
            employee_id: !isSelfServiceView && passSlipForm.employeeId
              ? Number(passSlipForm.employeeId)
              : undefined,
            pass_date: passSlipForm.passDate,
            purpose: passSlipForm.purpose.trim(),
            time_returned: passSlipForm.timeReturned,
          });
      const savedPassSlip = response.data?.passSlip ?? null;

      if (savedPassSlip) {
        setPassSlips((currentPassSlips) =>
          isEditingPassSlip
            ? currentPassSlips.map((passSlip) =>
                passSlip.ps_id === savedPassSlip.ps_id ? savedPassSlip : passSlip,
              )
            : [savedPassSlip, ...currentPassSlips],
        );
      } else {
        await reloadPassSlips();
      }

      const successMessage = isEditingPassSlip
        ? savedPassSlip
          ? `Pass slip ${savedPassSlip.request_code} updated successfully.`
          : 'Pass slip updated successfully.'
        : savedPassSlip
          ? `Pass slip ${savedPassSlip.request_code} created for ${savedPassSlip.employee_name}.`
          : 'Pass slip created successfully.';

      closeCreateModal();
      setFeedbackMessage(successMessage);
      await showRequestSuccessToast(successMessage);
    } catch (error) {
      setCreateError(
        getPassSlipErrorMessage(error, 'Unable to create the pass slip right now.'),
      );
    } finally {
      setIsCreateSaving(false);
    }
  };

  const openReviewModal = (passSlip) => {
    setSelectedPassSlip(passSlip);
    setReviewError('');
    setFeedbackMessage('');
    setPageError('');
  };

  const closeReviewModal = () => {
    setSelectedPassSlip(null);
    setReviewError('');
  };

  const submitPassSlipDecision = async (
    targetPassSlip,
    nextStatus,
    setErrorMessage = setReviewError,
  ) => {
    if (!targetPassSlip) {
      return;
    }

    if (
      (nextStatus === STATUS_APPROVED || nextStatus === STATUS_REJECTED) &&
      isOwnPassSlip(targetPassSlip)
    ) {
      setErrorMessage(selfPassSlipApprovalMessage);
      return false;
    }

    setIsReviewSaving(true);
    setErrorMessage('');
    setPageError('');
    setFeedbackMessage('');

    try {
      const response = await api.put(`/pass-slips.php?id=${targetPassSlip.ps_id}`, {
        admin_user_id: user?.id,
        status: nextStatus,
      });
      const updatedPassSlip = response.data?.passSlip ?? null;

      if (updatedPassSlip) {
        setPassSlips((currentPassSlips) =>
          currentPassSlips.map((passSlip) =>
            passSlip.ps_id === updatedPassSlip.ps_id ? updatedPassSlip : passSlip,
          ),
        );
      } else {
        await reloadPassSlips();
      }

      setFeedbackMessage(
        `Pass slip ${targetPassSlip.request_code} marked as ${getActionLabel(nextStatus)}.`,
      );

      if (selectedPassSlip?.ps_id === targetPassSlip.ps_id) {
        closeReviewModal();
      }

      return true;
    } catch (error) {
      setErrorMessage(
        getPassSlipErrorMessage(error, 'Unable to update the pass slip right now.'),
      );
      return false;
    } finally {
      setIsReviewSaving(false);
    }
  };

  const handleReviewAction = async (nextStatus) => {
    if (!selectedPassSlip) {
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      selectedPassSlip.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitPassSlipDecision(selectedPassSlip, nextStatus, setReviewError);
  };

  const handleQuickAction = async (passSlip, nextStatus) => {
    if (!passSlip || Number(passSlip.status) !== STATUS_PENDING) {
      return;
    }

    const confirmation = await confirmRequestAction(
      nextStatus,
      getActionVerb(nextStatus),
      passSlip.request_code,
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    await submitPassSlipDecision(passSlip, nextStatus, setPageError);
  };

  const handleViewPassSlipForm = async (passSlip) => {
    if (!passSlip) {
      return;
    }

    let signatories = buildPassSlipFormSignatories(passSlip, [], []);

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

      signatories = buildPassSlipFormSignatories(passSlip, formUsers, formEmployees);
    } catch {
      // Fall back to request data when related signatory records cannot be loaded.
    }
    openPassSlipFormWindow(passSlip, signatories);
  };

  const renderStatusPill = (passSlip) => <PassSlipStatusPill passSlip={passSlip} />;

  if (isSelfServiceView) {
    return (
      <section className="request-page">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-kicker">Pass Slip Request</p>
            <h2>File pass slip</h2>
          </div>
        </div>

        <div className="request-employee-grid">
          <HistoryTable
            formatDisplayDate={formatDisplayDate}
            formatDisplayTime={formatDisplayTime}
            headerAction={
              <button
                className="user-management-add request-history-add-button"
                disabled={isCreateSaving || !employeeContext.email}
                onClick={openCreateModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>File Pass Slip</span>
              </button>
            }
            isLoading={isLoading}
            items={passSlips}
            kind="passSlip"
            onCancel={(passSlip) => handleQuickAction(passSlip, STATUS_CANCELLED)}
            onReview={openReviewModal}
            onViewForm={handleViewPassSlipForm}
            pendingStatus={STATUS_PENDING}
            renderStatusPill={renderStatusPill}
            totalCount={passSlips.length}
          />
        </div>

        <Modal
          createKicker="Pass Slip"
          createError={createError}
          createSubmitLabel="Submit Pass Slip"
          createTitle="Request Pass Slip"
          formValues={passSlipForm}
          formatDisplayDate={formatDisplayDate}
          formatDisplayTime={formatDisplayTime}
          isOpen={isCreateModalOpen}
          isSaving={isCreateSaving}
          kind="passSlip"
          onChange={handleFormChange}
          onClose={closeCreateModal}
          onSubmit={handleCreateSubmit}
          showEmployeeSelection={false}
          variant="create"
        />

        <Modal
          errorMessage={reviewError}
          formatDisplayDate={formatDisplayDate}
          formatDisplayTime={formatDisplayTime}
          isSaving={isReviewSaving}
          kind="passSlip"
          onCancel={(passSlip) => handleQuickAction(passSlip, STATUS_CANCELLED)}
          onClose={closeReviewModal}
          onViewForm={handleViewPassSlipForm}
          selectedItem={selectedPassSlip}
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
        formatDisplayDate={formatDisplayDate}
        formatDisplayTime={formatDisplayTime}
        getDecisionDisabledReason={() => selfPassSlipApprovalMessage}
        isLoading={isLoading}
        isDecisionDisabled={isOwnPassSlip}
        items={paginatedPassSlips}
        kind="passSlip"
        onApprove={(passSlip) => handleQuickAction(passSlip, STATUS_APPROVED)}
        onCancel={(passSlip) => handleQuickAction(passSlip, STATUS_CANCELLED)}
        onReview={openReviewModal}
        onReject={(passSlip) => handleQuickAction(passSlip, STATUS_REJECTED)}
        onViewForm={handleViewPassSlipForm}
        pendingStatus={STATUS_PENDING}
        renderStatusPill={renderStatusPill}
        searchTerm={searchTerm}
        totalCount={filteredPassSlips.length}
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
              htmlFor="pass-slip-status-filter"
            >
              <select
                id="pass-slip-status-filter"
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
                <span>File Pass Slip</span>
              </button>
            ) : null}
          </div>
        }
      />

      {totalPages > 1 && (
        <div className="payroll-pagination request-pagination request-pagination-compact">
          <div className="payroll-pagination-info">
            Showing {(currentPage - 1) * rowsPerPage + 1} to{' '}
            {Math.min(currentPage * rowsPerPage, filteredPassSlips.length)} of{' '}
            {filteredPassSlips.length} records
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
        createKicker="Pass Slip"
        createError={createError}
        createSubmitLabel={isEditingPassSlip ? 'Save Changes' : 'Submit Pass Slip'}
        createTitle={isEditingPassSlip ? 'Edit Pass Slip' : 'Create Pass Slip'}
        employeeOptions={adminEmployeeOptions}
        formValues={passSlipForm}
        formatDisplayDate={formatDisplayDate}
        formatDisplayTime={formatDisplayTime}
        isOpen={isCreateModalOpen}
        isSaving={isCreateSaving}
        kind="passSlip"
        onChange={handleFormChange}
        onClose={closeCreateModal}
        onSubmit={handleCreateSubmit}
        selectedEmployee={selectedEmployee}
        variant="create"
      />

      <Modal
        errorMessage={reviewError}
        formatDisplayDate={formatDisplayDate}
        formatDisplayTime={formatDisplayTime}
        isSaving={isReviewSaving}
        kind="passSlip"
        decisionDisabled={isOwnPassSlip(selectedPassSlip)}
        decisionDisabledMessage={
          isOwnPassSlip(selectedPassSlip) ? selfPassSlipApprovalMessage : ''
        }
        onApprove={handleReviewAction}
        onClose={closeReviewModal}
        onReject={handleReviewAction}
        onViewForm={handleViewPassSlipForm}
        selectedItem={selectedPassSlip}
        statusApproved={STATUS_APPROVED}
        statusRejected={STATUS_REJECTED}
        variant="review"
      />
    </section>
  );
}
