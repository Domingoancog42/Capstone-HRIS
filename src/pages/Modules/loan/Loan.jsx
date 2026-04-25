import React, { useEffect, useMemo, useState } from 'react';
import { Archive, ArchiveRestore, Eye, Pencil, Plus, Search, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';

const FALLBACK_LOAN_TYPES = [
  { category: 'GSIS', label: 'GSIS CONSO LOAN', payroll_key: 'lr', value: 'GSIS CONSO LOAN' },
  {
    category: 'GSIS',
    label: 'GSIS POLICY LOAN',
    payroll_key: 'policy_loan',
    value: 'GSIS POLICY LOAN',
  },
  {
    category: 'GSIS',
    label: 'GSIS EMERGENCY LOAN',
    payroll_key: 'emergency_loan',
    value: 'GSIS EMERGENCY LOAN',
  },
  {
    category: 'GSIS',
    label: 'GSIS OUL (1)',
    payroll_key: 'oul_1',
    value: 'GSIS OUL (1)',
  },
  {
    category: 'GSIS',
    label: 'GSIS OUL (2)',
    payroll_key: 'oul_2',
    value: 'GSIS OUL (2)',
  },
  {
    category: 'GSIS',
    label: 'GSIS OUL LOAN (1)',
    payroll_key: 'oul_loan_1',
    value: 'GSIS OUL LOAN (1)',
  },
  {
    category: 'GSIS',
    label: 'GSIS OUL LOAN (2)',
    payroll_key: 'oul_loan_2',
    value: 'GSIS OUL LOAN (2)',
  },
  {
    category: 'GSIS',
    label: 'GSIS HOUSING LOAN',
    payroll_key: 'gsis_housing_loan',
    value: 'GSIS HOUSING LOAN',
  },
  {
    category: 'GSIS',
    label: 'GSIS EDUCATIONAL LOAN',
    payroll_key: 'educational_loan',
    value: 'GSIS EDUCATIONAL LOAN',
  },
  {
    category: 'GSIS',
    label: 'GSIS COMPUTE LOAN',
    payroll_key: 'compute_loan',
    value: 'GSIS COMPUTE LOAN',
  },
  { category: 'GSIS', label: 'GSIS MPL', payroll_key: 'gsis_mpl', value: 'GSIS MPL' },
  { category: 'GSIS', label: 'GSIS GFAL', payroll_key: 'gfal', value: 'GSIS GFAL' },
  {
    category: 'PAG-IBIG',
    label: 'PAG-IBIG HOUSING LOAN',
    payroll_key: 'housing_loan',
    value: 'PAG-IBIG HOUSING LOAN',
  },
  {
    category: 'PAG-IBIG',
    label: 'PAG-IBIG MPL',
    payroll_key: 'hdmf_mpl',
    value: 'PAG-IBIG MPL',
  },
  {
    category: 'Other',
    label: 'LBP Salary Loan',
    payroll_key: 'lbp_salary_loan',
    value: 'LBP Salary Loan',
  },
  {
    category: 'Other',
    label: 'UCPB Salary Loan',
    payroll_key: 'ucpb_salary_loan',
    value: 'UCPB Salary Loan',
  },
];
const LOAN_STATUS_FILTERS = ['All', 'Active', 'Completed', 'Cancelled'];
const defaultForm = {
  employee_id: '',
  interest_rate: '0',
  loan_type: '',
  number_of_months: '',
  principal: '',
  remarks: '',
  start_date: '',
  status: 'Active',
};

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) {
    return 'Not set';
  }

  const parsedValue = new Date(`${value}T12:00:00`);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedValue);
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function computeLoanEndDate(startDate, numberOfMonths) {
  if (!startDate || Number(numberOfMonths) <= 0) {
    return '';
  }

  const nextDate = new Date(`${startDate}T12:00:00`);

  if (Number.isNaN(nextDate.getTime())) {
    return '';
  }

  nextDate.setMonth(nextDate.getMonth() + Number(numberOfMonths) - 1);

  const year = nextDate.getFullYear();
  const month = String(nextDate.getMonth() + 1).padStart(2, '0');
  const day = String(nextDate.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getLoanTypeMeta(loanType, loanTypes) {
  return (
    loanTypes.find((option) => option.value === loanType || option.label === loanType) || null
  );
}

function computeLoanPreview(formData, loanTypes) {
  const principal = Number(formData.principal) || 0;
  const interestRate = Number(formData.interest_rate) || 0;
  const numberOfMonths = Number(formData.number_of_months) || 0;
  const totalAmount = principal + principal * (interestRate / 100);
  const monthlyDeduction = numberOfMonths > 0 ? totalAmount / numberOfMonths : 0;
  const loanTypeMeta = getLoanTypeMeta(formData.loan_type, loanTypes);

  return {
    category: loanTypeMeta?.category || '',
    end_date: computeLoanEndDate(formData.start_date, numberOfMonths),
    monthly_deduction: monthlyDeduction,
    total_amount: totalAmount,
  };
}

function createFormFromLoan(loan) {
  return {
    employee_id: String(loan.employee_id ?? ''),
    interest_rate: String(loan.interest_rate ?? 0),
    loan_type: loan.loan_type ?? '',
    number_of_months: String(loan.number_of_months ?? ''),
    principal: String(loan.principal ?? ''),
    remarks: loan.remarks ?? '',
    start_date: loan.start_date ?? '',
    status: loan.status === 'Completed' ? 'Active' : loan.status || 'Active',
  };
}

function LoanDetailsModal({ loan, onClose }) {
  if (!loan) {
    return null;
  }

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal loan-detail-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-card-label">Loan Details</p>
            <h3>{loan.loan_type}</h3>
          </div>

          <button className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="loan-detail-grid">
          <article className="loan-detail-card">
            <span>Loan ID</span>
            <strong>#{loan.id}</strong>
            <small>{loan.category}</small>
          </article>

          <article className="loan-detail-card">
            <span>Employee</span>
            <strong>{loan.employee_name}</strong>
            <small>{loan.employee_code || 'No employee code'}</small>
          </article>

          <article className="loan-detail-card">
            <span>Principal Amount</span>
            <strong>{formatCurrency(loan.principal)}</strong>
            <small>Interest rate: {Number(loan.interest_rate || 0).toFixed(2)}%</small>
          </article>

          <article className="loan-detail-card">
            <span>Total Loan Amount</span>
            <strong>{formatCurrency(loan.total_amount)}</strong>
            <small>Monthly: {formatCurrency(loan.monthly_deduction)}</small>
          </article>

          <article className="loan-detail-card">
            <span>Loan Term</span>
            <strong>{loan.number_of_months} month(s)</strong>
            <small>
              {formatDate(loan.start_date)} to {formatDate(loan.end_date)}
            </small>
          </article>

          <article className="loan-detail-card">
            <span>Remaining Balance</span>
            <strong>{formatCurrency(loan.remaining_balance)}</strong>
            <small>Status: {loan.status}</small>
          </article>
        </div>

        <div className="loan-detail-remarks">
          <span>Remarks</span>
          <p>{loan.remarks || 'No remarks provided.'}</p>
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

export default function Loan({ user }) {
  const canManageLoans = user?.role === 'Admin';
  const [loans, setLoans] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loanTypes, setLoanTypes] = useState(FALLBACK_LOAN_TYPES);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [viewingLoan, setViewingLoan] = useState(null);
  const [processingLoanId, setProcessingLoanId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    let isMounted = true;

    const loadLoanData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [loanResponse, employeeResponse] = await Promise.all([
          api.get('/loans.php'),
          api.get('/employees.php'),
        ]);

        if (!isMounted) {
          return;
        }

        setLoans(Array.isArray(loanResponse.data?.loans) ? loanResponse.data.loans : []);
        setLoanTypes(
          Array.isArray(loanResponse.data?.loanTypes) && loanResponse.data.loanTypes.length > 0
            ? loanResponse.data.loanTypes
            : FALLBACK_LOAN_TYPES,
        );
        setEmployees(Array.isArray(employeeResponse.data?.employees) ? employeeResponse.data.employees : []);
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load loans right now.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadLoanData();

    return () => {
      isMounted = false;
    };
  }, []);

  const activeEmployees = useMemo(
    () =>
      employees.filter(
        (employee) =>
          employee.status === 'Active' && Number(employee.is_archived || 0) !== 1,
      ),
    [employees],
  );

  const loansForCurrentView = useMemo(
    () =>
      loans.filter(
        (loan) => Number(loan.is_archived || 0) === (showArchived ? 1 : 0),
      ),
    [loans, showArchived],
  );

  const filteredLoans = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return loansForCurrentView.filter((loan) => {
      if (statusFilter !== 'All' && loan.status !== statusFilter) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [
        loan.id,
        loan.employee_name,
        loan.employee_code,
        loan.loan_type,
        loan.category,
        loan.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [loansForCurrentView, searchTerm, statusFilter]);

  const archivedLoansCount = useMemo(
    () => loans.filter((loan) => Number(loan.is_archived || 0) === 1).length,
    [loans],
  );

  const loanSummary = useMemo(
    () => ({
      activeCount: loansForCurrentView.filter((loan) => loan.status === 'Active').length,
      completedCount: loansForCurrentView.filter((loan) => loan.status === 'Completed').length,
      monthlyDeductions: loansForCurrentView
        .filter((loan) => loan.status === 'Active')
        .reduce((sum, loan) => sum + Number(loan.monthly_deduction || 0), 0),
      outstandingBalance: loansForCurrentView.reduce(
        (sum, loan) => sum + Number(loan.remaining_balance || 0),
        0,
      ),
    }),
    [loansForCurrentView],
  );

  const loanPreview = useMemo(
    () => computeLoanPreview(formData, loanTypes),
    [formData, loanTypes],
  );

  const resetForm = () => {
    setEditingLoan(null);
    setFormData(defaultForm);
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

  const openEditModal = (loan) => {
    setEditingLoan(loan);
    setFormData(createFormFromLoan(loan));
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError('');
    setPageError('');

    const payload = {
      employee_id: Number(formData.employee_id),
      interest_rate: Number(formData.interest_rate || 0),
      loan_type: formData.loan_type,
      number_of_months: Number(formData.number_of_months),
      principal: Number(formData.principal),
      remarks: formData.remarks,
      start_date: formData.start_date,
      status: formData.status,
    };

    try {
      const response = editingLoan
        ? await api.put(`/loans.php?id=${editingLoan.id}`, payload)
        : await api.post('/loans.php', payload);
      const nextLoan = response.data?.loan;

      if (nextLoan) {
        setLoans((currentLoans) => {
          if (editingLoan) {
            return currentLoans.map((loan) => (loan.id === nextLoan.id ? nextLoan : loan));
          }

          return [nextLoan, ...currentLoans];
        });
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
        title: response.data?.message || 'Loan saved successfully.',
        width: '20rem',
      });
    } catch (error) {
      setFormError(getRequestErrorMessage(error, 'Unable to save the loan right now.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async (loan) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive the ${loan.loan_type} record for ${loan.employee_name}?`,
      title: 'Archive loan',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setProcessingLoanId(loan.id);
    setPageError('');

    try {
      const response = await api.put(`/loans.php?id=${loan.id}`, {
        isArchived: true,
      });
      const nextLoan = response.data?.loan;

      if (nextLoan) {
        setLoans((currentLoans) =>
          currentLoans.map((currentLoan) =>
            currentLoan.id === nextLoan.id ? nextLoan : currentLoan,
          ),
        );
      }

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: response.data?.message || 'Loan archived successfully.',
        width: '20rem',
      });
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to archive the loan right now.'));
    } finally {
      setProcessingLoanId(null);
    }
  };

  const handleRestore = async (loan) => {
    setProcessingLoanId(loan.id);
    setPageError('');

    try {
      const response = await api.put(`/loans.php?id=${loan.id}`, {
        isArchived: false,
      });
      const nextLoan = response.data?.loan;

      if (nextLoan) {
        setLoans((currentLoans) =>
          currentLoans.map((currentLoan) =>
            currentLoan.id === nextLoan.id ? nextLoan : currentLoan,
          ),
        );
      }

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: response.data?.message || 'Loan restored successfully.',
        width: '20rem',
      });
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to restore the loan right now.'));
    } finally {
      setProcessingLoanId(null);
    }
  };

  const getStatusClassName = (status) => {
    if (status === 'Active') {
      return 'loan-status-pill tone-active';
    }

    if (status === 'Completed') {
      return 'loan-status-pill tone-completed';
    }

    return 'loan-status-pill tone-cancelled';
  };

  return (
    <section className="loan-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Loan management</h2>
        </div>
      </div>

      <div className="payroll-summary-grid">
        <article className="dashboard-card payroll-summary-card dashboard-card-primary">
          <p className="dashboard-card-label">Active Loans</p>
          <h2>{loanSummary.activeCount}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Completed Loans</p>
          <h2>{loanSummary.completedCount}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Outstanding Balance</p>
          <h2>{formatCurrency(loanSummary.outstandingBalance)}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Scheduled Monthly Deductions</p>
          <h2>{formatCurrency(loanSummary.monthlyDeductions)}</h2>
        </article>
      </div>

      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>{showArchived ? 'Archived loan records' : 'Loan records'}</h3>
        </div>

        <div className="loan-toolbar">
          <label className="user-management-search loan-search">
            <Search size={16} strokeWidth={2.2} />
            <input
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={
                showArchived
                  ? 'Search archived loans by employee, type, category, or status'
                  : 'Search by employee, loan type, category, or status'
              }
              type="search"
              value={searchTerm}
            />
          </label>

          <label className="payroll-filter-field loan-filter-field" htmlFor="loan-status-filter">
            <span>Status</span>
            <select
              id="loan-status-filter"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              {LOAN_STATUS_FILTERS.map((status) => (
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
                {showArchived ? 'Active Loans' : `Archived (${archivedLoansCount})`}
              </span>
            </button>

            {canManageLoans && !showArchived ? (
              <button
                className="user-management-add"
                disabled={activeEmployees.length === 0}
                onClick={openAddModal}
                type="button"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>Add Loan</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="payroll-table-card">
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead>
              <tr>
                <th>Loan ID</th>
                <th>Employee Name</th>
                <th>Loan Type</th>
                <th>Loan Category</th>
                <th>Principal Amount</th>
                <th>Interest</th>
                <th>Total Loan Amount</th>
                <th>Monthly Deduction Amount</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Remaining Balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={13}>
                    Loading loan records...
                  </td>
                </tr>
              ) : filteredLoans.length === 0 ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={13}>
                    {searchTerm || statusFilter !== 'All'
                      ? `No ${showArchived ? 'archived loans' : 'loans'} matched the current filters.`
                      : showArchived
                        ? 'No archived loans yet.'
                        : 'No loans added yet.'}
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => (
                  <tr key={loan.id}>
                    <td>#{loan.id}</td>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{loan.employee_name}</strong>
                        <small>{loan.employee_code || 'No employee code'}</small>
                      </div>
                    </td>
                    <td>{loan.loan_type}</td>
                    <td>{loan.category}</td>
                    <td className="payroll-number-cell">{formatCurrency(loan.principal)}</td>
                    <td className="payroll-number-cell">
                      {Number(loan.interest_rate || 0).toFixed(2)}%
                    </td>
                    <td className="payroll-number-cell">{formatCurrency(loan.total_amount)}</td>
                    <td className="payroll-number-cell">
                      {formatCurrency(loan.monthly_deduction)}
                    </td>
                    <td>{formatDate(loan.start_date)}</td>
                    <td>{formatDate(loan.end_date)}</td>
                    <td className="payroll-number-cell">
                      {formatCurrency(loan.remaining_balance)}
                    </td>
                    <td>
                      <span className={getStatusClassName(loan.status)}>{loan.status}</span>
                    </td>
                    <td>
                      <div className="user-management-actions">
                        {showArchived ? (
                          <>
                            <button
                              className="user-action-button"
                              onClick={() => setViewingLoan(loan)}
                              type="button"
                            >
                              <Eye size={15} strokeWidth={2.2} />
                              <span>View</span>
                            </button>

                            {canManageLoans ? (
                              <button
                                className="user-action-button user-action-restore"
                                disabled={processingLoanId === loan.id}
                                onClick={() => handleRestore(loan)}
                                type="button"
                              >
                                <ArchiveRestore size={15} strokeWidth={2.2} />
                                <span>
                                  {processingLoanId === loan.id ? 'Restoring...' : 'Restore'}
                                </span>
                              </button>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <button
                              className="user-action-button"
                              onClick={() => setViewingLoan(loan)}
                              type="button"
                            >
                              <Eye size={15} strokeWidth={2.2} />
                              <span>View</span>
                            </button>

                            {canManageLoans ? (
                              <button
                                className="user-action-button"
                                disabled={processingLoanId === loan.id}
                                onClick={() => openEditModal(loan)}
                                type="button"
                              >
                                <Pencil size={15} strokeWidth={2.2} />
                                <span>Edit</span>
                              </button>
                            ) : null}

                            {canManageLoans ? (
                              <button
                                className="user-action-button settings-action-archive"
                                disabled={processingLoanId === loan.id}
                                onClick={() => handleArchive(loan)}
                                type="button"
                              >
                                <Archive size={15} strokeWidth={2.2} />
                                <span>
                                  {processingLoanId === loan.id ? 'Archiving...' : 'Archive'}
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
        <div className="user-modal-backdrop">
          <div className="user-modal loan-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Loan Form</p>
                <h3>{editingLoan ? 'Edit loan' : 'Add loan'}</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form loan-modal-form" onSubmit={handleSubmit}>
              <label className="user-modal-field loan-modal-field-wide" htmlFor="loan-employee">
                <span>Select Employee</span>
                <select
                  id="loan-employee"
                  name="employee_id"
                  onChange={handleChange}
                  required
                  value={formData.employee_id}
                >
                  <option value="">
                    {activeEmployees.length === 0 ? 'No active employees available' : 'Select employee'}
                  </option>
                  {activeEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.full_name} ({employee.employee_id})
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="loan-type">
                <span>Loan Type</span>
                <select
                  id="loan-type"
                  name="loan_type"
                  onChange={handleChange}
                  required
                  value={formData.loan_type}
                >
                  <option value="">Select loan type</option>
                  {loanTypes.map((loanType) => (
                    <option key={loanType.value} value={loanType.value}>
                      {loanType.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="loan-category">
                <span>Loan Category</span>
                <input
                  id="loan-category"
                  readOnly
                  type="text"
                  value={loanPreview.category}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-principal">
                <span>Principal Amount</span>
                <input
                  id="loan-principal"
                  min="0.01"
                  name="principal"
                  onChange={handleChange}
                  placeholder="Enter principal amount"
                  required
                  step="0.01"
                  type="number"
                  value={formData.principal}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-interest-rate">
                <span>Interest Rate (%)</span>
                <input
                  id="loan-interest-rate"
                  min="0"
                  name="interest_rate"
                  onChange={handleChange}
                  placeholder="Enter interest rate"
                  step="0.01"
                  type="number"
                  value={formData.interest_rate}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-number-of-months">
                <span>Number of Months</span>
                <input
                  id="loan-number-of-months"
                  min="1"
                  name="number_of_months"
                  onChange={handleChange}
                  placeholder="Enter number of months"
                  required
                  step="1"
                  type="number"
                  value={formData.number_of_months}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-start-date">
                <span>Start Date</span>
                <input
                  id="loan-start-date"
                  name="start_date"
                  onChange={handleChange}
                  required
                  type="date"
                  value={formData.start_date}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-end-date">
                <span>End Date</span>
                <input id="loan-end-date" readOnly type="text" value={loanPreview.end_date} />
              </label>

              <label className="user-modal-field" htmlFor="loan-total-amount">
                <span>Total Loan Amount</span>
                <input
                  id="loan-total-amount"
                  readOnly
                  type="text"
                  value={formatCurrency(loanPreview.total_amount)}
                />
              </label>

              <label className="user-modal-field" htmlFor="loan-monthly-deduction">
                <span>Monthly Deduction</span>
                <input
                  id="loan-monthly-deduction"
                  readOnly
                  type="text"
                  value={formatCurrency(loanPreview.monthly_deduction)}
                />
              </label>

              {editingLoan ? (
                <label className="user-modal-field" htmlFor="loan-status">
                  <span>Status</span>
                  <select
                    id="loan-status"
                    name="status"
                    onChange={handleChange}
                    value={formData.status}
                  >
                    <option value="Active">Active</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </label>
              ) : null}

              <label className="user-modal-field loan-modal-field-wide" htmlFor="loan-remarks">
                <span>Remarks</span>
                <textarea
                  id="loan-remarks"
                  name="remarks"
                  onChange={handleChange}
                  placeholder="Add loan notes or remarks"
                  rows={5}
                  value={formData.remarks}
                />
              </label>

              <div className="loan-computation-card loan-modal-field-wide">
                <p className="dashboard-card-label">Payroll Integration</p>
                <strong>
                  {loanPreview.category
                    ? `This loan will flow into ${
                        loanPreview.category === 'GSIS'
                          ? 'the GSIS deductions section'
                          : loanPreview.category === 'PAG-IBIG'
                            ? 'the PAG-IBIG deductions section'
                            : 'the Other deductions section'
                      }.`
                    : 'Select a loan type to preview which payroll deduction bucket it will use.'}
                </strong>
                <p>
                  Remaining balance is reduced each time payroll is generated for an eligible
                  month, and the loan switches to Completed automatically once the balance reaches
                  zero.
                </p>
              </div>

              {formError ? <p className="auth-error employee-modal-error">{formError}</p> : null}

              <div className="user-modal-actions employee-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving
                    ? editingLoan
                      ? 'Saving...'
                      : 'Adding...'
                    : editingLoan
                      ? 'Save changes'
                      : 'Add loan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <LoanDetailsModal loan={viewingLoan} onClose={() => setViewingLoan(null)} />
    </section>
  );
}
