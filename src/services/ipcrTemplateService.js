const DEFAULT_TEMPLATE_URL = `${process.env.PUBLIC_URL || ''}/templates/ipcr-template.html`;
const DEFAULT_OFFICE = 'MINES AND GEOSCIENCES BUREAU REGIONAL OFFICE NO. X';
const DEFAULT_GROUP_LABEL = 'PROGRAMS/OPERATIONS';
const NAME_LINE_FALLBACK = '____________________________';
const EMPTY_CELL = '&nbsp;';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function createItemId() {
  return `ipcr-item-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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
    return EMPTY_CELL;
  }

  return escapeHtml(normalizedValue).replace(/\r?\n/g, '<br>');
}

function formatLineValue(value) {
  const normalizedValue = String(value ?? '').trim();
  return normalizedValue ? escapeHtml(normalizedValue) : NAME_LINE_FALLBACK;
}

function normalizeDateValue(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).trim();

  if (!normalizedValue) {
    return null;
  }

  const parsedDate = new Date(normalizedValue.includes('T') ? normalizedValue : `${normalizedValue}T00:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function formatDateForTemplate(value) {
  const parsedDate = normalizeDateValue(value);

  if (!parsedDate) {
    return NAME_LINE_FALLBACK;
  }

  return escapeHtml(DATE_FORMATTER.format(parsedDate));
}

function formatScore(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '';
  }

  return numericValue.toFixed(2);
}

export function createIpcrItem(overrides = {}) {
  const itemId = overrides.id || createItemId();

  return {
    accomplishment: '',
    e2: '',
    groupLabel: '',
    id: itemId,
    output: '',
    programTitle: '',
    q1: '',
    remarks: '',
    sectionTitle: '',
    successIndicator: '',
    t3: '',
    ...overrides,
  };
}

export function isIpcrItemMeaningful(item = {}) {
  const textKeys = [
    'groupLabel',
    'programTitle',
    'sectionTitle',
    'output',
    'successIndicator',
    'accomplishment',
    'remarks',
  ];

  if (textKeys.some((key) => String(item?.[key] ?? '').trim() !== '')) {
    return true;
  }

  return ['q1', 'e2', 't3'].some((key) => {
    const rawValue = item?.[key];

    return rawValue !== '' && rawValue !== null && rawValue !== undefined;
  });
}

export function getMeaningfulIpcrItems(items = []) {
  return (Array.isArray(items) ? items : []).filter((item) => isIpcrItemMeaningful(item));
}

function getTodayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultPeriodCovered() {
  return `JANUARY TO DECEMBER ${new Date().getFullYear()}`;
}

export function createDefaultIpcrDraft(profile = {}, sessionUser = {}) {
  const employeeName =
    profile.fullName || sessionUser.name || sessionUser.username || sessionUser.email || '';
  const employeePosition = profile.positionOrRole || profile.role || sessionUser.role || 'Employee';
  const division = profile.departmentOrDivision || 'Unassigned Division';

  return {
    approvedByName: '',
    approvedByTitle: '',
    approvedDate: '',
    assessedByName: '',
    assessedByTitle: '',
    assessedDate: '',
    commentsAndRecommendations: '',
    discussedWithDate: '',
    discussedWithName: employeeName,
    discussedWithTitle: employeePosition,
    employeeName,
    employeePosition,
    finalRatingByDate: '',
    finalRatingByName: '',
    finalRatingByTitle: '',
    items: [createIpcrItem({ groupLabel: DEFAULT_GROUP_LABEL })],
    office: DEFAULT_OFFICE,
    periodCovered: getDefaultPeriodCovered(),
    rateeDate: getTodayInputValue(),
    reviewedByName: '',
    reviewedByTitle: '',
    reviewedDate: '',
    schemaVersion: 1,
    division,
  };
}

export function hydrateIpcrDraft(savedDraft, profile = {}, sessionUser = {}) {
  const defaultDraft = createDefaultIpcrDraft(profile, sessionUser);

  if (!savedDraft || typeof savedDraft !== 'object') {
    return defaultDraft;
  }

  const savedItems =
    Array.isArray(savedDraft.items) && savedDraft.items.length > 0
      ? savedDraft.items.map((item) => createIpcrItem(item))
      : defaultDraft.items;

  return {
    ...defaultDraft,
    ...savedDraft,
    items: savedItems,
  };
}

export function getIpcrDraftStorageKey(user = {}) {
  return `hris_ipcr_draft_${user?.role || 'guest'}_${user?.id || 'guest'}`;
}

export function loadIpcrDraft(storageKey) {
  if (typeof window === 'undefined' || !storageKey) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(storageKey);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (error) {
    return null;
  }
}

export function saveIpcrDraft(storageKey, draft = {}) {
  if (typeof window === 'undefined' || !storageKey) {
    return null;
  }

  const payload = {
    ...draft,
    savedAt: new Date().toISOString(),
  };

  window.localStorage.setItem(storageKey, JSON.stringify(payload));
  return payload;
}

export function computeIpcrItemAverage(item = {}) {
  const scores = ['q1', 'e2', 't3'].map((key) => Number(item?.[key]));

  if (scores.some((score) => !Number.isFinite(score))) {
    return null;
  }

  return Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2));
}

export function computeIpcrFinalAverage(items = []) {
  const averages = items
    .map((item) => computeIpcrItemAverage(item))
    .filter((value) => Number.isFinite(value));

  if (averages.length === 0) {
    return null;
  }

  return Number((averages.reduce((sum, value) => sum + value, 0) / averages.length).toFixed(2));
}

export function getIpcrAdjectivalRating(value) {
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

function buildPerformanceRows(items = []) {
  const normalizedItems = getMeaningfulIpcrItems(items);

  if (normalizedItems.length === 0) {
    return `
      <tr>
        <td colspan="8" class="empty-row">No IPCR performance items have been added yet.</td>
      </tr>
    `;
  }

  let previousGroupLabel = '';
  let previousProgramTitle = '';
  let previousSectionTitle = '';

  return normalizedItems
    .map((item) => {
      const rowMarkup = [];
      const groupLabel = String(item.groupLabel || '').trim();
      const programTitle = String(item.programTitle || '').trim();
      const sectionTitle = String(item.sectionTitle || '').trim();
      const averageRating = computeIpcrItemAverage(item);

      if (groupLabel && groupLabel !== previousGroupLabel) {
        rowMarkup.push(`
          <tr>
            <td colspan="8" class="program-header">${escapeHtml(groupLabel)}</td>
          </tr>
        `);
        previousGroupLabel = groupLabel;
        previousProgramTitle = '';
        previousSectionTitle = '';
      }

      if (programTitle && programTitle !== previousProgramTitle) {
        rowMarkup.push(`
          <tr>
            <td colspan="8" class="small-text"><strong>${escapeHtml(programTitle)}</strong></td>
          </tr>
        `);
        previousProgramTitle = programTitle;
        previousSectionTitle = '';
      }

      if (sectionTitle && sectionTitle !== previousSectionTitle) {
        rowMarkup.push(`
          <tr>
            <td colspan="8" class="section-title">${escapeHtml(sectionTitle)}</td>
          </tr>
        `);
        previousSectionTitle = sectionTitle;
      }

      rowMarkup.push(`
        <tr>
          <td class="output-cell">${formatMultilineText(item.output)}</td>
          <td class="small-text">${formatMultilineText(item.successIndicator)}</td>
          <td class="small-text">${formatMultilineText(item.accomplishment)}</td>
          <td class="centered">${escapeHtml(formatScore(item.q1)) || EMPTY_CELL}</td>
          <td class="centered">${escapeHtml(formatScore(item.e2)) || EMPTY_CELL}</td>
          <td class="centered">${escapeHtml(formatScore(item.t3)) || EMPTY_CELL}</td>
          <td class="centered">${escapeHtml(formatScore(averageRating)) || EMPTY_CELL}</td>
          <td class="small-text">${formatMultilineText(item.remarks)}</td>
        </tr>
      `);

      return rowMarkup.join('');
    })
    .join('');
}

export function buildIpcrApiPayload(draft = {}) {
  const meaningfulItems = getMeaningfulIpcrItems(draft.items);
  const finalAverageRating = computeIpcrFinalAverage(meaningfulItems);

  return {
    approved_by: {
      date: draft.approvedDate || '',
      name: draft.approvedByName || '',
      title: draft.approvedByTitle || '',
    },
    assessed_by: {
      date: draft.assessedDate || '',
      name: draft.assessedByName || '',
      title: draft.assessedByTitle || '',
    },
    comments_and_recommendations: draft.commentsAndRecommendations || '',
    discussed_with: {
      date: draft.discussedWithDate || '',
      name: draft.discussedWithName || '',
      title: draft.discussedWithTitle || '',
    },
    division: draft.division || '',
    employee_name: draft.employeeName || '',
    employee_position: draft.employeePosition || '',
    final_adjectival_rating: getIpcrAdjectivalRating(finalAverageRating),
    final_average_rating: finalAverageRating,
    final_rating_by: {
      date: draft.finalRatingByDate || '',
      name: draft.finalRatingByName || '',
      title: draft.finalRatingByTitle || '',
    },
    items: meaningfulItems.map((item) => ({
      accomplishment: item.accomplishment || '',
      average_rating: computeIpcrItemAverage(item),
      e2: item.e2 || '',
      group_label: item.groupLabel || '',
      output: item.output || '',
      program_title: item.programTitle || '',
      q1: item.q1 || '',
      remarks: item.remarks || '',
      section_title: item.sectionTitle || '',
      success_indicator: item.successIndicator || '',
      t3: item.t3 || '',
    })),
    office: draft.office || DEFAULT_OFFICE,
    period_covered: draft.periodCovered || '',
    ratee_date: draft.rateeDate || '',
    reviewed_by: {
      date: draft.reviewedDate || '',
      name: draft.reviewedByName || '',
      title: draft.reviewedByTitle || '',
    },
  };
}

function buildTemplateReplacements(draft = {}) {
  const payload = buildIpcrApiPayload(draft);

  return {
    approved_by_name: formatLineValue(payload.approved_by.name),
    approved_by_title: formatLineValue(payload.approved_by.title),
    approved_date: formatDateForTemplate(payload.approved_by.date),
    assessed_by_date: formatDateForTemplate(payload.assessed_by.date),
    assessed_by_name: formatLineValue(payload.assessed_by.name),
    assessed_by_title: formatLineValue(payload.assessed_by.title),
    comments_and_recommendations: formatMultilineText(payload.comments_and_recommendations),
    discussed_with_date: formatDateForTemplate(payload.discussed_with.date),
    discussed_with_name: formatLineValue(payload.discussed_with.name),
    discussed_with_title: formatLineValue(payload.discussed_with.title),
    division: escapeHtml(payload.division || ''),
    employee_name: formatLineValue(payload.employee_name),
    employee_position: formatLineValue(payload.employee_position),
    final_adjectival_rating: escapeHtml(payload.final_adjectival_rating),
    final_average_rating: escapeHtml(formatScore(payload.final_average_rating)) || EMPTY_CELL,
    final_rating_by_date: formatDateForTemplate(payload.final_rating_by.date),
    final_rating_by_name: formatLineValue(payload.final_rating_by.name),
    final_rating_by_title: formatLineValue(payload.final_rating_by.title),
    office: escapeHtml(payload.office || DEFAULT_OFFICE),
    performance_rows: buildPerformanceRows(payload.items),
    period_covered: escapeHtml(payload.period_covered || ''),
    ratee_date: formatDateForTemplate(payload.ratee_date),
    reviewed_by_name: formatLineValue(payload.reviewed_by.name),
    reviewed_by_title: formatLineValue(payload.reviewed_by.title),
    reviewed_date: formatDateForTemplate(payload.reviewed_by.date),
  };
}

function replaceTemplateTokens(templateHtml, replacements) {
  return Object.entries(replacements).reduce((nextTemplate, [key, value]) => (
    nextTemplate.split(`{{${key}}}`).join(String(value ?? ''))
  ), templateHtml);
}

function extractTemplateParts(html) {
  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const documentNode = parser.parseFromString(html, 'text/html');

    return {
      bodyHtml: documentNode.body.innerHTML,
      stylesText: Array.from(documentNode.querySelectorAll('style'))
        .map((node) => node.textContent || '')
        .join('\n'),
    };
  }

  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const styleMatches = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)];

  return {
    bodyHtml: bodyMatch?.[1] || html,
    stylesText: styleMatches.map((match) => match[1] || '').join('\n'),
  };
}

export async function fetchIpcrTemplate() {
  const response = await fetch(DEFAULT_TEMPLATE_URL, {
    credentials: 'same-origin',
  });

  if (!response.ok) {
    throw new Error('Unable to load the IPCR template right now.');
  }

  return response.text();
}

export function buildIpcrTemplatePreview(templateHtml, draft = {}) {
  const filledTemplate = replaceTemplateTokens(
    templateHtml,
    buildTemplateReplacements(draft),
  );
  const { bodyHtml, stylesText } = extractTemplateParts(filledTemplate);

  return {
    bodyHtml,
    fullHtml: filledTemplate,
    stylesText,
  };
}
