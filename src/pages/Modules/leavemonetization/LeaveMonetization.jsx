import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Eye,
  HandCoins,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';

const STATUS_FILTERS = ['All', 'Pending', 'Approved', 'Released', 'Rejected'];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

function getTodayIsoDate() {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 10);
}

function buildDefaultForm() {
  return {
    employee_id: '',
    leave_balance_id: '',
    remarks: '',
    request_date: getTodayIsoDate(),
    requested_days: '',
  };
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatCredits(value) {
  return Number(value || 0).toFixed(2);
}

function formatDate(value) {
  if (!value) {
    return '-';
  }

  const parsedValue = new Date(`${value}T12:00:00`);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedValue);
}

function formatDateTime(value) {
  if (!value) {
    return '-';
  }

  const normalizedValue = String(value).includes('T')
    ? value
    : String(value).replace(' ', 'T');
  const parsedValue = new Date(normalizedValue);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedValue);
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function getStatusClassName(status) {
  if (status === 'Approved' || status === 'Released') {
    return 'loan-status-pill tone-active';
  }

  if (status === 'Pending') {
    return 'loan-status-pill tone-completed';
  }

  return 'loan-status-pill tone-cancelled';
}

function getEmployeeBalances(employee) {
  return Array.isArray(employee?.balances) ? employee.balances : [];
}

function getMonetizableBalances(employee) {
  return getEmployeeBalances(employee).filter(
    (balance) =>
      Number(balance.available_this_year || 0) > 0 &&
      Number(balance.daily_rate || 0) > 0,
  );
}

function applyCollectionResponse(response, setters) {
  if (Array.isArray(response.data?.requests)) {
    setters.setRequests(response.data.requests);
  }

  if (Array.isArray(response.data?.employees)) {
    setters.setEmployees(response.data.employees);
  }

  if (response.data?.summary) {
    setters.setSummary(response.data.summary);
  }
}

function createFormFromRequest(request) {
  return {
    employee_id: String(request.employee_id ?? ''),
    leave_balance_id: String(request.leave_balance_id ?? ''),
    remarks: request.remarks ?? '',
    request_date: request.request_date ?? getTodayIsoDate(),
    requested_days: String(request.requested_days ?? ''),
  };
}

function MonetizationDetailsModal({ request, onClose }) {
  if (!request) {
    return null;
  }

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal loan-detail-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-card-label">Leave Monetization</p>
            <h3>{request.request_code}</h3>
          </div>

          <button className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="loan-detail-grid">
          <article className="loan-detail-card">
            <span>Employee</span>
            <strong>{request.employee_name}</strong>
            <small>{request.employee_code || 'No employee code'}</small>
          </article>

          <article className="loan-detail-card">
            <span>Status</span>
            <strong>
              <span className={getStatusClassName(request.status)}>
                {request.status}
              </span>
            </strong>
            <small>Requested: {formatDate(request.request_date)}</small>
          </article>

          <article className="loan-detail-card">
            <span>Leave Type</span>
            <strong>{request.leave_type}</strong>
            <small>{formatCredits(request.requested_days)} day(s)</small>
          </article>

          <article className="loan-detail-card">
            <span>Cash Value</span>
            <strong>{formatCurrency(request.gross_amount)}</strong>
            <small>Daily rate: {formatCurrency(request.daily_rate)}</small>
          </article>

          <article className="loan-detail-card">
            <span>Leave Balance</span>
            <strong>
              {formatCredits(
                request.remaining_after ??
                  Number(request.remaining_before || 0) -
                    Number(request.requested_days || 0),
              )}{' '}
              day(s)
            </strong>
            <small>Before: {formatCredits(request.remaining_before)} day(s)</small>
          </article>

          <article className="loan-detail-card">
            <span>Release</span>
            <strong>{request.payout_date ? formatDate(request.payout_date) : '-'}</strong>
            <small>{request.payroll_reference || 'No payroll reference'}</small>
          </article>

          <article className="loan-detail-card">
            <span>Reviewed By</span>
            <strong>
              {request.approved_by_name || request.rejected_by_name || '-'}
            </strong>
            <small>
              {request.approved_at
                ? formatDateTime(request.approved_at)
                : request.rejected_at
                  ? formatDateTime(request.rejected_at)
                  : '-'}
            </small>
          </article>

          <article className="loan-detail-card">
            <span>Released By</span>
            <strong>{request.released_by_name || '-'}</strong>
            <small>{formatDateTime(request.released_at)}</small>
          </article>
        </div>

        <div className="loan-detail-remarks">
          <span>Remarks</span>
          <p>{request.remarks || 'No remarks provided.'}</p>
        </div>

        <div className="loan-detail-remarks">
          <span>Decision Note</span>
          <p>{request.decision_note || 'No decision note provided.'}</p>
        </div>

        <div className="user-modal-actions">
          <button className="user-modal-secondary" onClick={onClose} type="button">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function MonetizationFormModal({
  editingRequest,
  employees,
  formData,
  formError,
  isSaving,
  onBalanceChange,
  onChange,
  onClose,
  onEmployeeChange,
  onSubmit,
}) {
  const selectedEmployee = employees.find(
    (employee) => String(employee.id) === String(formData.employee_id),
  );
  const balances = getMonetizableBalances(selectedEmployee);
  const selectedBalance = balances.find(
    (balance) => String(balance.balance_id) === String(formData.leave_balance_id),
  );
  const editingSameBalance =
    editingRequest &&
    String(editingRequest.leave_balance_id) === String(formData.leave_balance_id);
  const maxDays = selectedBalance
    ? Number(selectedBalance.available_this_year || 0) +
      (editingSameBalance ? Number(editingRequest.requested_days || 0) : 0)
    : 0;
  const requestedDays = Number(formData.requested_days || 0);
  const estimatedAmount = selectedBalance
    ? Number(selectedBalance.daily_rate || 0) * requestedDays
    : 0;

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal loan-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-card-label">Leave Monetization</p>
            <h3>{editingRequest ? 'Edit request' : 'New request'}</h3>
          </div>

          <button className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <form className="user-modal-form loan-modal-form" onSubmit={onSubmit}>
          <label className="user-modal-field loan-modal-field-wide" htmlFor="lm-employee">
            <span>Employee</span>
            <select
              disabled={isSaving}
              id="lm-employee"
              name="employee_id"
              onChange={(event) => onEmployeeChange(event.target.value)}
              required
              value={formData.employee_id}
            >
              <option value="">
                {employees.length === 0
                  ? 'No active employees available'
                  : 'Select employee'}
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.full_name}
                </option>
              ))}
            </select>
          </label>

          <label className="user-modal-field" htmlFor="lm-leave-balance">
            <span>Leave Balance</span>
            <select
              disabled={!selectedEmployee || isSaving}
              id="lm-leave-balance"
              name="leave_balance_id"
              onChange={(event) => onBalanceChange(event.target.value)}
              required
              value={formData.leave_balance_id}
            >
              <option value="">
                {!selectedEmployee
                  ? 'Select employee first'
                  : balances.length === 0
                    ? 'No monetizable balance'
                    : 'Select leave balance'}
              </option>
              {balances.map((balance) => (
                <option key={balance.balance_id} value={balance.balance_id}>
                  {balance.leave_type} - {formatCredits(balance.available_this_year)} day(s)
                </option>
              ))}
            </select>
          </label>

          <label className="user-modal-field" htmlFor="lm-request-date">
            <span>Request Date</span>
            <input
              disabled={isSaving}
              id="lm-request-date"
              name="request_date"
              onChange={onChange}
              required
              type="date"
              value={formData.request_date}
            />
          </label>

          <label className="user-modal-field" htmlFor="lm-requested-days">
            <span>Days to Monetize</span>
            <input
              disabled={!selectedBalance || isSaving}
              id="lm-requested-days"
              max={maxDays || undefined}
              min="0.01"
              name="requested_days"
              onChange={onChange}
              placeholder="Enter days"
              required
              step="0.01"
              type="number"
              value={formData.requested_days}
            />
          </label>

          <label className="user-modal-field" htmlFor="lm-daily-rate">
            <span>Daily Rate</span>
            <input
              id="lm-daily-rate"
              readOnly
              type="text"
              value={selectedBalance ? formatCurrency(selectedBalance.daily_rate) : '-'}
            />
          </label>

          <label className="user-modal-field" htmlFor="lm-estimated-amount">
            <span>Estimated Amount</span>
            <input
              id="lm-estimated-amount"
              readOnly
              type="text"
              value={formatCurrency(estimatedAmount)}
            />
          </label>

          <label className="user-modal-field" htmlFor="lm-remaining">
            <span>Available Days</span>
            <input
              id="lm-remaining"
              readOnly
              type="text"
              value={selectedBalance ? `${formatCredits(maxDays)} day(s)` : '-'}
            />
          </label>

          <label className="user-modal-field loan-modal-field-wide" htmlFor="lm-remarks">
            <span>Remarks</span>
            <textarea
              disabled={isSaving}
              id="lm-remarks"
              name="remarks"
              onChange={onChange}
              placeholder="Add remarks"
              rows={4}
              value={formData.remarks}
            />
          </label>

          <div className="loan-computation-card loan-modal-field-wide">
            <p className="dashboard-card-label">Computation</p>
            <strong>{formatCurrency(estimatedAmount)}</strong>
            <p>
              {selectedBalance
                ? `${formatCredits(requestedDays)} day(s) x ${formatCurrency(
                    selectedBalance.daily_rate,
                  )}`
                : 'Select a balance to preview the amount.'}
            </p>
          </div>

          {formError ? (
            <p className="auth-error employee-modal-error">{formError}</p>
          ) : null}

          <div className="user-modal-actions employee-modal-actions">
            <button
              className="user-modal-secondary"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="user-management-add"
              disabled={isSaving || !selectedBalance}
              type="submit"
            >
              {isSaving
                ? 'Saving...'
                : editingRequest
                  ? 'Save Changes'
                  : 'Create Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LeaveMonetization({ user }) {
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [viewingRequest, setViewingRequest] = useState(null);
  const [formData, setFormData] = useState(buildDefaultForm);

  const role = user?.role || '';
  const canCreate = ['Admin', 'HR Head'].includes(role);
  const canApprove = ['Admin', 'Regional Director'].includes(role);
  const canRelease = ['Admin', 'HR Head'].includes(role);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setPageError('');

    try {
      const response = await api.get('/leave-monetization.php');
      applyCollectionResponse(response, {
        setEmployees,
        setRequests,
        setSummary,
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(
          error,
          'Unable to load leave monetization records right now.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const archivedCount = useMemo(
    () => requests.filter((request) => Number(request.is_archived || 0) === 1).length,
    [requests],
  );

  const requestsForCurrentView = useMemo(
    () =>
      requests.filter(
        (request) => Number(request.is_archived || 0) === (showArchived ? 1 : 0),
      ),
    [requests, showArchived],
  );

  const filteredRequests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return requestsForCurrentView.filter((request) => {
      if (statusFilter !== 'All' && request.status !== statusFilter) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [
        request.request_code,
        request.employee_name,
        request.employee_code,
        request.leave_type,
        request.status,
        request.payroll_reference,
        request.division,
        request.designation,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [requestsForCurrentView, searchTerm, statusFilter]);

  const resetForm = () => {
    setEditingRequest(null);
    setFormData(buildDefaultForm());
    setFormError('');
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (request) => {
    setEditingRequest(request);
    setFormData(createFormFromRequest(request));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
    setFormError('');
  };

  const handleEmployeeChange = (employeeId) => {
    const selectedEmployee = employees.find(
      (employee) => String(employee.id) === String(employeeId),
    );
    const firstBalance = getMonetizableBalances(selectedEmployee)[0];

    setFormData((currentData) => ({
      ...currentData,
      employee_id: employeeId,
      leave_balance_id: firstBalance ? String(firstBalance.balance_id) : '',
      requested_days: '',
    }));
    setFormError('');
  };

  const handleBalanceChange = (balanceId) => {
    setFormData((currentData) => ({
      ...currentData,
      leave_balance_id: balanceId,
      requested_days: '',
    }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError('');
    setPageError('');

    const payload = {
      employee_id: Number(formData.employee_id),
      leave_balance_id: Number(formData.leave_balance_id),
      remarks: formData.remarks,
      request_date: formData.request_date,
      requested_days: Number(formData.requested_days),
    };

    try {
      const response = editingRequest
        ? await api.put(`/leave-monetization.php?id=${editingRequest.id}`, {
            ...payload,
            mode: 'edit',
          })
        : await api.post('/leave-monetization.php', payload);

      applyCollectionResponse(response, {
        setEmployees,
        setRequests,
        setSummary,
      });
      closeModal();

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: response.data?.message || 'Leave monetization saved.',
        width: '20rem',
      });
    } catch (error) {
      setFormError(
        getRequestErrorMessage(
          error,
          'Unable to save the leave monetization request right now.',
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const runAction = async (
    request,
    payload,
    successMessage,
    errorMessage = 'Unable to update the leave monetization request right now.',
  ) => {
    setProcessingId(request.id);
    setPageError('');

    try {
      const response = await api.put(
        `/leave-monetization.php?id=${request.id}`,
        payload,
      );

      applyCollectionResponse(response, {
        setEmployees,
        setRequests,
        setSummary,
      });

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: response.data?.message || successMessage,
        width: '20rem',
      });
    } catch (error) {
      setPageError(getRequestErrorMessage(error, errorMessage));
    } finally {
      setProcessingId(null);
    }
  };

  const handleApprove = async (request) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#207245',
      confirmButtonText: 'Approve',
      icon: 'question',
      input: 'textarea',
      inputLabel: 'Decision note',
      inputPlaceholder: 'Optional note',
      showCancelButton: true,
      title: `Approve ${request.request_code}?`,
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    await runAction(
      request,
      {
        action: 'approve',
        decision_note: confirmation.value || '',
      },
      'Leave monetization request approved.',
    );
  };

  const handleReject = async (request) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#b4233d',
      confirmButtonText: 'Reject',
      icon: 'warning',
      input: 'textarea',
      inputLabel: 'Decision note',
      inputPlaceholder: 'Add reason for rejection',
      showCancelButton: true,
      title: `Reject ${request.request_code}?`,
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    await runAction(
      request,
      {
        action: 'reject',
        decision_note: confirmation.value || '',
      },
      'Leave monetization request rejected.',
    );
  };

  const handleRelease = async (request) => {
    const today = getTodayIsoDate();
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#214f9b',
      confirmButtonText: 'Mark Released',
      focusConfirm: false,
      html: `
        <label style="display:grid; gap:6px; text-align:left;">
          <span style="font-weight:700;">Payout date</span>
          <input id="lm-release-date" class="swal2-input" type="date" value="${today}" style="margin:0; width:100%;">
        </label>
        <label style="display:grid; gap:6px; margin-top:12px; text-align:left;">
          <span style="font-weight:700;">Payroll reference</span>
          <input id="lm-release-reference" class="swal2-input" placeholder="Optional reference" style="margin:0; width:100%;">
        </label>
      `,
      icon: 'info',
      preConfirm: () => {
        const payoutDate = document.getElementById('lm-release-date')?.value || '';
        const payrollReference =
          document.getElementById('lm-release-reference')?.value || '';

        if (!payoutDate) {
          Swal.showValidationMessage('Payout date is required.');
          return false;
        }

        return {
          payout_date: payoutDate,
          payroll_reference: payrollReference,
        };
      },
      showCancelButton: true,
      title: `Release ${request.request_code}?`,
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    await runAction(
      request,
      {
        action: 'release',
        payout_date: confirmation.value.payout_date,
        payroll_reference: confirmation.value.payroll_reference,
      },
      'Leave monetization payment released.',
    );
  };

  const handleArchive = async (request) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive ${request.request_code} for ${request.employee_name}?`,
      title: 'Archive request',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    await runAction(
      request,
      { isArchived: true },
      'Leave monetization request archived.',
    );
  };

  const handleRestore = async (request) => {
    await runAction(
      request,
      { isArchived: false },
      'Leave monetization request restored.',
    );
  };

  return (
    <section className="loan-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Leave Monetization</p>
          <h2>Leave monetization</h2>
        </div>
      </div>

      <div className="payroll-summary-grid">
        <article className="dashboard-card payroll-summary-card dashboard-card-primary">
          <p className="dashboard-card-label">Pending</p>
          <h2>{Number(summary.pending_count || 0)}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Approved</p>
          <h2>{Number(summary.approved_count || 0)}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">For Release</p>
          <h2>{formatCurrency(summary.total_payable_amount)}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Released</p>
          <h2>{formatCurrency(summary.released_amount)}</h2>
        </article>
      </div>

      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>{showArchived ? 'Archived requests' : 'Monetization requests'}</h3>
        </div>

        <div className="loan-toolbar">
          <label className="user-management-search loan-search">
            <Search size={16} strokeWidth={2.2} />
            <input
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by employee, request code, leave type, or status"
              type="search"
              value={searchTerm}
            />
          </label>

          <label className="payroll-filter-field loan-filter-field" htmlFor="lm-status-filter">
            <span>Status</span>
            <select
              id="lm-status-filter"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              {STATUS_FILTERS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <div className="user-management-toolbar-actions">
            <button
              className={`user-action-button user-archive-toggle${showArchived ? ' is-active' : ''}`}
              onClick={() => setShowArchived((currentValue) => !currentValue)}
              type="button"
            >
              <Archive size={16} strokeWidth={2.2} />
              <span>
                {showArchived ? 'Active Requests' : `Archived (${archivedCount})`}
              </span>
            </button>

            {canCreate && !showArchived ? (
              <button
                className="user-management-add"
                disabled={Number(summary.eligible_employee_count || 0) === 0}
                onClick={openAddModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>New Request</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {pageError ? (
        <p className="auth-error user-management-message">{pageError}</p>
      ) : null}

      <section className="payroll-table-card">
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Employee Name</th>
                <th>Division</th>
                <th>Leave Type</th>
                <th>Days</th>
                <th>Daily Rate</th>
                <th>Amount</th>
                <th>Request Date</th>
                <th>Payout Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={11}>
                    Loading leave monetization records...
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={11}>
                    {searchTerm || statusFilter !== 'All'
                      ? `No ${showArchived ? 'archived requests' : 'requests'} matched the current filters.`
                      : showArchived
                        ? 'No archived leave monetization requests yet.'
                        : 'No leave monetization requests yet.'}
                  </td>
                </tr>
              ) : (
                filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.request_code}</td>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{request.employee_name}</strong>
                        <small>{request.employee_code || 'No employee code'}</small>
                      </div>
                    </td>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{request.division || '-'}</strong>
                        <small>{request.designation || '-'}</small>
                      </div>
                    </td>
                    <td>{request.leave_type}</td>
                    <td className="payroll-number-cell">
                      {formatCredits(request.requested_days)}
                    </td>
                    <td className="payroll-number-cell">
                      {formatCurrency(request.daily_rate)}
                    </td>
                    <td className="payroll-number-cell">
                      {formatCurrency(request.gross_amount)}
                    </td>
                    <td>{formatDate(request.request_date)}</td>
                    <td>{formatDate(request.payout_date)}</td>
                    <td>
                      <span className={getStatusClassName(request.status)}>
                        {request.status}
                      </span>
                    </td>
                    <td>
                      <div className="user-management-actions">
                        {showArchived ? (
                          <>
                            <button
                              className="user-action-button"
                              onClick={() => setViewingRequest(request)}
                              type="button"
                            >
                              <Eye size={15} strokeWidth={2.2} />
                              <span>View</span>
                            </button>

                            {canCreate ? (
                              <button
                                className="user-action-button user-action-restore"
                                disabled={processingId === request.id}
                                onClick={() => handleRestore(request)}
                                type="button"
                              >
                                <ArchiveRestore size={15} strokeWidth={2.2} />
                                <span>
                                  {processingId === request.id ? 'Restoring...' : 'Restore'}
                                </span>
                              </button>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <button
                              className="user-action-button"
                              onClick={() => setViewingRequest(request)}
                              type="button"
                            >
                              <Eye size={15} strokeWidth={2.2} />
                              <span>View</span>
                            </button>

                            {canCreate && request.status === 'Pending' ? (
                              <button
                                className="user-action-button"
                                disabled={processingId === request.id}
                                onClick={() => openEditModal(request)}
                                type="button"
                              >
                                <Pencil size={15} strokeWidth={2.2} />
                                <span>Edit</span>
                              </button>
                            ) : null}

                            {canApprove && request.status === 'Pending' ? (
                              <>
                                <button
                                  className="user-action-button"
                                  disabled={processingId === request.id}
                                  onClick={() => handleApprove(request)}
                                  type="button"
                                >
                                  <Check size={15} strokeWidth={2.2} />
                                  <span>Approve</span>
                                </button>

                                <button
                                  className="user-action-button settings-action-archive"
                                  disabled={processingId === request.id}
                                  onClick={() => handleReject(request)}
                                  type="button"
                                >
                                  <X size={15} strokeWidth={2.2} />
                                  <span>Reject</span>
                                </button>
                              </>
                            ) : null}

                            {canRelease && request.status === 'Approved' ? (
                              <button
                                className="user-action-button"
                                disabled={processingId === request.id}
                                onClick={() => handleRelease(request)}
                                type="button"
                              >
                                <HandCoins size={15} strokeWidth={2.2} />
                                <span>Release</span>
                              </button>
                            ) : null}

                            {canCreate ? (
                              <button
                                className="user-action-button settings-action-archive"
                                disabled={processingId === request.id}
                                onClick={() => handleArchive(request)}
                                type="button"
                              >
                                <Archive size={15} strokeWidth={2.2} />
                                <span>
                                  {processingId === request.id ? 'Archiving...' : 'Archive'}
                                </span>
                              </button>
                            ) : null}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen ? (
        <MonetizationFormModal
          editingRequest={editingRequest}
          employees={employees}
          formData={formData}
          formError={formError}
          isSaving={isSaving}
          onBalanceChange={handleBalanceChange}
          onChange={handleChange}
          onClose={closeModal}
          onEmployeeChange={handleEmployeeChange}
          onSubmit={handleSubmit}
        />
      ) : null}

      <MonetizationDetailsModal
        onClose={() => setViewingRequest(null)}
        request={viewingRequest}
      />
    </section>
  );
}
