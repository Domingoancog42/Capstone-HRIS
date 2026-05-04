import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer, Search, UserRound, X } from 'lucide-react';
import { api } from '../../../services/api';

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
  ['gsis_mpl_lite', 'GSIS MPL LITE'],
  ['gfal', 'GSIS GFAL'],
  ['cpl', 'GSIS CPL'],
  ['housing_loan', 'PAG-IBIG HOUSING LOAN'],
  ['hdmf_mpl', 'PAG-IBIG MPL'],
  ['hdmf_calamity_loan', 'PAG-IBIG CALAMITY LOAN'],
  ['lbp_salary_loan', 'LBP Salary Loan'],
  ['cola_disallowance', 'COLA DISALLOWANCE'],
  ['praise_disallowance', 'PRAISE DISALLOWANCE'],
  ['enp_mowel', 'ENRP MOWEL'],
  ['ucpb_salary_loan', 'UCPB SALARY LOAN'],
  ['mgbea_10', 'MG BEA - 10'],
];

function formatAmount(value) {
  return (Number(value) || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getEmployeeName(employee) {
  return employee?.full_name || [employee?.first_name, employee?.last_name].filter(Boolean).join(' ') || 'Employee';
}

function getPeriodLabel(detail) {
  if (detail?.period?.label) {
    return detail.period.label;
  }

  const startDate = detail?.period?.start_date;
  const endDate = detail?.period?.end_date;

  return [startDate, endDate].filter(Boolean).join(' to ') || 'Latest payroll period';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFileName(row) {
  return `${String(row?.employee_name || 'employee')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'employee'}-payslip.html`;
}

function buildPayslipHtml(row, detail) {
  const netPay = Number(row?.net_pay) || 0;
  const halfPay = Math.round((netPay / 2) * 100) / 100;
  const secondHalf = Math.round((netPay - halfPay) * 100) / 100;
  const deductionRows = DEDUCTION_LABELS.map(([key, label]) => `
    <div class="payslip-form-row">
      <span class="payslip-form-label">${label}</span>
      <span class="payslip-form-value">${formatAmount(row?.deductions?.[key])}</span>
    </div>
  `).join('');

  return `
    <div class="payslip-form-container">
      <div class="payslip-form-header">
        <div class="payslip-form-org">Mines and Geosciences Bureau</div>
        <div class="payslip-form-title">PAYSLIP</div>
        <div class="payslip-form-period">${escapeHtml(getPeriodLabel(detail))}</div>
        <div class="payslip-form-employee-name">${escapeHtml(row?.employee_name || 'Employee')}</div>
      </div>

      <div class="payslip-form-row">
        <span class="payslip-form-label">Employee ID</span>
        <span class="payslip-form-value">${escapeHtml(row?.meta?.employee_id || 'No ID')}</span>
      </div>
      <div class="payslip-form-row">
        <span class="payslip-form-label">Division</span>
        <span class="payslip-form-value">${escapeHtml(row?.meta?.division || detail?.filters?.division_name || '')}</span>
      </div>
      <div class="payslip-form-row">
        <span class="payslip-form-label">Monthly Salary</span>
        <span class="payslip-form-value">${formatAmount(row?.compensation?.bscr || row?.compensation?.basic_salary)}</span>
      </div>
      <div class="payslip-form-row">
        <span class="payslip-form-label">ACA/PERA</span>
        <span class="payslip-form-value">${formatAmount(row?.compensation?.pera)}</span>
      </div>
      <div class="payslip-form-row payslip-form-total-salary">
        <span class="payslip-form-label">Total Compensation</span>
        <span class="payslip-form-value">${formatAmount(row?.compensation?.total)}</span>
      </div>

      <div class="payslip-form-deductions">
        <div class="payslip-form-section-title">Deductions</div>
        ${deductionRows}
        <div class="payslip-form-row payslip-form-total-deductions">
          <span class="payslip-form-label">Total Deductions</span>
          <span class="payslip-form-value">${formatAmount(row?.deductions?.total)}</span>
        </div>
      </div>

      <div class="payslip-form-row payslip-form-net-pay">
        <span class="payslip-form-net-label">Net Take Home Pay</span>
        <span class="payslip-form-net-amount">${formatAmount(netPay)}</span>
      </div>
      <div class="payslip-form-period-amounts">
        <div class="payslip-form-row">
          <span class="payslip-form-label">1st Half</span>
          <span class="payslip-form-value">${formatAmount(halfPay)}</span>
        </div>
        <div class="payslip-form-row">
          <span class="payslip-form-label">2nd Half</span>
          <span class="payslip-form-value">${formatAmount(secondHalf)}</span>
        </div>
      </div>

      <div class="payslip-form-certification">Certified true and correct</div>
      <div class="payslip-form-signature">
        <div class="payslip-form-signature-name">DULCE A. GUALBERTO</div>
        <div class="payslip-form-signature-title">Administrative Officer IV/OIC, Finance Section</div>
      </div>
    </div>
  `;
}

function downloadHtml(content, fileName) {
  const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = objectUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
}

function PayslipPreview({ detail, onClose, row }) {
  const html = buildPayslipHtml(row, detail);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      return;
    }

    printWindow.document.open();
    printWindow.document.write(`<!DOCTYPE html>
      <html>
        <head>
          <title>Payslip - ${escapeHtml(row?.employee_name || 'Employee')}</title>
          <style>
            body { background: #f4f6fb; display: flex; justify-content: center; margin: 24px; }
            ${Array.from(document.styleSheets)
              .map((styleSheet) => {
                try {
                  return Array.from(styleSheet.cssRules || [])
                    .filter((rule) => String(rule.cssText).includes('payslip-form'))
                    .map((rule) => rule.cssText)
                    .join('\\n');
                } catch {
                  return '';
                }
              })
              .join('\\n')}
          </style>
        </head>
        <body>${html}</body>
      </html>`);
    printWindow.document.close();
    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 300);
  };

  const handleDownload = () => {
    downloadHtml(`<!DOCTYPE html><html><body>${html}</body></html>`, buildFileName(row));
  };

  return (
    <div className="user-modal-backdrop gen-payslip-modal-backdrop">
      <div className="gen-payslip-modal">
        <div className="gen-payslip-modal-toolbar">
          <strong>Payslip Preview</strong>
          <div>
            <button className="attendance-action-button" onClick={handlePrint} type="button">
              <Printer size={16} strokeWidth={2.2} />
              Print
            </button>
            <button className="attendance-action-button" onClick={handleDownload} type="button">
              <Download size={16} strokeWidth={2.2} />
              Download
            </button>
            <button aria-label="Close payslip preview" className="user-modal-close" onClick={onClose} type="button">
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>
        <div className="payslip-form-wrapper gen-payslip-floating-preview">
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </div>
  );
}

export default function GeneratePayslipsPage() {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [activeEmployeeId, setActiveEmployeeId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadEmployees = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/employees.php');

        if (!isMounted) {
          return;
        }

        setEmployees(Array.isArray(response.data?.employees) ? response.data.employees : []);
      } catch (error) {
        if (isMounted) {
          setPageError(error.response?.data?.message || 'Unable to load employees right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadEmployees();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredEmployees = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return employees
      .filter((employee) => String(employee.status || 'Active').toLowerCase() !== 'archived')
      .filter((employee) => {
        if (!normalizedSearch) {
          return true;
        }

        return [
          employee.employee_id,
          getEmployeeName(employee),
          employee.division,
          employee.designation,
          employee.email,
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalizedSearch);
      });
  }, [employees, searchTerm]);

  const handleGenerate = async (employee) => {
    const employeeId = Number(employee.id);

    if (!employeeId) {
      return;
    }

    setActiveEmployeeId(employeeId);
    setIsGenerating(true);
    setPageError('');

    try {
      const historyResponse = await api.get('/payroll.php', {
        params: {
          employee_id: employeeId,
          history: true,
        },
      });
      const historyItems = Array.isArray(historyResponse.data?.history)
        ? historyResponse.data.history
        : [];
      const latestPayroll = historyItems[0] || null;

      if (!latestPayroll) {
        setSelectedDetail(null);
        setSelectedRow(null);
        setPageError(`${getEmployeeName(employee)} has no approved or released payroll record yet.`);
        return;
      }

      const detailResponse = await api.get('/payroll.php', {
        params: {
          employee_id: employeeId,
          history: true,
          payroll_id: latestPayroll.payroll_id,
        },
      });
      const rows = Array.isArray(detailResponse.data?.rows) ? detailResponse.data.rows : [];

      setSelectedDetail(detailResponse.data);
      setSelectedRow(rows[0] || null);
    } catch (error) {
      setSelectedDetail(null);
      setSelectedRow(null);
      setPageError(error.response?.data?.message || 'Unable to generate the payslip right now.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="gen-payslip-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Generate Payslips</h2>
        </div>
      </div>

      <div className="gen-payslip-search-bar">
        <Search size={16} strokeWidth={2.2} />
        <input
          className="gen-payslip-search-input"
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search employee, ID, division, or designation..."
          type="search"
          value={searchTerm}
        />
      </div>

      {pageError ? <p className="auth-error request-message">{pageError}</p> : null}

      <div className="gen-payslip-employee-list">
        {isLoading ? (
          <div className="payslip-empty-state">Loading employees.</div>
        ) : filteredEmployees.length > 0 ? (
          filteredEmployees.map((employee) => {
            const isActive = Number(employee.id) === Number(activeEmployeeId);

            return (
              <article
                className={`gen-payslip-employee-card${isActive ? ' is-active' : ''}`}
                key={employee.id}
              >
                <span className="gen-payslip-employee-avatar">
                  <UserRound size={20} strokeWidth={2.2} />
                </span>
                <div className="gen-payslip-employee-info">
                  <strong>{getEmployeeName(employee)}</strong>
                  <span>{employee.employee_id || 'No ID'} · {employee.designation || 'No designation'}</span>
                  <small>{employee.division || 'No division'}</small>
                </div>
                <button
                  className="gen-payslip-generate-btn"
                  disabled={isGenerating && isActive}
                  onClick={() => handleGenerate(employee)}
                  type="button"
                >
                  Generate Payslip
                </button>
              </article>
            );
          })
        ) : (
          <div className="payslip-empty-state">No employees matched your search.</div>
        )}
      </div>

      {selectedDetail && selectedRow ? (
        <PayslipPreview
          detail={selectedDetail}
          onClose={() => {
            setSelectedDetail(null);
            setSelectedRow(null);
          }}
          row={selectedRow}
        />
      ) : null}
    </section>
  );
}
