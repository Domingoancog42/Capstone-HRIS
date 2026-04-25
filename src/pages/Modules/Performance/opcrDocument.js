function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultilineText(value) {
  const normalizedValue = String(value ?? '').trim();

  if (!normalizedValue) {
    return '';
  }

  return escapeHtml(normalizedValue).replace(/\r?\n/g, '<br>');
}

export function formatRating(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '';
  }

  return numericValue.toFixed(3);
}

export function formatBudget(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '';
  }

  return new Intl.NumberFormat('en-PH', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(numericValue);
}

export function getAdjectivalRating(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return 'Not Yet Rated';
  }

  if (numericValue >= 4.5) {
    return 'Outstanding';
  }

  if (numericValue >= 3.5) {
    return 'Very Satisfactory';
  }

  if (numericValue >= 2.5) {
    return 'Satisfactory';
  }

  if (numericValue >= 1.5) {
    return 'Unsatisfactory';
  }

  return 'Poor';
}

export function groupItemsByProgram(items = []) {
  const groupedItems = [];
  const groupMap = new Map();

  items.forEach((item) => {
    const programTitle = String(item?.program_title || '').trim() || 'Untitled Program';

    if (!groupMap.has(programTitle)) {
      const nextGroup = {
        items: [],
        programTitle,
      };

      groupMap.set(programTitle, nextGroup);
      groupedItems.push(nextGroup);
    }

    groupMap.get(programTitle).items.push(item);
  });

  return groupedItems;
}

function formatCommitmentPeriod(record) {
  const periodLabel = String(record?.period_label || '').trim();
  const fiscalYear = String(record?.fiscal_year || '').trim();

  if (periodLabel && fiscalYear && !periodLabel.includes(fiscalYear)) {
    return `${periodLabel}, ${fiscalYear}`;
  }

  return periodLabel || fiscalYear || 'the selected OPCR period';
}

function buildSignatoryName(value) {
  return escapeHtml(value || '____________________________');
}

function buildSignatoryTitle(value, fallback = '') {
  const nextValue = String(value || fallback || '').trim();
  return escapeHtml(nextValue || ' ');
}

function buildProgramRows(record = {}) {
  const groupedItems = groupItemsByProgram(record?.items || []);

  if (groupedItems.length === 0) {
    return `
      <tr>
        <td colspan="11" class="center">No OPCR items have been encoded for this record yet.</td>
      </tr>
    `;
  }

  return groupedItems
    .map(
      (group) => `
        ${group.items
          .map(
            (item, itemIndex) => `
              <tr>
                ${
                  itemIndex === 0
                    ? `<td rowspan="${group.items.length}"><b>${formatMultilineText(group.programTitle)}</b></td>`
                    : ''
                }
                <td>${formatMultilineText(item.target)}</td>
                <td>${formatMultilineText(item.success_indicator)}</td>
                <td class="center">${escapeHtml(formatBudget(item.allotted_budget))}</td>
                <td class="center">${formatMultilineText(item.accountable_person)}</td>
                <td>${formatMultilineText(item.actual_accomplishment)}</td>
                <td class="center">${escapeHtml(formatRating(item.q1))}</td>
                <td class="center">${escapeHtml(formatRating(item.q2))}</td>
                <td class="center">${escapeHtml(formatRating(item.q3))}</td>
                <td class="center">${escapeHtml(formatRating(item.q4))}</td>
                <td>${formatMultilineText(item.remarks)}</td>
              </tr>
            `,
          )
          .join('')}
      `,
    )
    .join('');
}

export const OPCR_DOCUMENT_STYLES = `
  .opcr-preview-root {
    font-family: Arial, Helvetica, sans-serif;
    background: #fff;
    color: #000;
  }

  .opcr-preview-root .opcr-document-page {
    padding: 20px;
    overflow-x: auto;
  }

  .opcr-preview-root .container {
    width: 2000px;
    margin: 20px auto;
    border: 2px solid #000;
    background: #fff;
  }

  .opcr-preview-root .header {
    text-align: center;
    font-weight: bold;
    padding: 8px;
    border-bottom: 2px solid #000;
    font-size: 14px;
  }

  .opcr-preview-root .row {
    display: flex;
    border-bottom: 2px solid #000;
  }

  .opcr-preview-root .left {
    width: 70%;
    padding: 15px;
    font-size: 13px;
    line-height: 1.6;
  }

  .opcr-preview-root .right {
    width: 30%;
    border-left: 2px solid #000;
    padding: 15px;
    text-align: center;
  }

  .opcr-preview-root .signature {
    height: 80px;
  }

  .opcr-preview-root .sign-name,
  .opcr-preview-root .sig-name {
    font-weight: bold;
    border-top: 1px solid #000;
    display: inline-block;
    padding-top: 3px;
  }

  .opcr-preview-root .date {
    margin-top: 10px;
  }

  .opcr-preview-root .approval {
    display: flex;
    border-bottom: 2px solid #000;
  }

  .opcr-preview-root .approval-left {
    width: 70%;
    padding: 15px;
    text-align: center;
  }

  .opcr-preview-root .approval-right {
    width: 30%;
    border-left: 2px solid #000;
    padding: 15px;
  }

  .opcr-preview-root .approved-name {
    font-weight: bold;
    text-decoration: underline;
  }

  .opcr-preview-root .rating-box {
    width: 260px;
    border: 2px solid #000;
    padding: 8px;
    font-size: 12px;
    float: right;
    margin: 15px;
  }

  .opcr-preview-root .rating-title {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-weight: bold;
    float: left;
    margin-right: 10px;
  }

  .opcr-preview-root .rating-list {
    margin-right: 25px;
  }

  .opcr-preview-root .table-wrapper {
    clear: both;
    padding: 10px;
  }

  .opcr-preview-root table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 12px;
  }

  .opcr-preview-root th,
  .opcr-preview-root td {
    border: 2px solid #000;
    padding: 6px;
    vertical-align: top;
    word-break: break-word;
  }

  .opcr-preview-root th {
    text-align: center;
    font-weight: bold;
  }

  .opcr-preview-root .center {
    text-align: center;
    vertical-align: middle !important;
  }

  .opcr-preview-root .program-row {
    font-weight: bold;
    text-align: left;
    background-color: #f2f2f2;
  }

  .opcr-preview-root .data-table td {
    border: 1px solid black;
    padding: 8px;
    vertical-align: top;
    font-family: Arial, sans-serif;
    font-size: 12px;
  }

  .opcr-preview-root .sub-item {
    display: block;
    margin-top: 10px;
    font-weight: normal;
  }

  .opcr-preview-root .bold {
    font-weight: bold;
  }

  .opcr-preview-root .signatory-section td {
    height: 140px;
    vertical-align: top;
  }

  .opcr-preview-root .sig-title {
    margin-top: 4px;
    font-size: 11px;
  }

  .opcr-preview-root .legend {
    padding: 12px 10px 18px;
    font-size: 12px;
  }

  @media print {
    .opcr-preview-root .opcr-document-page {
      padding: 0;
      overflow: visible;
    }

    .opcr-preview-root .container {
      margin: 0;
      border: 2px solid #000;
    }
  }
`;

export function buildOpcrDocumentBody(record) {
  const metrics = record?.metrics || {};
  const signatories = record?.signatories || {};
  const finalAverageRating = metrics.final_average_rating;
  const adjectivalRating =
    metrics.adjectival_rating || getAdjectivalRating(metrics.final_average_rating);
  const commitmentName =
    signatories.prepared_by?.name || record?.owner?.full_name || record?.owner?.name || '';
  const commitmentTitle = signatories.prepared_by?.title || 'Head of Office';
  const approvedByName = signatories.approved_by?.name || '';
  const approvedByTitle = signatories.approved_by?.title || '';
  const assessedByName = signatories.reviewed_by?.name || '';
  const assessedByTitle = signatories.reviewed_by?.title || '';
  const reviewedByName = signatories.prepared_by?.name || '';
  const reviewedByTitle = signatories.prepared_by?.title || '';
  const finalRatingName = signatories.approved_by?.name || '';
  const finalRatingTitle = signatories.approved_by?.title || '';
  const fiscalYearLabel = `FY ${escapeHtml(record?.fiscal_year || '')}`;
  const periodLabel = escapeHtml(record?.period_label || 'Current Period');
  const officeName = escapeHtml(record?.office_name || 'Office');
  const commitmentPeriod = escapeHtml(formatCommitmentPeriod(record));

  return `
    <div class="opcr-preview-root">
      <div class="opcr-document-page">
      <div class="container">
        <div class="header">
          OFFICE PERFORMANCE COMMITMENT AND REVIEW - ${officeName}
        </div>

        <div class="row">
          <div class="left">
            I, <b>${buildSignatoryName(commitmentName)}</b>, Head of the
            <b>${officeName}</b>,
            commit to deliver and agree to be rated on the attainment of
            the following targets in accordance with the indicated measures
            for the period <b>${commitmentPeriod}.</b>
          </div>

          <div class="right">
            <div class="signature"></div>
            <div class="sign-name">${buildSignatoryName(commitmentName)}</div>
            <div>${buildSignatoryTitle(commitmentTitle, 'Head of Office')}</div>
            <div class="date">Date: __________</div>
          </div>
        </div>

        <div class="approval">
          <div class="approval-left">
            Approved by:<br><br>
            <span class="approved-name">${buildSignatoryName(approvedByName)}</span><br>
            ${buildSignatoryTitle(approvedByTitle)}
          </div>

          <div class="approval-right">
            Date : ${commitmentPeriod}
          </div>
        </div>

        <div class="rating-box">
          <div class="rating-title">RATING SCALE</div>
          <div class="rating-list">
            5 - Outstanding<br>
            4 - Very Satisfactory<br>
            3 - Satisfactory<br>
            2 - Unsatisfactory<br>
            1 - Poor
          </div>
          <div style="clear: both;"></div>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <tr>
              <th rowspan="2">OO/PAP</th>
              <th colspan="2">Success Indicators</th>
              <th rowspan="2">Allotted Budget<br>(MOOE Php '000)</th>
              <th rowspan="2">Divisions/Individuals Accountable</th>
              <th rowspan="2">Actual Accomp.</th>
              <th colspan="4">Rating</th>
              <th rowspan="2">Remarks</th>
            </tr>
            <tr>
              <th>${fiscalYearLabel}</th>
              <th>${periodLabel}</th>
              <th>Q1</th>
              <th>Q2</th>
              <th>Q3</th>
              <th>Q4</th>
            </tr>
            ${buildProgramRows(record)}
            <tr>
              <td colspan="9" class="bold">Average Rating</td>
              <td colspan="1" class="center">${escapeHtml(formatRating(finalAverageRating))}</td>
              <td>${escapeHtml(adjectivalRating)}</td>
            </tr>
            <tr>
              <td colspan="3" class="bold">Category</td>
              <td colspan="2" class="center">Output</td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td colspan="1" class="center">Rating</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="3" class="bold">Total Overall Rating</td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
            </tr>
            <tr>
              <td colspan="3" class="bold">Final Average Rating</td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td class="center">${escapeHtml(formatRating(finalAverageRating))}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="3" class="bold">Adjectival Rating</td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td class="center">${escapeHtml(adjectivalRating)}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="11"></td>
            </tr>
          </table>

          <table class="opcr-table signatory-section" style="border-top: none;">
            <tr>
              <td colspan="3" style="width: 28%;">
                Assessed by:<br><br>
                <div class="center">
                  <div class="sig-name">${buildSignatoryName(assessedByName)}</div>
                  <div class="sig-title">${buildSignatoryTitle(assessedByTitle)}</div>
                </div>
              </td>
              <td style="width: 5%;">Date</td>
              <td colspan="3" style="width: 28%;">
                <br><br>
                <div class="center">
                  <div class="sig-name">${buildSignatoryName(reviewedByName)}</div>
                  <div class="sig-title">${buildSignatoryTitle(reviewedByTitle)}</div>
                </div>
              </td>
              <td style="width: 5%;">Date</td>
              <td colspan="3" style="width: 28%;">
                Final Rating:<br><br>
                <div class="center">
                  <div class="sig-name">${buildSignatoryName(finalRatingName)}</div>
                  <div class="sig-title">${buildSignatoryTitle(finalRatingTitle)}</div>
                </div>
              </td>
              <td style="width: 6%;">Date</td>
            </tr>
          </table>

          <div class="legend">
            Legend: 1 - Quantity &nbsp;&nbsp; 2 - Quality &nbsp;&nbsp; 3 - Timeliness &nbsp;&nbsp; 4 - Average
          </div>
        </div>
      </div>
      </div>
    </div>
  `;
}

export function buildOpcrDocumentHtml(record) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OPCR - ${escapeHtml(record?.office_name || 'Office')}</title>
  <style>${OPCR_DOCUMENT_STYLES}</style>
</head>
<body>
  ${buildOpcrDocumentBody(record)}
  <script>
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        window.focus();
        window.print();
      }, 250);
    });
  </script>
</body>
</html>`;
}
