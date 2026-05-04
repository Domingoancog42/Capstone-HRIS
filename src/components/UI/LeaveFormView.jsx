import React from 'react';
import { FileText } from 'lucide-react';

const LEAVE_TYPE_CHECKBOXES = [
  'Vacation Leave',
  'Mandatory/Forced Leave',
  'Sick Leave',
  'Maternity Leave',
  'Paternity Leave',
  'Special Privilege Leave',
  'Solo Parent Leave',
  'Study Leave',
  '10-Day VAWC Leave',
  'Rehabilitation Privilege',
  'Special Leave Benefits for Women',
  'Special Emergency (Calamity) Leave',
  'Adoption Leave',
];

const DEDUCTIBLE_BALANCE_TYPES = [
  { leaveType: 'Vacation Leave', balanceType: 'Vacation Leave' },
  { leaveType: 'Mandatory/Forced Leave', balanceType: 'Mandatory/Forced Leave' },
  { leaveType: 'Sick Leave', balanceType: 'Sick Leave' },
  { leaveType: 'Special Privilege Leave', balanceType: 'Special Leave' },
  { leaveType: 'Others', balanceType: 'Others' },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeLeaveType(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\bleave\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isMatchingLeaveType(leftValue, rightValue) {
  const normalizedLeftValue = normalizeLeaveType(leftValue);
  const normalizedRightValue = normalizeLeaveType(rightValue);

  return normalizedLeftValue !== '' && normalizedLeftValue === normalizedRightValue;
}

function formatCreditValue(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '';
  }

  if (Math.abs(numericValue) < 0.000001) {
    return '0';
  }

  return Number.isInteger(numericValue)
    ? String(numericValue)
    : numericValue.toFixed(2).replace(/\.?0+$/, '');
}

function formatSalaryDisplay(basicSalary, salaryRate) {
  const normalizedRate = String(salaryRate || '').trim();
  const numericSalary = Number(basicSalary);
  const hasNumericSalary = Number.isFinite(numericSalary);

  if (!hasNumericSalary && !normalizedRate) {
    return '';
  }

  if (!hasNumericSalary) {
    return normalizedRate;
  }

  const formattedSalary = new Intl.NumberFormat('en-PH', {
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    style: 'currency',
  }).format(numericSalary);

  return normalizedRate ? `${formattedSalary} / ${normalizedRate}` : formattedSalary;
}

function formatDateForForm(dateString) {
  if (!dateString) return '';
  const d = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
}

function getLeaveBalance(balances, leaveType) {
  if (!Array.isArray(balances)) return null;
  return balances.find((balance) => isMatchingLeaveType(balance.leave_type || '', leaveType)) || null;
}

function resolveDeductibleBalanceType(leaveType) {
  const matchingType = DEDUCTIBLE_BALANCE_TYPES.find((type) =>
    isMatchingLeaveType(type.leaveType, leaveType),
  );

  return matchingType ? matchingType.balanceType : '';
}

function getCurrentRemainingCredits(balance) {
  if (!balance) {
    return null;
  }

  const explicitRemaining = Number(balance.remaining_credits);

  if (Number.isFinite(explicitRemaining)) {
    return explicitRemaining;
  }

  return Number(balance.total_credits || 0) - Number(balance.used_credits || 0);
}

function getDeductedDaysForRequest(request, isDeductibleBalanceType, requestedDays) {
  if (!isDeductibleBalanceType) {
    return 0;
  }

  const approvedDaysWithPayValue = request.approved_days_with_pay;

  if (
    approvedDaysWithPayValue !== '' &&
    approvedDaysWithPayValue !== null &&
    approvedDaysWithPayValue !== undefined
  ) {
    const approvedDaysWithPay = Number(approvedDaysWithPayValue);
    return Number.isFinite(approvedDaysWithPay) && approvedDaysWithPay > 0
      ? approvedDaysWithPay
      : 0;
  }

  if (String(request.approval_pay_type || '').trim() === 'Without Pay') {
    return 0;
  }

  return Number(requestedDays) || 0;
}

function buildSignatureBlock(name, signature, title) {
  const safeName = escapeHtml(name);
  const safeSignature = escapeHtml(signature);
  const safeTitle = escapeHtml(title);
  const signatureMarkup = safeSignature
    ? `<img alt="${safeName || 'Signature'} signature" class="signature-image" src="${safeSignature}">`
    : '<div class="signature-spacer"></div>';

  return `${signatureMarkup}
      <div class="value">${safeName}</div>
      <div class="sig-line">${safeTitle || '&nbsp;'}</div>`;
}

function buildFormHTML(request, balances, signatories = {}) {
  const mgbLogoUrl = new URL('/MGB-logo.png', window.location.origin).href;
  const bpLogoUrl = new URL('/bagopilipinas.png', window.location.origin).href;
  const firstName = request.first_name || '';
  const middleName = request.middle_name || '';
  const lastName = request.last_name || '';
  const employeeFullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
  const applicantName = signatories.employee?.name || employeeFullName;
  const applicantSignature = signatories.employee?.signature || '';
  const division = request.division || '';
  const designation = request.designation || '';
  const salaryDisplay = formatSalaryDisplay(request.basic_salary, request.salary_rate);
  const filingDate = formatDateForForm(request.created_at?.slice(0, 10) || '');
  const leaveType = request.leave_type || '';
  const isLeaveMonetization =
    isMatchingLeaveType(leaveType, 'Leave Monetization') ||
    normalizeLeaveType(leaveType).includes('monetization');
  const requestedDays = request.requested_days || 0;
  const startDate = formatDateForForm(request.start_date);
  const endDate = formatDateForForm(request.end_date);
  const approvedByName = request.approved_by_name || '';
  const status = Number(request.status);
  const approvedDaysWithPay = request.approved_days_with_pay ?? '';
  const approvedDaysWithoutPay = request.approved_days_without_pay ?? '';
  const decisionNote = request.decision_note || '';
  const hasApprovedDaysWithPay =
    approvedDaysWithPay !== '' && approvedDaysWithPay !== null && approvedDaysWithPay !== undefined;
  const hasApprovedDaysWithoutPay =
    approvedDaysWithoutPay !== '' &&
    approvedDaysWithoutPay !== null &&
    approvedDaysWithoutPay !== undefined;

  const isApproved = status === 2;
  const isAwaitingRegionalDirector = status === 5;
  const isRejected = status === 3;
  const requestBalanceType = isLeaveMonetization
    ? 'Vacation Leave'
    : resolveDeductibleBalanceType(leaveType);
  const isDeductibleBalanceType = requestBalanceType !== '';
  const deductedDaysForRequest = isLeaveMonetization
    ? Number(requestedDays) || 0
    : getDeductedDaysForRequest(
        request,
        isDeductibleBalanceType,
        requestedDays,
      );
  const displayedCreditTypes = isLeaveMonetization
    ? [{ label: 'Applied Leave Credits', leaveType: 'Vacation Leave' }]
    : [
        { label: 'Vacation Leave', leaveType: 'Vacation Leave' },
        { label: 'Sick Leave', leaveType: 'Sick Leave' },
      ];

  if (
    requestBalanceType &&
    !displayedCreditTypes.some((type) => isMatchingLeaveType(type.leaveType, requestBalanceType))
  ) {
    displayedCreditTypes.push({
      label: requestBalanceType,
      leaveType: requestBalanceType,
    });
  }

  const certificationCredits = displayedCreditTypes.map(({ label, leaveType: balanceType }) => {
    const balance = getLeaveBalance(balances, balanceType);
    const currentRemaining = getCurrentRemainingCredits(balance);
    const appliesToRequest = isLeaveMonetization
      ? label === 'Applied Leave Credits'
      : requestBalanceType
      ? isMatchingLeaveType(balanceType, requestBalanceType)
      : false;
    const lessThisApp = appliesToRequest ? deductedDaysForRequest : 0;
    const nextBalance = currentRemaining === null
      ? null
      : appliesToRequest && !isApproved
        ? currentRemaining - lessThisApp
        : currentRemaining;

    return {
      balanceDisplay: balance && nextBalance !== null ? formatCreditValue(nextBalance) : '',
      label,
      lessThisAppDisplay: appliesToRequest && lessThisApp > 0 ? formatCreditValue(lessThisApp) : '',
      totalEarnedDisplay: balance ? formatCreditValue(balance.total_credits) : '',
    };
  });
  const isVacationOrSpecialPrivilege =
    isMatchingLeaveType(leaveType, 'Vacation Leave') ||
    isMatchingLeaveType(leaveType, 'Special Privilege Leave');
  const approvedByRole = String(
    signatories.approver?.role || request.approved_by_role || '',
  ).trim().toLowerCase();
  const approvedByDisplayName = signatories.approver?.name || approvedByName;
  const approvedBySignature = signatories.approver?.signature || '';
  const hasHrHeadApproval =
    Number(request.hr_head_approved_by || 0) > 0 ||
    Boolean(signatories.hrHead?.name) ||
    Boolean(signatories.hrHead?.signature);
  const shouldUseFinalApproverForHrmo =
    isApproved && !hasHrHeadApproval && approvedByRole !== 'regional director';
  const hrHeadDisplayName = signatories.hrHead?.name || '';
  const hrHeadSignature = signatories.hrHead?.signature || '';

  const hrmoName = isApproved || isAwaitingRegionalDirector
    ? hasHrHeadApproval
      ? hrHeadDisplayName
      : shouldUseFinalApproverForHrmo
        ? approvedByDisplayName
        : ''
    : '';
  const hrmoSignature = isApproved || isAwaitingRegionalDirector
    ? hasHrHeadApproval
      ? hrHeadSignature
      : shouldUseFinalApproverForHrmo
        ? approvedBySignature
        : ''
    : '';
  const shouldShowFinalApprover = isApproved && !shouldUseFinalApproverForHrmo;
  const finalApproverName = shouldShowFinalApprover
    ? approvedByDisplayName || signatories.regionalDirector?.name || ''
    : '';
  const finalApproverSignature = shouldShowFinalApprover
    ? approvedBySignature || signatories.regionalDirector?.signature || ''
    : '';
  const finalApproverTitle = shouldShowFinalApprover
    ? signatories.approver?.role || request.approved_by_role || ''
    : '';

  const leaveTypeChecks = LEAVE_TYPE_CHECKBOXES.map((type) => {
    const checked = isMatchingLeaveType(leaveType, type);
    const icon = checked ? '☑' : '☐';
    return `<li><span class="cb ${checked ? 'checked' : ''}">${icon}</span> ${escapeHtml(type)}</li>`;
  }).join('\n');

  const othersValue = LEAVE_TYPE_CHECKBOXES.some((type) => isMatchingLeaveType(type, leaveType))
    ? ''
    : leaveType;
  const monetizationPurposeIcon = isLeaveMonetization ? 'â˜‘' : 'â˜';
  const certificationHeaderCells = certificationCredits
    .map(({ label }) => `<th>${escapeHtml(label)}</th>`)
    .join('');
  const certificationTotalEarnedCells = certificationCredits
    .map(({ totalEarnedDisplay }) => `<td>${escapeHtml(totalEarnedDisplay)}</td>`)
    .join('');
  const certificationLessThisAppCells = certificationCredits
    .map(({ lessThisAppDisplay }) => `<td>${escapeHtml(lessThisAppDisplay)}</td>`)
    .join('');
  const certificationBalanceCells = certificationCredits
    .map(({ balanceDisplay }) => `<td>${escapeHtml(balanceDisplay)}</td>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Application for Leave - ${escapeHtml(request.request_code || 'Leave Form')}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: Arial, sans-serif;
            background-color: #f0f0f0;
            font-size: 11px;
            margin: 20px;
            display: flex;
            justify-content: center;
        }
        @media print {
            body { background: white; margin: 0; }
            .no-print { display: none !important; }
            .form-container { border: 2px solid #000 !important; }
        }
        .print-toolbar {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            color: #fff;
            padding: 12px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            z-index: 1000;
            box-shadow: 0 2px 12px rgba(0,0,0,0.3);
        }
        .print-toolbar h3 { font-size: 14px; font-weight: 600; }
        .print-toolbar button {
            background: #4361ee;
            color: white;
            border: none;
            padding: 8px 20px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 13px;
            font-weight: 600;
            transition: background 0.2s;
        }
        .print-toolbar button:hover { background: #3a56d4; }

        .form-container {
            background-color: white;
            width: 850px;
            border: 2px solid #000;
            display: flex;
            flex-direction: column;
            margin-top: 60px;
        }
        .top-bar {
            background: #e5e5e5;
            padding: 10px;
            border-bottom: 1px solid #999;
        }
        .form-info { font-size: 10px; }
        .form-header {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 10px;
            border-bottom: 2px solid #000;
            text-align: center;
            gap: 15px;
        }
        .header-logo {
            width: 65px;
            height: 65px;
            object-fit: contain;
            flex-shrink: 0;
        }
        .header-text p { margin: 1px 0; font-size: 10px; }
        .header-text h3 { margin: 4px 0; font-size: 12px; font-weight: bold; }
        .form-title {
            margin-top: 10px;
            font-size: 18px;
            font-weight: bold;
            text-decoration: underline;
        }
        .row { display: flex; width: 100%; border-bottom: 1px solid #000; }
        .cell { padding: 5px; border-right: 1px solid #000; box-sizing: border-box; }
        .cell:last-child { border-right: none; }
        .w-25 { width: 25%; }
        .w-33 { width: 33.33%; }
        .w-50 { width: 50%; }
        .w-66 { width: 66.66%; }
        label { font-weight: bold; display: block; margin-bottom: 4px; font-size: 9px; text-transform: uppercase; }
        .value { font-weight: bold; text-transform: uppercase; font-size: 11px; min-height: 14px; }
        .name-grid { display: flex; text-align: center; }
        .name-grid div { flex: 1; }
        .name-grid span { font-size: 8px; font-style: italic; display: block; }
        .section-title {
            background-color: #f2f2f2;
            text-align: center;
            font-weight: bold;
            padding: 4px;
            border-bottom: 1px solid #000;
        }
        .checklist { list-style: none; padding: 0; margin: 5px 0; }
        .checklist li { margin-bottom: 4px; display: flex; align-items: center; gap: 4px; font-size: 11px; }
        .cb { font-size: 14px; line-height: 1; flex-shrink: 0; }
        .cb.checked { font-weight: bold; }
        .sub-label { font-style: italic; margin: 8px 0 4px 0; font-weight: bold; }
        .line { border-bottom: 1px solid black; flex-grow: 1; margin-left: 8px; height: 12px; min-width: 50px; }
        .credits-table { width: 100%; border-collapse: collapse; margin-top: 5px; }
        .credits-table th, .credits-table td { border: 1px solid #000; padding: 3px; text-align: center; font-size: 10px; }
        .signature-area { margin-top: 25px; text-align: center; }
        .signature-image { display: block; max-height: 60px; max-width: 160px; margin: 0 auto 4px; object-fit: contain; }
        .signature-spacer { height: 60px; }
        .sig-line { border-top: 1px solid black; width: 85%; margin: 5px auto 0; font-weight: bold; font-size: 10px; }
    </style>
</head>
<body>
    <div class="print-toolbar no-print">
        <h3>CS Form No. 6 - Application for Leave (${escapeHtml(request.request_code || '')})</h3>
        <button onclick="window.print()">Print Form</button>
    </div>

    <div class="form-container">
        <div class="top-bar">
            <div class="form-info">
                <strong>Civil Service Form No. 6</strong><br>
                <em>Revised 2020</em>
            </div>
        </div>

        <header class="form-header">
            <img class="header-logo" src="${mgbLogoUrl}" alt="MGB Logo">
            <div class="header-text">
                <p>Republic of the Philippines</p>
                <p>Department of Environment and Natural Resources</p>
                <h3>MINES AND GEOSCIENCES BUREAU REGIONAL OFFICE NO. X</h3>
                <p>DENR-X Compound, Puntod, Cagayan de Oro City</p>
                <div class="form-title">APPLICATION FOR LEAVE</div>
            </div>
            <img class="header-logo" src="${bpLogoUrl}" alt="Bagong Pilipinas Logo">
        </header>

        <div class="row">
            <div class="cell w-33">
                <label>1. OFFICE/DEPARTMENT</label>
                <div class="value">${escapeHtml(division)}</div>
            </div>
            <div class="cell w-66">
                <label>2. NAME</label>
                <div class="name-grid">
                    <div><span>(Last)</span><div class="value">${escapeHtml(lastName)}</div></div>
                    <div><span>(First)</span><div class="value">${escapeHtml(firstName)}</div></div>
                    <div><span>(Middle)</span><div class="value">${escapeHtml(middleName)}</div></div>
                </div>
            </div>
        </div>

        <div class="row">
            <div class="cell w-25">
                <label>3. DATE OF FILING</label>
                <div class="value">${escapeHtml(filingDate)}</div>
            </div>
            <div class="cell w-50">
                <label>4. POSITION</label>
                <div class="value">${escapeHtml(designation)}</div>
            </div>
            <div class="cell w-25">
                <label>5. SALARY</label>
                <div class="value">${escapeHtml(salaryDisplay)}</div>
            </div>
        </div>

        <div class="section-title">6. DETAILS OF APPLICATION</div>

        <div class="row">
            <div class="cell w-50">
                <label>6.A TYPE OF LEAVE TO BE AVAILED OF</label>
                <ul class="checklist">
                    ${leaveTypeChecks}
                </ul>
                <div style="display:flex; margin-top:5px;">
                    <span>Others:</span>
                    <span class="line" style="position:relative;">
                        ${othersValue ? `<span style="position:absolute;bottom:2px;left:8px;font-weight:bold;">${escapeHtml(othersValue)}</span>` : ''}
                    </span>
                </div>
            </div>

            <div class="cell w-50">
                <label>6.B DETAILS OF LEAVE</label>
                <p class="sub-label">In case of Vacation/Special Privilege Leave:</p>
                <ul class="checklist">
                    <li><span class="cb ${isVacationOrSpecialPrivilege ? 'checked' : ''}">${isVacationOrSpecialPrivilege ? '☑' : '☐'}</span> Within the Philippines <span class="line"></span></li>
                    <li><span class="cb">☐</span> Abroad (Specify) <span class="line"></span></li>
                </ul>

                <p class="sub-label">In case of Sick Leave:</p>
                <ul class="checklist">
                    <li><span class="cb">☐</span> In Hospital (Specify Illness) <span class="line"></span></li>
                    <li><span class="cb">☐</span> Out Patient (Specify Illness) <span class="line"></span></li>
                </ul>

                <p class="sub-label">In case of Special Leave Benefits for Women:</p>
                <div style="display:flex;"><span>(Specify Illness)</span> <span class="line"></span></div>

                <p class="sub-label">In case of Study Leave:</p>
                <ul class="checklist">
                    <li><span class="cb">☐</span> Completion of Master's Degree</li>
                    <li><span class="cb">☐</span> BAR/Board Examination Review</li>
                </ul>

                <p class="sub-label">Other purpose:</p>
                <ul class="checklist">
                    <li><span class="cb ${isLeaveMonetization ? 'checked' : ''}">${monetizationPurposeIcon}</span> Monetization of Leave Credits</li>
                    <li><span class="cb">☐</span> Terminal Leave</li>
                </ul>
            </div>
        </div>

        <div class="row">
            <div class="cell w-50">
                <label>6.C NUMBER OF WORKING DAYS APPLIED FOR</label>
                <div class="value" style="margin: 5px 0; border-bottom: 1px solid #000; padding-bottom: 4px;">${escapeHtml(formatCreditValue(requestedDays) || String(requestedDays))} day(s)</div>
                <label>INCLUSIVE DATES</label>
                <div class="value" style="margin: 5px 0; border-bottom: 1px solid #000; padding-bottom: 4px;">${escapeHtml(startDate)} - ${escapeHtml(endDate)}</div>
            </div>
            <div class="cell w-50">
                <label>6.D COMMUTATION</label>
                <ul class="checklist">
                    <li><span class="cb checked">☑</span> Not Requested</li>
                    <li><span class="cb">☐</span> Requested</li>
                </ul>
                <div class="signature-area">
                    ${buildSignatureBlock(applicantName, applicantSignature, '(Signature of Applicant)')}
                </div>
            </div>
        </div>

        <div class="section-title">7. DETAILS OF ACTION ON APPLICATION</div>
        <div class="row">
            <div class="cell w-50">
                <label>7.A CERTIFICATION OF LEAVE CREDITS</label>
                <p style="text-align:center;">As of <u>${escapeHtml(filingDate || '_________')}</u></p>
                <table class="credits-table">
                    <tr><th></th>${certificationHeaderCells}</tr>
                    <tr><td>Total Earned</td>${certificationTotalEarnedCells}</tr>
                    <tr><td>Less this App</td>${certificationLessThisAppCells}</tr>
                    <tr><td>Balance</td>${certificationBalanceCells}</tr>
                </table>
                <div class="signature-area">
                    ${buildSignatureBlock(hrmoName, hrmoSignature, 'Administrative Officer V (HRMO)')}
                </div>
            </div>
            <div class="cell w-50">
                <label>7.B RECOMMENDATION</label>
                <ul class="checklist">
                    <li><span class="cb ${isApproved ? 'checked' : ''}">${isApproved ? '☑' : '☐'}</span> For approval</li>
                    <li><span class="cb ${isRejected ? 'checked' : ''}">${isRejected ? '☑' : '☐'}</span> For disapproval due to:</li>
                </ul>
                <div style="border-bottom: 1px solid #000; min-height: 40px; margin-top: 10px; padding: 4px; font-size: 10px;">
                    ${isRejected && decisionNote ? escapeHtml(decisionNote) : ''}
                </div>
            </div>
        </div>

        <div class="row" style="border-bottom:none;">
            <div class="cell w-50">
                <label>7.C APPROVED FOR:</label>
                <p>${isApproved && hasApprovedDaysWithPay ? escapeHtml(formatCreditValue(approvedDaysWithPay)) : '___'} days with pay</p>
                <p>${isApproved && hasApprovedDaysWithoutPay ? escapeHtml(formatCreditValue(approvedDaysWithoutPay)) : '___'} days without pay</p>
                <p>___ others (Specify)</p>
            </div>
            <div class="cell w-50">
                <label>7.D DISAPPROVED DUE TO:</label>
                <div style="border-bottom: 1px solid #000; min-height: 20px; padding: 4px; font-size: 10px;">
                    ${isRejected && decisionNote ? escapeHtml(decisionNote) : ''}
                </div>
                <div class="signature-area">
                    ${buildSignatureBlock(
                      finalApproverName,
                      finalApproverSignature,
                      finalApproverName || finalApproverSignature ? finalApproverTitle : '',
                    )}
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
}

export function openLeaveFormWindow(request, balances, signatories = {}) {
  const htmlContent = buildFormHTML(request, balances, signatories);
  const formWindow = window.open('', '_blank', 'width=920,height=800,scrollbars=yes,resizable=yes');
  if (formWindow) {
    formWindow.document.write(htmlContent);
    formWindow.document.close();
  }
}

export default function LeaveFormButton({ onClick, disabled, size = 'small' }) {
  if (size === 'modal') {
    return (
      <button
        className="request-review-button"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <FileText size={15} strokeWidth={2.2} />
        <span>View Leave Form</span>
      </button>
    );
  }

  return (
    <button
      className="request-review-button"
      disabled={disabled}
      onClick={onClick}
      title="View CS Form No. 6"
      type="button"
    >
      <FileText size={15} strokeWidth={2.2} />
      <span>Form</span>
    </button>
  );
}
