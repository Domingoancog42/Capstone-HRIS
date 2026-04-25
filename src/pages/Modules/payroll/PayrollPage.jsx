import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Printer, RefreshCw } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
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

const amountFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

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

function formatTableAmount(value) {
  return amountFormatter.format(Number(value) || 0);
}

function formatSummaryCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function flattenDeductionColumns(columns) {
  return (columns?.deductions ?? []).flatMap((group) => group.columns ?? []);
}

function buildFileName(periodLabel, extension) {
  const safeLabel = String(periodLabel || 'payroll')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${safeLabel || 'payroll'}.${extension}`;
}

function buildPayrollTableMarkup(payrollData) {
  const columns = payrollData?.columns ?? DEFAULT_PAYROLL_COLUMNS;
  const basicColumns = columns.basic_information ?? [];
  const compensationColumns = columns.compensation ?? [];
  const deductionGroups = columns.deductions ?? [];
  const deductionColumns = flattenDeductionColumns(columns);
  const rows = Array.isArray(payrollData?.rows) ? payrollData.rows : [];
  const totals = payrollData?.grand_totals ?? {};

  const headerRowOne = `
    <tr>
      <th colspan="${basicColumns.length}">Basic Information</th>
      <th colspan="${compensationColumns.length}">Compensation</th>
      <th colspan="${deductionColumns.length}">Deductions</th>
      <th rowspan="3">${escapeHtml(columns.net_pay?.label || 'Net Pay')}</th>
    </tr>
  `;

  const headerRowTwo = `
    <tr>
      ${basicColumns
        .map((column) => `<th rowspan="2">${escapeHtml(column.label)}</th>`)
        .join('')}
      ${compensationColumns
        .map((column) => `<th rowspan="2">${escapeHtml(column.label)}</th>`)
        .join('')}
      ${deductionGroups
        .map(
          (group) =>
            `<th colspan="${group.columns?.length || 1}">${escapeHtml(group.label)}</th>`,
        )
        .join('')}
    </tr>
  `;

  const headerRowThree = `
    <tr>
      ${deductionColumns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('')}
    </tr>
  `;

  const rowMarkup = rows
    .map((row) => {
      return `
        <tr>
          ${basicColumns
            .map((column) => {
              const value =
                column.key === 'sequence'
                  ? row.sequence
                  : column.key === 'employee_name'
                    ? row.employee_name
                    : row[column.key];

              return `<td>${escapeHtml(value)}</td>`;
            })
            .join('')}
          ${compensationColumns
            .map(
              (column) =>
                `<td class="is-number">${formatTableAmount(row.compensation?.[column.key])}</td>`,
            )
            .join('')}
          ${deductionColumns
            .map(
              (column) =>
                `<td class="is-number">${formatTableAmount(row.deductions?.[column.key])}</td>`,
            )
            .join('')}
          <td class="is-number is-net">${formatTableAmount(row.net_pay)}</td>
        </tr>
      `;
    })
    .join('');

  const grandTotalMarkup = `
    <tr class="grand-total-row">
      <td colspan="${basicColumns.length}">Grand Total</td>
      ${compensationColumns
        .map(
          (column) =>
            `<td class="is-number">${formatTableAmount(totals.compensation?.[column.key])}</td>`,
        )
        .join('')}
      ${deductionColumns
        .map(
          (column) =>
            `<td class="is-number">${formatTableAmount(totals.deductions?.[column.key])}</td>`,
        )
        .join('')}
      <td class="is-number is-net">${formatTableAmount(totals.net_pay)}</td>
    </tr>
  `;

  return `
    <table class="payroll-export-table">
      <thead>
        ${headerRowOne}
        ${headerRowTwo}
        ${headerRowThree}
      </thead>
      <tbody>
        ${
          rowMarkup ||
          `<tr><td colspan="${basicColumns.length + compensationColumns.length + deductionColumns.length + 1}" class="empty-state">No payroll rows available for the selected period.</td></tr>`
        }
      </tbody>
      <tfoot>
        ${grandTotalMarkup}
      </tfoot>
    </table>
  `;
}

function buildPayrollDocumentHtml(payrollData) {
  const divisionLabel = payrollData?.filters?.division_name || 'Not selected';

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(payrollData?.period?.label || 'Payroll')}</title>
        <style>
          body {
            color: #111827;
            font-family: Arial, Helvetica, sans-serif;
            margin: 24px;
          }
          .payroll-export-header {
            align-items: flex-start;
            display: flex;
            gap: 18px;
            justify-content: space-between;
            margin-bottom: 18px;
          }
          .payroll-export-header h1 {
            font-size: 22px;
            margin: 0 0 6px;
          }
          .payroll-export-header p {
            color: #4b5563;
            margin: 0;
          }
          .payroll-export-meta {
            text-align: right;
          }
          .payroll-export-meta strong {
            display: block;
            margin-bottom: 4px;
          }
          .payroll-export-table {
            border-collapse: collapse;
            table-layout: fixed;
            width: 100%;
          }
          .payroll-export-table th,
          .payroll-export-table td {
            border: 1px solid #111827;
            font-size: 11px;
            padding: 7px 6px;
            vertical-align: middle;
          }
          .payroll-export-table thead th {
            background: #f3f4f6;
            font-weight: 700;
            text-align: center;
          }
          .payroll-export-table .is-number {
            text-align: right;
            white-space: nowrap;
          }
          .payroll-export-table .is-net {
            font-weight: 700;
          }
          .grand-total-row td {
            background: #eef2ff;
            font-weight: 700;
          }
          .empty-state {
            color: #6b7280;
            padding: 16px 12px;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="payroll-export-header">
          <div>
            <h1>Generate Payroll</h1>
            <p>Division: ${escapeHtml(divisionLabel)}</p>
            <p>Payroll period: ${escapeHtml(payrollData?.period?.label || 'Not selected')}</p>
            <p>Employees included: ${escapeHtml(payrollData?.row_count || 0)}</p>
          </div>
          <div class="payroll-export-meta">
            <strong>Generated</strong>
            <span>${escapeHtml(formatGeneratedAt(payrollData?.generated_at))}</span>
          </div>
        </div>
        ${buildPayrollTableMarkup(payrollData)}
      </body>
    </html>
  `;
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

async function fetchDivisionsFromApi() {
  const response = await api.get('/divisions.php');

  return Array.isArray(response.data?.divisions)
    ? response.data.divisions.map((division) => ({
        ...division,
        is_archived: Number(division.is_archived) === 1,
      }))
    : [];
}

async function fetchPayrollFromApi(month, year, divisionId) {
  const response = await api.get('/payroll.php', {
    params: { division_id: divisionId, month, year },
  });

  return {
    assumptions: response.data?.assumptions ?? {},
    columns: response.data?.columns ?? DEFAULT_PAYROLL_COLUMNS,
    filters: response.data?.filters ?? {
      division_id: null,
      division_name: '',
    },
    generated_at: response.data?.generated_at ?? null,
    grand_totals: response.data?.grand_totals ?? {
      compensation: { bscr: 0, pera: 0, total: 0 },
      deductions: { total: 0 },
      net_pay: 0,
    },
    period: response.data?.period ?? null,
    row_count: Number(response.data?.row_count) || 0,
    rows: Array.isArray(response.data?.rows) ? response.data.rows : [],
  };
}

export default function PayrollPage() {
  const location = useLocation();
  const yearOptions = useMemo(() => getYearOptions(), []);
  const [divisions, setDivisions] = useState([]);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue);
  const [selectedYear, setSelectedYear] = useState(getCurrentYearValue);
  const [selectedDivisionId, setSelectedDivisionId] = useState('');
  const [payrollData, setPayrollData] = useState({
    assumptions: {},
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
    period: null,
    row_count: 0,
    rows: [],
  });
  const [modalError, setModalError] = useState('');
  const [pageError, setPageError] = useState('');
  const [isLoadingDivisions, setIsLoadingDivisions] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasGeneratedPayroll, setHasGeneratedPayroll] = useState(false);
  const activeDivisions = useMemo(
    () => divisions.filter((division) => !division.is_archived),
    [divisions],
  );
  const isAdminPayrollRoute = location.pathname.startsWith('/dashboard/payroll');
  const hasRows = payrollData.rows.length > 0;
  const deductionColumns = flattenDeductionColumns(payrollData.columns);
  const emptyStateMessage = hasGeneratedPayroll
    ? 'No active employees matched the selected division and payroll period.'
    : 'No payroll generated yet. Click Generate Payroll, then choose a division, month, and year.';

  useEffect(() => {
    let isMounted = true;

    const loadDivisions = async () => {
      setIsLoadingDivisions(true);
      setPageError('');

      try {
        const nextDivisions = await fetchDivisionsFromApi();

        if (!isMounted) {
          return;
        }

        const firstActiveDivision = nextDivisions.find((division) => !division.is_archived);
        setDivisions(nextDivisions);
        setSelectedDivisionId((currentValue) =>
          currentValue || (firstActiveDivision ? String(firstActiveDivision.id) : ''),
        );
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setPageError(getRequestErrorMessage(error, 'Unable to load divisions right now.'));
      } finally {
        if (isMounted) {
          setIsLoadingDivisions(false);
        }
      }
    };

    loadDivisions();

    return () => {
      isMounted = false;
    };
  }, []);

  const loadPayroll = async ({ divisionId, month, year }) => {
    setIsGenerating(true);
    setIsLoading(true);
    setModalError('');
    setPageError('');

    Swal.fire({
      allowEscapeKey: false,
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
      icon: 'info',
      showConfirmButton: false,
      text: 'Please wait while payroll is being generated.',
      title: 'Processing payroll...',
    });

    try {
      const nextPayrollData = await fetchPayrollFromApi(month, year, divisionId);
      setPayrollData(nextPayrollData);
      setHasGeneratedPayroll(true);
      setIsGenerateModalOpen(false);
    } catch (error) {
      setModalError(getRequestErrorMessage(error, 'Unable to generate payroll right now.'));
    } finally {
      Swal.close();
      setIsLoading(false);
      setIsGenerating(false);
    }
  };

  const openGenerateModal = () => {
    if (isLoadingDivisions || activeDivisions.length === 0) {
      return;
    }

    setModalError('');
    setIsGenerateModalOpen(true);
  };

  const closeGenerateModal = () => {
    if (isGenerating) {
      return;
    }

    setModalError('');
    setIsGenerateModalOpen(false);
  };

  const handleGeneratePayroll = async (event) => {
    event.preventDefault();

    if (!selectedDivisionId) {
      setModalError('Please select a division.');
      return;
    }

    await loadPayroll({
      divisionId: selectedDivisionId,
      month: selectedMonth,
      year: selectedYear,
    });
  };

  const handleExcelExport = () => {
    if (!hasRows) {
      return;
    }

    downloadTextFile({
      content: `\ufeff${buildPayrollDocumentHtml(payrollData)}`,
      fileName: buildFileName(
        `${payrollData.filters?.division_name || 'division'} ${payrollData.period?.label || 'payroll'}`,
        'xls',
      ),
      mimeType: 'application/vnd.ms-excel;charset=utf-8;',
    });
  };

  const handlePdfExport = () => {
    if (!hasRows) {
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to export the payroll PDF.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(buildPayrollDocumentHtml(payrollData));
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 350);
  };

  const handleManualPayroll = async () => {
    await Swal.fire({
      confirmButtonColor: '#cb1747',
      confirmButtonText: 'Okay',
      icon: 'info',
      text: 'Manual payroll encoding is not wired yet. The button is now in place for the next payroll workflow.',
      title: 'Manual Payroll',
    });
  };

  return (
    <section className="payroll-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Generate payroll</h2>
        </div>
      </div>

      <section className="payroll-control-card">
        <div className="payroll-filter-toolbar">
          <div className="payroll-filter-toolbar-actions">
            <button
              className="attendance-action-button"
              disabled={!hasRows || isLoading || isGenerating}
              onClick={handleExcelExport}
              type="button"
            >
              <FileSpreadsheet size={16} strokeWidth={2.2} />
              <span>Export Excel</span>
            </button>

            <button
              className="attendance-action-button"
              disabled={!hasRows || isLoading || isGenerating}
              onClick={handlePdfExport}
              type="button"
            >
              <Printer size={16} strokeWidth={2.2} />
              <span>Export PDF</span>
            </button>
          </div>

          <div className="payroll-filter-toolbar-actions payroll-filter-toolbar-actions-end">
            {isAdminPayrollRoute ? (
              <button
                className="attendance-action-button"
                onClick={handleManualPayroll}
                type="button"
              >
                <FileText size={16} strokeWidth={2.2} />
                <span>Manual Payroll</span>
              </button>
            ) : null}

            <button
              className="user-management-add"
              disabled={isLoadingDivisions || activeDivisions.length === 0 || isGenerating}
              onClick={openGenerateModal}
              type="button"
            >
              <RefreshCw size={16} strokeWidth={2.2} />
              <span>{hasGeneratedPayroll ? 'Generate Another Payroll' : 'Generate Payroll'}</span>
            </button>
          </div>
        </div>

        {!isLoadingDivisions && activeDivisions.length === 0 ? (
          <p className="auth-error user-management-message">
            No active divisions are available for payroll yet.
          </p>
        ) : null}
      </section>

      {isGenerateModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal payroll-generate-modal">
            <div className="user-modal-header">
              <div>
                <h3>Generate payroll</h3>
                <p className="payroll-modal-copy">
                  Select the division and payroll period to load the employee list.
                </p>
              </div>

              <button
                aria-label="Close generate payroll modal"
                className="user-modal-close"
                onClick={closeGenerateModal}
                type="button"
              >
                x
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleGeneratePayroll}>
              <label className="user-modal-field" htmlFor="payroll-division">
                <span>Division</span>
                <select
                  disabled={isGenerating || isLoadingDivisions}
                  id="payroll-division"
                  onChange={(event) => setSelectedDivisionId(event.target.value)}
                  value={selectedDivisionId}
                >
                  <option value="">Select division</option>
                  {activeDivisions.map((division) => (
                    <option key={division.id} value={division.id}>
                      {division.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="payroll-month">
                <span>Month</span>
                <select
                  disabled={isGenerating}
                  id="payroll-month"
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

              <label className="user-modal-field" htmlFor="payroll-year">
                <span>Year</span>
                <select
                  disabled={isGenerating}
                  id="payroll-year"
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

              {modalError ? <p className="auth-error user-management-message">{modalError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isGenerating}
                  onClick={closeGenerateModal}
                  type="button"
                >
                  Cancel
                </button>

                <button
                  className="user-management-add"
                  disabled={isGenerating || isLoadingDivisions}
                  type="submit"
                >
                  <RefreshCw size={16} strokeWidth={2.2} />
                  <span>{isGenerating ? 'Generating...' : 'Generate Payroll'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}
      <section className="payroll-table-card">
        <div className="payroll-table-scroll">
          <table className="payroll-table">
            <thead>
              <tr>
                <th colSpan={3}>Basic Information</th>
                <th colSpan={2}>Compensation</th>
                <th colSpan={deductionColumns.length}>Deductions</th>
                <th rowSpan={3}>{payrollData.columns.net_pay?.label || 'Net Pay'}</th>
              </tr>

              <tr>
                {(payrollData.columns.basic_information ?? []).map((column) => (
                  <th key={column.key} rowSpan={2}>
                    {column.label}
                  </th>
                ))}

                {(payrollData.columns.compensation ?? []).map((column) => (
                  <th key={column.key} rowSpan={2}>
                    {column.label}
                  </th>
                ))}

                {(payrollData.columns.deductions ?? []).map((group) => (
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
              {isLoading ? (
                <tr>
                  <td
                    className="payroll-empty-state"
                    colSpan={3 + 2 + deductionColumns.length + 1}
                  >
                    Loading payroll rows...
                  </td>
                </tr>
              ) : !hasRows ? (
                <tr>
                  <td
                    className="payroll-empty-state"
                    colSpan={3 + 2 + deductionColumns.length + 1}
                  >
                    {emptyStateMessage}
                  </td>
                </tr>
              ) : (
                payrollData.rows.map((row) => (
                  <tr key={`${row.meta?.employee_id || row.employee_name}-${row.sequence}`}>
                    <td>{row.sequence}</td>
                    <td>
                      <div className="payroll-name-cell">
                        <strong>{row.employee_name}</strong>
                        <small>{row.meta?.employee_id || 'No employee ID'}</small>
                      </div>
                    </td>
                    <td>{row.designation || 'No designation'}</td>

                    {(payrollData.columns.compensation ?? []).map((column) => (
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
                  </tr>
                ))
              )}
            </tbody>

            <tfoot>
              <tr className="payroll-grand-total-row">
                <td colSpan={3}>Grand Total</td>

                {(payrollData.columns.compensation ?? []).map((column) => (
                  <td className="payroll-number-cell" key={column.key}>
                    {formatTableAmount(payrollData.grand_totals.compensation?.[column.key])}
                  </td>
                ))}

                {deductionColumns.map((column) => (
                  <td className="payroll-number-cell" key={column.key}>
                    {formatTableAmount(payrollData.grand_totals.deductions?.[column.key])}
                  </td>
                ))}

                <td className="payroll-number-cell payroll-net-cell">
                  {formatTableAmount(payrollData.grand_totals.net_pay)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="payroll-table-footer">
          <div className="payroll-table-summary">
            <span>Total Compensation</span>
            <strong>{formatSummaryCurrency(payrollData.grand_totals.compensation?.total)}</strong>
          </div>

          <div className="payroll-table-summary">
            <span>Total Deductions</span>
            <strong>{formatSummaryCurrency(payrollData.grand_totals.deductions?.total)}</strong>
          </div>

          <div className="payroll-table-summary">
            <span>Net Pay</span>
            <strong>{formatSummaryCurrency(payrollData.grand_totals.net_pay)}</strong>
          </div>
        </div>
      </section>
    </section>
  );
}
