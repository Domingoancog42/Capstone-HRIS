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

function formatTimeForForm(value) {
  if (!value) {
    return '';
  }

  const [hoursValue, minutesValue] = String(value).split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const parsedTime = new Date(2000, 0, 1, hours, minutes, 0, 0);

  return new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsedTime);
}

function buildHeaderLogo(url, alt, className = '') {
  if (!url) {
    return `<div class="${className} header-logo"></div>`;
  }

  return `<div class="${className} header-logo"><img alt="${escapeHtml(alt)}" class="logo-img" src="${escapeHtml(url)}"></div>`;
}

function buildSignatureField(name, signature, label, title = '') {
  const safeName = escapeHtml(name || '');
  const safeSignature = escapeHtml(signature || '');
  const safeLabel = escapeHtml(label || '');
  const safeTitle = escapeHtml(title || '');
  const signatureMarkup = safeSignature
    ? `<img alt="${safeName || 'Signature'} signature" class="signature-image" src="${safeSignature}">`
    : '<div class="signature-spacer"></div>';

  return `${signatureMarkup}
    <div class="sig-line"></div>
    ${safeName ? `<div class="sig-name">${safeName}</div>` : '<div class="sig-name">&nbsp;</div>'}
    ${safeTitle ? `<div class="sig-role">${safeTitle}</div>` : ''}
    <div class="sig-label">${safeLabel}</div>`;
}

function buildFormHTML(request, signatories = {}) {
  const bagongPilipinasLogoUrl = signatories.assets?.bagongPilipinasLogoUrl || '';
  const mgbLogoUrl = signatories.assets?.mgbLogoUrl || '';
  const employeeName = signatories.employee?.name || request?.employee_name || '';
  const employeeSignature = signatories.employee?.signature || '';
  const approverName = signatories.approver?.name || '';
  const approverSignature = signatories.approver?.signature || '';
  const approverTitle = signatories.approver?.title || '';
  const requestCode = String(request?.request_code || '').trim();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Pass Slip</title>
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
    .slip { box-shadow: none; }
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

  .slip {
    background: #fff;
    width: 720px;
    margin-top: 56px;
    border: 2px solid #000;
    padding: 0;
    box-shadow: 0 4px 20px rgba(0,0,0,0.25);
  }

  .slip-header {
    display: grid;
    grid-template-columns: 75px 1fr 75px;
    align-items: center;
    border-bottom: 2px solid #000;
    padding: 8px 12px;
    gap: 12px;
  }

  .logo-img,
  .header-logo {
    width: 65px;
    height: 65px;
  }

  .header-logo {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .header-logo-left {
    justify-self: start;
  }

  .header-logo-right {
    justify-self: end;
  }

  .logo-img {
    object-fit: contain;
  }

  .agency-text {
    font-size: 10px;
    line-height: 1.6;
    text-align: center;
  }

  .agency-text p:nth-child(3) {
    font-weight: bold;
  }

  .request-code {
    text-align: right;
    padding: 6px 12px 0;
    font-size: 9px;
  }

  .pass-title {
    text-align: center;
    font-size: 20px;
    font-weight: 900;
    font-style: italic;
    letter-spacing: 3px;
    border-bottom: 2px solid #000;
    padding: 6px 0;
    text-transform: uppercase;
    font-family: 'Arial Black', Arial, sans-serif;
  }

  .slip-body {
    padding: 10px 16px 0 16px;
  }

  .row {
    display: grid;
    align-items: end;
    margin-bottom: 6px;
  }

  .row-name-date {
    grid-template-columns: auto 1fr auto auto 1fr;
    gap: 0 6px;
  }

  .row-two-col {
    grid-template-columns: auto 1fr auto 1fr;
    gap: 0 6px;
  }

  .row-single {
    grid-template-columns: auto 1fr;
    gap: 0 6px;
  }

  .row label {
    font-weight: bold;
    font-size: 11px;
    white-space: nowrap;
  }

  .field {
    border-bottom: 1px solid #000;
    min-height: 20px;
    padding: 1px 6px;
    font-size: 12px;
    font-family: 'Segoe UI', Arial, sans-serif;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .slip-footer {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-top: 2px solid #000;
    margin-top: 10px;
  }

  .footer-left {
    border-right: 1px solid #000;
    padding: 8px 16px 6px;
  }

  .footer-right {
    padding: 8px 16px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
  }

  .approved-label {
    font-weight: bold;
    font-size: 11px;
    margin-bottom: 10px;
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

  .sig-line {
    border-bottom: 1px solid #000;
    width: 100%;
    min-height: 2px;
    margin-bottom: 2px;
  }

  .sig-name {
    text-align: center;
    font-size: 10px;
    font-weight: bold;
    min-height: 16px;
  }

  .sig-role {
    text-align: center;
    font-size: 9px;
    min-height: 14px;
  }

  .sig-label {
    text-align: center;
    font-weight: bold;
    font-size: 11px;
  }
</style>
</head>
<body>
<div class="print-toolbar no-print">
  <h3>Pass Slip (${escapeHtml(requestCode)})</h3>
  <button onclick="window.print()">Print Form</button>
</div>

<div class="slip">
  <div class="slip-header">
    ${buildHeaderLogo(mgbLogoUrl, 'DENR Logo', 'header-logo-left')}
    <div class="agency-text">
      <p>Republic of the Philippines</p>
      <p>Department of Environment and Natural Resources</p>
      <p>MINES AND GEOSCIENCES BUREAU 10</p>
      <p>Cagayan de Oro City</p>
      <p>E-mail: DENRMGBX@Philwepinc.Com ; Tel.No. (088)72-7874</p>
    </div>
    ${buildHeaderLogo(bagongPilipinasLogoUrl, 'Bagong Pilipinas Logo', 'header-logo-right')}
  </div>

  <div class="request-code">${escapeHtml(requestCode)}</div>

  <div class="pass-title">Pass Slip</div>

  <div class="slip-body">
    <div class="row row-name-date">
      <label>NAME :</label>
      <div class="field">${escapeHtml(employeeName)}</div>
      <span style="width:10px;"></span>
      <label>DATE</label>
      <div class="field">${escapeHtml(formatDateForForm(request?.pass_date || ''))}</div>
    </div>

    <div class="row row-two-col">
      <label>DEPARTURE TIME :</label>
      <div class="field">${escapeHtml(formatTimeForForm(request?.departure_time || ''))}</div>
      <label style="white-space:nowrap;">TIME RETURNED :</label>
      <div class="field">${escapeHtml(formatTimeForForm(request?.time_returned || ''))}</div>
    </div>

    <div class="row row-single">
      <label>DESTINATION :</label>
      <div class="field">${escapeHtml(request?.destination || '')}</div>
    </div>

    <div class="row row-single" style="margin-bottom:0;">
      <label>PURPOSE :</label>
      <div class="field">${escapeHtml(request?.purpose || '')}</div>
    </div>
  </div>

  <div class="slip-footer">
    <div class="footer-left">
      <div class="approved-label">Approved by :</div>
      ${buildSignatureField(
        approverName,
        approverSignature,
        approverTitle || 'Approved by',
        approverTitle,
      )}
    </div>
    <div class="footer-right">
      ${buildSignatureField(
        employeeName,
        employeeSignature,
        'Signature',
      )}
    </div>
  </div>
</div>
</body>
</html>`;
}

export function openPassSlipFormWindow(request, signatories = {}) {
  const htmlContent = buildFormHTML(request, signatories);
  const formWindow = window.open('', '_blank', 'width=920,height=760,scrollbars=yes,resizable=yes');

  if (formWindow) {
    formWindow.document.write(htmlContent);
    formWindow.document.close();
  }
}

export default function PassSlipFormButton({ onClick, disabled, size = 'small' }) {
  if (size === 'modal') {
    return (
      <button
        className="request-review-button"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <FileText size={15} strokeWidth={2.2} />
        <span>View Pass Slip</span>
      </button>
    );
  }

  return (
    <button
      className="request-review-button"
      disabled={disabled}
      onClick={onClick}
      title="View Pass Slip Form"
      type="button"
    >
      <FileText size={15} strokeWidth={2.2} />
      <span>Form</span>
    </button>
  );
}
