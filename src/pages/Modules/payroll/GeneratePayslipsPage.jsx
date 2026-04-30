import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  FileText,
  Printer,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../../services/api';

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(
    new Date(2026, index, 1),
  ),
}));

const DEDUCTION_LABELS = [
  ['gsis', 'GSIS'],
  ['hdmf', 'Pag-IBIG'],
  ['mp2', 'Pag-IBIG MP2'],
  ['phic_premium', 'PhilHealth'],
  ['wtax', 'W-Tax'],
  ['lr', 'GSIS Conso Loan'],
  ['policy_loan', 'GSIS Policy Loan'],
  ['emergency_loan', 'GSIS Emergency Loan'],
  ['oul_1', 'GSIS OUL (1)'],
  ['oul_2', 'GSIS OUL (2)'],
  ['oul_loan_1', 'GSIS OUL Loan (1)'],
  ['oul_loan_2', 'GSIS OUL Loan (2)'],
  ['gsis_housing_loan', 'GSIS Housing Loan'],
  ['educational_loan', 'GSIS Educational Loan'],
  ['compute_loan', 'GSIS Computer Loan'],
  ['gsis_mpl', 'GSIS MPL'],
  ['gfal', 'GSIS GFAL'],
  ['housing_loan', 'Pag-IBIG Housing Loan'],
  ['hdmf_mpl', 'Pag-IBIG MPL'],
  ['lbp_salary_loan', 'LBP Salary Loan'],
  ['cola_disallowance', 'COLA Disallowance'],
  ['praise_disallowance', 'Praise Disallowance'],
  ['enp_mowel', 'ENP MOWEL'],
  ['ucpb_salary_loan', 'UCPB Salary Loan'],
  ['mgbea_10', 'MGBEA - 10'],
];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2,
  style: 'currency',
});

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

function getMonthName(month) {
  return MONTH_OPTIONS.find((option) => option.value === String(month))?.label || '';
}

function getLastDayOfMonth(year, month) {
  return new Date(Number(year), Number(month), 0).getDate();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function roundCurrencyValue(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function normalizeText(value) {
  return String(value ?? '').trim();
}

function normalizeLookupValue(value) {
  return normalizeText(value).toLowerCase();
}

function isArchivedDivision(division) {
  return Number(division?.is_archived) === 1;
}

function isArchivedEmployee(employee) {
  return Number(employee?.is_archived) === 1;
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return 'NA';
  }

  return parts.map((part) => part[0]?.toUpperCase() || '').join('');
}

function buildPayrollEmployeeDisplayName(employee) {
  return employee?.employee_name || 'Employee';
}

function getDirectoryEmployeeDisplayName(employee) {
  const fullName = normalizeText(employee?.full_name);

  if (fullName) {
    return fullName;
  }

  const nameParts = [employee?.first_name, employee?.middle_name, employee?.last_name]
    .map((part) => normalizeText(part))
    .filter(Boolean);

  return nameParts.join(' ') || 'Unnamed employee';
}

function getDirectoryEmployeeDesignation(employee) {
  return normalizeText(employee?.designation) || 'No designation';
}

function getDirectoryEmployeeDivisionName(employee) {
  return normalizeText(employee?.division) || 'Unassigned';
}

function getDirectoryEmployeeKey(employee, fallbackIndex = 0) {
  return String(employee?.id ?? employee?.employee_id ?? `directory-employee-${fallbackIndex}`);
}

function resolveDivisionIdForEmployee(employee, divisions) {
  const directDivisionId = normalizeText(employee?.division_id);

  if (directDivisionId) {
    return directDivisionId;
  }

  const normalizedDivisionName = normalizeLookupValue(employee?.division);
  const matchedDivision = divisions.find(
    (division) => normalizeLookupValue(division?.name) === normalizedDivisionName,
  );

  return matchedDivision ? String(matchedDivision.id) : '';
}

function matchesDivision(employee, divisionId, divisionName = '') {
  const normalizedDivisionId = String(divisionId || '').trim();

  if (!normalizedDivisionId && !normalizeText(divisionName)) {
    return false;
  }

  return (
    String(employee?.division_id || '').trim() === normalizedDivisionId ||
    normalizeLookupValue(employee?.division) === normalizeLookupValue(divisionId) ||
    normalizeLookupValue(employee?.division) === normalizeLookupValue(divisionName)
  );
}

function normalizeEmployeeRow(employee, index, fallbackDivision = '') {
  const netPay = roundCurrencyValue(employee?.net_pay);
  const basicSalary = roundCurrencyValue(
    employee?.compensation?.bscr ?? employee?.basic_salary ?? (netPay > 0 ? 10000 : 0),
  );
  const pera = roundCurrencyValue(
    employee?.compensation?.pera ?? employee?.pera ?? (netPay > 0 ? 2000 : 0),
  );
  const totalCompensation = roundCurrencyValue(
    employee?.compensation?.total ?? employee?.total_compensation ?? basicSalary + pera,
  );
  const totalDeductions = roundCurrencyValue(
    employee?.deductions?.total ?? employee?.total_deductions ?? totalCompensation - netPay,
  );

  return {
    ...employee,
    sequence: employee?.sequence ?? index + 1,
    employee_name: buildPayrollEmployeeDisplayName(employee),
    designation: employee?.designation || 'No designation',
    compensation: {
      bscr: basicSalary,
      pera,
      total: totalCompensation,
    },
    deductions: {
      ...(employee?.deductions ?? {}),
      total: totalDeductions,
    },
    net_pay: netPay,
    meta: {
      ...(employee?.meta ?? {}),
      division: employee?.meta?.division || fallbackDivision,
      employee_id: employee?.meta?.employee_id || employee?.employee_id || '',
      status: employee?.meta?.status || (netPay > 0 ? 'Active' : 'No payroll data'),
    },
  };
}

function findPayrollEmployeeRow(payrollRows, employeeRecord) {
  const normalizedEmployeeId = normalizeLookupValue(employeeRecord?.employee_id);
  const normalizedEmployeeName = normalizeLookupValue(
    getDirectoryEmployeeDisplayName(employeeRecord),
  );
  const normalizedRecordId = String(employeeRecord?.id ?? '').trim();

  return payrollRows.find((row) => {
    const rowEmployeeId = normalizeLookupValue(row?.meta?.employee_id || row?.employee_id);
    const rowEmployeeName = normalizeLookupValue(row?.employee_name);
    const rowRecordId = String(row?.id ?? row?.employee_record_id ?? '').trim();

    return (
      (normalizedEmployeeId && rowEmployeeId === normalizedEmployeeId) ||
      (normalizedRecordId && rowRecordId === normalizedRecordId) ||
      (normalizedEmployeeName && rowEmployeeName === normalizedEmployeeName)
    );
  });
}

function buildPayslipDocumentHtml({
  employee,
  selectedDivisionName,
  selectedMonth,
  selectedYear,
}) {
  const monthName = getMonthName(selectedMonth);
  const lastDay = getLastDayOfMonth(selectedYear, selectedMonth);
  const employeeName = buildPayrollEmployeeDisplayName(employee);
  const monthlySalary = Number(employee?.compensation?.bscr) || 0;
  const pera = Number(employee?.compensation?.pera) || 0;
  const totalCompensation = Number(employee?.compensation?.total) || 0;
  const totalDeductions = Number(employee?.deductions?.total) || 0;
  const netPay = Number(employee?.net_pay) || 0;
  const halfPay = roundCurrencyValue(netPay / 2);
  const secondHalf = roundCurrencyValue(netPay - halfPay);
  const visibleDeductionRows = DEDUCTION_LABELS.filter(([key]) => {
    const amount = Number(employee?.deductions?.[key]) || 0;

    return amount > 0;
  });

  const deductionRows =
    visibleDeductionRows.length > 0
      ? visibleDeductionRows
          .map(([key, label]) => {
            const amount = Number(employee?.deductions?.[key]) || 0;

            return `
              <tr>
                <td>${escapeHtml(label)}</td>
                <td class="is-number">${escapeHtml(formatCurrency(amount))}</td>
              </tr>
            `;
          })
          .join('')
      : `
          <tr>
            <td>No deductions</td>
            <td class="is-number">${escapeHtml(formatCurrency(0))}</td>
          </tr>
        `;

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
      background: #ffffff;
      color: #0f172a;
      font-family: Arial, Helvetica, sans-serif;
      margin: 24px;
    }
    .shell {
      margin: 0 auto;
      max-width: 860px;
    }
    .header {
      border-bottom: 2px solid #dc2626;
      margin-bottom: 20px;
      padding-bottom: 14px;
    }
    .header h1 {
      font-size: 24px;
      margin: 0 0 6px;
    }
    .header p {
      color: #475569;
      margin: 4px 0 0;
    }
    .meta-grid {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      margin-bottom: 20px;
    }
    .meta-card {
      background: #ffffff;
      border: 1px solid #dbe3ef;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .meta-card strong {
      color: #64748b;
      display: block;
      font-size: 12px;
      letter-spacing: 0.08em;
      margin-bottom: 6px;
      text-transform: uppercase;
    }
    .meta-card span {
      display: block;
      font-size: 15px;
      font-weight: 700;
    }
    .section-title {
      font-size: 15px;
      font-weight: 700;
      margin: 22px 0 10px;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    th, td {
      border: 1px solid #d7dfeb;
      font-size: 12px;
      padding: 8px 10px;
      text-align: left;
      vertical-align: middle;
    }
    th {
      background: #f8fafc;
    }
    .is-number {
      text-align: right;
      white-space: nowrap;
    }
    .is-total td {
      background: #fef2f2;
      font-weight: 700;
    }
    .footer {
      margin-top: 24px;
      text-align: center;
    }
    .footer p {
      margin: 0;
    }
    .signatory {
      font-weight: 700;
      margin-top: 18px;
      text-transform: uppercase;
    }
    .signatory-title {
      font-size: 12px;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="header">
      <h1>Generate Payslip</h1>
      <p>Mines and Geosciences Bureau, Regional Office No. X</p>
      <p>Payroll period: ${escapeHtml(`${monthName} ${selectedYear}`)}</p>
      <p>Covered dates: ${escapeHtml(`${monthName} 1-${lastDay}, ${selectedYear}`)}</p>
    </div>

    <div class="meta-grid">
      <div class="meta-card">
        <strong>Employee</strong>
        <span>${escapeHtml(employeeName)}</span>
      </div>
      <div class="meta-card">
        <strong>Employee ID</strong>
        <span>${escapeHtml(employee?.meta?.employee_id || 'N/A')}</span>
      </div>
      <div class="meta-card">
        <strong>Division</strong>
        <span>${escapeHtml(selectedDivisionName || employee?.meta?.division || 'Not assigned')}</span>
      </div>
      <div class="meta-card">
        <strong>Designation</strong>
        <span>${escapeHtml(employee?.designation || 'No designation')}</span>
      </div>
    </div>

    <div class="section-title">Compensation</div>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="is-number">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Basic Salary</td>
          <td class="is-number">${escapeHtml(formatCurrency(monthlySalary))}</td>
        </tr>
        <tr>
          <td>PERA</td>
          <td class="is-number">${escapeHtml(formatCurrency(pera))}</td>
        </tr>
        <tr class="is-total">
          <td>Total Compensation</td>
          <td class="is-number">${escapeHtml(formatCurrency(totalCompensation))}</td>
        </tr>
      </tbody>
    </table>

    <div class="section-title">Deductions</div>
    <table>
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
          <td class="is-number">${escapeHtml(formatCurrency(totalDeductions))}</td>
        </tr>
      </tbody>
    </table>

    <div class="section-title">Net Pay Breakdown</div>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="is-number">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(`${monthName} 1-15`)}</td>
          <td class="is-number">${escapeHtml(formatCurrency(halfPay))}</td>
        </tr>
        <tr>
          <td>${escapeHtml(`${monthName} 16-${lastDay}`)}</td>
          <td class="is-number">${escapeHtml(formatCurrency(secondHalf))}</td>
        </tr>
        <tr class="is-total">
          <td>Net Pay</td>
          <td class="is-number">${escapeHtml(formatCurrency(netPay))}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <p>CERTIFIED TRUE AND CORRECT</p>
      <p class="signatory">DULCE A. GUALBERTO</p>
      <p class="signatory-title">Administrative Officer IV/OIC, Finance Section</p>
    </div>
  </div>
</body>
</html>`;
}

export default function GeneratePayslipsPage() {
  const yearOptions = useMemo(() => getYearOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue);
  const [selectedYear, setSelectedYear] = useState(getCurrentYearValue);
  const [divisions, setDivisions] = useState([]);
  const [employeeDirectory, setEmployeeDirectory] = useState([]);
  const [pageError, setPageError] = useState('');
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(true);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [modalDivisionId, setModalDivisionId] = useState('');
  const [modalEmployeeId, setModalEmployeeId] = useState('');
  const [previewEmployee, setPreviewEmployee] = useState(null);
  const [generatedEmployeeRecord, setGeneratedEmployeeRecord] = useState(null);
  const [previewDivisionName, setPreviewDivisionName] = useState('');
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  const activeDivisions = useMemo(
    () => divisions.filter((division) => !isArchivedDivision(division)),
    [divisions],
  );

  const activeEmployees = useMemo(
    () =>
      employeeDirectory
        .filter((employee) => !isArchivedEmployee(employee))
        .sort((leftEmployee, rightEmployee) =>
          getDirectoryEmployeeDisplayName(leftEmployee).localeCompare(
            getDirectoryEmployeeDisplayName(rightEmployee),
            'en',
            { sensitivity: 'base' },
          ),
        ),
    [employeeDirectory],
  );

  const selectedMonthLabel = getMonthName(selectedMonth) || 'Month';
  const selectedPeriodLabel = `${selectedMonthLabel} ${selectedYear}`;

  const selectedModalDivision = useMemo(
    () =>
      activeDivisions.find((division) => String(division.id) === String(modalDivisionId)) || null,
    [activeDivisions, modalDivisionId],
  );

  const selectedModalEmployee = useMemo(
    () =>
      activeEmployees.find(
        (employee, index) =>
          getDirectoryEmployeeKey(employee, index) === String(modalEmployeeId || ''),
      ) || null,
    [activeEmployees, modalEmployeeId],
  );

  const divisionEmployees = useMemo(() => {
    if (!selectedModalDivision) {
      return [];
    }

    return activeEmployees.filter((employee) =>
      matchesDivision(employee, selectedModalDivision.id, selectedModalDivision.name),
    );
  }, [activeEmployees, selectedModalDivision]);

  useEffect(() => {
    let isMounted = true;

    const loadDirectoryData = async () => {
      setIsLoadingDirectory(true);
      setPageError('');

      try {
        const [divisionResponse, employeeResponse] = await Promise.all([
          api.get('/divisions.php'),
          api.get('/employees.php'),
        ]);
        const nextDivisions = Array.isArray(divisionResponse.data?.divisions)
          ? divisionResponse.data.divisions.map((division) => ({
              ...division,
              is_archived: Number(division.is_archived) === 1,
            }))
          : [];
        const nextEmployees = Array.isArray(employeeResponse.data?.employees)
          ? employeeResponse.data.employees
          : [];

        if (!isMounted) {
          return;
        }

        setDivisions(nextDivisions);
        setEmployeeDirectory(nextEmployees);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setPageError(
          getRequestErrorMessage(error, 'Unable to load payslip generator data right now.'),
        );
      } finally {
        if (isMounted) {
          setIsLoadingDirectory(false);
        }
      }
    };

    loadDirectoryData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setPreviewEmployee(null);
    setPreviewDivisionName('');
  }, [selectedMonth, selectedYear]);

  const handleOpenSelectionModal = () => {
    if (generatedEmployeeRecord) {
      setModalEmployeeId(getDirectoryEmployeeKey(generatedEmployeeRecord));
      setModalDivisionId(resolveDivisionIdForEmployee(generatedEmployeeRecord, activeDivisions));
    }

    setPageError('');
    setIsSelectionModalOpen(true);
  };

  const handleCloseSelectionModal = () => {
    if (isGeneratingPreview) {
      return;
    }

    setIsSelectionModalOpen(false);
  };

  const handleModalDivisionChange = (event) => {
    const nextDivisionId = event.target.value;

    setModalDivisionId(nextDivisionId);
    setPageError('');

    if (!nextDivisionId) {
      return;
    }

    const nextDivision = activeDivisions.find(
      (division) => String(division.id) === String(nextDivisionId),
    );
    const employeeStillMatchesDivision =
      selectedModalEmployee &&
      matchesDivision(selectedModalEmployee, nextDivisionId, nextDivision?.name || '');

    if (!employeeStillMatchesDivision) {
      setModalEmployeeId('');
    }
  };

  const handleModalEmployeeChange = (event) => {
    const nextEmployeeId = event.target.value;
    const nextEmployee = activeEmployees.find(
      (employee, index) => getDirectoryEmployeeKey(employee, index) === nextEmployeeId,
    );

    setModalEmployeeId(nextEmployeeId);
    setPageError('');

    if (!nextEmployee) {
      return;
    }

    const resolvedDivisionId = resolveDivisionIdForEmployee(nextEmployee, activeDivisions);

    if (resolvedDivisionId) {
      setModalDivisionId(resolvedDivisionId);
    }
  };

  const handleDivisionEmployeeSelect = (employee) => {
    setModalEmployeeId(getDirectoryEmployeeKey(employee));
    setPageError('');
  };

  const handleGeneratePayslip = async () => {
    if (!selectedModalEmployee) {
      return;
    }

    const resolvedDivisionId = resolveDivisionIdForEmployee(selectedModalEmployee, activeDivisions);
    const selectedDivisionName =
      activeDivisions.find((division) => String(division.id) === String(resolvedDivisionId))
        ?.name ||
      getDirectoryEmployeeDivisionName(selectedModalEmployee) ||
      'Unassigned';

    if (!resolvedDivisionId) {
      setPageError('The selected employee is not assigned to a division yet.');
      return;
    }

    setIsGeneratingPreview(true);
    setPageError('');

    try {
      const response = await api.get('/payroll.php', {
        params: {
          division_id: resolvedDivisionId,
          month: selectedMonth,
          preview: true,
          year: selectedYear,
        },
      });
      const payrollRows = Array.isArray(response.data?.rows) ? response.data.rows : [];
      const divisionNameFromApi =
        response.data?.filters?.division_name || selectedDivisionName || '';
      const normalizedRows = payrollRows.map((row, index) =>
        normalizeEmployeeRow(row, index, divisionNameFromApi),
      );
      const matchedEmployeeRow = findPayrollEmployeeRow(normalizedRows, selectedModalEmployee);

      if (!matchedEmployeeRow) {
        setPreviewEmployee(null);
        setPreviewDivisionName('');
        setGeneratedEmployeeRecord(selectedModalEmployee);
        setPageError(
          `No payslip details were found for ${getDirectoryEmployeeDisplayName(
            selectedModalEmployee,
          )} in ${selectedPeriodLabel}.`,
        );
        return;
      }

      setPreviewEmployee(matchedEmployeeRow);
      setGeneratedEmployeeRecord(selectedModalEmployee);
      setPreviewDivisionName(divisionNameFromApi || selectedDivisionName);
      setIsSelectionModalOpen(false);
    } catch (error) {
      setPreviewEmployee(null);
      setPreviewDivisionName('');
      setPageError(getRequestErrorMessage(error, 'Unable to generate the payslip right now.'));
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const handlePrintPreview = () => {
    if (!previewEmployee) {
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to print the payslip.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(
      buildPayslipDocumentHtml({
        employee: previewEmployee,
        selectedDivisionName:
          previewDivisionName || previewEmployee.meta?.division || 'Not assigned',
        selectedMonth,
        selectedYear,
      }),
    );
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
  };

  const previewEmployeeName = previewEmployee
    ? buildPayrollEmployeeDisplayName(previewEmployee)
    : '';
  const selectedEmployeeSummaryName = generatedEmployeeRecord
    ? getDirectoryEmployeeDisplayName(generatedEmployeeRecord)
    : '';
  const previewEmployeeId =
    previewEmployee?.meta?.employee_id || generatedEmployeeRecord?.employee_id || 'No employee ID';
  const previewDesignation =
    previewEmployee?.designation ||
    getDirectoryEmployeeDesignation(generatedEmployeeRecord) ||
    'No designation';
  const previewDivision =
    previewDivisionName ||
    previewEmployee?.meta?.division ||
    getDirectoryEmployeeDivisionName(generatedEmployeeRecord);
  const lastDay = getLastDayOfMonth(selectedYear, selectedMonth);
  const selectedEmployeeHasPayrollData = Number(previewEmployee?.net_pay) > 0;

  return (
    <section className="space-y-6 pb-8">
      <header className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
          Generate Payslips
        </h2>
        <p className="text-sm text-slate-600">
          Choose a payroll period, open the modal, then select an employee directly or
          through a division to load the payslip form.
        </p>
      </header>

      {pageError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {pageError}
        </div>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <label className="space-y-2" htmlFor="generate-payslips-month">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
              Month
            </span>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-red-300 focus:ring-4 focus:ring-red-100"
                id="generate-payslips-month"
                onChange={(event) => setSelectedMonth(event.target.value)}
                value={selectedMonth}
              >
                {MONTH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="space-y-2" htmlFor="generate-payslips-year">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
              Year
            </span>
            <select
              className="h-12 w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-red-300 focus:ring-4 focus:ring-red-100"
              id="generate-payslips-year"
              onChange={(event) => setSelectedYear(event.target.value)}
              value={selectedYear}
            >
              {yearOptions.map((yearOption) => (
                <option key={yearOption} value={yearOption}>
                  {yearOption}
                </option>
              ))}
            </select>
          </label>

          <button
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            disabled={isLoadingDirectory || activeEmployees.length === 0}
            onClick={handleOpenSelectionModal}
            type="button"
          >
            <Users className="h-4 w-4" />
            <span>{isLoadingDirectory ? 'Loading Employees...' : 'Open Generator'}</span>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-700">
              {previewEmployee
                ? `Prepared for ${previewEmployeeName} • ${selectedPeriodLabel}`
                : selectedEmployeeSummaryName
                  ? `Selected employee: ${selectedEmployeeSummaryName} • Ready to generate for ${selectedPeriodLabel}`
                : `No payslip generated yet for ${selectedPeriodLabel}`}
            </p>
            <p className="text-xs text-slate-500">
              Select an employee from the modal to load their payroll details into the
              payslip form.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-100"
              disabled={isLoadingDirectory}
              onClick={handleOpenSelectionModal}
              type="button"
            >
              <Users className="h-4 w-4" />
              <span>{previewEmployeeName ? 'Change Employee' : 'Select Employee'}</span>
            </button>

            <button
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              disabled={!previewEmployee || !selectedEmployeeHasPayrollData}
              onClick={handlePrintPreview}
              type="button"
            >
              <Printer className="h-4 w-4" />
              <span>Print Payslip</span>
            </button>
          </div>
        </div>

        {selectedEmployeeSummaryName ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                Employee
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {previewEmployeeName || selectedEmployeeSummaryName}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                Employee ID
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {previewEmployeeId}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                Division
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {previewDivision}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                Designation
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {previewDesignation}
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {isGeneratingPreview ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="payslip-empty-state">
            <strong>Generating payslip details...</strong>
            <p>Loading the payroll breakdown for {selectedPeriodLabel}.</p>
          </div>
        </section>
      ) : !previewEmployee ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileText className="h-7 w-7" />
          </div>
          <h3 className="mt-5 text-lg font-semibold text-slate-900">
            No payslip preview loaded yet.
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Open the generator modal, pick an employee, then click Generate Payslip to
            display the form.
          </p>
        </section>
      ) : (
        <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="payslip-form-wrapper">
            <div className="payslip-form-container">
              <div className="payslip-form-header">
                <img
                  alt="MGB Logo"
                  className="payslip-form-logo"
                  src={`${process.env.PUBLIC_URL}/MGB-logo.png`}
                />
                <div className="payslip-form-org">
                  Mines and Geosciences Bureau, Regional Office No. X
                </div>
                <div className="payslip-form-title">PAYSLIP</div>
                <div className="payslip-form-period">
                  For the period {selectedMonthLabel} 1-{lastDay}, {selectedYear}
                </div>
              </div>

              <div className="payslip-form-employee-name">
                {buildPayrollEmployeeDisplayName(previewEmployee)}
              </div>

              <div className="payslip-form-row" style={{ marginTop: '10px' }}>
                <span className="payslip-form-label">MONTHLY SALARY</span>
                <span className="payslip-form-value">
                  {formatCurrency(previewEmployee?.compensation?.bscr)}
                </span>
              </div>
              <div className="payslip-form-row">
                <span className="payslip-form-label">ACA/PERA</span>
                <span className="payslip-form-value">
                  {formatCurrency(previewEmployee?.compensation?.pera)}
                </span>
              </div>
              <div className="payslip-form-row payslip-form-total-salary">
                <span className="payslip-form-label"></span>
                <span className="payslip-form-value">
                  {formatCurrency(previewEmployee?.compensation?.total)}
                </span>
              </div>

              <div className="payslip-form-deductions">
                <div className="payslip-form-section-title">DEDUCTIONS:</div>
                {DEDUCTION_LABELS.map(([key, label]) => {
                  const value = Number(previewEmployee?.deductions?.[key]) || 0;

                  return (
                    <div className="payslip-form-row" key={key}>
                      <span className="payslip-form-label">{label}</span>
                      <span className="payslip-form-value">{formatCurrency(value)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="payslip-form-row payslip-form-total-deductions">
                <span className="payslip-form-label">TOTAL DEDUCTIONS</span>
                <span className="payslip-form-value">
                  {formatCurrency(previewEmployee?.deductions?.total)}
                </span>
              </div>

              <div className="payslip-form-row payslip-form-net-pay">
                <span className="payslip-form-label payslip-form-net-label">
                  NET TAKE HOME PAY
                </span>
                <span className="payslip-form-value payslip-form-net-amount">
                  {formatCurrency(previewEmployee?.net_pay)}
                </span>
              </div>

              <div className="payslip-form-period-amounts">
                <div className="payslip-form-row">
                  <span className="payslip-form-label">{selectedMonthLabel} 1-15</span>
                  <span className="payslip-form-value">
                    {formatCurrency(roundCurrencyValue((Number(previewEmployee?.net_pay) || 0) / 2))}
                  </span>
                </div>
                <div className="payslip-form-row">
                  <span className="payslip-form-label">
                    {selectedMonthLabel} 16-{lastDay}
                  </span>
                  <span className="payslip-form-value">
                    {formatCurrency(
                      roundCurrencyValue(
                        (Number(previewEmployee?.net_pay) || 0) -
                          roundCurrencyValue((Number(previewEmployee?.net_pay) || 0) / 2),
                      ),
                    )}
                  </span>
                </div>
              </div>

              <div className="payslip-form-certification">CERTIFIED TRUE AND CORRECT</div>

              <div className="payslip-form-signature">
                <div className="payslip-form-signature-name">DULCE A. GUALBERTO</div>
                <div className="payslip-form-signature-title">
                  Administrative Officer IV/OIC, Finance Section
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {isSelectionModalOpen ? (
        <div
          className="user-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseSelectionModal();
            }
          }}
        >
          <div
            aria-describedby="generate-payslip-modal-description"
            aria-labelledby="generate-payslip-modal-title"
            aria-modal="true"
            className="user-modal employee-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="user-modal-header">
              <div>
                <p className="dashboard-section-kicker">Generate Payslip</p>
                <h3 id="generate-payslip-modal-title">Select Employee</h3>
                <p
                  className="mt-2 text-sm text-slate-500"
                  id="generate-payslip-modal-description"
                >
                  Pick an employee directly or choose a division to browse employees under
                  that office for {selectedPeriodLabel}.
                </p>
              </div>

              <button
                aria-label="Close generate payslip modal"
                className="user-modal-close"
                onClick={handleCloseSelectionModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <label className="user-modal-field" htmlFor="generate-payslip-employee">
                  <span>Select Employee</span>
                  <select
                    id="generate-payslip-employee"
                    onChange={handleModalEmployeeChange}
                    value={modalEmployeeId}
                  >
                    <option value="">Choose an employee</option>
                    {activeEmployees.map((employee, index) => {
                      const employeeName = getDirectoryEmployeeDisplayName(employee);
                      const divisionName = getDirectoryEmployeeDivisionName(employee);

                      return (
                        <option
                          key={getDirectoryEmployeeKey(employee, index)}
                          value={getDirectoryEmployeeKey(employee, index)}
                        >
                          {`${employeeName} - ${divisionName}`}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="user-modal-field" htmlFor="generate-payslip-division">
                  <span>Select Division</span>
                  <select
                    id="generate-payslip-division"
                    onChange={handleModalDivisionChange}
                    value={modalDivisionId}
                  >
                    <option value="">Choose a division</option>
                    {activeDivisions.map((division) => (
                      <option key={division.id} value={division.id}>
                        {division.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                      Selected Employee
                    </p>
                    <h4 className="mt-2 text-base font-semibold text-slate-900">
                      {selectedModalEmployee
                        ? getDirectoryEmployeeDisplayName(selectedModalEmployee)
                        : 'No employee selected'}
                    </h4>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedModalEmployee
                        ? `${getDirectoryEmployeeDesignation(selectedModalEmployee)} • ${getDirectoryEmployeeDivisionName(
                            selectedModalEmployee,
                          )}`
                        : 'Select an employee from the dropdown or the division list below.'}
                    </p>
                  </div>

                  {selectedModalEmployee ? (
                    <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">
                      {normalizeText(selectedModalEmployee.employee_id) || 'No employee ID'}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                      Division Employees
                    </p>
                    <h4 className="mt-2 text-base font-semibold text-slate-900">
                      {selectedModalDivision?.name || 'Select a division first'}
                    </h4>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedModalDivision
                        ? `Employees under ${selectedModalDivision.name} are listed below.`
                        : 'Choosing a division automatically loads the employees assigned to it.'}
                    </p>
                  </div>

                  {selectedModalDivision ? (
                    <span className="inline-flex items-center rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                      {divisionEmployees.length} employee{divisionEmployees.length === 1 ? '' : 's'}
                    </span>
                  ) : null}
                </div>

                {!selectedModalDivision ? (
                  <div className="payslip-empty-state">
                    <strong>No division selected yet.</strong>
                    <p>Select a division to display employees assigned to that office.</p>
                  </div>
                ) : divisionEmployees.length === 0 ? (
                  <div className="payslip-empty-state">
                    <strong>No employees found under this division.</strong>
                    <p>Try another division or use the employee dropdown to select directly.</p>
                  </div>
                ) : (
                  <div
                    className="mt-4 grid gap-3 md:grid-cols-2"
                    style={{ maxHeight: '320px', overflowY: 'auto' }}
                  >
                    {divisionEmployees.map((employee, index) => {
                      const employeeKey = getDirectoryEmployeeKey(employee, index);
                      const isSelected = employeeKey === String(modalEmployeeId || '');

                      return (
                        <button
                          className={`flex items-start gap-3 rounded-2xl border px-4 py-4 text-left transition ${
                            isSelected
                              ? 'border-red-300 bg-red-50 ring-4 ring-red-100'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                          }`}
                          key={employeeKey}
                          onClick={() => handleDivisionEmployeeSelect(employee)}
                          type="button"
                        >
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                              isSelected
                                ? 'border-red-200 bg-white text-red-700'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {getInitials(getDirectoryEmployeeDisplayName(employee))}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {getDirectoryEmployeeDisplayName(employee)}
                            </span>
                            <span className="mt-1 block text-xs text-slate-500">
                              {getDirectoryEmployeeDesignation(employee)}
                            </span>
                            <span className="mt-2 inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                              {normalizeText(employee.employee_id) || 'No employee ID'}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="user-modal-actions mt-6">
              <button
                className="user-modal-secondary"
                disabled={isGeneratingPreview}
                onClick={handleCloseSelectionModal}
                type="button"
              >
                Cancel
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                disabled={!selectedModalEmployee || isGeneratingPreview}
                onClick={handleGeneratePayslip}
                type="button"
              >
                <FileText className="h-4 w-4" />
                <span>{isGeneratingPreview ? 'Generating...' : 'Generate Payslip'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
