import React, { useEffect, useMemo, useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { api } from '../../../services/api';

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(
    new Date(2026, index, 1),
  ),
}));

const DEFAULT_PAYROLL_COLUMNS = {
  basic_information: [
    { key: 'sequence', label: 'No.' },
    { key: 'employee_name', label: 'Employee Name' },
    { key: 'designation', label: 'Designation' },
  ],
  compensation: [
    { key: 'bscr', label: 'BSCR (Basic Salary)' },
    { key: 'pera', label: 'PERA' },
  ],
  deductions: [
    {
      group_key: 'statutory',
      label: 'STATUTORY',
      columns: [
        { key: 'gsis', label: 'GSIS' },
        { key: 'hdmf', label: 'PAG-IBIG' },
        { key: 'mp2', label: 'PAG-IBIG MP2' },
        { key: 'phic_premium', label: 'PHILHEALTH' },
        { key: 'wtax', label: 'W-TAX' },
      ],
    },
    {
      group_key: 'gsis_loans',
      label: 'GSIS LOANS',
      columns: [
        { key: 'lr', label: 'GSIS CONSO LOAN' },
        { key: 'policy_loan', label: 'GSIS POLICY LOAN' },
        { key: 'emergency_loan', label: 'GSIS EMERGENCY LOAN' },
        { key: 'oul_1', label: 'GSIS OUL (1)' },
        { key: 'oul_2', label: 'GSIS OUL (2)' },
        { key: 'oul_loan_1', label: 'GSIS OUL LOAN (1)' },
        { key: 'oul_loan_2', label: 'GSIS OUL LOAN (2)' },
        { key: 'gsis_housing_loan', label: 'GSIS HOUSING LOAN' },
        { key: 'educational_loan', label: 'GSIS EDUCATIONAL LOAN' },
        { key: 'compute_loan', label: 'GSIS COMPUTE LOAN' },
        { key: 'gsis_mpl', label: 'GSIS MPL' },
        { key: 'gfal', label: 'GSIS GFAL' },
      ],
    },
    {
      group_key: 'pagibig_loans',
      label: 'PAG-IBIG LOANS',
      columns: [
        { key: 'housing_loan', label: 'PAG-IBIG HOUSING LOAN' },
        { key: 'hdmf_mpl', label: 'PAG-IBIG MPL' },
      ],
    },
    {
      group_key: 'other',
      label: 'OTHER',
      columns: [
        { key: 'lbp_salary_loan', label: 'LBP Salary Loan' },
        { key: 'cola_disallowance', label: 'COLA DISALLOWANCE' },
        { key: 'praise_disallowance', label: 'PRAISE DISALLOWANCE' },
        { key: 'enp_mowel', label: 'ENP MOWEL' },
        { key: 'ucpb_salary_loan', label: 'UCPB SALARY LOAN' },
        { key: 'mgbea_10', label: 'MGBEA - 10' },
      ],
    },
  ],
  net_pay: { key: 'net_pay', label: 'Net Pay' },
  signature: { key: 'signature', label: 'Signature' },
};

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function getYearOptions(historyItems = []) {
  const currentYear = new Date().getFullYear();
  const discoveredYears = historyItems
    .map((item) => String(item.period?.year || ''))
    .filter(Boolean);
  const fallbackYears = Array.from({ length: 7 }, (_, index) => String(currentYear + 1 - index));

  return Array.from(new Set([...discoveredYears, ...fallbackYears])).sort(
    (leftYear, rightYear) => Number(rightYear) - Number(leftYear),
  );
}

function formatSummaryCurrency(value) {
  return new Intl.NumberFormat('en-PH', {
    currency: 'PHP',
    minimumFractionDigits: 2,
    style: 'currency',
  }).format(Number(value) || 0);
}

function formatTableAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatGeneratedAt(value) {
  if (!value) {
    return 'Not generated yet';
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

function flattenDeductionColumns(columns) {
  return (columns?.deductions ?? []).flatMap((group) => group.columns ?? []);
}

function buildDefaultPayrollDetails() {
  return {
    columns: DEFAULT_PAYROLL_COLUMNS,
    filters: {
      division_id: null,
      division_name: '',
    },
    generated_at: null,
    grand_totals: {
      compensation: { bscr: 0, pera: 0, total: 0 },
      deductions: { total: 0 },
      net_pay: 0,
    },
    payroll_id: null,
    period: null,
    preview: false,
    row_count: 0,
    rows: [],
  };
}

export default function PayrollHistoryPage() {
  const [historyItems, setHistoryItems] = useState([]);
  const [selectedPayrollId, setSelectedPayrollId] = useState('');
  const [payrollDetails, setPayrollDetails] = useState(buildDefaultPayrollDetails);
  const [selectedDivisionId, setSelectedDivisionId] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      setIsLoadingHistory(true);
      setPageError('');

      try {
        const response = await api.get('/payroll.php', {
          params: {
            history: true,
          },
        });

        if (!isMounted) {
          return;
        }

        setHistoryItems(Array.isArray(response.data?.history) ? response.data.history : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setHistoryItems([]);
        setPageError(getRequestErrorMessage(error, 'Unable to load payroll history right now.'));
      } finally {
        if (isMounted) {
          setIsLoadingHistory(false);
        }
      }
    };

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  const divisionOptions = useMemo(() => {
    const optionMap = new Map();

    historyItems.forEach((item) => {
      const optionKey = String(item.division_id ?? 'all');

      if (!optionMap.has(optionKey)) {
        optionMap.set(optionKey, {
          label: item.division_name || 'All Divisions',
          value: optionKey,
        });
      }
    });

    return Array.from(optionMap.values()).sort((leftOption, rightOption) =>
      leftOption.label.localeCompare(rightOption.label, 'en'),
    );
  }, [historyItems]);

  const yearOptions = useMemo(() => getYearOptions(historyItems), [historyItems]);

  const filteredHistoryItems = useMemo(
    () =>
      historyItems.filter((item) => {
        if (
          selectedDivisionId !== 'all' &&
          String(item.division_id ?? 'all') !== selectedDivisionId
        ) {
          return false;
        }

        if (selectedMonth !== 'all' && String(item.period?.month || '') !== selectedMonth) {
          return false;
        }

        if (selectedYear !== 'all' && String(item.period?.year || '') !== selectedYear) {
          return false;
        }

        return true;
      }),
    [historyItems, selectedDivisionId, selectedMonth, selectedYear],
  );

  useEffect(() => {
    if (filteredHistoryItems.length === 0) {
      setSelectedPayrollId('');
      setPayrollDetails(buildDefaultPayrollDetails());
      return;
    }

    const isSelectedPayrollVisible = filteredHistoryItems.some(
      (item) => String(item.payroll_id) === String(selectedPayrollId),
    );

    if (!isSelectedPayrollVisible) {
      setSelectedPayrollId(String(filteredHistoryItems[0].payroll_id));
    }
  }, [filteredHistoryItems, selectedPayrollId]);

  useEffect(() => {
    if (!selectedPayrollId) {
      return;
    }

    let isMounted = true;

    const loadPayrollDetails = async () => {
      setIsLoadingDetails(true);
      setPageError('');

      try {
        const response = await api.get('/payroll.php', {
          params: {
            history: true,
            payroll_id: selectedPayrollId,
          },
        });

        if (!isMounted) {
          return;
        }

        setPayrollDetails({
          ...buildDefaultPayrollDetails(),
          ...response.data,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setPayrollDetails(buildDefaultPayrollDetails());
        setPageError(getRequestErrorMessage(error, 'Unable to load the selected payroll run.'));
      } finally {
        if (isMounted) {
          setIsLoadingDetails(false);
        }
      }
    };

    loadPayrollDetails();

    return () => {
      isMounted = false;
    };
  }, [selectedPayrollId]);

  const selectedHistoryItem =
    filteredHistoryItems.find((item) => String(item.payroll_id) === String(selectedPayrollId)) ||
    null;
  const deductionColumns = flattenDeductionColumns(payrollDetails.columns);

  return (
    <section className="payroll-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Payroll History</h2>
        </div>
      </div>

      <div className="payroll-summary-grid">
        <article className="dashboard-card payroll-summary-card dashboard-card-primary">
          <p className="dashboard-card-label">Saved Payroll Runs</p>
          <h2>{filteredHistoryItems.length}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Selected Period</p>
          <h2>{payrollDetails.period?.label || 'No run selected'}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Employees Included</p>
          <h2>{payrollDetails.row_count || 0}</h2>
        </article>

        <article className="dashboard-card payroll-summary-card">
          <p className="dashboard-card-label">Net Payroll</p>
          <h2>{formatSummaryCurrency(payrollDetails.grand_totals?.net_pay)}</h2>
        </article>
      </div>

      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>Browse saved payroll runs</h3>
          <p className="payroll-control-note">
            Filter by division or payroll period, then open a saved run to review its stored rows.
          </p>
        </div>

        <div className="payroll-filter-toolbar">
          <label className="payroll-filter-field" htmlFor="payroll-history-division">
            <span>Division</span>
            <select
              id="payroll-history-division"
              onChange={(event) => setSelectedDivisionId(event.target.value)}
              value={selectedDivisionId}
            >
              <option value="all">All divisions</option>
              {divisionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-history-month">
            <span>Month</span>
            <select
              id="payroll-history-month"
              onChange={(event) => setSelectedMonth(event.target.value)}
              value={selectedMonth}
            >
              <option value="all">All months</option>
              {MONTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="payroll-history-year">
            <span>Year</span>
            <select
              id="payroll-history-year"
              onChange={(event) => setSelectedYear(event.target.value)}
              value={selectedYear}
            >
              <option value="all">All years</option>
              {yearOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <button
            className="attendance-action-button"
            disabled={isLoadingHistory}
            onClick={() => {
              setSelectedDivisionId('all');
              setSelectedMonth('all');
              setSelectedYear('all');
            }}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Reset Filters</span>
          </button>
        </div>
      </section>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="payroll-table-card">
        <div className="payroll-table-scroll">
          <table className="payroll-table">
            <thead>
              <tr>
                <th>Payroll Period</th>
                <th>Division</th>
                <th>Employees</th>
                <th>Total Compensation</th>
                <th>Total Deductions</th>
                <th>Net Payroll</th>
                <th>Generated At</th>
                <th>Generated By</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {isLoadingHistory ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={9}>
                    Loading payroll history...
                  </td>
                </tr>
              ) : filteredHistoryItems.length === 0 ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={9}>
                    No payroll history matched the selected filters.
                  </td>
                </tr>
              ) : (
                filteredHistoryItems.map((item) => {
                  const isActive = String(item.payroll_id) === String(selectedPayrollId);
                  const generatedBy = [item.generated_by_actor_name, item.generated_by_actor_role]
                    .filter(Boolean)
                    .join(' • ');

                  return (
                    <tr key={item.payroll_id}>
                      <td>
                        <strong>{item.period?.label || 'Unknown period'}</strong>
                      </td>
                      <td>{item.division_name || 'All Divisions'}</td>
                      <td className="payroll-number-cell">{item.row_count || 0}</td>
                      <td className="payroll-number-cell">
                        {formatSummaryCurrency(item.grand_totals?.compensation?.total)}
                      </td>
                      <td className="payroll-number-cell">
                        {formatSummaryCurrency(item.grand_totals?.deductions?.total)}
                      </td>
                      <td className="payroll-number-cell payroll-net-cell">
                        {formatSummaryCurrency(item.grand_totals?.net_pay)}
                      </td>
                      <td>{formatGeneratedAt(item.generated_at)}</td>
                      <td>{generatedBy || 'Unknown user'}</td>
                      <td>
                        <button
                          className={`attendance-action-button${isActive ? ' is-active' : ''}`}
                          onClick={() => setSelectedPayrollId(String(item.payroll_id))}
                          type="button"
                        >
                          <Eye size={16} strokeWidth={2.2} />
                          <span>{isActive ? 'Viewing' : 'View'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="payroll-control-card" style={{ marginTop: '1.5rem' }}>
        <div className="payroll-control-copy">
          <h3>Selected payroll run</h3>
          <p className="payroll-control-note">
            {selectedHistoryItem
              ? `${selectedHistoryItem.period?.label || 'Selected period'} • ${selectedHistoryItem.division_name || 'All Divisions'}`
              : 'Choose a payroll run above to inspect the saved employee rows.'}
          </p>
        </div>

        <div className="payroll-filter-summary">
          <div className="payroll-filter-summary-item">
            <span>Division</span>
            <strong>{payrollDetails.filters?.division_name || 'Not selected'}</strong>
          </div>

          <div className="payroll-filter-summary-item">
            <span>Payroll Period</span>
            <strong>{payrollDetails.period?.label || 'Not selected'}</strong>
          </div>

          <div className="payroll-filter-summary-item">
            <span>Generated</span>
            <strong>{formatGeneratedAt(payrollDetails.generated_at)}</strong>
          </div>
        </div>
      </section>

      <section className="payroll-table-card">
        <div className="payroll-table-scroll">
          <table className="payroll-table">
            <thead>
              <tr>
                <th colSpan={3}>Basic Information</th>
                <th colSpan={2}>Compensation</th>
                <th colSpan={deductionColumns.length}>Deductions</th>
                <th rowSpan={3}>{payrollDetails.columns.net_pay?.label || 'Net Pay'}</th>
                <th rowSpan={3}>{payrollDetails.columns.signature?.label || 'Signature'}</th>
              </tr>

              <tr>
                {(payrollDetails.columns.basic_information ?? []).map((column) => (
                  <th key={column.key} rowSpan={2}>
                    {column.label}
                  </th>
                ))}

                {(payrollDetails.columns.compensation ?? []).map((column) => (
                  <th key={column.key} rowSpan={2}>
                    {column.label}
                  </th>
                ))}

                {(payrollDetails.columns.deductions ?? []).map((group) => (
                  <th colSpan={group.columns?.length || 1} key={group.group_key}>
                    {group.label}
                  </th>
                ))}
              </tr>

              <tr>
                {deductionColumns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {isLoadingDetails ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={3 + 2 + deductionColumns.length + 2}>
                    Loading saved payroll details...
                  </td>
                </tr>
              ) : payrollDetails.rows.length === 0 ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={3 + 2 + deductionColumns.length + 2}>
                    {selectedPayrollId
                      ? 'No saved employee rows were found for this payroll run.'
                      : 'Select a payroll run from the history table above.'}
                  </td>
                </tr>
              ) : (
                payrollDetails.rows.map((row) => (
                  <tr key={`${row.meta?.employee_id || row.employee_name}-${row.sequence}`}>
                    <td>{row.sequence}</td>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{row.employee_name}</strong>
                        <small>{row.meta?.employee_id || 'No employee ID'}</small>
                      </div>
                    </td>
                    <td>{row.designation || 'No designation'}</td>

                    {(payrollDetails.columns.compensation ?? []).map((column) => (
                      <td className="payroll-number-cell" key={column.key}>
                        {formatTableAmount(row.compensation?.[column.key])}
                      </td>
                    ))}

                    {deductionColumns.map((column) => (
                      <td className="payroll-number-cell" key={column.key}>
                        {formatTableAmount(row.deductions?.[column.key])}
                      </td>
                    ))}

                    <td className="payroll-number-cell payroll-net-cell">
                      {formatTableAmount(row.net_pay)}
                    </td>
                    <td className="payroll-signature-cell">
                      {row.signature?.data_url ? (
                        <img
                          alt={`${row.employee_name} signature`}
                          className="payroll-signature-image"
                          src={row.signature.data_url}
                        />
                      ) : (
                        <div className="payroll-signature-placeholder" />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            <tfoot>
              <tr className="payroll-grand-total-row">
                <td colSpan={3}>Grand Total</td>

                {(payrollDetails.columns.compensation ?? []).map((column) => (
                  <td className="payroll-number-cell" key={column.key}>
                    {formatTableAmount(payrollDetails.grand_totals.compensation?.[column.key])}
                  </td>
                ))}

                {deductionColumns.map((column) => (
                  <td className="payroll-number-cell" key={column.key}>
                    {formatTableAmount(payrollDetails.grand_totals.deductions?.[column.key])}
                  </td>
                ))}

                <td className="payroll-number-cell payroll-net-cell">
                  {formatTableAmount(payrollDetails.grand_totals.net_pay)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="payroll-table-footer">
          <div className="payroll-table-summary">
            <span>Total Compensation</span>
            <strong>{formatSummaryCurrency(payrollDetails.grand_totals.compensation?.total)}</strong>
          </div>

          <div className="payroll-table-summary">
            <span>Total Deductions</span>
            <strong>{formatSummaryCurrency(payrollDetails.grand_totals.deductions?.total)}</strong>
          </div>

          <div className="payroll-table-summary">
            <span>Net Pay</span>
            <strong>{formatSummaryCurrency(payrollDetails.grand_totals.net_pay)}</strong>
          </div>
        </div>
      </section>
    </section>
  );
}
