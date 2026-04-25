import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import BarChartPanel from '../../../components/chart/barchart';
import LineChartPanel from '../../../components/chart/linechart';
import PieChartPanel from '../../../components/chart/piechart';
import { api } from '../../../services/api';

const CHART_COLORS = {
  absent: '#c66b2f',
  compensation: '#3f6ecf',
  deductions: '#d05a2f',
  female: '#c7678b',
  late: '#d6a23d',
  male: '#2f7d6a',
  netPay: '#2f8f5b',
  other: '#9b7fd1',
  payroll: '#5e7ce2',
  present: '#2f7d6a',
  roleChief: '#b64d72',
  roleEmployee: '#8893a8',
  roleRegionalDirector: '#d6a23d',
  roleStaff: '#4568b2',
  senior: '#2d8da6',
  unspecified: '#8893a8',
  workforce: '#c66b2f',
};

const REPORT_BAR_COLORS = [
  '#c66b2f',
  '#2f7d6a',
  '#4568b2',
  '#b64d72',
  '#9b7fd1',
  '#d6a23d',
  '#2d8da6',
  '#cf6a3d',
];

const DEDUCTION_LABELS = {
  cola_disallowance: 'COLA Disallowance',
  compute_loan: 'GSIS Compute Loan',
  educational_loan: 'GSIS Educational Loan',
  emergency_loan: 'GSIS Emergency Loan',
  enp_mowel: 'ENP Mowel',
  gfal: 'GSIS GFAL',
  gsis: 'GSIS',
  gsis_housing_loan: 'GSIS Housing Loan',
  gsis_mpl: 'GSIS MPL',
  hdmf: 'PAG-IBIG',
  hdmf_mpl: 'PAG-IBIG MPL',
  housing_loan: 'PAG-IBIG Housing Loan',
  lbp_salary_loan: 'LBP Salary Loan',
  lr: 'GSIS Conso Loan',
  mgbea_10: 'MGBEA - 10',
  mp2: 'PAG-IBIG MP2',
  oul_1: 'GSIS OUL (1)',
  oul_2: 'GSIS OUL (2)',
  oul_loan_1: 'GSIS OUL Loan (1)',
  oul_loan_2: 'GSIS OUL Loan (2)',
  phic_premium: 'PhilHealth',
  policy_loan: 'GSIS Policy Loan',
  praise_disallowance: 'Praise Disallowance',
  ucpb_salary_loan: 'UCPB Salary Loan',
  wtax: 'W-Tax',
};

const numberFormatter = new Intl.NumberFormat('en-PH');
const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});
const compactCurrencyFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 1,
  notation: 'compact',
});
const shortDateFormatter = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'short',
});
const monthYearFormatter = new Intl.DateTimeFormat('en-PH', {
  month: 'long',
  year: 'numeric',
});

const EMPLOYEE_DEMOGRAPHIC_SERIES = [
  { color: CHART_COLORS.male, key: 'male', label: 'Male' },
  { color: CHART_COLORS.female, key: 'female', label: 'Female' },
  { color: CHART_COLORS.payroll, key: 'pwd', label: 'PWD' },
  { color: CHART_COLORS.senior, key: 'seniorCitizen', label: 'Senior Citizen' },
];

const EMPLOYMENT_TYPE_SERIES = [
  { color: CHART_COLORS.netPay, key: 'Regular', label: 'Regular' },
  { color: CHART_COLORS.workforce, key: 'Contractual', label: 'Contractual' },
];

const ROLE_DISTRIBUTION_SERIES = [
  { color: CHART_COLORS.workforce, key: 'HR Head', label: 'HR Head' },
  { color: CHART_COLORS.roleStaff, key: 'HR Staff', label: 'HR Staff' },
  { color: CHART_COLORS.roleChief, key: 'Chief Division', label: 'Chief Division' },
  { color: CHART_COLORS.roleRegionalDirector, key: 'Regional Director', label: 'Regional Director' },
  { color: CHART_COLORS.roleEmployee, key: 'Employee', label: 'Employee' },
];

function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatCompactCurrency(value) {
  return `PHP ${compactCurrencyFormatter.format(Number(value) || 0)}`;
}

function formatExportTimestamp(value) {
  const parsedValue = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(parsedValue.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedValue);
}

function formatChartDate(value) {
  if (!value) {
    return 'No date';
  }

  const parsedDate = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }

  return shortDateFormatter.format(parsedDate);
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFileName(label, extension) {
  const safeLabel = String(label || 'report')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${safeLabel || 'report'}.${extension}`;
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

function normalizeComparableValue(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeDivisionName(value) {
  const label = String(value || '').trim();
  return label || 'Unassigned';
}

function normalizeGenderLabel(value) {
  const normalizedValue = String(value || '').trim().toLowerCase();

  if (!normalizedValue) {
    return 'Unspecified';
  }

  if (normalizedValue === 'f' || normalizedValue.includes('female')) {
    return 'Female';
  }

  if (normalizedValue === 'm' || normalizedValue === 'male') {
    return 'Male';
  }

  if (normalizedValue.includes('non') || normalizedValue.includes('other')) {
    return 'Other';
  }

  return normalizedValue
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizeAttendanceCategory(status) {
  const normalizedStatus = String(status || '').trim().toLowerCase();

  if (!normalizedStatus || normalizedStatus === 'present') {
    return 'present';
  }

  if (normalizedStatus.includes('late') || normalizedStatus.includes('undertime')) {
    return 'late';
  }

  if (normalizedStatus.includes('absent')) {
    return 'absent';
  }

  return 'other';
}

function isArchivedEmployee(employee) {
  return Number(employee?.is_archived) === 1;
}

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  const rawValue = String(value).trim();
  const normalizedValue = rawValue.includes('T')
    ? rawValue
    : rawValue.includes(' ')
      ? rawValue.replace(' ', 'T')
      : `${rawValue}T00:00:00`;
  const parsedValue = new Date(normalizedValue);

  if (Number.isNaN(parsedValue.getTime())) {
    return null;
  }

  return parsedValue;
}

function isSeniorCitizen(dateOfBirth) {
  const birthDate = parseDateValue(dateOfBirth);

  if (!birthDate) {
    return false;
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const hasBirthdayPassed =
    today.getMonth() > birthDate.getMonth()
    || (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());

  if (!hasBirthdayPassed) {
    age -= 1;
  }

  return age >= 60;
}

function normalizeEmploymentType(value) {
  const normalizedValue = normalizeComparableValue(value);

  if (!normalizedValue) {
    return '';
  }

  if (normalizedValue.includes('regular') || normalizedValue.includes('permanent')) {
    return 'Regular';
  }

  if (normalizedValue.includes('contract') || normalizedValue.includes('casual')) {
    return 'Contractual';
  }

  return '';
}

function normalizeRoleDistributionLabel(employee) {
  const designation = normalizeComparableValue(employee?.designation);

  if (designation === 'regional director' || designation === 'oic regional director') {
    return 'Regional Director';
  }

  if (designation === 'hr head') {
    return 'HR Head';
  }

  if (designation === 'hr staff' || designation === 'hr officer') {
    return 'HR Staff';
  }

  if (designation.includes('chief')) {
    return 'Chief Division';
  }

  return 'Employee';
}

function buildReportTableMarkup({ columns, emptyMessage, rows = [], title }) {
  const headerMarkup = columns
    .map(
      (column) =>
        `<th class="${column.className || ''}">${escapeHtml(column.label)}</th>`,
    )
    .join('');

  const bodyMarkup =
    rows.length > 0
      ? rows
          .map(
            (row) => `
              <tr>
                ${columns
                  .map((column) => {
                    const rawValue = column.render ? column.render(row) : row?.[column.key];
                    return `<td class="${column.className || ''}">${escapeHtml(rawValue)}</td>`;
                  })
                  .join('')}
              </tr>
            `,
          )
          .join('')
      : `
          <tr>
            <td colspan="${columns.length}" class="report-export-empty">${escapeHtml(emptyMessage)}</td>
          </tr>
        `;

  return `
    <section class="report-export-section">
      <h2>${escapeHtml(title)}</h2>
      <table class="report-export-table">
        <thead>
          <tr>${headerMarkup}</tr>
        </thead>
        <tbody>
          ${bodyMarkup}
        </tbody>
      </table>
    </section>
  `;
}

function buildReportDocumentHtml(analytics) {
  const exportedAt = new Date();
  const summaryRows = [
    { label: 'Employee records included', value: formatNumber(analytics.employeeCount) },
    { label: 'Staffed divisions', value: formatNumber(analytics.divisionBreakdown.length) },
    { label: 'Payroll period', value: analytics.payrollPeriodLabel || 'Not available' },
    { label: 'Exported at', value: formatExportTimestamp(exportedAt) || 'Just now' },
  ];

  const sections = [
    buildReportTableMarkup({
      columns: [
        { key: 'label', label: 'Summary' },
        { className: 'is-number', key: 'value', label: 'Value' },
      ],
      emptyMessage: 'No summary data available.',
      rows: summaryRows,
      title: 'Report Summary',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'name', label: 'Division' },
        { className: 'is-number', key: 'employees', label: 'Employees' },
      ],
      emptyMessage: 'No staffed divisions are available yet.',
      rows: analytics.divisionBreakdown,
      title: 'Division Workforce',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'name', label: 'Category' },
        { className: 'is-number', key: 'value', label: 'Count' },
      ],
      emptyMessage: 'No employee demographic data is available yet.',
      rows: analytics.demographicBreakdown,
      title: 'Employee Demographics',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'name', label: 'Employment Type' },
        { className: 'is-number', key: 'value', label: 'Employees' },
      ],
      emptyMessage: 'No employment type analytics are available yet.',
      rows: analytics.employmentTypeBreakdown,
      title: 'Employment Type',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'name', label: 'Role' },
        { className: 'is-number', key: 'value', label: 'Employees' },
      ],
      emptyMessage: 'No role distribution data is available yet.',
      rows: analytics.roleDistribution,
      title: 'Role Distribution',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'label', label: 'Date' },
        { className: 'is-number', key: 'present', label: 'Present' },
        { className: 'is-number', key: 'late', label: 'Late' },
        { className: 'is-number', key: 'absent', label: 'Absent' },
        { className: 'is-number', key: 'incomplete', label: 'Missing Time Out' },
      ],
      emptyMessage: 'No attendance trend is available yet.',
      rows: analytics.attendanceTrend,
      title: 'Attendance Trend',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'label', label: 'Payroll Category' },
        { className: 'is-number', key: 'formattedAmount', label: 'Amount' },
      ],
      emptyMessage: 'Payroll totals are not available yet.',
      rows: analytics.payrollBreakdown.map((item) => ({
        ...item,
        formattedAmount: formatCurrency(item.amount),
      })),
      title: 'Payroll and Deductions',
    }),
    buildReportTableMarkup({
      columns: [
        { key: 'label', label: 'Deduction' },
        { className: 'is-number', key: 'formattedValue', label: 'Amount' },
      ],
      emptyMessage: 'No deduction totals are available yet.',
      rows: analytics.deductionBreakdown.map((item) => ({
        ...item,
        formattedValue: formatCurrency(item.value),
      })),
      title: 'Deduction Breakdown',
    }),
  ];

  const warningsMarkup =
    analytics.warnings.length > 0
      ? `
          <section class="report-export-section">
            <h2>Warnings</h2>
            <ul class="report-export-warning-list">
              ${analytics.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join('')}
            </ul>
          </section>
        `
      : '';

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Admin Analytics Report</title>
        <style>
          body {
            color: #23324a;
            font-family: Arial, sans-serif;
            margin: 24px;
          }

          h1,
          h2,
          p {
            margin: 0;
          }

          .report-export-header {
            align-items: flex-start;
            display: flex;
            gap: 20px;
            justify-content: space-between;
            margin-bottom: 24px;
          }

          .report-export-header h1 {
            font-size: 24px;
            margin-bottom: 8px;
          }

          .report-export-header p {
            color: #586780;
            line-height: 1.6;
          }

          .report-export-meta {
            text-align: right;
          }

          .report-export-meta strong {
            display: block;
            margin-bottom: 6px;
          }

          .report-export-section {
            margin-top: 22px;
          }

          .report-export-section h2 {
            font-size: 18px;
            margin-bottom: 10px;
          }

          .report-export-table {
            border-collapse: collapse;
            width: 100%;
          }

          .report-export-table th,
          .report-export-table td {
            border: 1px solid #d7dfea;
            font-size: 13px;
            padding: 9px 10px;
            text-align: left;
          }

          .report-export-table th {
            background: #f4f7fb;
            font-weight: 700;
          }

          .report-export-table .is-number {
            text-align: right;
          }

          .report-export-empty {
            color: #6e7a90;
            text-align: center;
          }

          .report-export-warning-list {
            color: #6b4b18;
            margin: 0;
            padding-left: 18px;
          }

          .report-export-warning-list li + li {
            margin-top: 4px;
          }
        </style>
      </head>
      <body>
        <div class="report-export-header">
          <div>
            <h1>Admin Analytics Report</h1>
            <p>Employee, attendance, division, and payroll analytics export.</p>
            <p>Payroll period: ${escapeHtml(analytics.payrollPeriodLabel || 'Not available')}</p>
          </div>
          <div class="report-export-meta">
            <strong>Exported</strong>
            <span>${escapeHtml(formatExportTimestamp(exportedAt) || 'Just now')}</span>
          </div>
        </div>
        ${warningsMarkup}
        ${sections.join('')}
      </body>
    </html>
  `;
}

async function fetchReportSourceData() {
  const now = new Date();
  const requestResults = await Promise.allSettled([
    api.get('/divisions.php'),
    api.get('/employees.php'),
    api.get('/attendance.php'),
    api.get('/payroll.php', {
      params: {
        month: now.getMonth() + 1,
        preview: true,
        year: now.getFullYear(),
      },
    }),
  ]);

  const [divisionsResult, employeesResult, attendanceResult, payrollResult] = requestResults;
  const warnings = [];
  let loadedSectionCount = 0;

  const divisions =
    divisionsResult.status === 'fulfilled'
      ? Array.isArray(divisionsResult.value.data?.divisions)
        ? divisionsResult.value.data.divisions
        : []
      : [];

  if (divisionsResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(divisionsResult.reason, 'Unable to load divisions analytics right now.'),
    );
  }

  const employees =
    employeesResult.status === 'fulfilled'
      ? Array.isArray(employeesResult.value.data?.employees)
        ? employeesResult.value.data.employees
        : []
      : [];

  if (employeesResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(employeesResult.reason, 'Unable to load employee analytics right now.'),
    );
  }

  const attendance =
    attendanceResult.status === 'fulfilled'
      ? Array.isArray(attendanceResult.value.data?.attendance)
        ? attendanceResult.value.data.attendance
        : []
      : [];

  if (attendanceResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(
        attendanceResult.reason,
        'Unable to load attendance analytics right now.',
      ),
    );
  }

  const payroll =
    payrollResult.status === 'fulfilled'
      ? {
          grandTotals: payrollResult.value.data?.grand_totals ?? {
            compensation: { total: 0 },
            deductions: { total: 0 },
            net_pay: 0,
          },
          period: payrollResult.value.data?.period ?? {
            label: monthYearFormatter.format(now),
          },
          preview: Boolean(payrollResult.value.data?.preview),
          rowCount: Number(payrollResult.value.data?.row_count) || 0,
          rows: Array.isArray(payrollResult.value.data?.rows) ? payrollResult.value.data.rows : [],
        }
      : {
          grandTotals: {
            compensation: { total: 0 },
            deductions: { total: 0 },
            net_pay: 0,
          },
          period: {
            label: monthYearFormatter.format(now),
          },
          preview: true,
          rowCount: 0,
          rows: [],
        };

  if (payrollResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(payrollResult.reason, 'Unable to load payroll analytics right now.'),
    );
  }

  if (loadedSectionCount === 0) {
    throw new Error('Unable to load report analytics right now.');
  }

  return {
    attendance,
    divisions,
    employees,
    payroll,
    warnings,
  };
}

function buildReportAnalytics(sourceData) {
  const divisions = Array.isArray(sourceData?.divisions) ? sourceData.divisions : [];
  const employees = Array.isArray(sourceData?.employees) ? sourceData.employees : [];
  const attendance = Array.isArray(sourceData?.attendance) ? sourceData.attendance : [];
  const reportEmployees = employees.filter((employee) => !isArchivedEmployee(employee));
  const payroll = sourceData?.payroll ?? {
    grandTotals: {
      compensation: { total: 0 },
      deductions: { total: 0 },
      net_pay: 0,
    },
    period: { label: monthYearFormatter.format(new Date()) },
    preview: true,
    rowCount: 0,
    rows: [],
  };

  const divisionMap = new Map(
    divisions.map((division) => [
      normalizeDivisionName(division.name),
      {
        employees: 0,
        isArchived: Number(division.is_archived) === 1,
        name: normalizeDivisionName(division.name),
      },
    ]),
  );

  reportEmployees.forEach((employee) => {
    const divisionName = normalizeDivisionName(employee.division);

    if (!divisionMap.has(divisionName)) {
      divisionMap.set(divisionName, {
        employees: 0,
        isArchived: false,
        name: divisionName,
      });
    }

    divisionMap.get(divisionName).employees += 1;
  });

  const divisionBreakdown = Array.from(divisionMap.values())
    .filter((division) => division.employees > 0)
    .sort((left, right) => right.employees - left.employees || left.name.localeCompare(right.name))
    .map((division, index) => ({
      ...division,
      color: REPORT_BAR_COLORS[index % REPORT_BAR_COLORS.length],
    }));

  const demographicCounts = reportEmployees.reduce(
    (counts, employee) => {
      const genderLabel = normalizeGenderLabel(employee.gender);

      if (genderLabel === 'Male') {
        counts.male += 1;
      } else if (genderLabel === 'Female') {
        counts.female += 1;
      }

      if (Number(employee.pwd) === 1) {
        counts.pwd += 1;
      }

      if (isSeniorCitizen(employee.date_of_birth)) {
        counts.seniorCitizen += 1;
      }

      return counts;
    },
    {
      female: 0,
      male: 0,
      pwd: 0,
      seniorCitizen: 0,
    },
  );

  const demographicBreakdown = EMPLOYEE_DEMOGRAPHIC_SERIES.map((item) => ({
    color: item.color,
    name: item.label,
    value: demographicCounts[item.key] || 0,
  }));
  const hasDemographicData = demographicBreakdown.some((item) => item.value > 0);

  const employmentTypeCounts = reportEmployees.reduce((counts, employee) => {
    const category = normalizeEmploymentType(employee.employment_status);

    if (category) {
      counts[category] += 1;
    }

    return counts;
  }, {
    Contractual: 0,
    Regular: 0,
  });

  const employmentTypeBreakdown = EMPLOYMENT_TYPE_SERIES.map((item) => ({
    color: item.color,
    name: item.label,
    value: employmentTypeCounts[item.key] || 0,
  }));
  const employmentTypeCoverageCount = employmentTypeBreakdown.reduce(
    (total, item) => total + item.value,
    0,
  );

  const roleDistributionCounts = reportEmployees.reduce((counts, employee) => {
    const roleLabel = normalizeRoleDistributionLabel(employee);
    counts.set(roleLabel, (counts.get(roleLabel) || 0) + 1);
    return counts;
  }, new Map(ROLE_DISTRIBUTION_SERIES.map((item) => [item.key, 0])));

  const roleDistribution = ROLE_DISTRIBUTION_SERIES.map((item) => ({
    color: item.color,
    name: item.label,
    value: roleDistributionCounts.get(item.key) || 0,
  }));
  const hasRoleDistributionData = roleDistribution.some((item) => item.value > 0);

  const attendanceCounts = attendance.reduce(
    (counts, record) => {
      const category = normalizeAttendanceCategory(record.status);

      if (category === 'present') {
        counts.present += 1;
      } else if (category === 'late') {
        counts.late += 1;
      } else if (category === 'absent') {
        counts.absent += 1;
      }

      if (!record.time_out) {
        counts.incomplete += 1;
      }

      return counts;
    },
    { absent: 0, incomplete: 0, late: 0, present: 0 },
  );

  const attendanceTrendMap = new Map();

  attendance.forEach((record) => {
    if (!record.attendance_date) {
      return;
    }

    if (!attendanceTrendMap.has(record.attendance_date)) {
      attendanceTrendMap.set(record.attendance_date, {
        absent: 0,
        incomplete: 0,
        label: formatChartDate(record.attendance_date),
        late: 0,
        present: 0,
        sortKey: record.attendance_date,
      });
    }

    const currentDay = attendanceTrendMap.get(record.attendance_date);
    const category = normalizeAttendanceCategory(record.status);

    if (category === 'present') {
      currentDay.present += 1;
    } else if (category === 'late') {
      currentDay.late += 1;
    } else if (category === 'absent') {
      currentDay.absent += 1;
    }

    if (!record.time_out) {
      currentDay.incomplete += 1;
    }
  });

  const attendanceTrend = Array.from(attendanceTrendMap.values())
    .sort((left, right) => left.sortKey.localeCompare(right.sortKey))
    .slice(-8)
    .map(({ sortKey, ...item }) => item);

  const totalCompensation = Number(payroll.grandTotals?.compensation?.total) || 0;
  const totalDeductions = Number(payroll.grandTotals?.deductions?.total) || 0;
  const netPay = Number(payroll.grandTotals?.net_pay) || 0;
  const deductionBreakdown = Object.entries(DEDUCTION_LABELS)
    .map(([key, label]) => ({
      key,
      label,
      value: Number(payroll.grandTotals?.deductions?.[key]) || 0,
    }))
    .filter((item) => item.value > 0)
    .sort((left, right) => right.value - left.value || left.label.localeCompare(right.label));

  return {
    attendanceBreakdown: attendanceCounts,
    attendanceTrend,
    deductionBreakdown,
    demographicBreakdown: hasDemographicData ? demographicBreakdown : [],
    divisionBreakdown,
    employeeCount: reportEmployees.length,
    employmentTypeBreakdown: employmentTypeCoverageCount > 0 ? employmentTypeBreakdown : [],
    employmentTypeCoverageCount,
    payrollBreakdown: [
      {
        amount: totalCompensation,
        color: CHART_COLORS.compensation,
        label: 'Compensation',
      },
      {
        amount: totalDeductions,
        color: CHART_COLORS.deductions,
        label: 'Deductions',
      },
      {
        amount: netPay,
        color: CHART_COLORS.netPay,
        label: 'Net Pay',
      },
    ],
    payrollPeriodLabel: payroll.period?.label || monthYearFormatter.format(new Date()),
    roleDistribution: hasRoleDistributionData ? roleDistribution : [],
    warnings: Array.isArray(sourceData?.warnings) ? sourceData.warnings : [],
  };
}

export default function ReportPage() {
  const [sourceData, setSourceData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadReportAnalytics = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextSourceData = await fetchReportSourceData();

        if (isMounted) {
          setSourceData(nextSourceData);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            error.message || 'Unable to load report analytics right now.',
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadReportAnalytics();

    return () => {
      isMounted = false;
    };
  }, [refreshNonce]);

  const analytics = useMemo(() => buildReportAnalytics(sourceData), [sourceData]);

  const handleExcelExport = () => {
    downloadTextFile({
      content: `\ufeff${buildReportDocumentHtml(analytics)}`,
      fileName: buildFileName(
        `admin analytics report ${new Date().toISOString().slice(0, 10)}`,
        'xls',
      ),
      mimeType: 'application/vnd.ms-excel;charset=utf-8;',
    });
  };

  if (isLoading) {
    return (
      <section className="dashboard-overview-loading">
        <span className="dashboard-overview-loading-icon">
          <RefreshCw size={18} strokeWidth={2.2} />
        </span>
        <div>
          <strong>Loading report analytics</strong>
          <p>Gathering divisions, employees, attendance, and payroll insights.</p>
        </div>
      </section>
    );
  }

  if (pageError) {
    return (
      <section className="dashboard-overview-error">
        <div className="dashboard-overview-error-copy">
          <strong>Report analytics unavailable</strong>
          <p>{pageError}</p>
        </div>
        <button
          className="dashboard-overview-refresh"
          onClick={() => setRefreshNonce((currentValue) => currentValue + 1)}
          type="button"
        >
          <RefreshCw size={16} strokeWidth={2.2} />
          <span>Retry</span>
        </button>
      </section>
    );
  }

  return (
    <section className="report-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Report</p>
          <h2>Admin analytics report</h2>
        </div>

        <button
          className="attendance-action-button"
          onClick={handleExcelExport}
          type="button"
        >
          <FileSpreadsheet size={16} strokeWidth={2.2} />
          <span>Export Excel</span>
        </button>
      </div>

      {analytics.warnings.length > 0 ? (
        <div className="report-inline-message">
          {analytics.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <section className="report-chart-grid">
        <BarChartPanel
          bars={[
            {
              color: CHART_COLORS.workforce,
              colorKey: 'color',
              dataKey: 'employees',
              name: 'Employees',
              usePointColors: true,
            },
          ]}
          data={analytics.divisionBreakdown}
          emptyMessage="No staffed divisions are available yet."
          footer={
            <div className="report-chart-meta">
              <span>{formatNumber(analytics.divisionBreakdown.length)} staffed division(s)</span>
              <span>Workforce grouped by current division assignments</span>
            </div>
          }
          subtitle="Headcount by division"
          title="Division workforce"
          valueFormatter={formatNumber}
          xKey="name"
          yAxisFormatter={formatNumber}
        />

        <PieChartPanel
          colors={analytics.demographicBreakdown.map((item) => item.color)}
          data={analytics.demographicBreakdown}
          emptyMessage="No employee demographic data is available yet."
          footer={
            <div className="report-chart-meta">
              <span>{formatNumber(analytics.employeeCount)} current employee record(s)</span>
              <span>PWD and Senior Citizen counts may overlap with Male and Female totals</span>
            </div>
          }
          subtitle="Male, female, PWD, and senior citizen counts across current employee records"
          title="Employee demographics"
          valueFormatter={formatNumber}
        />

        <BarChartPanel
          bars={[
            {
              color: CHART_COLORS.netPay,
              colorKey: 'color',
              dataKey: 'value',
              name: 'Employees',
              usePointColors: true,
            },
          ]}
          data={analytics.employmentTypeBreakdown}
          emptyMessage="No employment type analytics are available yet."
          footer={
            <div className="report-chart-meta">
              <span>{formatNumber(analytics.employmentTypeCoverageCount)} record(s) grouped</span>
              <span>Regular includes permanent records, while Contractual includes casual records</span>
            </div>
          }
          subtitle="Regular versus contractual workforce split"
          title="Employment type"
          valueFormatter={formatNumber}
          xKey="name"
          yAxisFormatter={formatNumber}
        />

        <BarChartPanel
          bars={[
            {
              color: CHART_COLORS.roleEmployee,
              colorKey: 'color',
              dataKey: 'value',
              name: 'Employees',
              usePointColors: true,
            },
          ]}
          categoryAxisFormatter={(value) => String(value ?? '')}
          categoryAxisWidth={152}
          data={analytics.roleDistribution}
          emptyMessage="No role distribution data is available yet."
          footer={
            <div className="report-chart-meta">
              <span>{formatNumber(analytics.employeeCount)} current employee record(s)</span>
              <span>Role groups are inferred from each employee designation</span>
            </div>
          }
          height={340}
          layout="vertical"
          subtitle="HR Head, HR Staff, Chief Division, Regional Director, and Employee roles"
          title="Role distribution"
          valueFormatter={formatNumber}
          xKey="name"
          yAxisFormatter={formatNumber}
        />

        <BarChartPanel
          bars={[
            {
              color: CHART_COLORS.payroll,
              colorKey: 'color',
              dataKey: 'amount',
              name: 'Amount',
              usePointColors: true,
            },
          ]}
          data={analytics.payrollBreakdown}
          emptyMessage="Payroll totals are not available yet."
          footer={
            <div className="report-chart-footer-stack">
              <div className="report-chart-meta">
                <span>{analytics.payrollPeriodLabel}</span>
                <span>Compensation, deductions, and net pay snapshot</span>
              </div>

              <div className="report-pill-list">
                {analytics.deductionBreakdown.slice(0, 4).map((item) => (
                  <span className="report-pill" key={item.key}>
                    {item.label}: {formatCurrency(item.value)}
                  </span>
                ))}
              </div>
            </div>
          }
          subtitle="Current payroll preview totals"
          title="Payroll and deductions"
          valueFormatter={formatCurrency}
          xKey="label"
          yAxisFormatter={formatCompactCurrency}
        />

        <LineChartPanel
          data={analytics.attendanceTrend}
          emptyMessage="No attendance trend is available yet."
          footer={
            <div className="report-chart-meta">
              <span>{formatNumber(analytics.attendanceBreakdown.present)} present records</span>
              <span>
                {formatNumber(analytics.attendanceBreakdown.late)} late and{' '}
                {formatNumber(analytics.attendanceBreakdown.incomplete)} incomplete
              </span>
            </div>
          }
          lines={[
            {
              color: CHART_COLORS.present,
              dataKey: 'present',
              name: 'Present',
            },
            {
              color: CHART_COLORS.late,
              dataKey: 'late',
              name: 'Late',
            },
            {
              color: CHART_COLORS.absent,
              dataKey: 'absent',
              name: 'Absent',
            },
            {
              color: CHART_COLORS.deductions,
              dataKey: 'incomplete',
              name: 'Missing Time Out',
            },
          ]}
          subtitle="Recent attendance activity by day"
          title="Attendance trend"
          valueFormatter={formatNumber}
          xKey="label"
          yAxisFormatter={formatNumber}
        />
      </section>
    </section>
  );
}
