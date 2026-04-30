import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { api } from '../../../services/api';

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(
    new Date(2026, index, 1),
  ),
}));

const DEDUCTION_LABELS = [
  ['gsis', 'GSIS'],
  ['hdmf', 'PAG-IBIG'],
  ['mp2', 'PAG-IBIG MP2'],
  ['phic_premium', 'PHILHEALTH'],
  ['wtax', 'W-TAX'],
  ['lr', 'GSIS CONSO LOAN'],
  ['policy_loan', 'GSIS POLICY LOAN'],
  ['emergency_loan', 'GSIS EMERGENCY LOAN'],
  ['oul_1', 'GSIS UOLI (1)'],
  ['oul_2', 'GSIS UOLI (2)'],
  ['oul_loan_1', 'GSIS UOLI LOAN (1)'],
  ['oul_loan_2', 'GSIS UOLI LOAN (2)'],
  ['gsis_housing_loan', 'GSIS HOUSING LOAN'],
  ['educational_loan', 'GSIS EDUCATIONAL LOAN'],
  ['compute_loan', 'GSIS Computer Loan'],
  ['gsis_mpl', 'GSIS MPL'],
  ['gfal', 'GSIS GFAL'],
  ['housing_loan', 'PAG-IBIG HOUSING LOAN'],
  ['hdmf_mpl', 'PAG-IBIG MPL'],
  ['lbp_salary_loan', 'LBP Salary Loan'],
  ['cola_disallowance', 'COLA DISALLOWANCE'],
  ['praise_disallowance', 'PRAISE DISALLOWANCE'],
  ['enp_mowel', 'ENRP MOWEL'],
  ['ucpb_salary_loan', 'UCPB SALARY LOAN'],
  ['mgbea_10', 'MG BEA - 10'],
];

function getCurrentMonthValue() {
  return String(new Date().getMonth() + 1);
}

function getCurrentYearValue() {
  return String(new Date().getFullYear());
}

function getYearOptions() {
  const currentYear = new Date().getFullYear();

  return Array.from({ length: 7 }, (_, index) => String(currentYear + 1 - index));
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatAmount(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function buildFallbackPeriodLabel(month, year) {
  const monthLabel =
    MONTH_OPTIONS.find((option) => option.value === String(month))?.label || 'Selected month';

  return `${monthLabel} ${year}`;
}

function getMonthName(month) {
  return MONTH_OPTIONS.find((option) => option.value === String(month))?.label || '';
}

function getLastDayOfMonth(year, month) {
  return new Date(Number(year), Number(month), 0).getDate();
}

function getEmptyPayslipData() {
  return {
    filters: {
      division_name: '',
    },
    generated_at: null,
    period: null,
    preview: false,
    row: null,
  };
}

function findMatchingPayslipHistoryItem(historyItems, month, year) {
  return (
    historyItems.find(
      (item) =>
        String(item?.period?.month || '') === String(month) &&
        String(item?.period?.year || '') === String(year),
    ) || null
  );
}

function buildEmployeeDisplayName(payslipRow, user) {
  if (payslipRow?.employee_name) {
    return payslipRow.employee_name;
  }
  if (user?.name) {
    return user.name;
  }
  return user?.username || 'Employee';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFileName(fileLabel, extension) {
  const safeLabel = String(fileLabel || 'my-payslip')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${safeLabel || 'my-payslip'}.${extension}`;
}

function downloadTextFile({ content, fileName, mimeType }) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = window.URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');

  downloadLink.href = objectUrl;
  downloadLink.download = fileName;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.URL.revokeObjectURL(objectUrl);
}

function buildPayslipDocumentHtml({
  payslipRow,
  periodLabel,
  selectedMonth,
  selectedYear,
  user,
}) {
  const monthName = getMonthName(selectedMonth);
  const lastDay = getLastDayOfMonth(selectedYear, selectedMonth);
  const employeeName = buildEmployeeDisplayName(payslipRow, user);
  const monthlySalary = Number(payslipRow?.compensation?.bscr) || 0;
  const pera = Number(payslipRow?.compensation?.pera) || 0;
  const totalComp = Number(payslipRow?.compensation?.total) || 0;
  const totalDeductions = Number(payslipRow?.deductions?.total) || 0;
  const netPay = Number(payslipRow?.net_pay) || 0;
  const halfPay = Math.round((netPay / 2) * 100) / 100;
  const secondHalf = Math.round((netPay - halfPay) * 100) / 100;
  const salaryRate = payslipRow?.meta?.salary_rate || 'Monthly';
  const division = payslipRow?.meta?.division || 'Not assigned';

  const deductionRows = DEDUCTION_LABELS.map(([key, label]) => {
    const value = Number(payslipRow?.deductions?.[key]) || 0;

    return `
      <tr>
        <td>${escapeHtml(label)}</td>
        <td class="is-number">${escapeHtml(formatAmount(value))}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payslip - ${escapeHtml(employeeName)}</title>
  <style>
    @media print {
      @page { margin: 12mm; size: auto; }
      body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    }
    body {
      color: #1f2937;
      font-family: Arial, Helvetica, sans-serif;
      margin: 24px;
    }
    .payslip-export-shell {
      margin: 0 auto;
      max-width: 820px;
    }
    .payslip-export-header {
      border-bottom: 2px solid #111827;
      margin-bottom: 20px;
      padding-bottom: 14px;
    }
    .payslip-export-header h1 {
      font-size: 24px;
      margin: 0 0 6px;
    }
    .payslip-export-header p {
      color: #4b5563;
      margin: 4px 0 0;
    }
    .payslip-export-meta {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      margin-bottom: 20px;
    }
    .payslip-export-card {
      background: #f8fafc;
      border: 1px solid #d7dfeb;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .payslip-export-card strong {
      display: block;
      font-size: 12px;
      letter-spacing: 0.08em;
      margin-bottom: 6px;
      text-transform: uppercase;
    }
    .payslip-export-card span {
      color: #1f2937;
      display: block;
      font-size: 15px;
      font-weight: 700;
    }
    .payslip-export-section {
      font-size: 15px;
      font-weight: 700;
      margin: 22px 0 10px;
    }
    .payslip-export-table {
      border-collapse: collapse;
      width: 100%;
    }
    .payslip-export-table th,
    .payslip-export-table td {
      border: 1px solid #cbd5e1;
      font-size: 12px;
      padding: 8px 10px;
      vertical-align: middle;
    }
    .payslip-export-table th {
      background: #e5eefb;
      text-align: left;
    }
    .payslip-export-table .is-number {
      text-align: right;
      white-space: nowrap;
    }
    .payslip-export-table .is-total td {
      background: #eef2ff;
      font-weight: 700;
    }
    .payslip-export-footer {
      margin-top: 24px;
      text-align: center;
    }
    .payslip-export-footer p {
      margin: 0;
    }
    .payslip-export-signatory {
      font-weight: 700;
      margin-top: 18px;
      text-transform: uppercase;
    }
    .payslip-export-signatory-title {
      font-size: 12px;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <div class="payslip-export-shell">
    <div class="payslip-export-header">
      <h1>My Payslip</h1>
      <p>Mines and Geosciences Bureau, Regional Office No. X</p>
      <p>Payroll period: ${escapeHtml(periodLabel)}</p>
      <p>Covered dates: ${escapeHtml(`${monthName} 1-${lastDay}, ${selectedYear}`)}</p>
    </div>

    <div class="payslip-export-meta">
      <div class="payslip-export-card">
        <strong>Employee</strong>
        <span>${escapeHtml(employeeName)}</span>
      </div>
      <div class="payslip-export-card">
        <strong>Division</strong>
        <span>${escapeHtml(division)}</span>
      </div>
      <div class="payslip-export-card">
        <strong>Salary Rate</strong>
        <span>${escapeHtml(salaryRate)}</span>
      </div>
      <div class="payslip-export-card">
        <strong>Net Pay</strong>
        <span>${escapeHtml(formatAmount(netPay))}</span>
      </div>
    </div>

    <div class="payslip-export-section">Compensation</div>
    <table class="payslip-export-table">
      <thead>
        <tr>
          <th>Description</th>
          <th class="is-number">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Monthly Salary</td>
          <td class="is-number">${escapeHtml(formatAmount(monthlySalary))}</td>
        </tr>
        <tr>
          <td>ACA/PERA</td>
          <td class="is-number">${escapeHtml(formatAmount(pera))}</td>
        </tr>
        <tr class="is-total">
          <td>Total Compensation</td>
          <td class="is-number">${escapeHtml(formatAmount(totalComp))}</td>
        </tr>
      </tbody>
    </table>

    <div class="payslip-export-section">Deductions</div>
    <table class="payslip-export-table">
      <thead>
        <tr>
          <th>Description</th>
          <th class="is-number">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${deductionRows}
        <tr class="is-total">
          <td>Total Deductions</td>
          <td class="is-number">${escapeHtml(formatAmount(totalDeductions))}</td>
        </tr>
      </tbody>
    </table>

    <div class="payslip-export-section">Net Pay Breakdown</div>
    <table class="payslip-export-table">
      <thead>
        <tr>
          <th>Description</th>
          <th class="is-number">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(`${monthName} 1-15`)}</td>
          <td class="is-number">${escapeHtml(formatAmount(halfPay))}</td>
        </tr>
        <tr>
          <td>${escapeHtml(`${monthName} 16-${lastDay}`)}</td>
          <td class="is-number">${escapeHtml(formatAmount(secondHalf))}</td>
        </tr>
        <tr class="is-total">
          <td>Net Take Home Pay</td>
          <td class="is-number">${escapeHtml(formatAmount(netPay))}</td>
        </tr>
      </tbody>
    </table>

    <div class="payslip-export-footer">
      <p>CERTIFIED TRUE AND CORRECT</p>
      <p class="payslip-export-signatory">DULCE A. GUALBERTO</p>
      <p class="payslip-export-signatory-title">
        Administrative Officer IV/OIC, Finance Section
      </p>
    </div>
  </div>
</body>
</html>`;
}

export default function MyPayslipPage({ user }) {
  const yearOptions = useMemo(() => getYearOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue);
  const [selectedYear, setSelectedYear] = useState(getCurrentYearValue);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [payslipData, setPayslipData] = useState(getEmptyPayslipData);

  useEffect(() => {
    let isMounted = true;

    const loadPayslip = async () => {
      const emptyPayslipData = getEmptyPayslipData();

      if (!user?.id) {
        if (isMounted) {
          setPayslipData(emptyPayslipData);
          setPageError('Unable to identify your account. Please log in again.');
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setPageError('');

      try {
        const historyResponse = await api.get('/payroll.php', {
          params: {
            history: true,
            self: true,
          },
        });
        const historyItems = Array.isArray(historyResponse.data?.history)
          ? historyResponse.data.history
          : [];
        const matchedHistoryItem = findMatchingPayslipHistoryItem(
          historyItems,
          selectedMonth,
          selectedYear,
        );

        if (!matchedHistoryItem) {
          if (!isMounted) {
            return;
          }

          setPayslipData(emptyPayslipData);
          return;
        }

        const detailResponse = await api.get('/payroll.php', {
          params: {
            history: true,
            payroll_id: matchedHistoryItem.payroll_id,
            self: true,
          },
        });
        const rows = Array.isArray(detailResponse.data?.rows) ? detailResponse.data.rows : [];

        if (!isMounted) {
          return;
        }

        setPayslipData({
          filters: detailResponse.data?.filters ?? emptyPayslipData.filters,
          generated_at:
            detailResponse.data?.generated_at ?? matchedHistoryItem.generated_at ?? null,
          period: detailResponse.data?.period ?? matchedHistoryItem.period ?? null,
          preview: false,
          row: rows[0] ?? null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setPayslipData(emptyPayslipData);
        setPageError(
          getRequestErrorMessage(error, 'Unable to load your payslip right now.'),
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPayslip();

    return () => {
      isMounted = false;
    };
  }, [refreshNonce, selectedMonth, selectedYear, user?.id]);

  const payslipRow = payslipData.row;
  const displayedMonth = payslipData.period?.month || selectedMonth;
  const displayedYear = payslipData.period?.year || selectedYear;
  const periodLabel =
    payslipData.period?.label || buildFallbackPeriodLabel(displayedMonth, displayedYear);

  const handlePdfExport = () => {
    if (!payslipRow) {
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to export the payslip PDF.');
      return;
    }

    setPageError('');
    printWindow.document.open();
    printWindow.document.write(
      buildPayslipDocumentHtml({
        payslipRow,
        periodLabel,
        selectedMonth: displayedMonth,
        selectedYear: displayedYear,
        user,
      }),
    );
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
  };

  const handleExcelExport = () => {
    if (!payslipRow) {
      return;
    }

    const employeeName = buildEmployeeDisplayName(payslipRow, user);

    downloadTextFile({
      content: `\ufeff${buildPayslipDocumentHtml({
        payslipRow,
        periodLabel,
        selectedMonth: displayedMonth,
        selectedYear: displayedYear,
        user,
      })}`,
      fileName: buildFileName(`${employeeName} ${periodLabel} payslip`, 'xls'),
      mimeType: 'application/vnd.ms-excel;charset=utf-8;',
    });
  };

  const monthName = getMonthName(displayedMonth);
  const lastDay = getLastDayOfMonth(displayedYear, displayedMonth);

  return (
    <section className="payroll-page payslip-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>My Payslip</h2>
        </div>
        <p className="dashboard-section-copy">
          Review your compensation, deductions, and net pay for the latest approved
          payroll saved in the selected month.
        </p>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>View a payroll period</h3>
          <p className="payroll-control-note">
            Change the month or year to load the most recent approved payslip saved for
            that period.
          </p>
        </div>

        <div className="payroll-filter-toolbar">
          <label className="payroll-filter-field" htmlFor="my-payslip-month">
            <span>Month</span>
            <select
              disabled={isLoading}
              id="my-payslip-month"
              onChange={(event) => setSelectedMonth(event.target.value)}
              value={selectedMonth}
            >
              {MONTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="payroll-filter-field" htmlFor="my-payslip-year">
            <span>Year</span>
            <select
              disabled={isLoading}
              id="my-payslip-year"
              onChange={(event) => setSelectedYear(event.target.value)}
              value={selectedYear}
            >
              {yearOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <div className="payroll-filter-toolbar-actions payroll-filter-toolbar-actions-end">
            <button
              className="user-management-add"
              disabled={isLoading}
              onClick={() => setRefreshNonce((currentValue) => currentValue + 1)}
              type="button"
            >
              <RefreshCw size={16} strokeWidth={2.2} />
              <span>{isLoading ? 'Refreshing...' : 'Refresh Payslip'}</span>
            </button>

            {payslipRow ? (
              <>
                <button
                  className="attendance-action-button"
                  disabled={isLoading}
                  onClick={handlePdfExport}
                  type="button"
                >
                  <Printer size={16} strokeWidth={2.2} />
                  <span>Export PDF</span>
                </button>

                <button
                  className="attendance-action-button"
                  disabled={isLoading}
                  onClick={handleExcelExport}
                  type="button"
                >
                  <FileSpreadsheet size={16} strokeWidth={2.2} />
                  <span>Export Excel</span>
                </button>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {isLoading ? (
        <section className="payroll-table-card">
          <div className="payslip-empty-state">
            <strong>Loading payslip details...</strong>
            <p>Fetching your payroll breakdown for {periodLabel}.</p>
          </div>
        </section>
      ) : !payslipRow ? (
        <section className="payroll-table-card">
          <div className="payslip-empty-state">
            <strong>No approved payslip available</strong>
            <p>
              No finalized payroll has been approved for {periodLabel} yet for the employee
              record linked to this account.
            </p>
          </div>
        </section>
      ) : (
        <div className="payslip-form-wrapper">
          <div
            className="payslip-form-container"

          >
            {/* Header */}
            <div className="payslip-form-header">
              <img
                src={`${process.env.PUBLIC_URL}/MGB-logo.png`}
                alt="MGB Logo"
                className="payslip-form-logo"
              />
              <div className="payslip-form-org">
                Mines and Geosciences Bureau, Regional Office No. X
              </div>
              <div className="payslip-form-title">PAYSLIP</div>
              <div className="payslip-form-period">
                For the period {monthName} 1-{lastDay}, {displayedYear}
              </div>
            </div>

            {/* Employee Name */}
            <div className="payslip-form-employee-name">
              {buildEmployeeDisplayName(payslipRow, user)}
            </div>

            {/* Compensation */}
            <div className="payslip-form-row" style={{ marginTop: '10px' }}>
              <span className="payslip-form-label">MONTHLY SALARY</span>
              <span className="payslip-form-value">
                {formatAmount(payslipRow?.compensation?.bscr)}
              </span>
            </div>
            <div className="payslip-form-row">
              <span className="payslip-form-label">ACA/PERA</span>
              <span className="payslip-form-value">
                {formatAmount(payslipRow?.compensation?.pera)}
              </span>
            </div>
            <div className="payslip-form-row payslip-form-total-salary">
              <span className="payslip-form-label"></span>
              <span className="payslip-form-value">
                {formatAmount(payslipRow?.compensation?.total)}
              </span>
            </div>

            {/* Deductions */}
            <div className="payslip-form-deductions">
              <div className="payslip-form-section-title">DEDUCTIONS:</div>
              {DEDUCTION_LABELS.map(([key, label]) => {
                const val = Number(payslipRow?.deductions?.[key]) || 0;
                return (
                  <div className="payslip-form-row" key={key}>
                    <span className="payslip-form-label">{label}</span>
                    <span className="payslip-form-value">{formatAmount(val)}</span>
                  </div>
                );
              })}
            </div>

            {/* Total Deductions */}
            <div className="payslip-form-row payslip-form-total-deductions">
              <span className="payslip-form-label">TOTAL DEDUCTIONS</span>
              <span className="payslip-form-value">
                {formatAmount(payslipRow?.deductions?.total)}
              </span>
            </div>

            {/* Net Take Home Pay */}
            <div className="payslip-form-row payslip-form-net-pay">
              <span className="payslip-form-label payslip-form-net-label">
                NET TAKE HOME PAY
              </span>
              <span className="payslip-form-value payslip-form-net-amount">
                {formatAmount(payslipRow?.net_pay)}
              </span>
            </div>

            {/* Period Breakdown */}
            <div className="payslip-form-period-amounts">
              <div className="payslip-form-row">
                <span className="payslip-form-label">{monthName} 1-15</span>
                <span className="payslip-form-value">
                  {formatAmount(
                    Math.round(((Number(payslipRow?.net_pay) || 0) / 2) * 100) / 100,
                  )}
                </span>
              </div>
              <div className="payslip-form-row">
                <span className="payslip-form-label">
                  {monthName} 16-{lastDay}
                </span>
                <span className="payslip-form-value">
                  {formatAmount(
                    Math.round(
                      ((Number(payslipRow?.net_pay) || 0) -
                        Math.round(((Number(payslipRow?.net_pay) || 0) / 2) * 100) /
                        100) *
                      100,
                    ) / 100,
                  )}
                </span>
              </div>
            </div>

            {/* Certification */}
            <div className="payslip-form-certification">
              CERTIFIED TRUE AND CORRECT
            </div>

            {/* Signature */}
            <div className="payslip-form-signature">
              <div className="payslip-form-signature-name">DULCE A. GUALBERTO</div>
              <div className="payslip-form-signature-title">
                Administrative Officer IV/OIC, Finance Section
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
