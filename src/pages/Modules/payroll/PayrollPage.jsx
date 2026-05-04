import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';

const EMPLOYMENT_TYPES = ['Regular', 'JO', 'Contractual'];
const STATUS_OPTIONS = ['All', 'Draft', 'Approved', 'Released'];

const PHIC_DEDUCTIONS = [
  ['phic_premium', 'Premium'],
];

const GSIS_DEDUCTIONS = [
  ['gsis', 'Premium'],
  ['lr', 'L&R'],
  ['emergency_loan', 'Emergency Loan'],
  ['policy_loan', 'Policy Loan'],
  ['gfal', 'GFAL'],
  ['gsis_mpl', 'MPL'],
  ['gsis_mpl_lite', 'MPL LITE'],
  ['cpl', 'CPL'],
];

const HDMF_DEDUCTIONS = [
  ['hdmf', 'PREMIUM'],
  ['hdmf_mpl', 'MPL'],
  ['hdmf_calamity_loan', 'CALAMITY LOAN'],
  ['housing_loan', 'HOUSING LOAN'],
  ['mp2', 'MP2'],
];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatDateTime(value) {
  if (!value) {
    return 'Not available';
  }

  const parsedValue = new Date(value);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedValue);
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getDefaultPeriod() {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    end: formatDateInput(lastDay),
    start: formatDateInput(firstDay),
  };
}

function normalizeEmploymentStatus(value) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (['regular', 'permanent'].includes(normalizedValue)) {
    return 'Regular';
  }

  if (['jo', 'job order', 'contract of service'].includes(normalizedValue)) {
    return 'JO';
  }

  if (normalizedValue === 'contractual') {
    return 'Contractual';
  }

  return String(value ?? '').trim();
}

function getPayrollCode(record) {
  if (record?.payroll_code) {
    return record.payroll_code;
  }

  const year = Number(record?.period?.year) || new Date().getFullYear();
  const id = Number(record?.payroll_id) || 0;

  return `PR-${year}-${String(id).padStart(4, '0')}`;
}

function getRecordStatus(record) {
  return record?.status || 'Draft';
}

function getStatusClass(status) {
  const normalizedStatus = String(status ?? '').toLowerCase();

  if (['approved', 'released'].includes(normalizedStatus)) {
    return 'is-approved';
  }

  if (normalizedStatus === 'rejected') {
    return 'is-rejected';
  }

  return 'is-pending';
}

function renderDeductionBreakdown(row, deductionRows) {
  return (
    <div className="payroll-deduction-stack">
      {deductionRows.map(([key, label]) => (
        <span key={key}>
          <small>{label}</small>
          <strong>{formatCurrency(row?.deductions?.[key])}</strong>
        </span>
      ))}
    </div>
  );
}

function PayrollDetailModal({ detail, isLoading, onApprove, onClose, onRelease, activeActionId }) {
  if (!detail) {
    return null;
  }

  const status = getRecordStatus(detail);
  const isDraft = status === 'Draft';
  const isApproved = status === 'Approved';
  const payrollCode = getPayrollCode(detail);

  return (
    <div className="user-modal-backdrop payroll-modal-backdrop">
      <div className="user-modal payroll-detail-modal">
        <div className="user-modal-header payroll-modal-header">
          <div>
            <p className="dashboard-card-label">Payroll Record</p>
            <h3>{payrollCode}</h3>
          </div>

          <button aria-label="Close payroll details" className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="payroll-detail-meta">
          <article>
            <span>Division</span>
            <strong>{detail.filters?.division_name || 'All Divisions'}</strong>
          </article>
          <article>
            <span>Date Created</span>
            <strong>{formatDateTime(detail.generated_at)}</strong>
          </article>
          <article>
            <span>Status</span>
            <strong className={`payroll-status-pill ${getStatusClass(status)}`}>{status}</strong>
          </article>
          <article>
            <span>Employees</span>
            <strong>{Number(detail.row_count) || 0}</strong>
          </article>
        </div>

        {detail.rejection_reason ? (
          <div className="payroll-rejection-note">
            <span>Rejection reason</span>
            <strong>{detail.rejection_reason}</strong>
          </div>
        ) : null}

        <div className="payroll-table-scroll payroll-detail-scroll">
          <table className="payroll-table payroll-detail-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Days Worked</th>
                <th>Rate</th>
                <th>PHIC</th>
                <th>GSIS</th>
                <th>HDMF</th>
                <th>Tax</th>
                <th>Gross Pay</th>
                <th>Total Deductions</th>
                <th>Net Pay</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(detail.rows) && detail.rows.length > 0 ? (
                detail.rows.map((row) => (
                  <tr key={`${payrollCode}-${row.meta?.employee_id || row.sequence}`}>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{row.employee_name}</strong>
                      </div>
                    </td>
                    <td>{row.meta?.employee_id || 'No ID'}</td>
                    <td className="payroll-number-cell">{row.work_days ?? row.meta?.work_days ?? 0}</td>
                    <td className="payroll-number-cell">{formatCurrency(row.daily_rate ?? row.compensation?.daily_rate)}</td>
                    <td>{renderDeductionBreakdown(row, PHIC_DEDUCTIONS)}</td>
                    <td>{renderDeductionBreakdown(row, GSIS_DEDUCTIONS)}</td>
                    <td>{renderDeductionBreakdown(row, HDMF_DEDUCTIONS)}</td>
                    <td className="payroll-number-cell">{formatCurrency(row.wtax ?? row.deductions?.wtax)}</td>
                    <td className="payroll-number-cell">{formatCurrency(row.compensation?.total)}</td>
                    <td className="payroll-number-cell">{formatCurrency(row.deductions?.total)}</td>
                    <td className="payroll-number-cell payroll-net-cell">{formatCurrency(row.net_pay)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="payroll-empty-state" colSpan={11}>
                    {isLoading ? 'Loading payroll details.' : 'No employee rows found for this payroll.'}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={8}>Grand Total</td>
                <td className="payroll-number-cell">{formatCurrency(detail.grand_totals?.compensation?.total)}</td>
                <td className="payroll-number-cell">{formatCurrency(detail.grand_totals?.deductions?.total)}</td>
                <td className="payroll-number-cell payroll-net-cell">{formatCurrency(detail.grand_totals?.net_pay)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="payroll-modal-footer">
          <button className="attendance-action-button" onClick={onClose} type="button">
            Close
          </button>
          <button
            className="attendance-action-button payroll-action-release"
            disabled={!isApproved || activeActionId === (detail.batch_id || detail.payroll_id)}
            onClick={() => onRelease(detail)}
            type="button"
          >
            <CheckCircle2 size={16} strokeWidth={2.2} />
            Release
          </button>
          <button
            className="user-management-add payroll-action-approve"
            disabled={!isDraft || activeActionId === (detail.batch_id || detail.payroll_id)}
            onClick={() => onApprove(detail)}
            type="button"
          >
            <CheckCircle2 size={16} strokeWidth={2.2} />
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatePayrollModal({
  divisions,
  employeeRows,
  employmentType,
  isSubmitting,
  onClose,
  onCreate,
  onEmploymentTypeChange,
  onPeriodChange,
  onSelectAll,
  onSelectDivision,
  onToggleEmployee,
  payrollPeriod,
  selectedDivisionId,
  selectedEmployeeIds,
}) {
  const [step, setStep] = useState(1);
  const selectedCount = selectedEmployeeIds.size;
  const isPeriodRangeValid =
    payrollPeriod.start && payrollPeriod.end
      ? new Date(`${payrollPeriod.start}T00:00:00`) <= new Date(`${payrollPeriod.end}T00:00:00`)
      : false;
  const isReadyToCreate =
    Boolean(selectedDivisionId) && selectedCount > 0 && isPeriodRangeValid;
  const areAllVisibleSelected =
    employeeRows.length > 0 && employeeRows.every((employee) => selectedEmployeeIds.has(Number(employee.id)));

  return (
    <div className="user-modal-backdrop payroll-modal-backdrop">
      <div className="user-modal payroll-create-modal">
        <div className="user-modal-header payroll-modal-header">
          <div>
            <p className="dashboard-card-label">Step {step} of 2</p>
            <h3>Create Payroll</h3>
          </div>

          <button aria-label="Close create payroll" className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="payroll-stepper">
          <span className={step === 1 ? 'is-active' : ''}>Selection</span>
          <span className={step === 2 ? 'is-active' : ''}>Review</span>
        </div>

        {step === 1 ? (
          <div className="payroll-create-body">
            <div className="payroll-create-grid">
              <label className="payroll-filter-field" htmlFor="payroll-create-division">
                <span>Select Division</span>
                <select
                  id="payroll-create-division"
                  onChange={(event) => onSelectDivision(event.target.value)}
                  value={selectedDivisionId}
                >
                  <option value="">Select division</option>
                  {divisions.map((division) => (
                    <option key={division.id} value={division.id}>
                      {division.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="payroll-period-fields">
                <label className="payroll-filter-field" htmlFor="payroll-period-start">
                  <span>Period Start</span>
                  <input
                    id="payroll-period-start"
                    lang="en-GB"
                    onChange={(event) => onPeriodChange('start', event.target.value)}
                    placeholder="dd/mm/yyyy"
                    type="date"
                    value={payrollPeriod.start}
                  />
                </label>
                <label className="payroll-filter-field" htmlFor="payroll-period-end">
                  <span>Period End</span>
                  <input
                    id="payroll-period-end"
                    lang="en-GB"
                    onChange={(event) => onPeriodChange('end', event.target.value)}
                    placeholder="dd/mm/yyyy"
                    type="date"
                    value={payrollPeriod.end}
                  />
                </label>
              </div>
            </div>

            <div className="payroll-employment-toggle" role="radiogroup" aria-label="Employment Type Filter">
              {EMPLOYMENT_TYPES.map((type) => (
                <button
                  aria-checked={employmentType === type}
                  className={employmentType === type ? 'is-active' : ''}
                  key={type}
                  onClick={() => onEmploymentTypeChange(type)}
                  role="radio"
                  type="button"
                >
                  {type}
                </button>
              ))}
            </div>

            <div className="payroll-selection-toolbar">
              <span className="payroll-selected-count">{selectedCount} employees selected</span>
              <label className="payroll-select-all-toggle" htmlFor="payroll-select-all">
                <input
                  id="payroll-select-all"
                  aria-label="Select all visible employees"
                  checked={areAllVisibleSelected}
                  disabled={!selectedDivisionId || employeeRows.length === 0}
                  onChange={(event) => onSelectAll(event.target.checked)}
                  type="checkbox"
                />
                <span>Select all</span>
              </label>
            </div>

            <div className="payroll-create-employee-scroll">
              <table className="payroll-table payroll-employee-select-table">
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>Employee ID</th>
                    <th>Full Name</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedDivisionId ? (
                    employeeRows.length > 0 ? (
                      employeeRows.map((employee) => {
                        const employeeRecordId = Number(employee.id);

                        return (
                          <tr key={employee.id}>
                            <td>
                              <input
                                aria-label={`Select ${employee.full_name}`}
                                checked={selectedEmployeeIds.has(employeeRecordId)}
                                onChange={() => onToggleEmployee(employeeRecordId)}
                                type="checkbox"
                              />
                            </td>
                            <td>{employee.employee_id || 'No ID'}</td>
                            <td>
                              <div className="payroll-name-cell">
                                <strong>{employee.full_name}</strong>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="payroll-empty-state" colSpan={3}>
                          No active employees match this division and employment type.
                        </td>
                      </tr>
                    )
                  ) : (
                    <tr>
                      <td className="payroll-empty-state" colSpan={3}>
                        Select a division to load employees.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="payroll-review-panel">
            <dl className="payroll-review-list">
              <div className="payroll-review-row">
                <dt>Division</dt>
                <dd>
                  {divisions.find((division) => String(division.id) === String(selectedDivisionId))?.name || 'Not selected'}
                </dd>
              </div>
              <div className="payroll-review-row">
                <dt>Employment Type</dt>
                <dd>{employmentType}</dd>
              </div>
              <div className="payroll-review-row">
                <dt>Employees</dt>
                <dd>{selectedCount}</dd>
              </div>
              <div className="payroll-review-row">
                <dt>Payroll Period</dt>
                <dd>{payrollPeriod.start} to {payrollPeriod.end}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="payroll-modal-footer">
          <button className="attendance-action-button" onClick={step === 1 ? onClose : () => setStep(1)} type="button">
            {step === 1 ? 'Cancel' : 'Back'}
          </button>
          {step === 1 ? (
            <button
              className="user-management-add"
              disabled={!isReadyToCreate}
              onClick={() => setStep(2)}
              type="button"
            >
              Review Payroll
            </button>
          ) : (
            <button
              className="user-management-add"
              disabled={!isReadyToCreate || isSubmitting}
              onClick={onCreate}
              type="button"
            >
              <Plus size={16} strokeWidth={2.2} />
              {isSubmitting ? 'Creating...' : 'Create Payroll'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PayrollPage({ showCreateButton = true, user }) {
  const defaultPeriod = useMemo(() => getDefaultPeriod(), []);
  const [divisions, setDivisions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [payrollRecords, setPayrollRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeActionId, setActiveActionId] = useState(null);
  const [selectedDivisionId, setSelectedDivisionId] = useState('');
  const [employmentType, setEmploymentType] = useState('Regular');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState(() => new Set());
  const [payrollPeriod, setPayrollPeriod] = useState(defaultPeriod);
  const [detail, setDetail] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [filters, setFilters] = useState({
    dateEnd: '',
    dateStart: '',
    divisionId: 'All',
    employmentType: 'All',
    search: '',
    status: 'All',
  });
  const [message, setMessage] = useState('');

  const activeDivisions = useMemo(
    () => divisions.filter((division) => Number(division.is_archived) !== 1),
    [divisions],
  );

  const employeeRows = useMemo(
    () =>
      employees.filter((employee) => (
        Number(employee.division_id) === Number(selectedDivisionId) &&
        String(employee.status ?? '').toLowerCase() === 'active' &&
        Number(employee.is_archived) !== 1 &&
        normalizeEmploymentStatus(employee.employment_status) === employmentType
      )),
    [employees, employmentType, selectedDivisionId],
  );

  const filteredPayrollRecords = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase();
    const startDate = filters.dateStart ? new Date(`${filters.dateStart}T00:00:00`) : null;
    const endDate = filters.dateEnd ? new Date(`${filters.dateEnd}T23:59:59`) : null;

    return payrollRecords.filter((record) => {
      const code = getPayrollCode(record).toLowerCase();
      const divisionName = String(record.division_name ?? '').toLowerCase();
      const status = getRecordStatus(record);
      const createdAt = record.generated_at ? new Date(record.generated_at) : null;

      if (searchTerm && !code.includes(searchTerm) && !divisionName.includes(searchTerm)) {
        return false;
      }

      if (filters.status !== 'All' && status !== filters.status) {
        return false;
      }

      if (filters.divisionId !== 'All' && String(record.division_id ?? '') !== filters.divisionId) {
        return false;
      }

      if (filters.employmentType !== 'All' && record.employee_type !== filters.employmentType) {
        return false;
      }

      if (startDate && createdAt && createdAt < startDate) {
        return false;
      }

      if (endDate && createdAt && createdAt > endDate) {
        return false;
      }

      return true;
    });
  }, [filters, payrollRecords]);

  const loadPayrollData = async () => {
    setIsLoading(true);
    setMessage('');

    try {
      const [divisionResponse, employeeResponse, historyResponse] = await Promise.all([
        api.get('/divisions.php'),
        api.get('/employees.php'),
        api.get('/payroll.php', {
          params: {
            history: true,
          },
        }),
      ]);

      setDivisions(Array.isArray(divisionResponse.data?.divisions) ? divisionResponse.data.divisions : []);
      setEmployees(Array.isArray(employeeResponse.data?.employees) ? employeeResponse.data.employees : []);
      setPayrollRecords(Array.isArray(historyResponse.data?.history) ? historyResponse.data.history : []);
    } catch (error) {
      setMessage(getRequestErrorMessage(error, 'Unable to load payroll data right now.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPayrollData();
  }, []);

  const resetCreateForm = () => {
    setSelectedDivisionId('');
    setEmploymentType('Regular');
    setSelectedEmployeeIds(new Set());
    setPayrollPeriod(getDefaultPeriod());
  };

  const handleOpenCreate = () => {
    resetCreateForm();
    setIsCreateOpen(true);
  };

  const handleCloseCreate = () => {
    if (isSubmitting) {
      return;
    }

    setIsCreateOpen(false);
  };

  const handleSelectDivision = (divisionId) => {
    setSelectedDivisionId(divisionId);
    setSelectedEmployeeIds(new Set());
  };

  const handleEmploymentTypeChange = (type) => {
    setEmploymentType(type);
    setSelectedEmployeeIds(new Set());
  };

  const handleToggleEmployee = (employeeId) => {
    setSelectedEmployeeIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (nextIds.has(employeeId)) {
        nextIds.delete(employeeId);
      } else {
        nextIds.add(employeeId);
      }

      return nextIds;
    });
  };

  const handleSelectAll = (checked) => {
    setSelectedEmployeeIds((currentIds) => {
      const nextIds = new Set(currentIds);

      employeeRows.forEach((employee) => {
        const employeeId = Number(employee.id);

        if (checked) {
          nextIds.add(employeeId);
        } else {
          nextIds.delete(employeeId);
        }
      });

      return nextIds;
    });
  };

  const handleCreatePayroll = async () => {
    if (!selectedDivisionId || selectedEmployeeIds.size === 0 || !payrollPeriod.start || !payrollPeriod.end) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post('/payroll.php', {
        division_id: selectedDivisionId,
        employee_type: employmentType,
        period_end: payrollPeriod.end,
        period_start: payrollPeriod.start,
        selected_employee_ids: Array.from(selectedEmployeeIds),
      });

      setIsCreateOpen(false);
      resetCreateForm();
      await loadPayrollData();

      await Swal.fire({
        confirmButtonColor: '#2563eb',
        icon: 'success',
        text: `${response.data?.row_count || selectedEmployeeIds.size} employees were included.`,
        title: `${response.data?.payroll_code || 'Payroll'} created`,
      });
    } catch (error) {
      await Swal.fire({
        confirmButtonColor: '#b91c1c',
        icon: 'error',
        text: getRequestErrorMessage(error, 'Unable to create payroll right now.'),
        title: 'Payroll not created',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchPayrollDetail = async (record) => {
    const batchId = record?.batch_id;
    const payrollId = record?.payroll_id;

    if (!batchId && !payrollId) {
      return;
    }

    setIsDetailLoading(true);
    setDetail({
      ...record,
      rows: [],
    });

    try {
      const params = { history: true };
      if (batchId) {
        params.batch_id = batchId;
      } else {
        params.payroll_id = payrollId;
      }

      const response = await api.get('/payroll.php', { params });
      setDetail(response.data);
    } catch (error) {
      setDetail(null);
      await Swal.fire({
        confirmButtonColor: '#b91c1c',
        icon: 'error',
        text: getRequestErrorMessage(error, 'Unable to load payroll details right now.'),
        title: 'Details unavailable',
      });
    } finally {
      setIsDetailLoading(false);
    }
  };

  const refreshDetailAfterAction = async (record) => {
    const params = { history: true };
    if (record?.batch_id) {
      params.batch_id = record.batch_id;
    } else {
      params.payroll_id = record?.payroll_id;
    }
    const response = await api.get('/payroll.php', { params });
    setDetail(response.data);
  };

  const handleApprovePayroll = async (record) => {
    const batchId = record?.batch_id;
    const payrollId = record?.payroll_id;

    if (!batchId && !payrollId) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
      confirmButtonText: 'Approve Payroll',
      icon: 'question',
      showCancelButton: true,
      text: `${getPayrollCode(record)} will be marked as approved.`,
      title: 'Approve payroll?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setActiveActionId(batchId || payrollId);

    try {
      const params = {};
      if (batchId) {
        params.batch_id = batchId;
      } else {
        params.payroll_id = payrollId;
      }

      await api.put('/payroll.php', { action: 'approve' }, { params });

      await loadPayrollData();
      if (detail?.batch_id === batchId || detail?.payroll_id === payrollId) {
        await refreshDetailAfterAction(record);
      }

      await Swal.fire({
        confirmButtonColor: '#2563eb',
        icon: 'success',
        title: 'Payroll approved',
      });
    } catch (error) {
      await Swal.fire({
        confirmButtonColor: '#b91c1c',
        icon: 'error',
        text: getRequestErrorMessage(error, 'Unable to approve payroll right now.'),
        title: 'Approval failed',
      });
    } finally {
      setActiveActionId(null);
    }
  };

  const handleReleasePayroll = async (record) => {
    const batchId = record?.batch_id;
    const payrollId = record?.payroll_id;

    if (!batchId && !payrollId) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
      confirmButtonText: 'Release Payroll',
      icon: 'question',
      showCancelButton: true,
      text: `${getPayrollCode(record)} will be marked as released.`,
      title: 'Release payroll?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setActiveActionId(batchId || payrollId);

    try {
      const params = {};
      if (batchId) {
        params.batch_id = batchId;
      } else {
        params.payroll_id = payrollId;
      }

      await api.put('/payroll.php', { action: 'release' }, { params });

      await loadPayrollData();
      if (detail?.batch_id === batchId || detail?.payroll_id === payrollId) {
        await refreshDetailAfterAction(record);
      }

      await Swal.fire({
        confirmButtonColor: '#2563eb',
        icon: 'success',
        title: 'Payroll released',
      });
    } catch (error) {
      await Swal.fire({
        confirmButtonColor: '#b91c1c',
        icon: 'error',
        text: getRequestErrorMessage(error, 'Unable to release payroll right now.'),
        title: 'Release failed',
      });
    } finally {
      setActiveActionId(null);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((currentFilters) => ({
      ...currentFilters,
      [key]: value,
    }));
  };

  const canCreatePayroll = showCreateButton && ['Admin', 'HR Head'].includes(user?.role || 'Admin');

  return (
    <section className="payroll-page payroll-admin-page">
      <div className="dashboard-section-header payroll-admin-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Payroll Management</h2>
        </div>
        <div className="payroll-header-actions">
          <button className="attendance-action-button" onClick={loadPayrollData} type="button">
            <RefreshCw size={16} strokeWidth={2.2} />
            Refresh
          </button>
          {canCreatePayroll ? (
            <button className="user-management-add" onClick={handleOpenCreate} type="button">
              <Plus size={16} strokeWidth={2.2} />
              Create Payroll
            </button>
          ) : null}
        </div>
      </div>

      {message ? (
        <p className="attendance-feedback attendance-feedback-error user-management-message">{message}</p>
      ) : null}

      <section className="payroll-control-card">
        <div className="payroll-filter-toolbar">
          <label className="payroll-filter-field payroll-search-field" htmlFor="payroll-search">
            <span>Search</span>
            <div className="payroll-search-input">
              <Search size={16} strokeWidth={2.2} />
              <input
                id="payroll-search"
                onChange={(event) => handleFilterChange('search', event.target.value)}
                placeholder="Payroll ID or division"
                type="search"
                value={filters.search}
              />
            </div>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-status-filter">
            <span>Status</span>
            <select
              id="payroll-status-filter"
              onChange={(event) => handleFilterChange('status', event.target.value)}
              value={filters.status}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-division-filter">
            <span>Division</span>
            <select
              id="payroll-division-filter"
              onChange={(event) => handleFilterChange('divisionId', event.target.value)}
              value={filters.divisionId}
            >
              <option value="All">All</option>
              {activeDivisions.map((division) => (
                <option key={division.id} value={division.id}>{division.name}</option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-type-filter">
            <span>Employment Type</span>
            <select
              id="payroll-type-filter"
              onChange={(event) => handleFilterChange('employmentType', event.target.value)}
              value={filters.employmentType}
            >
              <option value="All">All</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-date-start">
            <span>Start Date</span>
            <input
              id="payroll-date-start"
              onChange={(event) => handleFilterChange('dateStart', event.target.value)}
              type="date"
              value={filters.dateStart}
            />
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-date-end">
            <span>End Date</span>
            <input
              id="payroll-date-end"
              onChange={(event) => handleFilterChange('dateEnd', event.target.value)}
              type="date"
              value={filters.dateEnd}
            />
          </label>
        </div>
      </section>

      <section className="payroll-table-card">
        <div className="payroll-table-footer payroll-records-toolbar">
          <div className="payroll-table-summary">
            <span>Payroll Records List</span>
          </div>
        </div>

        <div className="payroll-table-scroll">
          <table className="payroll-table payroll-records-table">
            <thead>
              <tr>
                <th>Payroll ID</th>
                <th>Division</th>
                <th>No. of Employees</th>
                <th>Date Created</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={6}>Loading payroll records.</td>
                </tr>
              ) : filteredPayrollRecords.length > 0 ? (
                filteredPayrollRecords.map((record) => {
                  const status = getRecordStatus(record);
                  const isDraft = status === 'Draft';
                  const isApproved = status === 'Approved';
                  const recordKey = record.batch_id || record.payroll_id;

                  return (
                    <tr key={recordKey}>
                      <td>
                        <div className="payroll-name-cell">
                          <strong>{getPayrollCode(record)}</strong>
                        </div>
                      </td>
                      <td>{record.division_name || 'All Divisions'}</td>
                      <td>{Number(record.row_count) || 0}</td>
                      <td>{formatDateTime(record.generated_at)}</td>
                      <td>
                        <span className={`payroll-status-pill ${getStatusClass(status)}`}>{status}</span>
                      </td>
                      <td>
                        <div className="user-management-actions payroll-record-actions">
                          <button
                            aria-label={`View ${getPayrollCode(record)}`}
                            className="user-action-button payroll-row-action-button payroll-action-view"
                            onClick={() => fetchPayrollDetail(record)}
                            title="View"
                            type="button"
                          >
                            <Eye size={16} strokeWidth={2.2} />
                          </button>
                          <button
                            aria-label={`Approve ${getPayrollCode(record)}`}
                            className="user-action-button payroll-row-action-button payroll-action-approve"
                            disabled={!isDraft || activeActionId === recordKey}
                            onClick={() => handleApprovePayroll(record)}
                            title="Approve"
                            type="button"
                          >
                            <CheckCircle2 size={16} strokeWidth={2.2} />
                          </button>
                          <button
                            aria-label={`Release ${getPayrollCode(record)}`}
                            className="user-action-button payroll-row-action-button payroll-action-release"
                            disabled={!isApproved || activeActionId === recordKey}
                            onClick={() => handleReleasePayroll(record)}
                            title="Release"
                            type="button"
                          >
                            <CheckCircle2 size={16} strokeWidth={2.2} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="payroll-empty-state" colSpan={6}>No payroll records matched the current filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isCreateOpen ? (
        <CreatePayrollModal
          divisions={activeDivisions}
          employeeRows={employeeRows}
          employmentType={employmentType}
          isSubmitting={isSubmitting}
          onClose={handleCloseCreate}
          onCreate={handleCreatePayroll}
          onEmploymentTypeChange={handleEmploymentTypeChange}
          onPeriodChange={(key, value) => setPayrollPeriod((currentPeriod) => ({
            ...currentPeriod,
            [key]: value,
          }))}
          onSelectAll={handleSelectAll}
          onSelectDivision={handleSelectDivision}
          onToggleEmployee={handleToggleEmployee}
          payrollPeriod={payrollPeriod}
          selectedDivisionId={selectedDivisionId}
          selectedEmployeeIds={selectedEmployeeIds}
        />
      ) : null}

      <PayrollDetailModal
        activeActionId={activeActionId}
        detail={detail}
        isLoading={isDetailLoading}
        onApprove={handleApprovePayroll}
        onClose={() => setDetail(null)}
        onRelease={handleReleasePayroll}
      />
    </section>
  );
}
