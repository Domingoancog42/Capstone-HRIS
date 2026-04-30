import React, { useEffect, useMemo, useState } from 'react';
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';

const LEAVE_TYPE_CONFIG = [
  { columnLabel: 'Vacation', defaultTotalCredits: 0, leaveType: 'Vacation Leave' },
  { columnLabel: 'Forced', defaultTotalCredits: 5, leaveType: 'Mandatory/Forced Leave' },
  { columnLabel: 'Sick', defaultTotalCredits: 0, leaveType: 'Sick Leave' },
  { columnLabel: 'Maternity', defaultTotalCredits: 105, leaveType: 'Maternity Leave' },
  { columnLabel: 'Paternity', defaultTotalCredits: 7, leaveType: 'Paternity Leave' },
  { columnLabel: 'Special', defaultTotalCredits: 0, leaveType: 'Special Leave' },
  { columnLabel: 'Solo Parent', defaultTotalCredits: 7, leaveType: 'Solo Parent Leave' },
  { columnLabel: 'VAWC', defaultTotalCredits: 10, leaveType: '10-Day VAWC Leave' },
  { columnLabel: 'Others', defaultTotalCredits: 0, leaveType: 'Others' },
];

const LEAVE_TYPES = LEAVE_TYPE_CONFIG.map(({ leaveType }) => leaveType);
const LEAVE_TYPE_TABLE_COLUMNS = LEAVE_TYPE_CONFIG.map(({ columnLabel, leaveType }) => ({
  columnLabel,
  leaveType,
}));
const LEAVE_TYPE_DEFAULTS = LEAVE_TYPE_CONFIG.reduce((defaults, { defaultTotalCredits, leaveType }) => {
  defaults[leaveType] = defaultTotalCredits;
  return defaults;
}, {});

function createDefaultBalanceFormEntry(leaveType) {
  return {
    total_credits: String(LEAVE_TYPE_DEFAULTS[leaveType] ?? 0),
    used_credits: '0',
  };
}

function buildLeaveTypesLabel(balanceMap = {}) {
  const configuredLeaveTypes = LEAVE_TYPES.filter((leaveType) => balanceMap[leaveType]);
  return configuredLeaveTypes.length > 0
    ? configuredLeaveTypes.join(', ')
    : 'No leave types set';
}

function buildDefaultForm() {
  return {
    employee_id: '',
    balances: LEAVE_TYPES.reduce((accumulator, leaveType) => {
      accumulator[leaveType] = createDefaultBalanceFormEntry(leaveType);
      return accumulator;
    }, {}),
  };
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function getRemainingCredits(balance) {
  return Number(balance?.total_credits || 0) - Number(balance?.used_credits || 0);
}

function formatCredits(value) {
  return Number(value || 0).toFixed(2);
}

function createEmptyBalance(employeeBalanceGroup, leaveType) {
  return {
    designation: employeeBalanceGroup?.designation || '',
    division: employeeBalanceGroup?.division || '',
    employee_code: employeeBalanceGroup?.employee_code || '',
    employee_id: employeeBalanceGroup?.employee_id || null,
    employee_name: employeeBalanceGroup?.employee_name || '',
    id: null,
    is_archived: employeeBalanceGroup?.is_archived || 0,
    leave_type: leaveType,
    total_credits: 0,
    used_credits: 0,
  };
}

function buildGroupedBalances(balances = []) {
  const groupedBalances = new Map();

  balances.forEach((balance) => {
    const employeeId = Number(balance.employee_id);

    if (!groupedBalances.has(employeeId)) {
      groupedBalances.set(employeeId, {
        balanceMap: {},
        balances: [],
        designation: balance.designation || '',
        division: balance.division || '',
        employee_code: balance.employee_code || '',
        employee_id: employeeId,
        employee_name: balance.employee_name || 'Unknown employee',
        is_archived: Number(balance.is_archived) || 0,
      });
    }

    const employeeGroup = groupedBalances.get(employeeId);
    employeeGroup.balanceMap[balance.leave_type] = balance;
    employeeGroup.balances.push(balance);
  });

  return Array.from(groupedBalances.values())
    .map((employeeGroup) => ({
      ...employeeGroup,
      leaveTypesLabel: buildLeaveTypesLabel(employeeGroup.balanceMap),
    }))
    .sort((leftGroup, rightGroup) =>
      String(leftGroup.employee_name).localeCompare(String(rightGroup.employee_name)),
    );
}

function BalanceDetailsModal({ balanceGroup, onClose }) {
  if (!balanceGroup) {
    return null;
  }

  const leaveBalances = LEAVE_TYPES.map(
    (leaveType) => balanceGroup.balanceMap[leaveType] || createEmptyBalance(balanceGroup, leaveType),
  );

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal loan-detail-modal leave-balance-detail-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-card-label">Leave Balance Details</p>
            <h3>{balanceGroup.employee_name}</h3>
          </div>

          <button className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="loan-detail-grid">
          <article className="loan-detail-card">
            <span>Employee</span>
            <strong>{balanceGroup.employee_name}</strong>
            <small>{balanceGroup.employee_code || 'No employee code'}</small>
          </article>

          <article className="loan-detail-card">
            <span>Division</span>
            <strong>{balanceGroup.division || '—'}</strong>
            <small>{balanceGroup.designation || '—'}</small>
          </article>

          <article className="loan-detail-card">
            <span>Leave Types</span>
            <strong>{balanceGroup.leaveTypesLabel}</strong>
          </article>
        </div>

        <div
          className="loan-detail-grid leave-balance-detail-grid"
          style={{ marginTop: '1rem' }}
        >
          {leaveBalances.map((balance) => {
            const remaining = getRemainingCredits(balance);

            return (
              <article
                className="loan-detail-card leave-balance-detail-card"
                key={`${balanceGroup.employee_id}-${balance.leave_type}`}
              >
                <span>{balance.leave_type}</span>
                <strong>{formatCredits(remaining)}</strong>
                <small>
                  Total: {formatCredits(balance.total_credits)} day(s)
                </small>
                <small>
                  Used: {formatCredits(balance.used_credits)} day(s)
                </small>
                <small>
                  Remaining:{' '}
                  <span
                    className={
                      remaining <= 0
                        ? 'loan-status-pill tone-cancelled'
                        : remaining <= 3
                          ? 'loan-status-pill tone-completed'
                          : 'loan-status-pill tone-active'
                    }
                  >
                    {formatCredits(remaining)}
                  </span>
                </small>
              </article>
            );
          })}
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

export default function LeaveBalance({ user }) {
  const [balances, setBalances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('All');
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBalanceGroup, setEditingBalanceGroup] = useState(null);
  const [viewingBalanceGroup, setViewingBalanceGroup] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [formData, setFormData] = useState(buildDefaultForm);

  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/leave-balance.php');

        if (!isMounted) {
          return;
        }

        setBalances(
          Array.isArray(response.data?.balances) ? response.data.balances : [],
        );
        setEmployees(
          Array.isArray(response.data?.employees) ? response.data.employees : [],
        );
        setCurrentPage(1);
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load leave balances right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const balancesForCurrentView = useMemo(
    () =>
      balances.filter(
        (balance) => Number(balance.is_archived) === (showArchived ? 1 : 0),
      ),
    [balances, showArchived],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, leaveTypeFilter, showArchived, rowsPerPage]);

  const groupedBalances = useMemo(
    () => buildGroupedBalances(balancesForCurrentView),
    [balancesForCurrentView],
  );

  const filteredBalances = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return groupedBalances.filter((balanceGroup) => {
      if (
        leaveTypeFilter !== 'All' &&
        !balanceGroup.balanceMap[leaveTypeFilter]
      ) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [
        balanceGroup.employee_name,
        balanceGroup.employee_code,
        balanceGroup.leaveTypesLabel,
        balanceGroup.division,
        balanceGroup.designation,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [groupedBalances, searchTerm, leaveTypeFilter]);

  const paginatedBalances = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredBalances.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredBalances, currentPage, rowsPerPage]);

  const totalPages = Math.ceil(filteredBalances.length / rowsPerPage);

  const archivedBalancesCount = useMemo(
    () =>
      buildGroupedBalances(
        balances.filter((balance) => Number(balance.is_archived) === 1),
      ).length,
    [balances],
  );

  const resetForm = () => {
    setEditingBalanceGroup(null);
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

  const openEditModal = (balanceGroup) => {
    setEditingBalanceGroup(balanceGroup);
    setFormData({
      employee_id: String(balanceGroup.employee_id),
      balances: LEAVE_TYPES.reduce((accumulator, leaveType) => {
        const matchingBalance = balanceGroup.balanceMap[leaveType];
        accumulator[leaveType] = {
          total_credits: String(
            matchingBalance?.total_credits ?? LEAVE_TYPE_DEFAULTS[leaveType] ?? 0,
          ),
          used_credits: String(matchingBalance?.used_credits ?? 0),
        };
        return accumulator;
      }, {}),
    });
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

  const handleBalanceFieldChange = (leaveType, fieldName, value) => {
    setFormData((currentData) => ({
      ...currentData,
      balances: {
        ...currentData.balances,
        [leaveType]: {
          ...currentData.balances[leaveType],
          [fieldName]: value,
        },
      },
    }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError('');
    setPageError('');

    try {
      const employeeId = Number(formData.employee_id);

      if (!employeeId) {
        setFormError('Please select an employee.');
        return;
      }

      const payloads = LEAVE_TYPES.map((leaveType) => {
        const typeValues = formData.balances[leaveType] || {};
        const totalCredits = Number(typeValues.total_credits || 0);
        const usedCredits = Number(typeValues.used_credits || 0);

        if (Number.isNaN(totalCredits) || totalCredits < 0) {
          throw new Error(`Total credits for ${leaveType} must be a non-negative number.`);
        }

        if (Number.isNaN(usedCredits) || usedCredits < 0) {
          throw new Error(`Used credits for ${leaveType} must be a non-negative number.`);
        }

        if (usedCredits > totalCredits) {
          throw new Error(`Used credits for ${leaveType} cannot exceed total credits.`);
        }

        return {
          employee_id: employeeId,
          leave_type: leaveType,
          total_credits: totalCredits,
          used_credits: usedCredits,
        };
      });

      const responses = await Promise.all(
        payloads.map((payload) => api.post('/leave-balance.php', payload)),
      );
      const latestResponse = responses[responses.length - 1];

      if (Array.isArray(latestResponse.data?.balances)) {
        setBalances(latestResponse.data.balances);
      }

      closeModal();

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: latestResponse.data?.message || 'Leave balances saved successfully.',
        width: '20rem',
      });
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : getRequestErrorMessage(error, 'Unable to save the leave balances right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async (balanceGroup) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive all leave balances for ${balanceGroup.employee_name}?`,
      title: 'Archive leave balances',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    const balancesToArchive = balanceGroup.balances.filter(Boolean);

    if (balancesToArchive.length === 0) {
      return;
    }

    setProcessingId(balanceGroup.employee_id);
    setPageError('');

    try {
      const responses = await Promise.all(
        balancesToArchive.map((balance) =>
          api.put(`/leave-balance.php?id=${balance.id}`, {
            isArchived: true,
          }),
        ),
      );
      const latestResponse = responses[responses.length - 1];

      if (Array.isArray(latestResponse.data?.balances)) {
        setBalances(latestResponse.data.balances);
      }

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: latestResponse.data?.message || 'Leave balances archived.',
        width: '20rem',
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to archive those leave balances.'),
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestore = async (balanceGroup) => {
    const balancesToRestore = balanceGroup.balances.filter(Boolean);

    if (balancesToRestore.length === 0) {
      return;
    }

    setProcessingId(balanceGroup.employee_id);
    setPageError('');

    try {
      const responses = await Promise.all(
        balancesToRestore.map((balance) =>
          api.put(`/leave-balance.php?id=${balance.id}`, {
            isArchived: false,
          }),
        ),
      );
      const latestResponse = responses[responses.length - 1];

      if (Array.isArray(latestResponse.data?.balances)) {
        setBalances(latestResponse.data.balances);
      }

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: latestResponse.data?.message || 'Leave balances restored.',
        width: '20rem',
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to restore those leave balances.'),
      );
    } finally {
      setProcessingId(null);
    }
  };

  const getRemainingColor = (balance) => {
    const remaining =
      Number(balance.total_credits) - Number(balance.used_credits);

    if (remaining <= 0) {
      return 'loan-status-pill tone-cancelled';
    }

    if (remaining <= 3) {
      return 'loan-status-pill tone-completed';
    }

    return 'loan-status-pill tone-active';
  };

  return (
    <section className="loan-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Leave Management</p>
          <h2>Leave Balance</h2>
        </div>
      </div>

      {pageError ? (
        <p className="auth-error user-management-message">{pageError}</p>
      ) : null}

      <section className="payroll-table-card">
        <div className="loan-toolbar" style={{ margin: 0, padding: '12px 18px', borderBottom: '1px solid #eef2f7' }}>
          <label className="user-management-search loan-search">
            <Search size={16} strokeWidth={2.2} />
            <input
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={
                showArchived
                  ? 'Search archived balances by employee, code, division or leave type'
                  : 'Search by employee name, code, division or leave type'
              }
              type="search"
              value={searchTerm}
            />
          </label>

          <label
            className="payroll-filter-field loan-filter-field"
            htmlFor="leave-balance-type-filter"
          >
            <select
              id="leave-balance-type-filter"
              onChange={(event) => setLeaveTypeFilter(event.target.value)}
              value={leaveTypeFilter}
            >
              <option value="All">All Leave Types</option>
              {LEAVE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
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

          <div className="user-management-toolbar-actions" style={{ marginLeft: 'auto' }}>
            <button
              className={`user-action-button user-archive-toggle${showArchived ? ' is-active' : ''}`}
              onClick={() => setShowArchived((currentValue) => !currentValue)}
              type="button"
            >
              <Archive size={16} strokeWidth={2.2} />
              <span>
                {showArchived
                  ? 'Active Records'
                  : `Archived (${archivedBalancesCount})`}
              </span>
            </button>

            {!showArchived ? (
              <button
                className="user-management-add"
                disabled={employees.length === 0}
                onClick={openAddModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>Set Balance</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Employee Name</th>
                <th>Employee Code</th>
                <th>Division</th>
                <th>Leave Type</th>
                {LEAVE_TYPE_TABLE_COLUMNS.map(({ columnLabel, leaveType }) => (
                  <th key={leaveType}>{columnLabel}</th>
                ))}
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    className="payroll-empty-state"
                    colSpan={LEAVE_TYPE_TABLE_COLUMNS.length + 6}
                  >
                    Loading leave balance records...
                  </td>
                </tr>
              ) : filteredBalances.length === 0 ? (
                <tr>
                  <td
                    className="payroll-empty-state"
                    colSpan={LEAVE_TYPE_TABLE_COLUMNS.length + 6}
                  >
                    {searchTerm || leaveTypeFilter !== 'All'
                      ? `No ${showArchived ? 'archived leave balance records' : 'leave balance records'} matched the current filters.`
                      : showArchived
                        ? 'No archived leave balance records yet.'
                        : 'No leave balance records available.'}
                  </td>
                </tr>
              ) : (
                paginatedBalances.map((balanceGroup, index) => {
                  const actualIndex = (currentPage - 1) * rowsPerPage + index;

                  return (
                    <tr key={balanceGroup.employee_id}>
                      <td>{actualIndex + 1}</td>
                      <td>
                        <div className="payroll-name-cell">
                          <strong>{balanceGroup.employee_name}</strong>
                          <small>{balanceGroup.designation || ''}</small>
                        </div>
                      </td>
                      <td>{balanceGroup.employee_code || '—'}</td>
                      <td>{balanceGroup.division || '—'}</td>
                      <td>{balanceGroup.leaveTypesLabel}</td>
                      {LEAVE_TYPE_TABLE_COLUMNS.map(({ leaveType }) => {
                        const balance =
                          balanceGroup.balanceMap[leaveType] ||
                          createEmptyBalance(balanceGroup, leaveType);

                        return (
                          <td key={`${balanceGroup.employee_id}-${leaveType}`}>
                            <span className={getRemainingColor(balance)}>
                              {formatCredits(getRemainingCredits(balance))}
                            </span>
                          </td>
                        );
                      })}
                      <td>
                        <div className="user-management-actions">
                          {showArchived ? (
                            <button
                              className="user-action-button user-action-restore"
                              disabled={processingId === balanceGroup.employee_id}
                              onClick={() => handleRestore(balanceGroup)}
                              type="button"
                            >
                              <ArchiveRestore size={15} strokeWidth={2.2} />
                              <span>
                                {processingId === balanceGroup.employee_id
                                  ? 'Restoring...'
                                  : 'Restore'}
                              </span>
                            </button>
                          ) : (
                            <>
                              <button
                                className="user-action-button"
                                onClick={() => setViewingBalanceGroup(balanceGroup)}
                                type="button"
                              >
                                <Eye size={15} strokeWidth={2.2} />
                                <span>View</span>
                              </button>

                              <button
                                className="user-action-button"
                                disabled={processingId === balanceGroup.employee_id}
                                onClick={() => openEditModal(balanceGroup)}
                                type="button"
                              >
                                <Pencil size={15} strokeWidth={2.2} />
                                <span>Edit</span>
                              </button>

                              <button
                                className="user-action-button settings-action-archive"
                                disabled={processingId === balanceGroup.employee_id}
                                onClick={() => handleArchive(balanceGroup)}
                                type="button"
                              >
                                <Archive size={15} strokeWidth={2.2} />
                                <span>
                                  {processingId === balanceGroup.employee_id
                                    ? 'Archiving...'
                                    : 'Archive'}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="payroll-pagination">
            <div className="payroll-pagination-info">
              Showing {(currentPage - 1) * rowsPerPage + 1} to{' '}
              {Math.min(currentPage * rowsPerPage, filteredBalances.length)} of{' '}
              {filteredBalances.length} records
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
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal loan-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Leave Balance</p>
                <h3>
                  {editingBalanceGroup ? 'Edit leave balances' : 'Set leave balances'}
                </h3>
              </div>

              <button
                className="user-modal-close"
                onClick={closeModal}
                type="button"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form loan-modal-form" onSubmit={handleSubmit}>
              <label
                className="user-modal-field loan-modal-field-wide"
                htmlFor="lb-employee"
              >
                <span>Select Employee</span>
                <select
                  disabled={!!editingBalanceGroup}
                  id="lb-employee"
                  name="employee_id"
                  onChange={handleChange}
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

              {LEAVE_TYPES.map((leaveType) => {
                const typeValues = formData.balances[leaveType];
                const remaining =
                  Number(typeValues?.total_credits || 0) -
                  Number(typeValues?.used_credits || 0);

                return (
                  <div
                    className="loan-modal-field-wide"
                    key={leaveType}
                    style={{
                      background: 'var(--glass-bg, rgba(255,255,255,0.04))',
                      borderRadius: '0.75rem',
                      marginTop: '0.25rem',
                      padding: '1rem 1.25rem',
                    }}
                  >
                    <p className="dashboard-card-label" style={{ marginBottom: '0.75rem' }}>
                      {leaveType}
                    </p>

                    <div
                      style={{
                        display: 'grid',
                        gap: '1rem',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      }}
                    >
                      <label className="user-modal-field" htmlFor={`lb-total-${leaveType}`}>
                        <span>Total Credits (days)</span>
                        <input
                          id={`lb-total-${leaveType}`}
                          min="0"
                          onChange={(event) =>
                            handleBalanceFieldChange(
                              leaveType,
                              'total_credits',
                              event.target.value,
                            )
                          }
                          placeholder="Enter total leave credits"
                          step="0.5"
                          type="number"
                          value={typeValues?.total_credits || '0'}
                        />
                      </label>

                      <label className="user-modal-field" htmlFor={`lb-used-${leaveType}`}>
                        <span>Used Credits (days)</span>
                        <input
                          id={`lb-used-${leaveType}`}
                          min="0"
                          onChange={(event) =>
                            handleBalanceFieldChange(
                              leaveType,
                              'used_credits',
                              event.target.value,
                            )
                          }
                          placeholder="Enter used leave credits"
                          step="0.5"
                          type="number"
                          value={typeValues?.used_credits || '0'}
                        />
                      </label>
                    </div>

                    <p style={{ fontSize: '0.875rem', marginTop: '0.75rem', opacity: 0.8 }}>
                      <strong>Remaining: </strong>
                      {formatCredits(remaining)} day(s)
                    </p>
                  </div>
                );
              })}

              {formError ? (
                <p className="auth-error loan-modal-field-wide">{formError}</p>
              ) : null}

              <div className="user-modal-actions loan-modal-field-wide">
                <button
                  className="user-modal-secondary"
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>

                <button
                  className="user-modal-primary"
                  disabled={isSaving}
                  type="submit"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingBalanceGroup
                      ? 'Update Balances'
                      : 'Save Balances'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <BalanceDetailsModal
        balanceGroup={viewingBalanceGroup}
        onClose={() => setViewingBalanceGroup(null)}
      />
    </section>
  );
}
