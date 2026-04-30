import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  Download,
  Eye,
  FileText,
  Printer,
  RefreshCw,
  UserRound,
  Wallet,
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

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDisplayDate(value) {
  if (!value) {
    return 'Not available';
  }

  const parsedValue = new Date(value);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedValue);
}

function getMonthName(month) {
  return MONTH_OPTIONS.find((option) => option.value === String(month))?.label || '';
}

function getLastDayOfMonth(year, month) {
  if (!year || !month) {
    return 30;
  }

  return new Date(Number(year), Number(month), 0).getDate();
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

function downloadBlobFile({ blob, fileName }) {
  const objectUrl = window.URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');

  downloadLink.href = objectUrl;
  downloadLink.download = fileName;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.URL.revokeObjectURL(objectUrl);
}

function getPayslipPeriod(detail) {
  return detail?.period ?? null;
}

function getPayslipPeriodLabel(detail) {
  return getPayslipPeriod(detail)?.label || 'Payroll Period';
}

function getPayslipPeriodMonth(detail) {
  return getPayslipPeriod(detail)?.month || '';
}

function getPayslipPeriodYear(detail) {
  return getPayslipPeriod(detail)?.year || '';
}

function getPayslipRow(detail) {
  return Array.isArray(detail?.rows) ? detail.rows[0] ?? null : null;
}

function buildPayslipSheetMarkup({
  payslipRow,
  periodMonth,
  periodYear,
  user,
}) {
  const monthName = getMonthName(periodMonth);
  const lastDay = getLastDayOfMonth(periodYear, periodMonth);
  const employeeName = buildEmployeeDisplayName(payslipRow, user);
  const monthlySalary = Number(payslipRow?.compensation?.bscr) || 0;
  const pera = Number(payslipRow?.compensation?.pera) || 0;
  const totalComp = Number(payslipRow?.compensation?.total) || 0;
  const totalDeductions = Number(payslipRow?.deductions?.total) || 0;
  const netPay = Number(payslipRow?.net_pay) || 0;
  const halfPay = Math.round((netPay / 2) * 100) / 100;
  const secondHalf = Math.round((netPay - halfPay) * 100) / 100;
  const logoPath = `${process.env.PUBLIC_URL}/MGB-logo.png`;

  const deductionRows = DEDUCTION_LABELS.map(([key, label]) => {
    const value = Number(payslipRow?.deductions?.[key]) || 0;

    return `
      <div class="payslip-form-row">
        <span class="payslip-form-label">${escapeHtml(label)}</span>
        <span class="payslip-form-value">${escapeHtml(formatAmount(value))}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="payslip-form-wrapper" style="margin: 0; padding: 24px; background: #ffffff;">
      <div class="payslip-form-container">
        <div class="payslip-form-header">
          <img
            src="${escapeHtml(logoPath)}"
            alt="MGB Logo"
            class="payslip-form-logo"
          />
          <div class="payslip-form-org">Mines and Geosciences Bureau, Regional Office No. X</div>
          <div class="payslip-form-title">PAYSLIP</div>
          <div class="payslip-form-period">
            For the period ${escapeHtml(monthName)} 1-${escapeHtml(lastDay)}, ${escapeHtml(periodYear)}
          </div>
        </div>

        <div class="payslip-form-employee-name">${escapeHtml(employeeName)}</div>

        <div class="payslip-form-row" style="margin-top: 10px;">
          <span class="payslip-form-label">MONTHLY SALARY</span>
          <span class="payslip-form-value">${escapeHtml(formatAmount(monthlySalary))}</span>
        </div>
        <div class="payslip-form-row">
          <span class="payslip-form-label">ACA/PERA</span>
          <span class="payslip-form-value">${escapeHtml(formatAmount(pera))}</span>
        </div>
        <div class="payslip-form-row payslip-form-total-salary">
          <span class="payslip-form-label"></span>
          <span class="payslip-form-value">${escapeHtml(formatAmount(totalComp))}</span>
        </div>

        <div class="payslip-form-deductions">
          <div class="payslip-form-section-title">DEDUCTIONS:</div>
          ${deductionRows}
        </div>

        <div class="payslip-form-row payslip-form-total-deductions">
          <span class="payslip-form-label">TOTAL DEDUCTIONS</span>
          <span class="payslip-form-value">${escapeHtml(formatAmount(totalDeductions))}</span>
        </div>

        <div class="payslip-form-row payslip-form-net-pay">
          <span class="payslip-form-label payslip-form-net-label">NET TAKE HOME PAY</span>
          <span class="payslip-form-value payslip-form-net-amount">${escapeHtml(formatAmount(netPay))}</span>
        </div>

        <div class="payslip-form-period-amounts">
          <div class="payslip-form-row">
            <span class="payslip-form-label">${escapeHtml(`${monthName} 1-15`)}</span>
            <span class="payslip-form-value">${escapeHtml(formatAmount(halfPay))}</span>
          </div>
          <div class="payslip-form-row">
            <span class="payslip-form-label">${escapeHtml(`${monthName} 16-${lastDay}`)}</span>
            <span class="payslip-form-value">${escapeHtml(formatAmount(secondHalf))}</span>
          </div>
        </div>

        <div class="payslip-form-certification">CERTIFIED TRUE AND CORRECT</div>

        <div class="payslip-form-signature">
          <div class="payslip-form-signature-name">DULCE A. GUALBERTO</div>
          <div class="payslip-form-signature-title">Administrative Officer IV/OIC, Finance Section</div>
        </div>
      </div>
    </div>
  `;
}

function waitForElementImages(element) {
  const images = Array.from(element.querySelectorAll('img'));

  return Promise.all(
    images.map(
      (image) =>
        new Promise((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }

          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        }),
    ),
  );
}

async function createPayslipCanvas(detail, user) {
  const payslipRow = getPayslipRow(detail);

  if (!payslipRow) {
    throw new Error('Payslip detail could not be loaded.');
  }

  const { default: html2canvas } = await import('html2canvas');

  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'fixed';
  tempContainer.style.left = '-10000px';
  tempContainer.style.top = '0';
  tempContainer.style.width = '520px';
  tempContainer.style.padding = '0';
  tempContainer.style.margin = '0';
  tempContainer.style.zIndex = '-1';
  tempContainer.style.pointerEvents = 'none';
  tempContainer.style.background = '#ffffff';
  tempContainer.innerHTML = buildPayslipSheetMarkup({
    payslipRow,
    periodMonth: getPayslipPeriodMonth(detail),
    periodYear: getPayslipPeriodYear(detail),
    user,
  });

  document.body.append(tempContainer);

  try {
    await waitForElementImages(tempContainer);

    const targetNode =
      tempContainer.querySelector('.payslip-form-wrapper') || tempContainer;

    return await html2canvas(targetNode, {
      backgroundColor: '#ffffff',
      logging: false,
      scale: 2,
      useCORS: true,
    });
  } finally {
    tempContainer.remove();
  }
}

async function exportPayslipAsPdf(detail, user) {
  const payslipRow = getPayslipRow(detail);

  if (!payslipRow) {
    throw new Error('Payslip detail could not be loaded.');
  }

  const { jsPDF } = await import('jspdf');
  const canvas = await createPayslipCanvas(detail, user);
  const imageData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    format: 'a4',
    orientation: 'portrait',
    unit: 'mm',
  });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;
  let imageWidth = maxWidth;
  let imageHeight = (canvas.height * imageWidth) / canvas.width;

  if (imageHeight > maxHeight) {
    imageHeight = maxHeight;
    imageWidth = (canvas.width * imageHeight) / canvas.height;
  }

  const offsetX = (pageWidth - imageWidth) / 2;
  pdf.addImage(imageData, 'PNG', offsetX, margin, imageWidth, imageHeight, undefined, 'FAST');

  const employeeName = buildEmployeeDisplayName(payslipRow, user);
  pdf.save(buildFileName(`${employeeName} ${getPayslipPeriodLabel(detail)} payslip`, 'pdf'));
}

async function exportPayslipAsPng(detail, user) {
  const payslipRow = getPayslipRow(detail);

  if (!payslipRow) {
    throw new Error('Payslip detail could not be loaded.');
  }

  const canvas = await createPayslipCanvas(detail, user);
  const employeeName = buildEmployeeDisplayName(payslipRow, user);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (!nextBlob) {
        reject(new Error('Unable to create the payslip PNG file.'));
        return;
      }

      resolve(nextBlob);
    }, 'image/png');
  });

  downloadBlobFile({
    blob,
    fileName: buildFileName(`${employeeName} ${getPayslipPeriodLabel(detail)} payslip`, 'png'),
  });
}

function DetailMetaCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        <Icon className="h-4 w-4" strokeWidth={2.2} />
        <span>{label}</span>
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function EmployeePayslipModalPage({ user }) {
  const [historyItems, setHistoryItems] = useState([]);
  const [detailCache, setDetailCache] = useState({});
  const [selectedPayrollId, setSelectedPayrollId] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [pageError, setPageError] = useState('');
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [activeActionKey, setActiveActionKey] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      if (!user?.id) {
        if (isMounted) {
          setHistoryItems([]);
          setIsLoadingHistory(false);
          setPageError('Unable to identify your employee account. Please log in again.');
        }
        return;
      }

      setIsLoadingHistory(true);
      setPageError('');

      try {
        const response = await api.get('/payroll.php', {
          params: {
            history: true,
            self: true,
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
        setPageError(getRequestErrorMessage(error, 'Unable to load your payslips right now.'));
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
  }, [refreshNonce, user?.id]);

  const isModalOpen = selectedPayrollId !== '';
  const selectedPayslipDetail = selectedPayrollId ? detailCache[selectedPayrollId] ?? null : null;
  const selectedHistoryItem = useMemo(
    () =>
      historyItems.find((item) => String(item.payroll_id) === String(selectedPayrollId)) || null,
    [historyItems, selectedPayrollId],
  );
  const selectedPayslipRow = getPayslipRow(selectedPayslipDetail);
  const selectedPeriodLabel = selectedPayslipDetail
    ? getPayslipPeriodLabel(selectedPayslipDetail)
    : selectedHistoryItem?.period?.label || 'Payroll Period';
  const selectedPeriodMonth = selectedPayslipDetail
    ? getPayslipPeriodMonth(selectedPayslipDetail)
    : selectedHistoryItem?.period?.month || '';
  const selectedPeriodYear = selectedPayslipDetail
    ? getPayslipPeriodYear(selectedPayslipDetail)
    : selectedHistoryItem?.period?.year || '';
  const selectedMonthName = getMonthName(selectedPeriodMonth);
  const selectedLastDay = getLastDayOfMonth(selectedPeriodYear, selectedPeriodMonth);
  const isSelectedDownloadInProgress = activeActionKey === `${selectedPayrollId}:download`;
  const isSelectedPdfInProgress = activeActionKey === `${selectedPayrollId}:pdf`;

  useEffect(() => {
    if (!isModalOpen || typeof document === 'undefined') {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isModalOpen]);

  useEffect(() => {
    if (!isModalOpen || typeof window === 'undefined') {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedPayrollId('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const fetchPayslipDetail = async (payrollId) => {
    const cacheKey = String(payrollId);

    if (detailCache[cacheKey]) {
      return detailCache[cacheKey];
    }

    const response = await api.get('/payroll.php', {
      params: {
        history: true,
        payroll_id: payrollId,
        self: true,
      },
    });
    const nextDetail = response.data ?? null;

    setDetailCache((currentCache) => ({
      ...currentCache,
      [cacheKey]: nextDetail,
    }));

    return nextDetail;
  };

  const handleOpenPayslipForm = async (payrollId) => {
    const nextPayrollId = String(payrollId);

    setSelectedPayrollId(nextPayrollId);
    setPageError('');

    if (detailCache[nextPayrollId]) {
      return;
    }

    setIsLoadingDetail(true);

    try {
      await fetchPayslipDetail(payrollId);
    } catch (error) {
      setSelectedPayrollId('');
      setPageError(getRequestErrorMessage(error, 'Unable to load the selected payslip.'));
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleCardAction = async (payrollId, action) => {
    const actionKey = `${payrollId}:${action}`;
    setActiveActionKey(actionKey);
    setPageError('');

    try {
      const detail = await fetchPayslipDetail(payrollId);

      if (!detail) {
        throw new Error('Payslip detail could not be loaded.');
      }

      if (action === 'download') {
        await exportPayslipAsPng(detail, user);
      }

      if (action === 'pdf') {
        await exportPayslipAsPdf(detail, user);
      }
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to complete the payslip action right now.'));
    } finally {
      setActiveActionKey('');
    }
  };

  return (
    <>
      <section className="space-y-6 pb-8">
        <header className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#DC2626]">
                Employee Self-Service
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                My Payslips
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Browse your saved payroll records as individual cards, open a full payslip
                form in a modal, and export each one as a downloadable file or PDF.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="rounded-[24px] border border-rose-100 bg-rose-50 px-5 py-4 text-left shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-500">
                  Saved Payslips
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {historyItems.length}
                </p>
              </div>

              <button
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLoadingHistory}
                onClick={() => setRefreshNonce((currentValue) => currentValue + 1)}
                type="button"
              >
                <RefreshCw
                  className={isLoadingHistory ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                  strokeWidth={2.2}
                />
                <span>{isLoadingHistory ? 'Refreshing...' : 'Refresh Payslips'}</span>
              </button>
            </div>
          </div>
        </header>

        {pageError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {pageError}
          </div>
        ) : null}

        {isLoadingHistory ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                className="animate-pulse rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                key={`employee-payslip-skeleton-${index + 1}`}
              >
                <div className="h-4 w-24 rounded-full bg-slate-200" />
                <div className="mt-4 h-8 w-40 rounded bg-slate-200" />
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }, (__unused, detailIndex) => (
                    <div
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4"
                      key={`employee-payslip-card-detail-${detailIndex + 1}`}
                    >
                      <div className="h-3 w-20 rounded bg-slate-200" />
                      <div className="mt-3 h-5 w-full rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {Array.from({ length: 3 }, (__unused, buttonIndex) => (
                    <div
                      className="h-11 rounded-2xl bg-slate-200"
                      key={`employee-payslip-card-button-${buttonIndex + 1}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : historyItems.length === 0 ? (
          <section className="rounded-[32px] border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Wallet className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-slate-900">
              No saved payslips found yet.
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your payroll cards will appear here after a payroll run has been saved for
              your employee record.
            </p>
          </section>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {historyItems.map((item) => {
              const periodLabel = item.period?.label || 'Payroll Period';
              const isDownloading = activeActionKey === `${item.payroll_id}:download`;
              const isGeneratingPdf = activeActionKey === `${item.payroll_id}:pdf`;

              return (
                <article
                  className="flex h-full flex-col rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  key={item.payroll_id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#DC2626]">
                        Payslip Record
                      </p>
                      <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                        {periodLabel}
                      </h3>
                      <p className="mt-2 text-sm text-slate-500">
                        Saved payroll record linked to your employee account.
                      </p>
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-[#DC2626]">
                      <Wallet className="h-5 w-5" strokeWidth={2.2} />
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <DetailMetaCard
                      icon={CalendarDays}
                      label="Payslip Date"
                      value={formatDisplayDate(item.generated_at)}
                    />
                    <DetailMetaCard
                      icon={UserRound}
                      label="Full Name"
                      value={item.full_name || buildEmployeeDisplayName(null, user)}
                    />
                    <DetailMetaCard
                      icon={Building2}
                      label="Division"
                      value={item.division_name || 'Not assigned'}
                    />
                    <DetailMetaCard
                      icon={FileText}
                      label="Employee ID"
                      value={item.employee_id || 'Not assigned'}
                    />
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <button
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
                      onClick={() => handleOpenPayslipForm(item.payroll_id)}
                      type="button"
                    >
                      <Eye className="h-4 w-4" strokeWidth={2.2} />
                      <span>View Payslip Form</span>
                    </button>

                    <button
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isDownloading}
                      onClick={() => handleCardAction(item.payroll_id, 'download')}
                      type="button"
                    >
                      {isDownloading ? (
                        <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                      ) : (
                        <Download className="h-4 w-4" strokeWidth={2.2} />
                      )}
                      <span>Download</span>
                    </button>

                    <button
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isGeneratingPdf}
                      onClick={() => handleCardAction(item.payroll_id, 'pdf')}
                      type="button"
                    >
                      {isGeneratingPdf ? (
                        <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                      ) : (
                        <Printer className="h-4 w-4" strokeWidth={2.2} />
                      )}
                      <span>PDF</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={() => setSelectedPayrollId('')} />

          <div
            aria-labelledby="employee-payslip-modal-title"
            aria-modal="true"
            className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[32px] border border-slate-200 bg-slate-100 shadow-[0_32px_100px_rgba(15,23,42,0.32)]"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#DC2626]">
                  Employee Payslip
                </p>
                <h3
                  className="mt-2 text-2xl font-semibold tracking-tight text-slate-900"
                  id="employee-payslip-modal-title"
                >
                  {selectedPeriodLabel}
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Opened from your private payslip card list.
                </p>
              </div>

              <button
                aria-label="Close payslip modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
                onClick={() => setSelectedPayrollId('')}
                type="button"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5 sm:px-6">
              {isLoadingDetail || !selectedPayslipDetail || !selectedPayslipRow ? (
                <div className="rounded-[28px] border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[#DC2626]" strokeWidth={2.2} />
                  <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Loading Payslip Form
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <DetailMetaCard
                      icon={CalendarDays}
                      label="Payslip Date"
                      value={formatDisplayDate(selectedHistoryItem?.generated_at || selectedPayslipDetail.generated_at)}
                    />
                    <DetailMetaCard
                      icon={UserRound}
                      label="Full Name"
                      value={buildEmployeeDisplayName(selectedPayslipRow, user)}
                    />
                    <DetailMetaCard
                      icon={Building2}
                      label="Division"
                      value={selectedPayslipRow?.meta?.division || selectedPayslipDetail.filters?.division_name || 'Not assigned'}
                    />
                    <DetailMetaCard
                      icon={FileText}
                      label="Employee ID"
                      value={selectedPayslipRow?.meta?.employee_id || 'Not assigned'}
                    />
                  </section>

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
                    <button
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isSelectedDownloadInProgress}
                      onClick={() => handleCardAction(selectedPayrollId, 'download')}
                      type="button"
                    >
                      {isSelectedDownloadInProgress ? (
                        <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                      ) : (
                        <Download className="h-4 w-4" strokeWidth={2.2} />
                      )}
                      <span>Download</span>
                    </button>

                    <button
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#F0A1A1]"
                      disabled={isSelectedPdfInProgress}
                      onClick={() => handleCardAction(selectedPayrollId, 'pdf')}
                      type="button"
                    >
                      {isSelectedPdfInProgress ? (
                        <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                      ) : (
                        <Printer className="h-4 w-4" strokeWidth={2.2} />
                      )}
                      <span>PDF</span>
                    </button>
                  </div>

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
                          For the period {selectedMonthName} 1-{selectedLastDay}, {selectedPeriodYear}
                        </div>
                      </div>

                      <div className="payslip-form-employee-name">
                        {buildEmployeeDisplayName(selectedPayslipRow, user)}
                      </div>

                      <div className="payslip-form-row" style={{ marginTop: '10px' }}>
                        <span className="payslip-form-label">MONTHLY SALARY</span>
                        <span className="payslip-form-value">
                          {formatAmount(selectedPayslipRow?.compensation?.bscr)}
                        </span>
                      </div>
                      <div className="payslip-form-row">
                        <span className="payslip-form-label">ACA/PERA</span>
                        <span className="payslip-form-value">
                          {formatAmount(selectedPayslipRow?.compensation?.pera)}
                        </span>
                      </div>
                      <div className="payslip-form-row payslip-form-total-salary">
                        <span className="payslip-form-label" />
                        <span className="payslip-form-value">
                          {formatAmount(selectedPayslipRow?.compensation?.total)}
                        </span>
                      </div>

                      <div className="payslip-form-deductions">
                        <div className="payslip-form-section-title">DEDUCTIONS:</div>
                        {DEDUCTION_LABELS.map(([key, label]) => {
                          const value = Number(selectedPayslipRow?.deductions?.[key]) || 0;

                          return (
                            <div className="payslip-form-row" key={key}>
                              <span className="payslip-form-label">{label}</span>
                              <span className="payslip-form-value">{formatAmount(value)}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="payslip-form-row payslip-form-total-deductions">
                        <span className="payslip-form-label">TOTAL DEDUCTIONS</span>
                        <span className="payslip-form-value">
                          {formatAmount(selectedPayslipRow?.deductions?.total)}
                        </span>
                      </div>

                      <div className="payslip-form-row payslip-form-net-pay">
                        <span className="payslip-form-label payslip-form-net-label">
                          NET TAKE HOME PAY
                        </span>
                        <span className="payslip-form-value payslip-form-net-amount">
                          {formatAmount(selectedPayslipRow?.net_pay)}
                        </span>
                      </div>

                      <div className="payslip-form-period-amounts">
                        <div className="payslip-form-row">
                          <span className="payslip-form-label">{selectedMonthName} 1-15</span>
                          <span className="payslip-form-value">
                            {formatAmount(
                              Math.round(((Number(selectedPayslipRow?.net_pay) || 0) / 2) * 100) / 100,
                            )}
                          </span>
                        </div>
                        <div className="payslip-form-row">
                          <span className="payslip-form-label">
                            {selectedMonthName} 16-{selectedLastDay}
                          </span>
                          <span className="payslip-form-value">
                            {formatAmount(
                              Math.round(
                                ((Number(selectedPayslipRow?.net_pay) || 0) -
                                  Math.round(((Number(selectedPayslipRow?.net_pay) || 0) / 2) * 100) / 100) *
                                  100,
                              ) / 100,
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
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default EmployeePayslipModalPage;
