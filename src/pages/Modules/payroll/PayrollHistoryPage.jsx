import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  FileSpreadsheet,
  FileText,
  FilterX,
  Printer,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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

const DEFAULT_PAYROLL_DETAILS = {
  columns: DEFAULT_PAYROLL_COLUMNS,
  filters: {
    division_id: null,
    division_name: '',
  },
  generated_at: null,
  generated_by_actor_id: null,
  generated_by_actor_name: '',
  generated_by_actor_role: '',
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
  workflow: {
    chief_division: {
      acted_at: null,
      acted_by_name: '',
      acted_by_role: '',
      can_review: false,
      is_complete: false,
      status: 'pending_review',
      status_label: 'Pending Review',
    },
    current_stage: 'chief_division_review',
    current_stage_label: 'Awaiting Chief Division Review',
    hr_head: {
      acted_at: null,
      acted_by_name: '',
      acted_by_role: '',
      blocked_by_previous_stage: true,
      can_approve: false,
      is_complete: false,
      status: 'awaiting_approval',
      status_label: 'Awaiting Approval',
    },
    is_fully_approved: false,
    regional_director: {
      acted_at: null,
      acted_by_name: '',
      acted_by_role: '',
      blocked_by_previous_stage: true,
      can_approve: false,
      is_complete: false,
      status: 'awaiting_approval',
      status_label: 'Awaiting Approval',
    },
  },
};

const STATUTORY_DEDUCTION_KEYS = ['gsis', 'hdmf', 'mp2', 'phic_premium', 'wtax'];
const GSIS_LOAN_KEYS = [
  'lr',
  'policy_loan',
  'emergency_loan',
  'oul_1',
  'oul_2',
  'oul_loan_1',
  'oul_loan_2',
  'gsis_housing_loan',
  'educational_loan',
  'compute_loan',
  'gsis_mpl',
  'gfal',
];
const PAGIBIG_LOAN_KEYS = ['housing_loan', 'hdmf_mpl'];
const OTHER_VISIBLE_DEDUCTION_KEYS = ['lbp_salary_loan', 'cola_disallowance', 'praise_disallowance'];
const HIDDEN_OTHER_DEDUCTION_KEYS = ['enp_mowel', 'ucpb_salary_loan', 'mgbea_10'];

const HISTORY_DETAIL_TABS = [
  {
    key: 'compensation',
    label: 'Compensation',
    description: 'Basic salary, PERA, and total compensation by employee for the selected payroll run.',
    leadingColumnCount: 3,
    minTableWidth: 980,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name_id',
        label: 'Employee Name & ID',
        kind: 'employeeWithId',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'designation',
        label: 'Designation',
        kind: 'text',
        getValue: (row) => row.designation || 'No designation',
      },
      {
        key: 'bscr',
        label: 'Basic Salary (BSCR)',
        kind: 'currency',
        getValue: (row) => row.compensation?.bscr,
        getTotal: (details) => details.grand_totals.compensation?.bscr,
      },
      {
        key: 'pera',
        label: 'PERA',
        kind: 'currency',
        getValue: (row) => row.compensation?.pera,
        getTotal: (details) => details.grand_totals.compensation?.pera,
      },
      {
        key: 'total_compensation',
        label: 'Total',
        kind: 'currency',
        getValue: (row) => row.compensation?.total,
        getTotal: (details) => details.grand_totals.compensation?.total,
      },
    ],
  },
  {
    key: 'statutory',
    label: 'Statutory Deductions',
    description: 'Government contributions and withholding tax summarized separately for easier review.',
    leadingColumnCount: 2,
    minTableWidth: 1120,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name',
        label: 'Employee Name',
        kind: 'employee',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'gsis',
        label: 'GSIS',
        kind: 'currency',
        getValue: (row) => row.deductions?.gsis,
        getTotal: (details) => details.grand_totals.deductions?.gsis,
      },
      {
        key: 'hdmf',
        label: 'Pag-IBIG',
        kind: 'currency',
        getValue: (row) => row.deductions?.hdmf,
        getTotal: (details) => details.grand_totals.deductions?.hdmf,
      },
      {
        key: 'mp2',
        label: 'Pag-IBIG MP2',
        kind: 'currency',
        getValue: (row) => row.deductions?.mp2,
        getTotal: (details) => details.grand_totals.deductions?.mp2,
      },
      {
        key: 'phic_premium',
        label: 'PhilHealth',
        kind: 'currency',
        getValue: (row) => row.deductions?.phic_premium,
        getTotal: (details) => details.grand_totals.deductions?.phic_premium,
      },
      {
        key: 'wtax',
        label: 'W-Tax',
        kind: 'currency',
        getValue: (row) => row.deductions?.wtax,
        getTotal: (details) => details.grand_totals.deductions?.wtax,
      },
      {
        key: 'subtotal',
        label: 'Subtotal',
        kind: 'currency',
        getValue: (row) => sumAmounts(row.deductions, STATUTORY_DEDUCTION_KEYS),
        getTotal: (details) => sumAmounts(details.grand_totals.deductions, STATUTORY_DEDUCTION_KEYS),
      },
    ],
  },
  {
    key: 'gsis_loans',
    label: 'GSIS Loans',
    description: 'GSIS loan deductions, including MPL and GFAL, split into a focused view.',
    leadingColumnCount: 2,
    minTableWidth: 1800,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name',
        label: 'Employee Name',
        kind: 'employee',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'lr',
        label: 'Conso Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.lr,
        getTotal: (details) => details.grand_totals.deductions?.lr,
      },
      {
        key: 'policy_loan',
        label: 'Policy Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.policy_loan,
        getTotal: (details) => details.grand_totals.deductions?.policy_loan,
      },
      {
        key: 'emergency_loan',
        label: 'Emergency Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.emergency_loan,
        getTotal: (details) => details.grand_totals.deductions?.emergency_loan,
      },
      {
        key: 'oul_1',
        label: 'OUL (1)',
        kind: 'currency',
        getValue: (row) => row.deductions?.oul_1,
        getTotal: (details) => details.grand_totals.deductions?.oul_1,
      },
      {
        key: 'oul_2',
        label: 'OUL (2)',
        kind: 'currency',
        getValue: (row) => row.deductions?.oul_2,
        getTotal: (details) => details.grand_totals.deductions?.oul_2,
      },
      {
        key: 'oul_loan_1',
        label: 'OUL Loan (1)',
        kind: 'currency',
        getValue: (row) => row.deductions?.oul_loan_1,
        getTotal: (details) => details.grand_totals.deductions?.oul_loan_1,
      },
      {
        key: 'oul_loan_2',
        label: 'OUL Loan (2)',
        kind: 'currency',
        getValue: (row) => row.deductions?.oul_loan_2,
        getTotal: (details) => details.grand_totals.deductions?.oul_loan_2,
      },
      {
        key: 'gsis_housing_loan',
        label: 'Housing Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.gsis_housing_loan,
        getTotal: (details) => details.grand_totals.deductions?.gsis_housing_loan,
      },
      {
        key: 'educational_loan',
        label: 'Educational Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.educational_loan,
        getTotal: (details) => details.grand_totals.deductions?.educational_loan,
      },
      {
        key: 'compute_loan',
        label: 'Compute Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.compute_loan,
        getTotal: (details) => details.grand_totals.deductions?.compute_loan,
      },
      {
        key: 'gsis_mpl',
        label: 'MPL',
        kind: 'currency',
        getValue: (row) => row.deductions?.gsis_mpl,
        getTotal: (details) => details.grand_totals.deductions?.gsis_mpl,
      },
      {
        key: 'gfal',
        label: 'GFAL',
        kind: 'currency',
        getValue: (row) => row.deductions?.gfal,
        getTotal: (details) => details.grand_totals.deductions?.gfal,
      },
      {
        key: 'subtotal',
        label: 'Subtotal',
        kind: 'currency',
        getValue: (row) => sumAmounts(row.deductions, GSIS_LOAN_KEYS),
        getTotal: (details) => sumAmounts(details.grand_totals.deductions, GSIS_LOAN_KEYS),
      },
    ],
  },
  {
    key: 'pagibig_loans',
    label: 'Pag-IBIG Loans',
    description: 'Pag-IBIG housing and MPL deductions shown in their own tab for cleaner payroll review.',
    leadingColumnCount: 2,
    minTableWidth: 980,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name',
        label: 'Employee Name',
        kind: 'employee',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'housing_loan',
        label: 'Housing Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.housing_loan,
        getTotal: (details) => details.grand_totals.deductions?.housing_loan,
      },
      {
        key: 'hdmf_mpl',
        label: 'MPL',
        kind: 'currency',
        getValue: (row) => row.deductions?.hdmf_mpl,
        getTotal: (details) => details.grand_totals.deductions?.hdmf_mpl,
      },
      {
        key: 'subtotal',
        label: 'Subtotal',
        kind: 'currency',
        getValue: (row) => sumAmounts(row.deductions, PAGIBIG_LOAN_KEYS),
        getTotal: (details) => sumAmounts(details.grand_totals.deductions, PAGIBIG_LOAN_KEYS),
      },
    ],
  },
  {
    key: 'other_deductions',
    label: 'Other Deductions',
    description: 'Bank loans and disallowances commonly reviewed outside statutory and loan schedules.',
    leadingColumnCount: 2,
    minTableWidth: 1280,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name',
        label: 'Employee Name',
        kind: 'employee',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'lbp_salary_loan',
        label: 'LBP Salary Loan',
        kind: 'currency',
        getValue: (row) => row.deductions?.lbp_salary_loan,
        getTotal: (details) => details.grand_totals.deductions?.lbp_salary_loan,
      },
      {
        key: 'cola_disallowance',
        label: 'COLA Disallowance',
        kind: 'currency',
        getValue: (row) => row.deductions?.cola_disallowance,
        getTotal: (details) => details.grand_totals.deductions?.cola_disallowance,
      },
      {
        key: 'praise_disallowance',
        label: 'Praise Disallowance',
        kind: 'currency',
        getValue: (row) => row.deductions?.praise_disallowance,
        getTotal: (details) => details.grand_totals.deductions?.praise_disallowance,
      },
      {
        key: 'subtotal',
        label: 'Subtotal',
        kind: 'currency',
        getValue: (row) => sumAmounts(row.deductions, OTHER_VISIBLE_DEDUCTION_KEYS),
        getTotal: (details) => sumAmounts(details.grand_totals.deductions, OTHER_VISIBLE_DEDUCTION_KEYS),
      },
    ],
  },
  {
    key: 'net_pay',
    label: 'Net Pay Summary',
    description: 'Final gross pay, total deductions, and take-home pay for each employee in the run.',
    leadingColumnCount: 3,
    minTableWidth: 1080,
    columns: [
      {
        key: 'sequence',
        label: 'No.',
        kind: 'text',
        getValue: (row) => row.sequence,
      },
      {
        key: 'employee_name',
        label: 'Employee Name',
        kind: 'employee',
        getValue: (row) => row.employee_name,
      },
      {
        key: 'designation',
        label: 'Designation',
        kind: 'text',
        getValue: (row) => row.designation || 'No designation',
      },
      {
        key: 'gross_pay',
        label: 'Gross Pay',
        kind: 'currency',
        getValue: (row) => row.compensation?.total,
        getTotal: (details) => details.grand_totals.compensation?.total,
      },
      {
        key: 'total_deductions',
        label: 'Total Deductions',
        kind: 'currency',
        getValue: (row) => row.deductions?.total,
        getTotal: (details) => details.grand_totals.deductions?.total,
      },
      {
        key: 'net_pay',
        label: 'Net Pay',
        kind: 'currencySuccess',
        getValue: (row) => row.net_pay,
        getTotal: (details) => details.grand_totals.net_pay,
      },
    ],
  },
];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

const numberFormatter = new Intl.NumberFormat('en-PH');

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
  return currencyFormatter.format(Number(value) || 0);
}

function formatCount(value) {
  return numberFormatter.format(Number(value) || 0);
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

function resolveGeneratePayrollPath(pathname) {
  if (pathname.startsWith('/hrpage')) {
    return '/hrpage/payroll';
  }

  if (pathname.startsWith('/chiefpage')) {
    return '/chiefpage/payroll';
  }

  if (pathname.startsWith('/rdpage')) {
    return '/rdpage/payroll';
  }

  return '/dashboard/payroll';
}

async function fetchPayrollHistoryItems() {
  const response = await api.get('/payroll.php', {
    params: {
      history: true,
    },
  });

  return Array.isArray(response.data?.history) ? response.data.history : [];
}

async function fetchPayrollDetail(payrollId) {
  const response = await api.get('/payroll.php', {
    params: {
      history: true,
      payroll_id: payrollId,
    },
  });

  return response.data;
}

function roundCurrencyValue(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function sumAmounts(source, keys) {
  return roundCurrencyValue(
    keys.reduce((total, key) => total + (Number(source?.[key]) || 0), 0),
  );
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
  const safeLabel = String(periodLabel || 'payroll-history')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${safeLabel || 'payroll-history'}.${extension}`;
}

function buildPayrollTableMarkup(payrollDetails) {
  const columns = payrollDetails?.columns ?? DEFAULT_PAYROLL_COLUMNS;
  const basicColumns = columns.basic_information ?? [];
  const compensationColumns = columns.compensation ?? [];
  const deductionGroups = columns.deductions ?? [];
  const deductionColumns = flattenDeductionColumns(columns);
  const rows = Array.isArray(payrollDetails?.rows) ? payrollDetails.rows : [];
  const totals = payrollDetails?.grand_totals ?? {};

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
    .map((row) => `
      <tr>
        <td>${escapeHtml(row.sequence)}</td>
        <td>${escapeHtml(row.employee_name)}</td>
        <td>${escapeHtml(row.designation || 'No designation')}</td>
        ${compensationColumns
          .map(
            (column) =>
              `<td class="is-number">${escapeHtml(formatSummaryCurrency(row.compensation?.[column.key]))}</td>`,
          )
          .join('')}
        ${deductionColumns
          .map(
            (column) =>
              `<td class="is-number">${escapeHtml(formatSummaryCurrency(row.deductions?.[column.key]))}</td>`,
          )
          .join('')}
        <td class="is-number is-net">${escapeHtml(formatSummaryCurrency(row.net_pay))}</td>
      </tr>
    `)
    .join('');

  const grandTotalMarkup = `
    <tr class="grand-total-row">
      <td colspan="${basicColumns.length}">Grand Total</td>
      ${compensationColumns
        .map(
          (column) =>
            `<td class="is-number">${escapeHtml(formatSummaryCurrency(totals.compensation?.[column.key]))}</td>`,
        )
        .join('')}
      ${deductionColumns
        .map(
          (column) =>
            `<td class="is-number">${escapeHtml(formatSummaryCurrency(totals.deductions?.[column.key]))}</td>`,
        )
        .join('')}
      <td class="is-number is-net">${escapeHtml(formatSummaryCurrency(totals.net_pay))}</td>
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
          `<tr><td colspan="${basicColumns.length + compensationColumns.length + deductionColumns.length + 1}" class="empty-state">No payroll rows available for the selected run.</td></tr>`
        }
      </tbody>
      <tfoot>
        ${grandTotalMarkup}
      </tfoot>
    </table>
  `;
}

function formatExportSignatoryValue(value) {
  const trimmedValue = String(value ?? '').trim();
  return trimmedValue ? escapeHtml(trimmedValue) : '&nbsp;';
}

function getPayrollExportSignatories(payrollDetails) {
  const workflow = payrollDetails?.workflow ?? DEFAULT_PAYROLL_DETAILS.workflow;

  return [
    {
      label: 'PREPARED BY:',
      name: payrollDetails?.generated_by_actor_name || '',
      title: payrollDetails?.generated_by_actor_role || 'Payroll Preparer',
    },
    {
      label: 'CERTIFIED: Services have been duly rendered as stated:',
      name: workflow.hr_head?.acted_by_name || '',
      title: workflow.hr_head?.acted_by_role || 'HR Head',
    },
    {
      label: 'APPROVED FOR PAYMENT:',
      name: workflow.regional_director?.acted_by_name || '',
      title: workflow.regional_director?.acted_by_role || 'Regional Director',
    },
  ];
}

function buildPayrollExportSignatoriesMarkup(payrollDetails) {
  const signatories = getPayrollExportSignatories(payrollDetails);

  return `
    <div class="payroll-export-signatories">
      <div class="payroll-export-signatory-grid">
        ${signatories
          .map(
            (signatory) => `
              <div class="payroll-export-signatory">
                <p class="payroll-export-signatory-label">${escapeHtml(signatory.label)}</p>
                <div class="payroll-export-signatory-name">${formatExportSignatoryValue(
                  signatory.name,
                )}</div>
                <p class="payroll-export-signatory-title">${escapeHtml(signatory.title)}</p>
              </div>
            `,
          )
          .join('')}
      </div>
    </div>
  `;
}

function buildPayrollDocumentHtml(payrollDetails) {
  const divisionLabel = payrollDetails?.filters?.division_name || 'Not selected';

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(payrollDetails?.period?.label || 'Payroll History')}</title>
        <style>
          body {
            color: #0f172a;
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
            color: #475569;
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
            border: 1px solid #0f172a;
            font-size: 11px;
            padding: 7px 6px;
            vertical-align: middle;
          }
          .payroll-export-table thead th {
            background: #f8fafc;
            font-weight: 700;
            text-align: center;
          }
          .payroll-export-table .is-number {
            text-align: right;
            white-space: nowrap;
          }
          .payroll-export-table .is-net {
            color: #166534;
            font-weight: 700;
          }
          .grand-total-row td {
            background: #fff5f5;
            font-weight: 700;
          }
          .empty-state {
            color: #64748b;
            padding: 16px 12px;
            text-align: center;
          }
          .payroll-export-signatories {
            margin-top: 28px;
          }
          .payroll-export-signatory-grid {
            display: grid;
            gap: 24px;
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .payroll-export-signatory {
            display: flex;
            flex-direction: column;
            min-height: 140px;
          }
          .payroll-export-signatory-label {
            font-size: 11px;
            font-weight: 700;
            line-height: 1.5;
            margin: 0 0 32px;
            min-height: 34px;
            text-transform: uppercase;
          }
          .payroll-export-signatory-name {
            border-bottom: 1px solid #0f172a;
            font-size: 12px;
            font-weight: 700;
            min-height: 24px;
            padding: 0 8px 4px;
            text-align: center;
            text-transform: uppercase;
          }
          .payroll-export-signatory-title {
            font-size: 11px;
            margin: 6px 0 0;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="payroll-export-header">
          <div>
            <h1>Payroll History Detail</h1>
            <p>Division: ${escapeHtml(divisionLabel)}</p>
            <p>Payroll period: ${escapeHtml(payrollDetails?.period?.label || 'Not selected')}</p>
            <p>Employees included: ${escapeHtml(payrollDetails?.row_count || 0)}</p>
          </div>
          <div class="payroll-export-meta">
            <strong>Generated</strong>
            <span>${escapeHtml(formatGeneratedAt(payrollDetails?.generated_at))}</span>
          </div>
        </div>
        ${buildPayrollTableMarkup(payrollDetails)}
        ${buildPayrollExportSignatoriesMarkup(payrollDetails)}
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

function getColumnCellContent(column, row) {
  const value = column.getValue(row);

  if (column.kind === 'employeeWithId') {
    return (
      <div className="flex min-w-[240px] flex-col">
        <span className="font-semibold text-slate-900">{value || 'No employee name'}</span>
        <span className="mt-1 text-xs text-slate-500">
          {row.meta?.employee_id || 'No employee ID'}
        </span>
      </div>
    );
  }

  if (column.kind === 'employee') {
    return <span className="font-medium text-slate-900">{value || 'No employee name'}</span>;
  }

  if (column.kind === 'currency' || column.kind === 'currencySuccess') {
    return formatSummaryCurrency(value);
  }

  if (value === undefined || value === null || value === '') {
    return '—';
  }

  return value;
}

function getColumnTotal(column, payrollDetails) {
  return typeof column.getTotal === 'function'
    ? formatSummaryCurrency(column.getTotal(payrollDetails))
    : '';
}

export default function PayrollHistoryPage() {
  const detailSectionRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [historyItems, setHistoryItems] = useState([]);
  const [selectedPayrollId, setSelectedPayrollId] = useState('');
  const [activeTab, setActiveTab] = useState(HISTORY_DETAIL_TABS[0].key);
  const [payrollDetails, setPayrollDetails] = useState(DEFAULT_PAYROLL_DETAILS);
  const [selectedDivisionId, setSelectedDivisionId] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isWorkflowSaving, setIsWorkflowSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const isSheetView = searchParams.get('view') === 'sheet';
  const detailViewSource = searchParams.get('source') || '';
  const requestedPayrollId = searchParams.get('payroll_id') || '';

  useEffect(() => {
    if (requestedPayrollId && !selectedPayrollId) {
      setSelectedPayrollId(String(requestedPayrollId));
    }
  }, [requestedPayrollId, selectedPayrollId]);

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      setIsLoadingHistory(true);
      setPageError('');

      try {
        const nextHistoryItems = await fetchPayrollHistoryItems();

        if (!isMounted) {
          return;
        }

        setHistoryItems(nextHistoryItems);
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
      setPayrollDetails(DEFAULT_PAYROLL_DETAILS);
      return;
    }

    const isRequestedPayrollVisible =
      requestedPayrollId !== '' &&
      filteredHistoryItems.some((item) => String(item.payroll_id) === String(requestedPayrollId));
    const isSelectedPayrollVisible = filteredHistoryItems.some(
      (item) => String(item.payroll_id) === String(selectedPayrollId),
    );

    if (isRequestedPayrollVisible) {
      if (String(selectedPayrollId) !== String(requestedPayrollId)) {
        setSelectedPayrollId(String(requestedPayrollId));
      }
      return;
    }

    if (!isSelectedPayrollVisible) {
      const fallbackPayrollId = String(filteredHistoryItems[0].payroll_id);
      setSelectedPayrollId(fallbackPayrollId);

      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.set('payroll_id', fallbackPayrollId);
      setSearchParams(nextSearchParams, { replace: true });
    }
  }, [filteredHistoryItems, requestedPayrollId, searchParams, selectedPayrollId, setSearchParams]);

  useEffect(() => {
    if (!selectedPayrollId) {
      return;
    }

    let isMounted = true;

    const loadPayrollDetails = async () => {
      setIsLoadingDetails(true);
      setPageError('');
      setSuccessMessage('');

      try {
        const nextPayrollDetails = await fetchPayrollDetail(selectedPayrollId);

        if (!isMounted) {
          return;
        }

        setPayrollDetails({
          ...DEFAULT_PAYROLL_DETAILS,
          ...nextPayrollDetails,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setPayrollDetails(DEFAULT_PAYROLL_DETAILS);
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
  const activeTabDefinition =
    HISTORY_DETAIL_TABS.find((tab) => tab.key === activeTab) || HISTORY_DETAIL_TABS[0];
  const displayedDivisionLabel =
    selectedHistoryItem?.division_name || payrollDetails.filters?.division_name || 'No payroll group selected';
  const displayedPeriodLabel =
    selectedHistoryItem?.period?.label || payrollDetails.period?.label || 'No run selected';
  const displayedGeneratedAt =
    selectedHistoryItem?.generated_at || payrollDetails.generated_at || null;
  const displayedEmployeeCount =
    selectedHistoryItem?.row_count ?? payrollDetails.row_count ?? 0;
  const displayedNetPayroll =
    selectedHistoryItem?.grand_totals?.net_pay ?? payrollDetails.grand_totals?.net_pay ?? 0;
  const hasSelectedRows = payrollDetails.rows.length > 0;
  const totalCompensation = Number(payrollDetails.grand_totals.compensation?.total) || 0;
  const totalDeductions = Number(payrollDetails.grand_totals.deductions?.total) || 0;
  const netPay = Number(payrollDetails.grand_totals.net_pay) || 0;
  const hiddenOtherDeductionTotal = sumAmounts(
    payrollDetails.grand_totals.deductions,
    HIDDEN_OTHER_DEDUCTION_KEYS,
  );
  const selectedGeneratedBy = [
    selectedHistoryItem?.generated_by_actor_name,
    selectedHistoryItem?.generated_by_actor_role,
  ]
    .filter(Boolean)
    .join(' | ');
  const generatePayrollPath = useMemo(
    () => resolveGeneratePayrollPath(location.pathname),
    [location.pathname],
  );
  const displayedEmployeeType =
    selectedHistoryItem?.employee_type ||
    payrollDetails.filters?.employee_type ||
    payrollDetails.filters?.division_name ||
    'All Employees';
  const workflow = payrollDetails.workflow || DEFAULT_PAYROLL_DETAILS.workflow;
  const chiefDivisionStage = workflow.chief_division || DEFAULT_PAYROLL_DETAILS.workflow.chief_division;
  const hrHeadStage = workflow.hr_head || DEFAULT_PAYROLL_DETAILS.workflow.hr_head;
  const regionalDirectorStage =
    workflow.regional_director || DEFAULT_PAYROLL_DETAILS.workflow.regional_director;
  const sheetColumns = [
    { key: 'sequence', label: '#' },
    { key: 'employee_name', label: 'Employee Name' },
    { key: 'designation', label: 'Position' },
    { key: 'salary_rate', label: 'Salary Rate' },
    { key: 'gross_pay', label: 'Gross Pay', isCurrency: true },
    { key: 'gsis', label: 'GSIS', isCurrency: true },
    { key: 'phic_premium', label: 'PhilHealth', isCurrency: true },
    { key: 'hdmf', label: 'Pag-IBIG', isCurrency: true },
    { key: 'wtax', label: 'W-Tax', isCurrency: true },
    { key: 'total_deductions', label: 'Total Deductions', isCurrency: true },
    { key: 'net_pay', label: 'Net Pay', isCurrency: true, isSuccess: true },
  ];

  const handleSelectPayroll = (payrollId) => {
    const nextPayrollId = String(payrollId);
    setSelectedPayrollId(nextPayrollId);
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set('payroll_id', nextPayrollId);
    setSearchParams(nextSearchParams, { replace: true });
    detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetFilters = () => {
    setSelectedDivisionId('all');
    setSelectedMonth('all');
    setSelectedYear('all');
  };

  const handleBackFromSheetView = () => {
    if (detailViewSource === 'generate') {
      navigate(generatePayrollPath);
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete('view');
    nextSearchParams.delete('source');
    setSearchParams(nextSearchParams);
  };

  const handleOpenHistoryBrowser = () => {
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete('view');
    nextSearchParams.delete('source');
    setSearchParams(nextSearchParams);
  };

  const handleWorkflowAction = async (action) => {
    if (!selectedPayrollId || isWorkflowSaving) {
      return;
    }

    setIsWorkflowSaving(true);
    setPageError('');
    setSuccessMessage('');

    try {
      const response = await api.put(
        '/payroll.php',
        { action },
        {
          params: {
            payroll_id: selectedPayrollId,
          },
        },
      );

      setPayrollDetails({
        ...DEFAULT_PAYROLL_DETAILS,
        ...response.data,
      });
      setSuccessMessage(response.data?.message || 'Payroll workflow updated successfully.');
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to update the payroll workflow right now.'));
    } finally {
      setIsWorkflowSaving(false);
    }
  };

  const handleExcelExport = () => {
    if (!hasSelectedRows) {
      return;
    }

    downloadTextFile({
      content: `\ufeff${buildPayrollDocumentHtml(payrollDetails)}`,
      fileName: buildFileName(
        `${payrollDetails.filters?.division_name || 'division'} ${payrollDetails.period?.label || 'payroll-history'}`,
        'xls',
      ),
      mimeType: 'application/vnd.ms-excel;charset=utf-8;',
    });
  };

  const openPrintableWindow = () => {
    if (!hasSelectedRows) {
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to print or export the payroll detail.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(buildPayrollDocumentHtml(payrollDetails));
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 350);
  };

  const summaryCards = [
    {
      accent: 'border-l-sky-500',
      label: 'Saved Payroll Runs',
      value: formatCount(filteredHistoryItems.length),
    },
    {
      accent: 'border-l-teal-500',
      label: 'Selected Period',
      value: displayedPeriodLabel,
    },
    {
      accent: 'border-l-amber-500',
      label: 'Employees Included',
      value: formatCount(displayedEmployeeCount),
    },
    {
      accent: 'border-l-emerald-500',
      label: 'Net Payroll',
      value: formatSummaryCurrency(displayedNetPayroll),
    },
  ];

  const filterInputClassName =
    'w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10';
  const secondaryButtonClassName =
    'inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none';
  const primaryButtonClassName =
    'inline-flex items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#F0A1A1] disabled:shadow-none';
  const isSheetLoading = isLoadingHistory || (selectedPayrollId !== '' && isLoadingDetails);

  if (isSheetView) {
    return (
      <section className="payroll-page px-4 pb-8 pt-5 md:px-5 xl:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#DC2626]">
              MGB Payroll
            </p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
              Payroll Detail Sheet
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Review the selected payroll run in a cleaner sheet layout similar to your approval
              template, with the saved employee rows and totals in one page.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              className={secondaryButtonClassName}
              onClick={handleBackFromSheetView}
              type="button"
            >
              <ArrowLeft size={16} strokeWidth={2.2} />
              <span>
                {detailViewSource === 'generate'
                  ? 'Back to Create Payroll'
                  : 'Back to Payroll History'}
              </span>
            </button>

            <button
              className={secondaryButtonClassName}
              onClick={handleOpenHistoryBrowser}
              type="button"
            >
              <Eye size={16} strokeWidth={2.2} />
              <span>Open History Browser</span>
            </button>
          </div>
        </div>

        {pageError ? (
          <div className="mt-5 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {pageError}
          </div>
        ) : null}

        {successMessage ? (
          <div className="mt-5 rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </div>
        ) : null}

        <section className="mt-5 grid gap-4 md:grid-cols-3">
          <article className="rounded-[22px] border border-slate-200 bg-white px-5 py-5 shadow-sm">
            <div className="flex items-center gap-3 text-slate-500">
              <CalendarDays size={18} strokeWidth={2.1} />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">Pay Period</p>
            </div>
            <p className="mt-3 text-lg font-semibold text-slate-900">{displayedPeriodLabel}</p>
          </article>

          <article className="rounded-[22px] border border-slate-200 bg-white px-5 py-5 shadow-sm">
            <div className="flex items-center gap-3 text-slate-500">
              <Building2 size={18} strokeWidth={2.1} />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">Employee Type</p>
            </div>
            <p className="mt-3 text-lg font-semibold text-slate-900">{displayedEmployeeType}</p>
          </article>

          <article className="rounded-[22px] border border-slate-200 bg-white px-5 py-5 shadow-sm">
            <div className="flex items-center gap-3 text-slate-500">
              <Users size={18} strokeWidth={2.1} />
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">No. of Employees</p>
            </div>
            <p className="mt-3 text-lg font-semibold text-slate-900">
              {formatCount(displayedEmployeeCount)}
            </p>
          </article>
        </section>

        <section className="mt-5 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Clock3 size={18} strokeWidth={2.1} className="text-slate-500" />
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Approval Workflow</h3>
              <p className="mt-1 text-sm text-slate-500">
                Current stage: {workflow.current_stage_label || 'Awaiting Chief Division Review'}.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[
              {
                actionLabel: 'Review',
                actionName: 'chief_review',
                canAct: chiefDivisionStage.can_review,
                blockedMessage: '',
                isBlocked: false,
                stage: chiefDivisionStage,
                title: 'Chief Division Review',
              },
              {
                actionLabel: 'Approve',
                actionName: 'hr_head_approve',
                canAct: hrHeadStage.can_approve,
                blockedMessage: 'Chief Division review must be completed first.',
                isBlocked: hrHeadStage.blocked_by_previous_stage,
                stage: hrHeadStage,
                title: 'HR Head Approval',
              },
              {
                actionLabel: 'Approve',
                actionName: 'regional_approve',
                canAct: regionalDirectorStage.can_approve,
                blockedMessage:
                  'Chief Division review and HR Head approval must be completed first.',
                isBlocked: regionalDirectorStage.blocked_by_previous_stage,
                stage: regionalDirectorStage,
                title: 'Regional Director Approval',
              },
            ].map(({ actionLabel, actionName, blockedMessage, canAct, isBlocked, stage, title }) => {
              const isComplete = stage.is_complete;
              const statusToneClassName = isComplete
                ? 'border-emerald-200 bg-emerald-50'
                : canAct
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-slate-200 bg-slate-50';
              const statusPillClassName = isComplete
                ? 'bg-emerald-100 text-emerald-700'
                : canAct
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-200 text-slate-600';
              const iconClassName = isComplete
                ? 'bg-emerald-600 text-white'
                : canAct
                  ? 'bg-amber-400 text-white'
                  : 'bg-slate-200 text-slate-500';
              const actedByParts = [stage.acted_by_name, stage.acted_by_role].filter(Boolean);
              const stageNote = actedByParts.length > 0
                ? `${stage.status_label} by ${actedByParts.join(' | ')}${
                    stage.acted_at ? ` on ${formatGeneratedAt(stage.acted_at)}` : ''
                  }.`
                : isBlocked
                  ? blockedMessage
                  : isComplete
                    ? stage.status_label
                    : 'Waiting for the next reviewer action.';

              return (
                <div className={`rounded-[20px] border px-4 py-4 ${statusToneClassName}`} key={actionName}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${iconClassName}`}>
                        <CheckCircle2 size={18} strokeWidth={2.5} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{title}</p>
                        <p className="mt-2 text-xs text-slate-500">{stageNote}</p>
                      </div>
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${statusPillClassName}`}>
                      {stage.status_label}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      {stage.acted_at ? `Updated ${formatGeneratedAt(stage.acted_at)}` : 'No action recorded yet.'}
                    </div>

                    <button
                      className={primaryButtonClassName}
                      disabled={!hasSelectedRows || isWorkflowSaving || isComplete || !canAct}
                      onClick={() => handleWorkflowAction(actionName)}
                      type="button"
                    >
                      {isWorkflowSaving ? (
                        <RefreshCw size={16} strokeWidth={2.2} className="animate-spin" />
                      ) : null}
                      <span>{isComplete ? stage.status_label : actionLabel}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-5 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-5">
            <h3 className="text-lg font-semibold text-slate-900">Payroll Sheet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Saved payroll detail for the selected pay period.
            </p>
            {selectedGeneratedBy ? (
              <p className="mt-2 text-xs text-slate-500">Generated by {selectedGeneratedBy}</p>
            ) : null}
          </div>

          {isSheetLoading ? (
            <div className="flex min-h-[260px] items-center justify-center px-6 py-12 text-center">
              <div>
                <RefreshCw className="mx-auto h-10 w-10 animate-spin text-[#173F7C]" strokeWidth={2} />
                <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Loading payroll sheet
                </p>
              </div>
            </div>
          ) : !selectedPayrollId || !hasSelectedRows ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto max-w-xl rounded-[20px] border border-dashed border-slate-300 bg-slate-50 px-6 py-10">
                <Wallet size={28} strokeWidth={2} className="mx-auto text-slate-400" />
                <p className="mt-4 text-sm text-slate-500">
                  No employees added yet for this saved payroll run.
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm text-slate-700">
                <thead>
                  <tr className="bg-[#173F7C] text-white">
                    {sheetColumns.map((column) => (
                      <th
                        className={`px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] ${
                          column.isCurrency ? 'text-right' : ''
                        }`}
                        key={column.key}
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {payrollDetails.rows.map((row) => (
                    <tr className="border-b border-slate-200 even:bg-slate-50/70" key={`${row.meta?.employee_id || row.employee_name}-${row.sequence}`}>
                      <td className="px-4 py-4">{row.sequence}</td>
                      <td className="px-4 py-4 font-medium text-slate-900">{row.employee_name}</td>
                      <td className="px-4 py-4">{row.designation || 'No designation'}</td>
                      <td className="px-4 py-4">{row.meta?.salary_rate || 'Monthly'}</td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.compensation?.total)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.deductions?.gsis)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.deductions?.phic_premium)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.deductions?.hdmf)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.deductions?.wtax)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {formatSummaryCurrency(row.deductions?.total)}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold tabular-nums text-emerald-700">
                        {formatSummaryCurrency(row.net_pay)}
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-100">
                    <td className="px-4 py-4 font-semibold text-slate-900" colSpan={4}>
                      Grand Total
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(totalCompensation)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(payrollDetails.grand_totals.deductions?.gsis)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(payrollDetails.grand_totals.deductions?.phic_premium)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(payrollDetails.grand_totals.deductions?.hdmf)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(payrollDetails.grand_totals.deductions?.wtax)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatSummaryCurrency(totalDeductions)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-emerald-700">
                      {formatSummaryCurrency(netPay)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:flex-wrap md:justify-end">
          <button
            className={secondaryButtonClassName}
            onClick={handleBackFromSheetView}
            type="button"
          >
            <ArrowLeft size={16} strokeWidth={2.2} />
              <span>
                {detailViewSource === 'generate'
                ? 'Return to Create Payroll'
                : 'Return to Payroll History'}
              </span>
          </button>

          <button
            className={secondaryButtonClassName}
            disabled={!hasSelectedRows || isLoadingDetails}
            onClick={handleExcelExport}
            type="button"
          >
            <FileSpreadsheet size={16} strokeWidth={2.2} />
            <span>Export Excel</span>
          </button>

          <button
            className={primaryButtonClassName}
            disabled={!hasSelectedRows || isLoadingDetails}
            onClick={openPrintableWindow}
            type="button"
          >
            <Printer size={16} strokeWidth={2.2} />
            <span>Print Payroll Sheet</span>
          </button>
        </div>

        <p className="mt-5 text-xs leading-6 text-slate-500">
          Deduction Notes: Gross pay uses the saved compensation total for the payroll run.
          Statutory deductions shown here are GSIS, PhilHealth, Pag-IBIG, and W-Tax from the saved
          payroll history record.
        </p>
      </section>
    );
  }

  return (
    <section className="payroll-page px-4 pb-8 pt-5 md:px-5 xl:px-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#DC2626]">
            MGB Payroll
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Payroll History
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Browse saved payroll runs, review focused payroll tabs, and export the selected run
            without dealing with oversized horizontal tables.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            <CalendarDays size={14} strokeWidth={2.2} />
            <span>{displayedPeriodLabel}</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            <Building2 size={14} strokeWidth={2.2} />
            <span>{displayedDivisionLabel}</span>
          </span>
        </div>
      </div>

      <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <article
            className={`rounded-[22px] border border-slate-200 border-l-4 bg-white px-5 py-5 ${card.accent}`}
            key={card.label}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              {card.label}
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              {card.value}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-5 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-slate-900">
              Browse Saved Payroll Runs
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Filter by division, month, or year, then choose a saved payroll run to open its
              detailed employee breakdown below.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.2fr)_minmax(180px,0.8fr)_minmax(160px,0.7fr)_auto]">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Division
              </span>
              <select
                className={filterInputClassName}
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

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Month
              </span>
              <select
                className={filterInputClassName}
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

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Year
              </span>
              <select
                className={filterInputClassName}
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

            <div className="flex items-end">
              <button
                className={secondaryButtonClassName}
                disabled={isLoadingHistory}
                onClick={handleResetFilters}
                type="button"
              >
                <FilterX size={16} strokeWidth={2.2} />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {pageError ? (
        <div className="mt-5 rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {pageError}
        </div>
      ) : null}

      <section className="mt-5 rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Saved Payroll Runs</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Click a row card to open its payroll detail section.
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              {formatCount(filteredHistoryItems.length)} run{filteredHistoryItems.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {isLoadingHistory ? (
            <div className="flex min-h-[220px] items-center justify-center px-6 py-10 text-center">
              <div>
                <RefreshCw className="mx-auto h-10 w-10 animate-spin text-[#DC2626]" strokeWidth={2} />
                <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Loading payroll history
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Retrieving saved payroll runs from the history archive.
                </p>
              </div>
            </div>
          ) : filteredHistoryItems.length === 0 ? (
            <div className="flex min-h-[220px] items-center justify-center px-6 py-10 text-center">
              <div className="max-w-lg">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] border border-dashed border-[#DC2626]/30 bg-[#FFF5F5] text-[#DC2626]">
                  <FileText size={28} strokeWidth={2} />
                </div>
                <h4 className="mt-5 text-lg font-semibold text-slate-900">
                  No Payroll Runs Matched the Current Filters
                </h4>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Adjust the division, month, or year filters to browse another payroll history set.
                </p>
              </div>
            </div>
          ) : (
            filteredHistoryItems.map((item) => {
              const isActive = String(item.payroll_id) === String(selectedPayrollId);
              const generatedBy = [item.generated_by_actor_name, item.generated_by_actor_role]
                .filter(Boolean)
                .join(' | ');

              return (
                <button
                  aria-pressed={isActive}
                  className={`block w-full border-l-4 px-5 py-5 text-left transition ${
                    isActive
                      ? 'border-l-[#DC2626] bg-[#FFF7F7]'
                      : 'border-l-transparent bg-white hover:bg-slate-50'
                  }`}
                  key={item.payroll_id}
                  onClick={() => handleSelectPayroll(item.payroll_id)}
                  type="button"
                >
                  <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(260px,0.9fr)] xl:items-center">
                    <div className="min-w-0">
                      <p className="text-xl font-semibold tracking-tight text-slate-900">
                        {item.period?.label || 'Unknown period'}
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        {item.division_name || 'All Divisions'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                        {formatCount(item.row_count || 0)} employees
                      </span>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Total Compensation
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {formatSummaryCurrency(item.grand_totals?.compensation?.total)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Total Deductions
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {formatSummaryCurrency(item.grand_totals?.deductions?.total)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 xl:items-end">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 xl:text-right">
                          Net Pay
                        </p>
                        <p className="mt-1 text-2xl font-semibold tracking-tight text-emerald-700 xl:text-right">
                          {formatSummaryCurrency(item.grand_totals?.net_pay)}
                        </p>
                      </div>

                      <div className="text-sm text-slate-500 xl:text-right">
                        <p>{formatGeneratedAt(item.generated_at)}</p>
                        {generatedBy ? <p className="mt-1 text-xs">{generatedBy}</p> : null}
                      </div>

                      <span
                        className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-semibold ${
                          isActive
                            ? 'border-[#DC2626] bg-[#DC2626] text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        <Eye size={16} strokeWidth={2.2} />
                        <span>{isActive ? 'Viewing' : 'View'}</span>
                        <ChevronRight size={16} strokeWidth={2.2} />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      <section
        className="mt-5 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm"
        ref={detailSectionRef}
      >
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                Selected Payroll Run Detail
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {selectedHistoryItem
                  ? 'Review the selected payroll run through focused compensation and deduction tabs.'
                  : 'Choose a saved payroll run above to inspect the employee-level details.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                className={secondaryButtonClassName}
                disabled={!hasSelectedRows || isLoadingDetails}
                onClick={handleExcelExport}
                type="button"
              >
                <FileSpreadsheet size={16} strokeWidth={2.2} />
                <span>Export Excel</span>
              </button>

              <button
                className={secondaryButtonClassName}
                disabled={!hasSelectedRows || isLoadingDetails}
                onClick={openPrintableWindow}
                type="button"
              >
                <FileText size={16} strokeWidth={2.2} />
                <span>Export PDF</span>
              </button>

              <button
                className={primaryButtonClassName}
                disabled={!hasSelectedRows || isLoadingDetails}
                onClick={openPrintableWindow}
                type="button"
              >
                <Printer size={16} strokeWidth={2.2} />
                <span>Print</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Division
              </p>
              <p className="mt-2 text-base font-semibold text-slate-900">
                {displayedDivisionLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Payroll Period
              </p>
              <p className="mt-2 text-base font-semibold text-slate-900">
                {displayedPeriodLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Generated Date / Time
              </p>
              <p className="mt-2 text-base font-semibold text-slate-900">
                {formatGeneratedAt(displayedGeneratedAt)}
              </p>
              {selectedGeneratedBy ? (
                <p className="mt-2 text-xs text-slate-500">Generated by {selectedGeneratedBy}</p>
              ) : null}
            </div>
          </div>

          {hiddenOtherDeductionTotal > 0 ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
              This run includes an additional{' '}
              <strong className="font-semibold text-slate-900">
                {formatSummaryCurrency(hiddenOtherDeductionTotal)}
              </strong>{' '}
              in other deductions from ENP MOWEL, UCPB Salary Loan, and MGBEA - 10 that are not
              shown in the visible Other Deductions tab.
            </div>
          ) : null}
        </div>

        {isLoadingDetails ? (
          <div className="flex min-h-[320px] items-center justify-center px-6 py-12 text-center">
            <div>
              <RefreshCw className="mx-auto h-10 w-10 animate-spin text-[#DC2626]" strokeWidth={2} />
              <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                Loading payroll detail
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Retrieving employee rows for the selected payroll run.
              </p>
            </div>
          </div>
        ) : !selectedPayrollId || payrollDetails.rows.length === 0 ? (
          <div className="flex min-h-[300px] items-center justify-center px-6 py-12 text-center">
            <div className="max-w-xl">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] border border-dashed border-[#DC2626]/30 bg-[#FFF5F5] text-[#DC2626]">
                <Wallet size={28} strokeWidth={2} />
              </div>
              <h4 className="mt-5 text-lg font-semibold text-slate-900">
                No Payroll Detail Loaded
              </h4>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {selectedPayrollId
                  ? 'No saved employee rows were found for this payroll run.'
                  : 'Select a payroll run from the list above to open its employee-level detail.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="border-b border-slate-200 px-5 py-4">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Payroll detail tabs">
                {HISTORY_DETAIL_TABS.map((tab) => (
                  <button
                    aria-selected={activeTab === tab.key}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? 'border-[#DC2626] bg-[#DC2626] text-white shadow-sm'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <h4 className="text-lg font-semibold text-slate-900">{activeTabDefinition.label}</h4>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {activeTabDefinition.description}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                className="w-full border-collapse text-sm text-slate-700"
                role="tabpanel"
                style={{ minWidth: `${activeTabDefinition.minTableWidth}px` }}
              >
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    {activeTabDefinition.columns.map((column) => (
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 ${
                          column.kind === 'currency' || column.kind === 'currencySuccess'
                            ? 'text-right'
                            : ''
                        }`}
                        key={column.key}
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {payrollDetails.rows.map((row) => (
                    <tr
                      className="border-b border-slate-200 even:bg-slate-50/60"
                      key={`${row.meta?.employee_id || row.employee_name}-${row.sequence}`}
                    >
                      {activeTabDefinition.columns.map((column) => (
                        <td
                          className={`px-4 py-4 align-top ${
                            column.kind === 'currency'
                              ? 'whitespace-nowrap text-right font-medium tabular-nums text-slate-800'
                              : column.kind === 'currencySuccess'
                                ? 'whitespace-nowrap text-right font-semibold tabular-nums text-emerald-700'
                                : 'text-slate-700'
                          }`}
                          key={column.key}
                        >
                          {getColumnCellContent(column, row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#FFF5F5]">
                    <td
                      className="px-4 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-slate-700"
                      colSpan={activeTabDefinition.leadingColumnCount}
                    >
                      Grand Total
                    </td>
                    {activeTabDefinition.columns
                      .slice(activeTabDefinition.leadingColumnCount)
                      .map((column) => (
                        <td
                          className={`whitespace-nowrap px-4 py-4 text-right text-sm font-semibold tabular-nums ${
                            column.kind === 'currencySuccess' ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                          key={column.key}
                        >
                          {getColumnTotal(column, payrollDetails)}
                        </td>
                      ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}

        <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Total Compensation
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatSummaryCurrency(totalCompensation)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Total Deductions
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {formatSummaryCurrency(totalDeductions)}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Net Pay
              </p>
              <p className="mt-1 text-base font-semibold text-emerald-700">
                {formatSummaryCurrency(netPay)}
              </p>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
