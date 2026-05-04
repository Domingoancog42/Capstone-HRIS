import React from 'react';
import { FileText } from 'lucide-react';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateForForm(dateString) {
  if (!dateString) {
    return '';
  }

  const parsedDate = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return dateString;
  }

  return parsedDate.toLocaleDateString('en-PH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatHourValue(value) {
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

function formatDateRangeForForm(startDate, endDate) {
  const formattedStartDate = formatDateForForm(startDate);
  const formattedEndDate = formatDateForForm(endDate);

  if (!formattedStartDate && !formattedEndDate) {
    return '';
  }

  if (!formattedEndDate || formattedStartDate === formattedEndDate) {
    return formattedStartDate || formattedEndDate;
  }

  return `${formattedStartDate} to ${formattedEndDate}`;
}

function splitNameParts(employee = {}, fallbackFullName = '') {
  const recordFirstName = String(employee.firstName || '').trim();
  const recordMiddleName = String(employee.middleName || '').trim();
  const recordLastName = String(employee.lastName || '').trim();

  if (recordFirstName || recordMiddleName || recordLastName) {
    return {
      firstName: recordFirstName,
      lastName: recordLastName,
      middleInitial: recordMiddleName ? recordMiddleName.charAt(0).toUpperCase() : '',
    };
  }

  const fallbackTokens = String(fallbackFullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (fallbackTokens.length === 0) {
    return {
      firstName: '',
      lastName: '',
      middleInitial: '',
    };
  }

  if (fallbackTokens.length === 1) {
    return {
      firstName: fallbackTokens[0],
      lastName: '',
      middleInitial: '',
    };
  }

  return {
    firstName: fallbackTokens[0],
    lastName: fallbackTokens[fallbackTokens.length - 1],
    middleInitial:
      fallbackTokens.length > 2 ? fallbackTokens.slice(1, -1).join(' ').charAt(0).toUpperCase() : '',
  };
}

function buildHeaderLogo(url, alt, className = '') {
  if (!url) {
    return `<div class="${className} logo-placeholder"></div>`;
  }

  return `<div class="${className}"><img alt="${escapeHtml(alt)}" class="logo-img" src="${escapeHtml(url)}"></div>`;
}

function buildLineSignature(name, signature, label) {
  const safeName = escapeHtml(name || '');
  const safeSignature = escapeHtml(signature || '');
  const safeLabel = escapeHtml(label || '');
  const signatureMarkup = safeSignature
    ? `<img alt="${safeName || 'Signature'} signature" class="signature-image" src="${safeSignature}">`
    : '<div class="signature-spacer"></div>';

  return `${signatureMarkup}
    <div class="line-signature-name">${safeName || '&nbsp;'}</div>
    <div class="sig-label">${safeLabel}</div>`;
}

function buildFooterSignature(name, signature, title, subtitle = '') {
  const safeName = escapeHtml(name || '');
  const safeTitle = escapeHtml(title || '');
  const safeSubtitle = escapeHtml(subtitle || '');
  const safeSignature = escapeHtml(signature || '');
  const signatureMarkup = safeSignature
    ? `<img alt="${safeName || 'Signature'} signature" class="footer-signature-image" src="${safeSignature}">`
    : '<div class="footer-signature-spacer"></div>';

  return `${signatureMarkup}
    <div class="sig-name">${safeName || '&nbsp;'}</div>
    <div class="sig-role">${safeTitle || '&nbsp;'}</div>
    ${safeSubtitle ? `<div class="sig-role"><strong>${safeSubtitle}</strong></div>` : ''}`;
}

function buildCheckbox(isChecked) {
  return `<span class="checkbox-box${isChecked ? ' checked' : ''}">${isChecked ? '&#10003;' : ''}</span>`;
}

function buildFormHTML(request, signatories = {}) {
  const employeeRecord = signatories.employee || {};
  const employeeFullName = employeeRecord.fullName || request?.employee_name || '';
  const { firstName, lastName, middleInitial } = splitNameParts(employeeRecord, employeeFullName);
  const hoursApplied = formatHourValue(request?.hours_applied || '');
  const inclusiveDays = Number(request?.inclusive_days || 0);
  const filingDate = formatDateForForm(String(request?.created_at || '').slice(0, 10));
  const approvalDate = formatDateForForm(String(request?.approved_at || '').slice(0, 10));
  const dateRange = formatDateRangeForForm(request?.start_date || '', request?.end_date || '');
  const requestCode = String(request?.request_code || '').trim();
  const status = Number(request?.status || 0);
  const isApproved = status === 2;
  const isRejected = status === 3;
  const approvedApprover = isApproved ? signatories.approver || null : null;
  const mgbLogoUrl = signatories.assets?.mgbLogoUrl || '';
  const bagongPilipinasLogoUrl = signatories.assets?.bagongPilipinasLogoUrl || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Application for Availment of Compensatory Time Off (CTO)</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    background: #d0d0d0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 24px;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    color: #000;
  }

  @media print {
    body { background: #fff; padding: 0; }
    .no-print { display: none !important; }
    .page { box-shadow: none; }
  }

  .print-toolbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 12px 24px;
    background: linear-gradient(135deg, #1a1a2e, #16213e);
    color: #fff;
    box-shadow: 0 2px 12px rgba(0,0,0,0.3);
  }

  .print-toolbar h3 {
    font-size: 14px;
    font-weight: 600;
  }

  .print-toolbar button {
    border: none;
    border-radius: 6px;
    background: #4361ee;
    color: #fff;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    padding: 8px 20px;
  }

  .page {
    background: #fff;
    width: 680px;
    margin-top: 56px;
    padding: 30px 40px 40px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.25);
  }

  .header {
    display: grid;
    grid-template-columns: 75px 1fr 75px;
    align-items: center;
    margin-bottom: 18px;
    gap: 8px;
  }

  .header-logo,
  .bagong-logo,
  .logo-placeholder {
    width: 70px;
    height: 70px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .header-logo { justify-self: start; }
  .bagong-logo { justify-self: end; }

  .logo-img {
    width: 68px;
    height: 68px;
    object-fit: contain;
  }

  .header-text {
    text-align: center;
    line-height: 1.4;
  }

  .header-text .republic { font-size: 9px; font-style: italic; }
  .header-text .dept { font-size: 9.5px; }
  .header-text .bureau { font-size: 13px; font-weight: bold; letter-spacing: 0.3px; }
  .header-text .regional { font-size: 9.5px; }

  hr.divider {
    border: none;
    border-top: 2px solid #000;
    margin: 5px 0 16px;
  }

  .form-code {
    text-align: right;
    font-size: 9px;
    margin-bottom: 8px;
  }

  .form-title { text-align: center; margin-bottom: 16px; }
  .form-title p { font-size: 12px; }
  .form-title .main-title { font-size: 14px; font-weight: bold; text-decoration: underline; }

  .name-section {
    display: grid;
    grid-template-columns: auto 1fr auto 1fr auto 60px;
    gap: 0 6px;
    align-items: end;
    margin-bottom: 4px;
  }

  .name-section label { font-weight: bold; white-space: nowrap; }

  .field-group {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .field-value {
    border-bottom: 1px solid #000;
    width: 100%;
    text-align: center;
    font-size: 11px;
    padding: 1px 4px;
    min-height: 18px;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .field-label-sub {
    font-size: 8.5px;
    text-align: center;
    margin-top: 1px;
    font-style: italic;
  }

  .position-row {
    display: grid;
    grid-template-columns: auto 1fr auto 1fr;
    gap: 0 6px;
    align-items: end;
    margin-bottom: 16px;
  }

  .position-row label { font-weight: bold; white-space: nowrap; }

  .section-header {
    text-align: center;
    font-weight: bold;
    font-size: 12px;
    text-decoration: underline;
    margin-bottom: 10px;
    margin-top: 4px;
  }

  .detail-row-label { font-size: 10px; margin-bottom: 1px; }

  .detail-field {
    border-bottom: 1px solid #000;
    min-height: 17px;
    padding: 1px 4px;
    text-align: center;
    font-size: 11px;
    margin-bottom: 3px;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .detail-field.left { text-align: left; }

  .recommending-row {
    margin-top: 10px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 20px;
    margin-bottom: 6px;
  }

  .line-signature {
    text-align: center;
  }

  .signature-image {
    display: block;
    max-width: 170px;
    max-height: 46px;
    margin: 0 auto 4px;
    object-fit: contain;
  }

  .signature-spacer {
    height: 46px;
  }

  .line-signature-name {
    border-bottom: 1px solid #000;
    min-height: 18px;
    padding-bottom: 2px;
    font-size: 10px;
    font-weight: bold;
  }

  .sig-label {
    text-align: center;
    font-size: 9.5px;
    font-style: italic;
  }

  .recommending-label { font-size: 10px; margin-bottom: 4px; }

  .action-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 20px;
    margin-top: 8px;
  }

  .action-col-label { font-size: 10.5px; margin-bottom: 4px; }

  .checkbox-row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 3px;
    font-size: 10.5px;
  }

  .checkbox-box {
    width: 14px;
    height: 14px;
    border: 1px solid #000;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: bold;
  }

  .sig-footer {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 30px;
    margin-top: 30px;
  }

  .sig-footer .sig-block { text-align: center; }

  .footer-signature-image {
    display: block;
    max-width: 180px;
    max-height: 50px;
    margin: 0 auto 4px;
    object-fit: contain;
  }

  .footer-signature-spacer {
    height: 50px;
  }

  .sig-footer .sig-name {
    font-weight: bold;
    font-size: 11px;
    border-bottom: 1px solid #000;
    padding-bottom: 2px;
    margin-bottom: 2px;
    min-height: 18px;
  }

  .sig-footer .sig-role { font-size: 9.5px; }

  .bottom-quote {
    text-align: center;
    font-size: 9px;
    font-style: italic;
    margin-top: 20px;
    border-top: 1px solid #000;
    padding-top: 8px;
  }

  .hours-dates-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 0;
    align-items: start;
  }

  .hours-dates-grid .detail-row-label {
    font-size: 10px;
    margin-bottom: 8px;
  }

  .hours-dates-grid .detail-field {
    width: 80%;
    margin: 0 auto 8px auto;
    display: block;
  }

  .sub-field-block { margin-bottom: 6px; }
</style>
</head>
<body>
<div class="print-toolbar no-print">
  <h3>Compensatory Time Off (${escapeHtml(requestCode)})</h3>
  <button onclick="window.print()">Print Form</button>
</div>

<div class="page">
  <div class="header">
    ${buildHeaderLogo(mgbLogoUrl, 'DENR Logo', 'header-logo')}

    <div class="header-text">
      <p class="republic">Republic of the Philippines</p>
      <p class="dept">Department of Environment and Natural Resources</p>
      <p class="bureau">MINES AND GEOSCIENCES BUREAU</p>
      <p class="regional">Regional Office No. X</p>
      <p class="regional">Puntod, Cagayan de Oro City</p>
    </div>

    ${buildHeaderLogo(bagongPilipinasLogoUrl, 'Bagong Pilipinas Logo', 'bagong-logo')}
  </div>

  <hr class="divider">

  <div class="form-code">${escapeHtml(requestCode)}</div>

  <div class="form-title">
    <p>Application for Availment of</p>
    <p class="main-title">Compensatory Time Off (CTO)</p>
  </div>

  <div class="name-section">
    <label>Name:</label>
    <div class="field-group">
      <div class="field-value">${escapeHtml(lastName)}</div>
      <div class="field-label-sub">(Last)</div>
    </div>
    <span>&nbsp;</span>
    <div class="field-group">
      <div class="field-value">${escapeHtml(firstName)}</div>
      <div class="field-label-sub">(First)</div>
    </div>
    <span>&nbsp;</span>
    <div class="field-group">
      <div class="field-value">${escapeHtml(middleInitial)}</div>
      <div class="field-label-sub">(M.I.)</div>
    </div>
  </div>

  <div class="position-row" style="margin-top:6px;">
    <label>Position</label>
    <div class="field-group">
      <div class="field-value">${escapeHtml(request?.designation || employeeRecord.designation || '')}</div>
    </div>
    <label style="white-space:nowrap;">Office/Division:</label>
    <div class="field-group">
      <div class="field-value">${escapeHtml(request?.division || employeeRecord.division || '')}</div>
    </div>
  </div>

  <div class="section-header">DETAILS OF APPLICATION</div>

  <div class="hours-dates-grid">
    <div>
      <div class="detail-row-label">Number of Hours<br>Applied for:</div>
      <div class="sub-field-block" style="padding-left:30px;">
        <div class="detail-field">${escapeHtml(hoursApplied ? `${hoursApplied} hour(s)` : '')}</div>
        <div class="detail-field">${escapeHtml(filingDate ? `Filed on ${filingDate}` : '')}</div>
        <div style="height:10px;"></div>
      </div>
    </div>
    <div>
      <div class="detail-row-label">Inclusive Dates:</div>
      <div class="sub-field-block" style="padding-left:30px;">
        <div class="detail-field">${escapeHtml(dateRange)}</div>
        <div class="detail-field">${escapeHtml(inclusiveDays > 0 ? `${inclusiveDays} day(s)` : '')}</div>
        <div style="height:10px;"></div>
      </div>
    </div>
  </div>

  <div class="recommending-row" style="margin-top:14px;">
    <div>
      <div class="recommending-label">Recommending Approval:</div>
      <div class="line-signature">
        ${buildLineSignature(
          signatories.recommender?.name || '',
          signatories.recommender?.signature || '',
          signatories.recommender?.title || '(Head of Office/Division Chief)',
        )}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;justify-content:flex-end;">
      <div class="line-signature">
        ${buildLineSignature(
          employeeFullName,
          employeeRecord.signature || '',
          '(Signature of Applicant)',
        )}
      </div>
    </div>
  </div>

  <div class="section-header" style="margin-top:14px;">DETAILS OF ACTION ON APPLICATION</div>

  <div class="action-grid">
    <div>
      <div class="action-col-label">a. Certification of Compensatory Overtime<br>
        Credit (COC) as of <span style="display:inline-block;width:80px;border-bottom:1px solid #000;">${escapeHtml(approvalDate)}</span>
      </div>
      <div style="margin-top:6px;">
        <div class="action-col-label">Number of Hours Earned</div>
        <div class="detail-field left" style="width:80px;">${isApproved ? hoursApplied || '0' : '-'}</div>
      </div>
    </div>
    <div>
      <div class="action-col-label">b. Approval</div>
      <div class="checkbox-row">
        ${buildCheckbox(isApproved)}
        <span>Approved</span>
      </div>
      <div class="checkbox-row">
        ${buildCheckbox(isRejected)}
        <span>Disapproval due to</span>
      </div>
      <div class="detail-field" style="margin-top:3px;">${isRejected ? 'Request was disapproved.' : '&nbsp;'}</div>
      <div class="detail-field">&nbsp;</div>
    </div>
  </div>

  <div class="sig-footer">
    <div class="sig-block">
      ${buildFooterSignature(
        signatories.certifier?.name || '',
        signatories.certifier?.signature || '',
        signatories.certifier?.title || '',
      )}
    </div>
    <div class="sig-block">
      ${buildFooterSignature(
        approvedApprover?.name || '',
        approvedApprover?.signature || '',
        approvedApprover?.title || '',
        approvedApprover?.subtitle || '',
      )}
    </div>
  </div>

  <div class="bottom-quote">
    "MINING SHALL BE PRO-PEOPLE AND PRO-ENVIRONMENT IN SUSTAINING WEALTH CREATION<br>
    AND IMPROVED QUALITY OF LIFE."
  </div>

</div>
</body>
</html>`;
}

export function openCompensatoryFormWindow(request, signatories = {}) {
  const htmlContent = buildFormHTML(request, signatories);
  const formWindow = window.open('', '_blank', 'width=920,height=920,scrollbars=yes,resizable=yes');

  if (formWindow) {
    formWindow.document.write(htmlContent);
    formWindow.document.close();
  }
}

export default function CTOFormButton({ onClick, disabled, size = 'small' }) {
  if (size === 'modal') {
    return (
      <button
        className="request-review-button"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <FileText size={15} strokeWidth={2.2} />
        <span>View CTO Form</span>
      </button>
    );
  }

  return (
    <button
      className="request-review-button"
      disabled={disabled}
      onClick={onClick}
      title="View CTO Form"
      type="button"
    >
      <FileText size={15} strokeWidth={2.2} />
      <span>Form</span>
    </button>
  );
}
