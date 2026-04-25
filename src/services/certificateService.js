import { api } from './api';

export const CERTIFICATE_CANVAS_DIMENSIONS = {
  height: 760,
  width: 1100,
};

export const CERTIFICATE_PLACEHOLDERS = [
  'employee_name',
  'position',
  'department',
  'award_title',
  'date_awarded',
  'company_name',
];

const TEMPLATE_STORAGE_KEY = 'hris_rewards_certificate_templates';
const CERTIFICATE_STORAGE_KEY = 'hris_rewards_employee_certificates';
const DEFAULT_COMPANY_NAME = 'Human Resource Information System';

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readStorage(key, fallbackValue) {
  if (!isBrowser()) {
    return fallbackValue;
  }

  try {
    const rawValue = window.localStorage.getItem(key);

    if (!rawValue) {
      return fallbackValue;
    }

    return JSON.parse(rawValue);
  } catch (error) {
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  if (!isBrowser()) {
    return value;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/\n/g, '&#10;');
}

function normalizeTextContent(value) {
  return String(value ?? '').replace(/\r\n/g, '\n');
}

function sortElements(elements = []) {
  return [...elements].sort((leftElement, rightElement) => {
    if (leftElement.zIndex === rightElement.zIndex) {
      return String(leftElement.id).localeCompare(String(rightElement.id));
    }

    return Number(leftElement.zIndex || 0) - Number(rightElement.zIndex || 0);
  });
}

function createTextElement(overrides = {}) {
  return {
    color: '#1f2937',
    content: 'New text',
    fontFamily: `'Georgia', 'Times New Roman', serif`,
    fontSize: 24,
    fontWeight: 500,
    height: 56,
    id: generateId('text'),
    letterSpacing: 0,
    lineHeight: 1.25,
    opacity: 1,
    rotation: 0,
    textAlign: 'center',
    type: 'text',
    width: 320,
    x: 390,
    y: 220,
    zIndex: 5,
    ...overrides,
  };
}

function createShapeElement(overrides = {}) {
  return {
    backgroundColor: '#f4ddbf',
    borderColor: '#d6a762',
    borderRadius: 24,
    borderWidth: 2,
    height: 120,
    id: generateId('shape'),
    opacity: 0.9,
    rotation: 0,
    shape: 'rectangle',
    type: 'shape',
    width: 220,
    x: 80,
    y: 80,
    zIndex: 1,
    ...overrides,
  };
}

export function createDefaultCertificateDesign() {
  return normalizeDesign({
    background: {
      color: '#fff9f2',
      image: '',
    },
    elements: [
      createShapeElement({
        backgroundColor: 'transparent',
        borderColor: '#d4af66',
        borderRadius: 0,
        borderWidth: 4,
        height: 690,
        opacity: 1,
        width: 1030,
        x: 35,
        y: 35,
        zIndex: 0,
      }),
      createShapeElement({
        backgroundColor: '#fdf3df',
        borderColor: '#e6d2a9',
        borderRadius: 28,
        borderWidth: 1,
        height: 135,
        opacity: 0.72,
        width: 370,
        x: 70,
        y: 70,
        zIndex: 1,
      }),
      createTextElement({
        color: '#8a5b1f',
        content: '{{company_name}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 22,
        fontWeight: 700,
        letterSpacing: 2,
        textAlign: 'left',
        width: 540,
        x: 80,
        y: 90,
        zIndex: 6,
      }),
      createTextElement({
        color: '#111827',
        content: 'Certificate of Recognition',
        fontFamily: `'Georgia', 'Times New Roman', serif`,
        fontSize: 54,
        fontWeight: 700,
        height: 70,
        textAlign: 'center',
        width: 920,
        x: 90,
        y: 150,
        zIndex: 7,
      }),
      createTextElement({
        color: '#5b6475',
        content: 'This award proudly celebrates exceptional service, commitment, and impact.',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 500,
        height: 40,
        textAlign: 'center',
        width: 760,
        x: 170,
        y: 232,
        zIndex: 7,
      }),
      createTextElement({
        color: '#8a5b1f',
        content: 'Presented to',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 700,
        letterSpacing: 3,
        width: 420,
        x: 340,
        y: 302,
        zIndex: 7,
      }),
      createTextElement({
        color: '#1f2937',
        content: '{{employee_name}}',
        fontFamily: `'Georgia', 'Times New Roman', serif`,
        fontSize: 48,
        fontWeight: 700,
        height: 70,
        width: 780,
        x: 160,
        y: 330,
        zIndex: 8,
      }),
      createTextElement({
        color: '#4b5563',
        content: '{{position}} • {{department}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 20,
        fontWeight: 600,
        width: 700,
        x: 200,
        y: 405,
        zIndex: 8,
      }),
      createTextElement({
        color: '#374151',
        content:
          'For earning the {{award_title}} award in recognition of outstanding performance and professional excellence.',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 21,
        fontWeight: 500,
        height: 90,
        width: 810,
        x: 145,
        y: 470,
        zIndex: 8,
      }),
      createTextElement({
        color: '#6b7280',
        content: 'Awarded on {{date_awarded}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 600,
        width: 360,
        x: 370,
        y: 604,
        zIndex: 8,
      }),
      createTextElement({
        color: '#8a5b1f',
        content: 'HR Recognition Committee',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 700,
        width: 320,
        x: 760,
        y: 650,
        zIndex: 8,
      }),
    ],
    height: CERTIFICATE_CANVAS_DIMENSIONS.height,
    name: 'Recognition Excellence',
    placeholders: CERTIFICATE_PLACEHOLDERS,
    width: CERTIFICATE_CANVAS_DIMENSIONS.width,
  });
}

function createModernSpotlightDesign() {
  const baseDesign = createDefaultCertificateDesign();

  return normalizeDesign({
    ...baseDesign,
    background: {
      color: '#f6f9ff',
      image: '',
    },
    elements: [
      createShapeElement({
        backgroundColor: '#20335b',
        borderColor: '#20335b',
        borderRadius: 36,
        borderWidth: 0,
        height: 230,
        opacity: 1,
        width: 280,
        x: 780,
        y: 40,
        zIndex: 0,
      }),
      createShapeElement({
        backgroundColor: 'transparent',
        borderColor: '#8db0ff',
        borderRadius: 0,
        borderWidth: 4,
        height: 690,
        opacity: 1,
        width: 1030,
        x: 35,
        y: 35,
        zIndex: 1,
      }),
      createTextElement({
        color: '#20335b',
        content: '{{company_name}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 22,
        fontWeight: 800,
        letterSpacing: 4,
        textAlign: 'left',
        width: 580,
        x: 80,
        y: 86,
        zIndex: 5,
      }),
      createTextElement({
        color: '#10203f',
        content: 'Excellence Spotlight Certificate',
        fontFamily: `'Georgia', 'Times New Roman', serif`,
        fontSize: 50,
        fontWeight: 700,
        height: 70,
        width: 840,
        x: 80,
        y: 164,
        zIndex: 5,
      }),
      createTextElement({
        color: '#52627f',
        content:
          'Celebrating the people who elevate our culture through performance, leadership, and collaboration.',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 500,
        height: 50,
        textAlign: 'left',
        width: 700,
        x: 82,
        y: 234,
        zIndex: 5,
      }),
      createTextElement({
        color: '#1d355d',
        content: '{{employee_name}}',
        fontFamily: `'Georgia', 'Times New Roman', serif`,
        fontSize: 52,
        fontWeight: 700,
        height: 70,
        textAlign: 'left',
        width: 730,
        x: 82,
        y: 344,
        zIndex: 6,
      }),
      createTextElement({
        color: '#60708f',
        content: '{{position}} | {{department}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 19,
        fontWeight: 700,
        height: 36,
        textAlign: 'left',
        width: 700,
        x: 82,
        y: 418,
        zIndex: 6,
      }),
      createTextElement({
        color: '#334155',
        content:
          'Recognized for the {{award_title}} distinction and the impact delivered on behalf of {{company_name}}.',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 20,
        fontWeight: 500,
        height: 92,
        textAlign: 'left',
        width: 720,
        x: 82,
        y: 478,
        zIndex: 6,
      }),
      createTextElement({
        color: '#1d355d',
        content: '{{date_awarded}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 18,
        fontWeight: 700,
        height: 30,
        width: 220,
        x: 82,
        y: 646,
        zIndex: 6,
      }),
      createTextElement({
        color: '#d8e2ff',
        content: '{{award_title}}',
        fontFamily: `'Trebuchet MS', 'Segoe UI', sans-serif`,
        fontSize: 24,
        fontWeight: 700,
        height: 80,
        width: 220,
        x: 815,
        y: 120,
        zIndex: 7,
      }),
    ],
    name: 'Modern Spotlight',
  });
}

function createSeedTemplates() {
  const createdAt = new Date().toISOString();

  return [
    {
      created_at: createdAt,
      created_by: 'system',
      id: 'template_seed_recognition_excellence',
      template_design_json: createDefaultCertificateDesign(),
      template_name: 'Recognition Excellence',
      updated_at: createdAt,
    },
    {
      created_at: createdAt,
      created_by: 'system',
      id: 'template_seed_modern_spotlight',
      template_design_json: createModernSpotlightDesign(),
      template_name: 'Modern Spotlight',
      updated_at: createdAt,
    },
  ];
}

function ensureTemplateSeedData() {
  const currentTemplates = readStorage(TEMPLATE_STORAGE_KEY, []);

  if (Array.isArray(currentTemplates) && currentTemplates.length > 0) {
    return currentTemplates;
  }

  return writeStorage(TEMPLATE_STORAGE_KEY, createSeedTemplates());
}

export function normalizeDesign(design) {
  const baseDesign = design || {};
  const width = Number(baseDesign.width) || CERTIFICATE_CANVAS_DIMENSIONS.width;
  const height = Number(baseDesign.height) || CERTIFICATE_CANVAS_DIMENSIONS.height;
  const background = {
    color: baseDesign.background?.color || '#ffffff',
    image: baseDesign.background?.image || '',
  };
  const elements = Array.isArray(baseDesign.elements)
    ? baseDesign.elements.map((element, index) => {
        const baseElement = {
          height: Number(element.height) || 60,
          id: element.id || generateId(element.type || 'element'),
          opacity:
            typeof element.opacity === 'number'
              ? Math.max(0.1, Math.min(1, element.opacity))
              : 1,
          rotation: Number(element.rotation) || 0,
          type: element.type || 'text',
          width: Number(element.width) || 180,
          x: Number(element.x) || 0,
          y: Number(element.y) || 0,
          zIndex:
            typeof element.zIndex === 'number' ? element.zIndex : index + 1,
        };

        if (baseElement.type === 'shape') {
          return {
            ...baseElement,
            backgroundColor: element.backgroundColor || '#e5e7eb',
            borderColor: element.borderColor || '#cbd5e1',
            borderRadius:
              typeof element.borderRadius === 'number' ? element.borderRadius : 18,
            borderWidth:
              typeof element.borderWidth === 'number' ? element.borderWidth : 1,
            shape: element.shape === 'circle' ? 'circle' : 'rectangle',
          };
        }

        if (baseElement.type === 'image') {
          return {
            ...baseElement,
            borderColor: element.borderColor || '#d7dbe5',
            borderRadius:
              typeof element.borderRadius === 'number' ? element.borderRadius : 0,
            borderWidth:
              typeof element.borderWidth === 'number' ? element.borderWidth : 0,
            objectFit: element.objectFit || 'contain',
            src: element.src || '',
          };
        }

        return {
          ...baseElement,
          color: element.color || '#111827',
          content: normalizeTextContent(element.content || 'New text'),
          fontFamily:
            element.fontFamily || `'Georgia', 'Times New Roman', serif`,
          fontSize: Number(element.fontSize) || 24,
          fontWeight: Number(element.fontWeight) || 500,
          letterSpacing: Number(element.letterSpacing) || 0,
          lineHeight: Number(element.lineHeight) || 1.25,
          textAlign: ['left', 'center', 'right'].includes(element.textAlign)
            ? element.textAlign
            : 'center',
        };
      })
    : [];

  return {
    background,
    elements: sortElements(elements),
    height,
    name: baseDesign.name || 'Untitled Template',
    placeholders: CERTIFICATE_PLACEHOLDERS,
    width,
  };
}

export function buildPlaceholderMap({
  companyName = DEFAULT_COMPANY_NAME,
  employee = {},
  reward = {},
} = {}) {
  const safeEmployee = employee ?? {};
  const safeReward = reward ?? {};
  const safeCompanyName = companyName ?? DEFAULT_COMPANY_NAME;
  const awardDate =
    safeReward.award_date ||
    safeReward.date_awarded ||
    safeReward.dateAwarded ||
    new Date().toISOString().slice(0, 10);
  const parsedDate = new Date(`${awardDate}T12:00:00`);
  const formattedDate = Number.isNaN(parsedDate.getTime())
    ? awardDate
    : new Intl.DateTimeFormat('en-PH', {
        dateStyle: 'long',
      }).format(parsedDate);

  return {
    award_title:
      safeReward.reward_title ||
      safeReward.award_title ||
      safeReward.title ||
      'Employee Recognition',
    company_name: safeCompanyName,
    date_awarded: formattedDate,
    department:
      safeEmployee.division ||
      safeEmployee.department ||
      safeReward.department ||
      'Department not set',
    employee_name:
      safeEmployee.full_name ||
      safeEmployee.employee_name ||
      safeReward.employee_name ||
      'Employee Name',
    position:
      safeEmployee.designation ||
      safeEmployee.position ||
      safeReward.position ||
      'Position not set',
  };
}

export function interpolateTemplateVariables(value, variables = {}) {
  return String(value ?? '').replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, key) => {
    const normalizedKey = String(key || '').toLowerCase();
    return variables[normalizedKey] ?? '';
  });
}

export function resolveDesignWithVariables(design, variables) {
  const normalizedDesign = normalizeDesign(design);

  return {
    ...normalizedDesign,
    elements: normalizedDesign.elements.map((element) =>
      element.type === 'text'
        ? {
            ...element,
            content: interpolateTemplateVariables(element.content, variables),
          }
        : element,
    ),
  };
}

function estimateTextWidth(text, fontSize, letterSpacing = 0) {
  const normalizedText = String(text ?? '');

  if (!normalizedText) {
    return 0;
  }

  return (
    normalizedText.length * fontSize * 0.56 +
    Math.max(0, normalizedText.length - 1) * Number(letterSpacing || 0)
  );
}

function wrapTextLine(line, maxWidth, fontSize, letterSpacing = 0) {
  const normalizedLine = String(line ?? '').trim();

  if (!normalizedLine) {
    return [''];
  }

  const words = normalizedLine.split(/\s+/);
  const wrappedLines = [];
  let currentLine = '';

  words.forEach((word) => {
    const candidateLine = currentLine ? `${currentLine} ${word}` : word;

    if (estimateTextWidth(candidateLine, fontSize, letterSpacing) <= maxWidth) {
      currentLine = candidateLine;
      return;
    }

    if (currentLine) {
      wrappedLines.push(currentLine);
      currentLine = '';
    }

    if (estimateTextWidth(word, fontSize, letterSpacing) <= maxWidth) {
      currentLine = word;
      return;
    }

    let chunk = '';

    word.split('').forEach((character) => {
      const candidateChunk = `${chunk}${character}`;

      if (estimateTextWidth(candidateChunk, fontSize, letterSpacing) <= maxWidth) {
        chunk = candidateChunk;
        return;
      }

      if (chunk) {
        wrappedLines.push(chunk);
      }

      chunk = character;
    });

    currentLine = chunk;
  });

  if (currentLine) {
    wrappedLines.push(currentLine);
  }

  return wrappedLines.length > 0 ? wrappedLines : [''];
}

function wrapTextContent(content, maxWidth, fontSize, letterSpacing = 0) {
  return String(content ?? '')
    .split('\n')
    .flatMap((line) => wrapTextLine(line, maxWidth, fontSize, letterSpacing));
}

function renderTextElement(element) {
  const padding = 8;
  const maxWidth = Math.max(24, element.width - padding * 2);
  const wrappedLines = wrapTextContent(
    element.content,
    maxWidth,
    element.fontSize,
    element.letterSpacing,
  );
  const lineHeightPx = element.fontSize * element.lineHeight;
  const totalTextHeight = wrappedLines.length * lineHeightPx;
  const startY = element.y + Math.max(0, (element.height - totalTextHeight) / 2);
  const textAnchor =
    element.textAlign === 'left'
      ? 'start'
      : element.textAlign === 'right'
        ? 'end'
        : 'middle';
  const textX =
    element.textAlign === 'left'
      ? element.x + padding
      : element.textAlign === 'right'
        ? element.x + element.width - padding
        : element.x + element.width / 2;
  const lineMarkup = wrappedLines
    .map(
      (line, index) =>
        `<tspan x="${textX}" y="${startY + index * lineHeightPx}">${escapeHtml(
          line || ' ',
        )}</tspan>`,
    )
    .join('');

  return `
    <g
      opacity="${element.opacity}"
      transform="rotate(${element.rotation} ${element.x + element.width / 2} ${element.y + element.height / 2})"
    >
      <text
        fill="${escapeAttribute(element.color)}"
        font-family="${escapeAttribute(element.fontFamily)}"
        font-size="${element.fontSize}"
        font-weight="${element.fontWeight}"
        letter-spacing="${element.letterSpacing}"
        text-anchor="${textAnchor}"
        dominant-baseline="hanging"
      >
        ${lineMarkup}
      </text>
    </g>
  `;
}

function renderShapeElement(element) {
  const shapeProps =
    element.shape === 'circle'
      ? `rx="${Math.min(element.width, element.height) / 2}" ry="${
          Math.min(element.width, element.height) / 2
        }"`
      : `rx="${element.borderRadius}" ry="${element.borderRadius}"`;

  return `
    <rect
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      fill="${escapeAttribute(element.backgroundColor)}"
      stroke="${escapeAttribute(element.borderColor)}"
      stroke-width="${element.borderWidth}"
      opacity="${element.opacity}"
      transform="rotate(${element.rotation} ${element.x + element.width / 2} ${element.y + element.height / 2})"
      ${shapeProps}
    />
  `;
}

function renderImageElement(element) {
  const hasBorder = Number(element.borderWidth) > 0;

  if (!element.src) {
    return `
      <rect
        x="${element.x}"
        y="${element.y}"
        width="${element.width}"
        height="${element.height}"
        fill="#f3f4f6"
        stroke="${escapeAttribute(element.borderColor)}"
        stroke-width="${element.borderWidth}"
        opacity="${element.opacity}"
        rx="${element.borderRadius}"
        ry="${element.borderRadius}"
      />
    `;
  }

  return `
    <g opacity="${element.opacity}" transform="rotate(${element.rotation} ${
      element.x + element.width / 2
    } ${element.y + element.height / 2})">
      ${
        hasBorder
          ? `<rect
        x="${element.x}"
        y="${element.y}"
        width="${element.width}"
        height="${element.height}"
        fill="transparent"
        stroke="${escapeAttribute(element.borderColor)}"
        stroke-width="${element.borderWidth}"
        rx="${element.borderRadius}"
        ry="${element.borderRadius}"
      />`
          : ''
      }
      <image
        href="${escapeAttribute(element.src)}"
        x="${element.x}"
        y="${element.y}"
        width="${element.width}"
        height="${element.height}"
        preserveAspectRatio="xMidYMid ${element.objectFit === 'cover' ? 'slice' : 'meet'}"
        clip-path="inset(0 round ${element.borderRadius}px)"
      />
    </g>
  `;
}

export function renderDesignToSvg(design, variables = {}) {
  const resolvedDesign = resolveDesignWithVariables(design, variables);
  const backgroundImageMarkup = resolvedDesign.background.image
    ? `<image href="${escapeAttribute(
        resolvedDesign.background.image,
      )}" x="0" y="0" width="${resolvedDesign.width}" height="${
        resolvedDesign.height
      }" preserveAspectRatio="xMidYMid slice" />`
    : '';
  const elementsMarkup = sortElements(resolvedDesign.elements)
    .map((element) => {
      if (element.type === 'shape') {
        return renderShapeElement(element);
      }

      if (element.type === 'image') {
        return renderImageElement(element);
      }

      return renderTextElement(element);
    })
    .join('\n');

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${resolvedDesign.width}" height="${
      resolvedDesign.height
    }" viewBox="0 0 ${resolvedDesign.width} ${resolvedDesign.height}">
      <rect width="100%" height="100%" fill="${escapeAttribute(
        resolvedDesign.background.color,
      )}" />
      ${backgroundImageMarkup}
      ${elementsMarkup}
    </svg>
  `.trim();
}

export function createSvgDataUrl(svgMarkup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

async function createPngDataUrlFromSvg(svgMarkup, width, height) {
  if (!isBrowser()) {
    throw new Error('PNG export is only available in the browser.');
  }

  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');

      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas export is not available.'));
        return;
      }

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to render the certificate image.'));
    };

    image.src = url;
  });
}

function triggerBrowserDownload(dataUrl, fileName) {
  if (!isBrowser()) {
    return;
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function saveTemplate({
  createdBy = 'Admin',
  design,
  id,
  templateName,
}) {
  const templates = ensureTemplateSeedData();
  const normalizedDesign = normalizeDesign({
    ...design,
    name: templateName || design?.name || 'Untitled Template',
  });
  const now = new Date().toISOString();
  const existingTemplate = templates.find((template) => template.id === id);
  const nextTemplate = {
    created_at: existingTemplate?.created_at || now,
    created_by: existingTemplate?.created_by || createdBy,
    id: existingTemplate?.id || id || generateId('template'),
    template_design_json: normalizedDesign,
    template_name: templateName || normalizedDesign.name || 'Untitled Template',
    updated_at: now,
  };
  const nextTemplates = existingTemplate
    ? templates.map((template) =>
        template.id === existingTemplate.id ? nextTemplate : template,
      )
    : [nextTemplate, ...templates];

  writeStorage(TEMPLATE_STORAGE_KEY, nextTemplates);

  return nextTemplate;
}

export async function loadTemplates() {
  return ensureTemplateSeedData()
    .map((template) => ({
      ...template,
      template_design_json: normalizeDesign(template.template_design_json),
    }))
    .sort((leftTemplate, rightTemplate) =>
      String(rightTemplate.updated_at).localeCompare(String(leftTemplate.updated_at)),
    );
}

export async function loadTemplate(templateId) {
  const templates = await loadTemplates();
  return templates.find((template) => template.id === templateId) || null;
}

export async function generateCertificateFile({
  companyName = DEFAULT_COMPANY_NAME,
  employee,
  reward,
  templateDesign,
}) {
  const variables = buildPlaceholderMap({
    companyName,
    employee,
    reward,
  });
  const svgMarkup = renderDesignToSvg(templateDesign, variables);

  return {
    html: svgMarkup,
    renderedDesign: resolveDesignWithVariables(templateDesign, variables),
    svgDataUrl: createSvgDataUrl(svgMarkup),
    svgMarkup,
    variables,
  };
}

export async function downloadCertificate({
  companyName = DEFAULT_COMPANY_NAME,
  employee,
  fileName = 'employee-certificate',
  format = 'png',
  reward,
  templateDesign,
}) {
  const generatedCertificate = await generateCertificateFile({
    companyName,
    employee,
    reward,
    templateDesign,
  });

  if (format === 'svg') {
    triggerBrowserDownload(
      generatedCertificate.svgDataUrl,
      `${fileName.replace(/\s+/g, '-').toLowerCase()}.svg`,
    );

    return {
      ...generatedCertificate,
      format: 'svg',
    };
  }

  if (format === 'pdf') {
    if (!isBrowser()) {
      throw new Error('PDF export is only available in the browser.');
    }

    const previewWindow = window.open('', '_blank', 'noopener,noreferrer');

    if (!previewWindow) {
      throw new Error('Please allow pop-ups to print the certificate as PDF.');
    }

    previewWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(fileName)}</title>
          <style>
            body {
              margin: 0;
              min-height: 100vh;
              display: grid;
              place-items: center;
              background: #eef2ff;
              font-family: 'Segoe UI', sans-serif;
            }
            svg {
              width: min(96vw, 1100px);
              height: auto;
              box-shadow: 0 18px 48px rgba(15, 23, 42, 0.16);
              background: #fff;
            }
          </style>
        </head>
        <body>${generatedCertificate.svgMarkup}</body>
      </html>
    `);
    previewWindow.document.close();
    previewWindow.focus();
    window.setTimeout(() => {
      previewWindow.print();
    }, 150);

    return {
      ...generatedCertificate,
      format: 'pdf',
    };
  }

  const pngDataUrl = await createPngDataUrlFromSvg(
    generatedCertificate.svgMarkup,
    CERTIFICATE_CANVAS_DIMENSIONS.width,
    CERTIFICATE_CANVAS_DIMENSIONS.height,
  );

  triggerBrowserDownload(
    pngDataUrl,
    `${fileName.replace(/\s+/g, '-').toLowerCase()}.png`,
  );

  return {
    ...generatedCertificate,
    format: 'png',
    pngDataUrl,
  };
}

export async function attachToEmployeeRecord({
  employeeId,
  generatedFilePath = '',
  metadata = {},
  rewardId = null,
  templateId = null,
}) {
  const certificates = readStorage(CERTIFICATE_STORAGE_KEY, []);
  const now = new Date().toISOString();
  const nextCertificate = {
    created_at: now,
    date_awarded: metadata.date_awarded || metadata.award_date || now.slice(0, 10),
    employee_id: employeeId,
    generated_file_path: generatedFilePath,
    id: generateId('certificate'),
    reward_id: rewardId,
    template_id: templateId,
    template_snapshot: metadata.template_snapshot || null,
    variables: metadata.variables || {},
  };

  writeStorage(CERTIFICATE_STORAGE_KEY, [nextCertificate, ...certificates]);
  return nextCertificate;
}

export async function fetchEmployeeCertificates(employeeId) {
  const certificates = readStorage(CERTIFICATE_STORAGE_KEY, []);

  if (employeeId == null) {
    return certificates;
  }

  return certificates.filter(
    (certificate) => String(certificate.employee_id) === String(employeeId),
  );
}

export async function fetchCertificateSummary() {
  const certificates = await fetchEmployeeCertificates();

  return {
    certificates,
    totalCertificates: certificates.length,
  };
}

export async function fetchEmployeesForCertificates() {
  try {
    const response = await api.get('/employees.php');
    return Array.isArray(response.data?.employees) ? response.data.employees : [];
  } catch (error) {
    return [];
  }
}

const certificateService = {
  attachToEmployeeRecord,
  buildPlaceholderMap,
  createDefaultCertificateDesign,
  createSvgDataUrl,
  downloadCertificate,
  fetchCertificateSummary,
  fetchEmployeeCertificates,
  fetchEmployeesForCertificates,
  generateCertificateFile,
  interpolateTemplateVariables,
  loadTemplate,
  loadTemplates,
  normalizeDesign,
  renderDesignToSvg,
  resolveDesignWithVariables,
  saveTemplate,
};

export default certificateService;
