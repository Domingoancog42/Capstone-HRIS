import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Printer, RefreshCw, Search, User } from 'lucide-react';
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

function getMonthName(month) {
  return MONTH_OPTIONS.find((option) => option.value === String(month))?.label || '';
}

function getLastDayOfMonth(year, month) {
  return new Date(Number(year), Number(month), 0).getDate();
}

function buildEmployeeDisplayName(payslipRow) {
  if (payslipRow?.employee_name) {
    return payslipRow.employee_name;
  }
  return 'Employee';
}

export default function GeneratePayslipsPage() {
  const yearOptions = useMemo(() => getYearOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue);
  const [selectedYear, setSelectedYear] = useState(getCurrentYearValue);
  const [divisions, setDivisions] = useState([]);
  const [selectedDivisionId, setSelectedDivisionId] = useState('');
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoadingDivisions, setIsLoadingDivisions] = useState(true);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pageError, setPageError] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [payslipRow, setPayslipRow] = useState(null);
  const [showPayslip, setShowPayslip] = useState(false);
  const payslipRef = useRef(null);

  const activeDivisions = useMemo(
    () => divisions.filter((division) => !division.is_archived),
    [divisions],
  );

  const filteredEmployees = useMemo(() => {
    if (!searchTerm.trim()) {
      return employees;
    }
    const term = searchTerm.toLowerCase();
    return employees.filter(
      (employee) =>
        employee.employee_name?.toLowerCase().includes(term) ||
        employee.designation?.toLowerCase().includes(term) ||
        employee.meta?.employee_id?.toLowerCase().includes(term),
    );
  }, [employees, searchTerm]);

  // Load divisions on mount
  useEffect(() => {
    let isMounted = true;

    const loadDivisions = async () => {
      setIsLoadingDivisions(true);
      try {
        const response = await api.get('/divisions.php');
        const divisionList = Array.isArray(response.data?.divisions)
          ? response.data.divisions.map((division) => ({
              ...division,
              is_archived: Number(division.is_archived) === 1,
            }))
          : [];

        if (!isMounted) return;

        setDivisions(divisionList);
        const firstActive = divisionList.find((d) => !Number(d.is_archived));
        if (firstActive) {
          setSelectedDivisionId(String(firstActive.id));
        }
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load divisions.'));
        }
      } finally {
        if (isMounted) setIsLoadingDivisions(false);
      }
    };

    loadDivisions();
    return () => { isMounted = false; };
  }, []);

  // Load employees when division/month/year changes
  useEffect(() => {
    if (!selectedDivisionId) return;

    let isMounted = true;

    const loadEmployees = async () => {
      setIsLoadingEmployees(true);
      setPageError('');
      setPayslipRow(null);
      setShowPayslip(false);
      setSelectedEmployeeId(null);

      try {
        const response = await api.get('/payroll.php', {
          params: {
            division_id: selectedDivisionId,
            month: selectedMonth,
            year: selectedYear,
          },
        });

        if (!isMounted) return;

        const rows = Array.isArray(response.data?.rows) ? response.data.rows : [];
        setEmployees(rows);
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load employees.'));
          setEmployees([]);
        }
      } finally {
        if (isMounted) setIsLoadingEmployees(false);
      }
    };

    loadEmployees();
    return () => { isMounted = false; };
  }, [selectedDivisionId, selectedMonth, selectedYear]);

  const handleGeneratePayslip = (employee) => {
    setIsGenerating(true);
    setShowPayslip(false);
    setSelectedEmployeeId(employee.meta?.employee_id || employee.employee_name);

    // Simulate a brief generation delay for the animation effect
    window.setTimeout(() => {
      setPayslipRow(employee);
      setIsGenerating(false);

      // Trigger the slide-in animation after a frame
      window.requestAnimationFrame(() => {
        setShowPayslip(true);

        // Scroll to payslip after animation starts
        window.setTimeout(() => {
          payslipRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      });
    }, 600);
  };

  const handlePrint = () => {
    if (!payslipRow) return;

    const monthName = getMonthName(selectedMonth);
    const lastDay = getLastDayOfMonth(selectedYear, selectedMonth);
    const employeeName = buildEmployeeDisplayName(payslipRow);
    const monthlySalary = Number(payslipRow?.compensation?.bscr) || 0;
    const pera = Number(payslipRow?.compensation?.pera) || 0;
    const totalComp = Number(payslipRow?.compensation?.total) || 0;
    const totalDeductions = Number(payslipRow?.deductions?.total) || 0;
    const netPay = Number(payslipRow?.net_pay) || 0;
    const halfPay = Math.round((netPay / 2) * 100) / 100;
    const secondHalf = Math.round((netPay - halfPay) * 100) / 100;

    const logoUrl = new URL('/MGB-logo.png', window.location.origin).href;

    let deductionRows = '';
    for (const [key, label] of DEDUCTION_LABELS) {
      const val = Number(payslipRow?.deductions?.[key]) || 0;
      deductionRows += `
        <div class="item">
          <span class="item-label">${label}</span>
          <span class="item-value">${formatAmount(val)}</span>
        </div>`;
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Payslip - ${employeeName}</title>
<style>
  @media print {
    @page { margin: 10mm; size: auto; }
    body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  }
  body {
    font-family: Arial, sans-serif;
    font-size: 11px;
    color: #333;
    margin: 0;
    padding: 10px;
    background-color: #f4f4f4;
  }
  .container {
    max-width: 320px;
    margin: auto;
    border: 1px solid #ccc;
    background-color: #f9f9f9;
    background-repeat: no-repeat;
    background-position: center center;
    background-size: 60%;
    padding: 15px;
    position: relative;
  }
  .header {
    text-align: center;
    border-bottom: 2px solid #ccc;
    padding-bottom: 8px;
    margin-bottom: 8px;
  }
  .header-logo {
    width: 50px;
    height: 50px;
    margin-bottom: 4px;
  }
  .payslip-title {
    font-weight: bold;
    font-size: 13px;
    margin: 2px 0;
  }
  .period {
    font-style: normal;
  }
  .section-title {
    font-weight: bold;
    margin-top: 10px;
    margin-bottom: 5px;
  }
  .item {
    display: flex;
    justify-content: space-between;
    line-height: 1.4;
  }
  .item-label {
    width: 60%;
  }
  .item-value {
    text-align: right;
    width: 35%;
  }
  .total-salary {
    border-top: 1px solid #333;
    padding-top: 2px;
    margin-top: 2px;
    font-weight: bold;
  }
  .deductions {
    margin-top: 10px;
  }
  .total-deductions {
    border-top: 1px solid #333;
    margin-top: 10px;
    padding-top: 5px;
    font-weight: bold;
  }
  .net-take-home {
    border-top: 1px solid #333;
    padding-top: 5px;
    margin-top: 10px;
    font-size: 13px;
  }
  .net-pay-amount {
    font-weight: bold;
    font-size: 14px;
    margin-top: -3px;
  }
  .period-amounts {
    margin-top: 5px;
    padding-left: 20px;
  }
  .certification {
    text-align: center;
    margin-top: 20px;
    text-transform: uppercase;
    font-size: 10px;
    letter-spacing: 0.5px;
  }
  .signature {
    text-align: center;
    margin-top: 15px;
  }
  .signature-name {
    font-weight: bold;
    text-transform: uppercase;
  }
  .signature-title {
    margin-top: 3px;
  }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <img src="${logoUrl}" alt="MGB Logo" class="header-logo" />
    <div>Mines and Geosciences Bureau, Regional Office No. X</div>
    <div class="payslip-title">PAYSLIP</div>
    <div class="period">For the period ${monthName} 1-${lastDay}, ${selectedYear}</div>
  </div>

  <div style="font-weight: bold;">${employeeName}</div>

  <div class="item" style="margin-top: 10px;">
    <span class="item-label">MONTHLY SALARY</span>
    <span class="item-value">${formatAmount(monthlySalary)}</span>
  </div>
  <div class="item">
    <span class="item-label">ACA/PERA</span>
    <span class="item-value">${formatAmount(pera)}</span>
  </div>
  <div class="item total-salary">
    <span class="item-label"></span>
    <span class="item-value">${formatAmount(totalComp)}</span>
  </div>

  <div class="deductions">
    <div class="section-title">DEDUCTIONS:</div>
    ${deductionRows}
  </div>

  <div class="item total-deductions">
    <span class="item-label">TOTAL DEDUCTIONS</span>
    <span class="item-value">${formatAmount(totalDeductions)}</span>
  </div>

  <div class="item net-take-home">
    <span class="item-label" style="font-weight: bold;">NET TAKE HOME PAY</span>
    <span class="item-value net-pay-amount">${formatAmount(netPay)}</span>
  </div>

  <div class="period-amounts">
    <div class="item">
      <span class="item-label">${monthName} 1-15</span>
      <span class="item-value">${formatAmount(halfPay)}</span>
    </div>
    <div class="item">
      <span class="item-label">${monthName} 16-${lastDay}</span>
      <span class="item-value">${formatAmount(secondHalf)}</span>
    </div>
  </div>

  <div class="certification">CERTIFIED TRUE AND CORRECT</div>

  <div class="signature">
    <div class="signature-name">DULCE A. GUALBERTO</div>
    <div class="signature-title">Administrative Officer IV/OIC, Finance Section</div>
  </div>
</div>
</body>
</html>`;

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to print the payslip.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
  };

  const monthName = getMonthName(selectedMonth);
  const lastDay = getLastDayOfMonth(selectedYear, selectedMonth);

  return (
    <section className="payroll-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Generate Payslips</h2>
        </div>
        <p className="dashboard-section-copy">
          Select an employee to generate and preview their individual payslip for a
          specific payroll period.
        </p>
      </div>

      {pageError ? (
        <p className="auth-error user-management-message">{pageError}</p>
      ) : null}

      {/* Filters */}
      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>Select payroll period &amp; division</h3>
          <p className="payroll-control-note">
            Choose the division and period, then pick an employee from the list to
            generate their payslip.
          </p>
        </div>

        <div className="payroll-filter-toolbar">
          <label className="payroll-filter-field" htmlFor="gen-payslip-division">
            <span>Division</span>
            <select
              disabled={isLoadingDivisions}
              id="gen-payslip-division"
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

          <label className="payroll-filter-field" htmlFor="gen-payslip-month">
            <span>Month</span>
            <select
              disabled={isLoadingEmployees}
              id="gen-payslip-month"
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

          <label className="payroll-filter-field" htmlFor="gen-payslip-year">
            <span>Year</span>
            <select
              disabled={isLoadingEmployees}
              id="gen-payslip-year"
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
        </div>
      </section>

      {/* Employee list */}
      <section className="payroll-control-card" style={{ marginTop: 0 }}>
        <div className="payroll-control-copy">
          <h3>Employee list</h3>
          <p className="payroll-control-note">
            {employees.length > 0
              ? `${employees.length} employee(s) found for the selected period. Click "Generate" to create a payslip.`
              : 'No employees found. Generate payroll first from the Generate Payroll page.'}
          </p>
        </div>

        {employees.length > 0 ? (
          <div className="gen-payslip-search-bar">
            <Search size={16} strokeWidth={2.2} />
            <input
              className="gen-payslip-search-input"
              id="gen-payslip-search"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search employee by name, ID, or designation..."
              type="text"
              value={searchTerm}
            />
          </div>
        ) : null}

        {isLoadingEmployees ? (
          <div className="payslip-empty-state">
            <strong>Loading employees...</strong>
            <p>Fetching payroll data for the selected period.</p>
          </div>
        ) : filteredEmployees.length === 0 && employees.length > 0 ? (
          <div className="payslip-empty-state">
            <strong>No matches found</strong>
            <p>Try adjusting your search term.</p>
          </div>
        ) : filteredEmployees.length > 0 ? (
          <div className="gen-payslip-employee-list">
            {filteredEmployees.map((employee) => {
              const empKey =
                employee.meta?.employee_id || employee.employee_name + employee.sequence;
              const isSelected = selectedEmployeeId === (employee.meta?.employee_id || employee.employee_name);
              return (
                <div
                  className={`gen-payslip-employee-card${isSelected ? ' is-active' : ''}`}
                  key={empKey}
                >
                  <div className="gen-payslip-employee-avatar">
                    <User size={20} strokeWidth={2} />
                  </div>
                  <div className="gen-payslip-employee-info">
                    <strong>{employee.employee_name}</strong>
                    <span>{employee.designation || 'No designation'}</span>
                    <small>
                      ID: {employee.meta?.employee_id || '—'} &middot; Net Pay:{' '}
                      {formatAmount(employee.net_pay)}
                    </small>
                  </div>
                  <button
                    className="gen-payslip-generate-btn"
                    disabled={isGenerating}
                    onClick={() => handleGeneratePayslip(employee)}
                    type="button"
                  >
                    <FileText size={15} strokeWidth={2.2} />
                    <span>{isGenerating && isSelected ? 'Generating...' : 'Generate'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Payslip Preview with Animation */}
      {payslipRow ? (
        <div
          className={`gen-payslip-preview-section${showPayslip ? ' is-visible' : ''}`}
          ref={payslipRef}
        >
          <div className="gen-payslip-preview-header">
            <div>
              <h3>Payslip Preview</h3>
              <p className="payroll-control-note">
                Payslip for <strong>{buildEmployeeDisplayName(payslipRow)}</strong> —{' '}
                {monthName} {selectedYear}
              </p>
            </div>
            <button
              className="attendance-action-button"
              onClick={handlePrint}
              type="button"
            >
              <Printer size={16} strokeWidth={2.2} />
              <span>Print Payslip</span>
            </button>
          </div>

          <div className="payslip-form-wrapper" style={{ margin: 0 }}>
            <div className="payslip-form-container">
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
                  For the period {monthName} 1-{lastDay}, {selectedYear}
                </div>
              </div>

              {/* Employee Name */}
              <div className="payslip-form-employee-name">
                {buildEmployeeDisplayName(payslipRow)}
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
        </div>
      ) : null}
    </section>
  );
}
