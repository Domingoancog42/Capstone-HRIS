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

function getTravelOrderNumber(request) {
  const orderId = Number(request?.to_id);
  const fallbackCode = String(request?.request_code || '').trim();
  const yearSource =
    String(request?.created_at || '').slice(0, 4) ||
    String(request?.start_date || '').slice(0, 4) ||
    String(new Date().getFullYear());

  if (!Number.isFinite(orderId) || orderId <= 0) {
    return fallbackCode;
  }

  return `${String(orderId).padStart(4, '0')}-${yearSource}`;
}

function buildHeaderLogo(url, alt, className = '') {
  if (!url) {
    return `<div class="header-logo header-logo-empty ${className}"></div>`;
  }

  return `<img alt="${escapeHtml(alt)}" class="header-logo ${className}" src="${escapeHtml(url)}">`;
}

function buildSignatureBlock(name, signature, title) {
  const safeName = escapeHtml(name || '');
  const safeSignature = escapeHtml(signature || '');
  const safeTitle = escapeHtml(title || '');
  const signatureMarkup = safeSignature
    ? `<img alt="${safeName || 'Signature'} signature" class="signature-image" src="${safeSignature}">`
    : '<div class="signature-spacer"></div>';

  return `${signatureMarkup}
    <div class="signature-name">${safeName || '&nbsp;'}</div>
    <div class="signature-role">${safeTitle || '&nbsp;'}</div>`;
}

function buildFormHTML(request, signatories = {}) {
  const formNumber = getTravelOrderNumber(request);
  const filingDate = formatDateForForm(String(request?.created_at || '').slice(0, 10));
  const departureDate = formatDateForForm(request?.start_date || '');
  const arrivalDate = formatDateForForm(request?.end_date || '');
  const status = Number(request?.status || 0);
  const approvedApprover = status === 2 ? signatories.approver || null : null;
  const employeeName = request?.employee_name || signatories.employee?.name || '';
  const employeeSignature = signatories.employee?.signature || '';
  const employeeTitle =
    signatories.employee?.title || request?.designation || 'Official Employee';
  const recommenderName = signatories.recommender?.name || '';
  const recommenderSignature = signatories.recommender?.signature || '';
  const recommenderTitle =
    signatories.recommender?.title || signatories.recommender?.role || '';
  const approverName = approvedApprover?.name || '';
  const approverSignature = approvedApprover?.signature || '';
  const approverTitle = approvedApprover?.title || approvedApprover?.role || '';
  const officialStation = signatories.document?.officialStation || 'MGB-X';
  const perDiemsExpenseAllowed =
    signatories.document?.perDiemsExpenseAllowed || 'Yes';
  const mgbLogoUrl = signatories.assets?.mgbLogoUrl || '';
  const bagongPilipinasLogoUrl = signatories.assets?.bagongPilipinasLogoUrl || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Travel Order - ${escapeHtml(request?.request_code || formNumber || 'Travel Order')}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      background: #d0d0d0;
      display: flex;
      justify-content: center;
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
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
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
      width: 720px;
      margin-top: 56px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
    }

    .header {
      display: grid;
      grid-template-columns: 78px 1fr 78px;
      align-items: center;
      gap: 8px;
      padding: 12px 16px 10px;
    }

    .header-logo {
      width: 68px;
      height: 68px;
      object-fit: contain;
      justify-self: center;
    }

    .header-logo-empty {
      border: 1px dashed transparent;
    }

    .header-text {
      text-align: center;
      line-height: 1.45;
    }

    .header-text .sm { font-size: 9.5px; }
    .header-text .bureau { font-size: 13.5px; font-weight: 700; }
    .header-text .regional { font-size: 10px; font-weight: 700; }
    .header-text .address { font-size: 8.5px; }

    .header-bar {
      height: 6px;
      background: #f5c518;
    }

    .form-title {
      margin: 18px 0 6px;
      text-align: center;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 6px;
    }

    .form-subtitle {
      margin-bottom: 14px;
      text-align: center;
      font-size: 11px;
      letter-spacing: 1px;
    }

    .fields {
      padding: 0 20px;
    }

    .field-row {
      display: grid;
      grid-template-columns: 170px 1fr;
      align-items: baseline;
      gap: 0 6px;
      margin-bottom: 4px;
    }

    .field-row.two-col {
      grid-template-columns: 170px 1fr 118px 1fr;
    }

    .field-label {
      font-size: 10.5px;
      font-weight: 700;
      white-space: nowrap;
    }

    .field-value {
      min-height: 16px;
      padding: 1px 4px;
      border-bottom: 1px solid #000;
      font-size: 10.5px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .field-value.bold { font-weight: 700; }
    .field-value.noborder { border-bottom: none; }

    .certifications,
    .auth-section {
      padding: 10px 20px 0;
    }

    .cert-title {
      margin-bottom: 4px;
      font-size: 11px;
      font-weight: 700;
    }

    .cert-text,
    .auth-text {
      font-size: 10.5px;
      line-height: 1.6;
      text-align: justify;
    }

    .rec-approved {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      padding: 8px 20px 0;
    }

    .signature-panel-label {
      margin-bottom: 10px;
      font-size: 10.5px;
      text-align: center;
    }

    .signature-panel,
    .auth-signature-panel {
      text-align: center;
    }

    .signature-image {
      display: block;
      max-width: 180px;
      max-height: 56px;
      margin: 0 auto 4px;
      object-fit: contain;
    }

    .signature-spacer {
      height: 56px;
    }

    .signature-name {
      min-height: 18px;
      border-bottom: 1px solid #000;
      font-size: 11px;
      font-weight: 700;
      padding-bottom: 2px;
    }

    .signature-role {
      padding-top: 3px;
      font-size: 10px;
    }

    .auth-title {
      margin-bottom: 6px;
      text-align: center;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 4px;
    }

    .auth-signature-wrapper {
      display: flex;
      justify-content: flex-end;
      padding-right: 32px;
      margin-top: 10px;
    }

    .auth-signature-panel {
      width: 220px;
    }

    .footer {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-top: 16px;
      padding: 8px 14px 10px;
      border-top: 1px solid #ccc;
    }

    .footer-ref {
      margin-right: auto;
      font-size: 9px;
      color: #333;
    }

    .footer-note {
      flex: 1;
      text-align: center;
      font-size: 8px;
      font-style: italic;
      line-height: 1.5;
    }

    .footer-iso {
      width: 64px;
      border: 1px solid #999;
      padding: 3px 5px;
      font-size: 7px;
      line-height: 1.4;
      text-align: center;
    }

    hr.divider {
      border: none;
      border-top: 1px solid #000;
      margin: 8px 20px;
    }
  </style>
</head>
<body>
  <div class="print-toolbar no-print">
    <h3>Travel Order (${escapeHtml(request?.request_code || formNumber || '')})</h3>
    <button onclick="window.print()">Print Form</button>
  </div>

  <div class="page">
    <div class="header">
      ${buildHeaderLogo(mgbLogoUrl, 'MGB Logo')}
      <div class="header-text">
        <p class="sm">Republic of the Philippines</p>
        <p class="sm">Department of Environment and Natural Resources</p>
        <p class="bureau">MINES AND GEOSCIENCES BUREAU</p>
        <p class="regional">Regional Office No. X</p>
        <p class="address">DENR-X Compound, Puntod, Cagayan de Oro City</p>
        <p class="address">Telefax Nos. (088) 856-2110; (088) 856-1331; Email: region10@mgb.gov.ph</p>
      </div>
      ${buildHeaderLogo(bagongPilipinasLogoUrl, 'Bagong Pilipinas Logo')}
    </div>

    <div class="header-bar"></div>

    <div class="form-title">T R A V E L &nbsp; O R D E R</div>
    <div class="form-subtitle">No. ${escapeHtml(formNumber || request?.request_code || '')}</div>

    <div class="fields">
      <div class="field-row two-col">
        <span class="field-label">Name:</span>
        <span class="field-value bold">${escapeHtml(employeeName)}</span>
        <span class="field-label">Date:</span>
        <span class="field-value">${escapeHtml(filingDate)}</span>
      </div>

      <div class="field-row two-col">
        <span class="field-label">Position:</span>
        <span class="field-value">${escapeHtml(request?.designation || '')}</span>
        <span class="field-label">Division/Section:</span>
        <span class="field-value">${escapeHtml(request?.division || '')}</span>
      </div>

      <div class="field-row two-col">
        <span class="field-label">Departure:</span>
        <span class="field-value">${escapeHtml(departureDate)}</span>
        <span class="field-label">Official Station:</span>
        <span class="field-value">${escapeHtml(officialStation)}</span>
      </div>

      <div class="field-row two-col">
        <span class="field-label">Destination:</span>
        <span class="field-value">${escapeHtml(request?.destination || '')}</span>
        <span class="field-label">Arrival Date:</span>
        <span class="field-value">${escapeHtml(arrivalDate)}</span>
      </div>

      <div class="field-row">
        <span class="field-label">Purpose of Travel:</span>
        <span class="field-value">${escapeHtml(request?.purpose || '')}</span>
      </div>

      <div class="field-row">
        <span class="field-label">Per Diems/Expense Allowed:</span>
        <span class="field-value">${escapeHtml(perDiemsExpenseAllowed)}</span>
      </div>

      <div class="field-row">
        <span class="field-label">Assistance or Laborer Allowed:</span>
        <span class="field-value">${escapeHtml(request?.assistance_or_labor_allowed || '-')}</span>
      </div>

      <div class="field-row" style="align-items: flex-end;">
        <span class="field-label" style="white-space: normal; line-height: 1.4;">
          Appropriations to which travel should be charged:
        </span>
        <span class="field-value">${escapeHtml(request?.appropriations || '')}</span>
      </div>

      <div class="field-row">
        <span class="field-label">Remarks or Special Instructions:</span>
        <span class="field-value">${escapeHtml(request?.remarks || '')}</span>
      </div>
    </div>

    <hr class="divider">

    <div class="certifications">
      <p class="cert-title">Certifications:</p>
      <p class="cert-text">
        This is to certify that the travel is necessary and is connected with the
        function of the official/employee of this Division/Section/Unit.
      </p>
    </div>

    <div class="rec-approved">
      <div>
        <p class="signature-panel-label">Recommended by:</p>
        <div class="signature-panel">
          ${buildSignatureBlock(recommenderName, recommenderSignature, recommenderTitle)}
        </div>
      </div>
      <div>
        <p class="signature-panel-label">Approved by:</p>
        <div class="signature-panel">
          ${buildSignatureBlock(approverName, approverSignature, approverTitle)}
        </div>
      </div>
    </div>

    <hr class="divider">

    <div class="auth-section">
      <p class="auth-title">A U T H O R I Z A T I O N</p>
      <p class="auth-text">
        I hereby authorize the Accountant to deduct the corresponding amount of the
        unliquidated cash advance from my succeeding salary for my failure to liquidate
        this travel within twenty (20) days upon return to my permanent official station
        pursuant to Commission on Audit (COA) Circular No. 2012-004 dated November 28, 2012.
      </p>
      <div class="auth-signature-wrapper">
        <div class="auth-signature-panel">
          ${buildSignatureBlock(employeeName, employeeSignature, employeeTitle)}
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="footer-ref">MGB-X-FAD-FO-033</div>
      <div class="footer-note">Official travel order preview</div>
      <div class="footer-iso">
        ISO 9001:2015<br>
        Documented Form
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function openTravelOrderFormWindow(request, signatories = {}) {
  const htmlContent = buildFormHTML(request, signatories);
  const formWindow = window.open('', '_blank', 'width=960,height=920,scrollbars=yes,resizable=yes');

  if (formWindow) {
    formWindow.document.write(htmlContent);
    formWindow.document.close();
  }
}

export default function TravelOrderFormButton({ onClick, disabled, size = 'small' }) {
  if (size === 'modal') {
    return (
      <button
        className="request-review-button"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <FileText size={15} strokeWidth={2.2} />
        <span>View Travel Order</span>
      </button>
    );
  }

  return (
    <button
      className="request-review-button"
      disabled={disabled}
      onClick={onClick}
      title="View Travel Order Form"
      type="button"
    >
      <FileText size={15} strokeWidth={2.2} />
      <span>Form</span>
    </button>
  );
}
