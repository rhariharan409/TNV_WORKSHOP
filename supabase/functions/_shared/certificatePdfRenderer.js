// Shared Certificate PDF Layout & Drawing Engine
// Imported directly by BOTH the React frontend (Vite/Vitest/Node) and the Supabase Edge Function (Deno).
// Single source of truth for:
//   - Uploaded 1536x1024 (3:2) certificate base template coordinates & shrink-to-fit rules
//   - Default TNV built-in certificate drawing function
//   - WinAnsi/PDF font character safety validation (e.g., blocks Tamil/non-Latin characters safely)

export const CERTIFICATE_BASE_DIMENSIONS = {
  width: 1536,
  height: 1024,
  aspectRatio: 1536 / 1024, // 1.5 (3:2)
  aspectTolerance: 0.02, // +/- 2%
  pageWidthMm: 297,
  pageHeightMm: 198, // Exact 3:2 ratio matching 1536x1024
};

export const CERTIFICATE_BASE_POSITIONS = {
  studentName: {
    key: 'studentName',
    label: 'Student Name',
    xPct: 50,
    yPct: 55.3,
    maxWidthPct: 72,
    fontFamily: 'times',
    fontStyle: 'bolditalic',
    initialFontSizePt: 27,
    minFontSizePt: 11,
    colorRgb: [15, 23, 42],
  },
  courseName: {
    key: 'courseName',
    label: 'Course Name',
    xPct: 50,
    yPct: 72.7,
    maxWidthPct: 70,
    fontFamily: 'times',
    fontStyle: 'bold',
    initialFontSizePt: 18,
    minFontSizePt: 9,
    colorRgb: [27, 107, 58],
  },
  completionDate: {
    key: 'completionDate',
    label: 'Completion Date',
    xPct: 55.7,
    yPct: 80.8,
    maxWidthPct: 13.5,
    fontFamily: 'helvetica',
    fontStyle: 'bold',
    initialFontSizePt: 10.5,
    minFontSizePt: 6,
    colorRgb: [30, 41, 59],
  },
  gradeAndPlace: {
    key: 'gradeAndPlace',
    label: 'Grade & Place',
    xPct: 50,
    yPct: 88.5,
    maxWidthPct: 60,
    fontFamily: 'helvetica',
    fontStyle: 'bold',
    initialFontSizePt: 11.5,
    minFontSizePt: 7,
    colorRgb: [30, 41, 59],
  },
  certificateNumber: {
    key: 'certificateNumber',
    label: 'Certificate Number',
    xPct: 50,
    yPct: 92.8,
    maxWidthPct: 50,
    fontFamily: 'courier',
    fontStyle: 'bold',
    initialFontSizePt: 10,
    minFontSizePt: 6.5,
    colorRgb: [71, 85, 105],
  },
};

export const CERTIFICATE_DEFAULT_ACADEMY_NAME = 'TNV WORKSHOP ACADEMY';
export const CERTIFICATE_DEFAULT_SUBTITLE =
  'TAMIL NADU VOLUNTEERS • CENTRE OF SYSTEMS & SOFTWARE EXCELLENCE';
export const CERTIFICATE_DEFAULT_BADGE_TITLE =
  'Certificate of Industry Excellence & Completion';
export const CERTIFICATE_DEFAULT_SIGNATORY_NAME = 'Authorized Signatory';
export const CERTIFICATE_DEFAULT_SIGNATORY_TITLE = 'Program Director';

export const CERTIFICATE_THEMES = {
  classic: {
    id: 'classic',
    label: 'Classic Royal',
    cardClass: 'border-4 border-slate-200 bg-white',
    badgeClass: 'bg-emerald-50 border border-emerald-200 text-emerald-800',
    academyColorHex: [6, 95, 70],
    titleColorHex: [4, 120, 87],
    borderPrimaryHex: [226, 232, 240],
    borderSecondaryHex: [209, 250, 229],
    badgeBgHex: [236, 253, 245],
    badgeBorderHex: [167, 243, 208],
    badgeTextHex: [6, 95, 70],
    underlineHex: [5, 150, 105],
    pillBgHex: [236, 253, 245],
    pillBorderHex: [167, 243, 208],
    pillTextHex: [6, 95, 70],
    hasWavyCorners: true,
  },
  modern: {
    id: 'modern',
    label: 'Modern Emerald',
    cardClass: 'border-4 border-emerald-600 bg-gradient-to-b from-emerald-50/30 via-white to-white',
    badgeClass: 'bg-emerald-600 text-white shadow-xs',
    academyColorHex: [6, 95, 70],
    titleColorHex: [4, 120, 87],
    borderPrimaryHex: [5, 150, 105],
    borderSecondaryHex: [16, 185, 129],
    badgeBgHex: [5, 150, 105],
    badgeBorderHex: [5, 150, 105],
    badgeTextHex: [255, 255, 255],
    underlineHex: [5, 150, 105],
    pillBgHex: [236, 253, 245],
    pillBorderHex: [167, 243, 208],
    pillTextHex: [6, 95, 70],
    hasWavyCorners: false,
  },
  executive: {
    id: 'executive',
    label: 'Executive Gold',
    cardClass: 'border-8 border-amber-500/80 bg-white ring-4 ring-amber-200/50',
    badgeClass: 'bg-amber-100 text-amber-900 border border-amber-300',
    academyColorHex: [6, 95, 70],
    titleColorHex: [180, 83, 9],
    borderPrimaryHex: [245, 158, 11],
    borderSecondaryHex: [253, 230, 138],
    badgeBgHex: [254, 243, 199],
    badgeBorderHex: [252, 211, 77],
    badgeTextHex: [120, 53, 15],
    underlineHex: [217, 119, 6],
    pillBgHex: [255, 251, 235],
    pillBorderHex: [252, 211, 77],
    pillTextHex: [120, 53, 15],
    hasWavyCorners: false,
  },
  minimalist: {
    id: 'minimalist',
    label: 'Clean Tech',
    cardClass: 'border-2 border-slate-900 bg-white',
    badgeClass: 'bg-slate-900 text-white',
    academyColorHex: [15, 23, 42],
    titleColorHex: [15, 23, 42],
    borderPrimaryHex: [15, 23, 42],
    borderSecondaryHex: [203, 213, 225],
    badgeBgHex: [15, 23, 42],
    badgeBorderHex: [15, 23, 42],
    badgeTextHex: [255, 255, 255],
    underlineHex: [15, 23, 42],
    pillBgHex: [248, 250, 252],
    pillBorderHex: [203, 213, 225],
    pillTextHex: [15, 23, 42],
    hasWavyCorners: false,
  },
};

export function resolveCourseTemplateWithFallback(
  templates = [],
  courseTemplateId = null,
  fallbackTemplate = null
) {
  if (courseTemplateId && Array.isArray(templates) && templates.length > 0) {
    const matched = templates.find((t) => t.id === courseTemplateId);
    if (matched) return matched;
  }
  if (fallbackTemplate) {
    return fallbackTemplate;
  }
  if (!Array.isArray(templates) || templates.length === 0) return null;
  return (
    templates.find((t) => !t.file_path && t.is_active) ||
    templates.find((t) => !t.file_path) ||
    null
  );
}

export function normalizeCertificateLayout(layout) {
  if (layout === 'modern' || layout === 'executive' || layout === 'minimalist') {
    return layout;
  }
  return 'classic';
}

export function computeCertificateScoreAndGrade(overallScore, explicitGrade) {
  const hasScore =
    overallScore !== undefined &&
    overallScore !== null &&
    String(overallScore).trim() !== '' &&
    Number.isFinite(Number(overallScore));

  const score = hasScore
    ? Math.max(0, Math.min(100, Math.round(Number(overallScore))))
    : null;

  const grade =
    explicitGrade && String(explicitGrade).trim()
      ? String(explicitGrade).trim()
      : null;

  return { score, grade };
}

export function validateCertificateData(data) {
  const errors = [];
  if (!data?.studentName || !String(data.studentName).trim()) errors.push('studentName is required');
  if (!data?.workshopTitle || !String(data.workshopTitle).trim()) errors.push('workshopTitle is required');
  if (!data?.certificateNumber || !String(data.certificateNumber).trim()) errors.push('certificateNumber is required');
  if (!data?.issueDate || !String(data.issueDate).trim()) errors.push('issueDate is required');
  if (data?.overallScore !== undefined && data?.overallScore !== null && Number.isNaN(Number(data.overallScore))) {
    errors.push('overallScore must be a valid number');
  }
  return { valid: errors.length === 0, errors };
}

export function formatBatchCertificateDateRange(startsOn, endsOn, timezone = 'Asia/Kolkata') {
  if (!startsOn || !endsOn) return '';
  try {
    const start = new Date(startsOn);
    const end = new Date(endsOn);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';
    const fmt = new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone || 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    return `${fmt.format(start)} - ${fmt.format(end)}`;
  } catch {
    return '';
  }
}

export function formatGradeAndPlaceLine(grade, place, creditsScore = null) {
  const cleanGrade = (grade || '').trim();
  const cleanPlace = (place || '').trim();
  const cleanCredits = (creditsScore || '').trim();
  const parts = [];
  if (cleanGrade) parts.push(`Grade: ${cleanGrade}`);
  if (cleanPlace) parts.push(`Place: ${cleanPlace}`);
  if (cleanCredits) parts.push(`Credits: ${cleanCredits}`);
  return parts.join(' | ');
}

export function formatCompletionDateOneLine(dateStr) {
  const raw = (dateStr || '').trim();
  if (!raw) return '';
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const day = isoMatch[3].padStart(2, '0');
    const month = isoMatch[2].padStart(2, '0');
    const year = isoMatch[1];
    return `${day}-${month}-${year}`;
  }
  return raw.replace(/\s+/g, ' ');
}

export function validateUploadedTemplateDimensions(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return {
      valid: false,
      ratio: 0,
      expectedRatio: CERTIFICATE_BASE_DIMENSIONS.aspectRatio,
      deviationPct: 100,
      error: 'Could not read template image dimensions.',
    };
  }
  const ratio = width / height;
  const expected = CERTIFICATE_BASE_DIMENSIONS.aspectRatio;
  const deviation = Math.abs(ratio - expected) / expected;
  const deviationPct = Math.round(deviation * 10000) / 100;
  if (deviation > CERTIFICATE_BASE_DIMENSIONS.aspectTolerance) {
    return {
      valid: false,
      ratio,
      expectedRatio: expected,
      deviationPct,
      error: `Image aspect ratio must be 3:2 (1536x1024 recommended, max 2% deviation). Uploaded image is ${width}x${height} (ratio ${ratio.toFixed(3)}:1, ${deviationPct}% off).`,
    };
  }
  return {
    valid: true,
    ratio,
    expectedRatio: expected,
    deviationPct,
    error: null,
  };
}

// Standard PDF WinAnsi characters supported by jsPDF's built-in Helvetica, Times, and Courier fonts.
const EXTRA_WINANSI_CODEPOINTS = new Set([
  0x2013, // – en dash
  0x2014, // — em dash
  0x2018, // ‘ left single quote
  0x2019, // ’ right single quote
  0x201c, // “ left double quote
  0x201d, // ” right double quote
  0x2022, // • bullet
  0x2026, // … ellipsis
]);

export function isWinAnsiSupportedChar(ch) {
  const code = ch.codePointAt(0);
  if (code === undefined) return true;
  if (code === 0x09 || code === 0x0a || code === 0x0d) return true;
  if (code >= 0x20 && code <= 0x7e) return true;
  if (code >= 0xa0 && code <= 0xff) return true;
  return EXTRA_WINANSI_CODEPOINTS.has(code);
}

/**
 * Checks whether every text value drawn onto the PDF can be rendered accurately by the
 * PDF font (WinAnsi / Latin-1). Blocks Tamil / non-Latin scripts before producing a broken PDF.
 */
export function validatePdfRenderableCharacters(data) {
  const fieldsToInspect = [
    ['Student name', data?.studentName],
    ['Course name', data?.workshopTitle],
    ['Batch name', data?.batchName],
    ['Batch dates', data?.batchDateRange],
    ['Credits score', data?.creditsScore],
    ['Certificate number', data?.certificateNumber],
    ['Completion date', data?.completionDate],
    ['Issue date', data?.issueDate],
    ['Grade', data?.grade],
    ['Place', data?.place],
    ['College name', data?.collegeName],
    ['Department', data?.department],
    ['Signatory name', data?.signatoryName],
    ['Signatory title', data?.signatoryTitle],
    ['Badge title', data?.badgeTitle],
  ];

  const invalidFields = [];
  for (const [label, rawVal] of fieldsToInspect) {
    if (rawVal === undefined || rawVal === null) continue;
    const str = String(rawVal);
    const badChars = Array.from(str).filter((ch) => !isWinAnsiSupportedChar(ch));
    if (badChars.length > 0) {
      invalidFields.push({
        field: label,
        value: str,
        badChars: Array.from(new Set(badChars)).join(' '),
      });
    }
  }

  if (invalidFields.length === 0) {
    return { valid: true, invalidFields: [], message: null };
  }

  const summary = invalidFields
    .map((f) => `${f.field} ("${f.value}") contains unsupported non-Latin characters [${f.badChars}]`)
    .join('; ');

  return {
    valid: false,
    invalidFields,
    message: `Certificate PDF cannot be generated because the PDF font does not support non-Latin characters (such as Tamil): ${summary}. Update the field to Latin/English characters and retry.`,
  };
}

export function fitPdfSingleLineFontSize(doc, text, maxWidthMm, initialPt, minPt) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return initialPt;
  let size = initialPt;
  doc.setFontSize(size);
  while (doc.getTextWidth(clean) > maxWidthMm && size > minPt) {
    size = Math.round((size - 0.5) * 10) / 10;
    doc.setFontSize(size);
  }
  return size;
}

/**
 * SINGLE shared drawing function for uploaded 3:2 templates (browser preview, browser PDF, and Edge Function).
 */
export function drawUploadedTemplateCertificateToPdfDoc(doc, data, templateImage) {
  const validation = validateCertificateData(data);
  if (!validation.valid) {
    throw new Error(`Invalid certificate data: ${validation.errors.join(', ')}`);
  }

  const charCheck = validatePdfRenderableCharacters(data);
  if (!charCheck.valid) {
    throw new Error(charCheck.message || 'Certificate contains characters unsupported by PDF fonts.');
  }

  if (!templateImage?.dataOrBytes || !templateImage?.format) {
    throw new Error('Uploaded certificate template image data is missing.');
  }

  const pageWidthMm = CERTIFICATE_BASE_DIMENSIONS.pageWidthMm;
  const pageHeightMm = CERTIFICATE_BASE_DIMENSIONS.pageHeightMm;

  // Full-bleed 3:2 background image
  doc.addImage(
    templateImage.dataOrBytes,
    templateImage.format,
    0,
    0,
    pageWidthMm,
    pageHeightMm,
    undefined,
    'FAST'
  );

  const drawCenteredField = (text, spec) => {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    doc.setFont(spec.fontFamily, spec.fontStyle);
    doc.setTextColor(...spec.colorRgb);
    const maxWidthMm = (spec.maxWidthPct / 100) * pageWidthMm;
    const fittedPt = fitPdfSingleLineFontSize(
      doc,
      clean,
      maxWidthMm,
      spec.initialFontSizePt,
      spec.minFontSizePt
    );
    doc.setFontSize(fittedPt);
    const xMm = (spec.xPct / 100) * pageWidthMm;
    const yMm = (spec.yPct / 100) * pageHeightMm;
    doc.text(clean, xMm, yMm, { align: 'center', baseline: 'middle' });
  };

  const { grade } = computeCertificateScoreAndGrade(data.overallScore, data.grade);
  const completionDateFormatted = formatCompletionDateOneLine(data.completionDate || data.issueDate);
  const gradeAndPlaceText = formatGradeAndPlaceLine(grade, data.place, data.creditsScore || null);

  drawCenteredField(data.studentName, CERTIFICATE_BASE_POSITIONS.studentName);
  drawCenteredField(data.workshopTitle, CERTIFICATE_BASE_POSITIONS.courseName);
  if (data.batchName && String(data.batchName).trim()) {
    const batchLine = `Batch: ${String(data.batchName).trim()}${
      data.batchDateRange && String(data.batchDateRange).trim()
        ? ` (${String(data.batchDateRange).trim()})`
        : ''
    }`;
    drawCenteredField(batchLine, {
      xPct: 50,
      yPct: 76.5,
      maxWidthPct: 70,
      fontFamily: 'helvetica',
      fontStyle: 'bold',
      initialFontSizePt: 10.5,
      minFontSizePt: 6.5,
      colorRgb: [30, 41, 59],
    });
  }
  drawCenteredField(completionDateFormatted, CERTIFICATE_BASE_POSITIONS.completionDate);
  if (gradeAndPlaceText) {
    drawCenteredField(gradeAndPlaceText, CERTIFICATE_BASE_POSITIONS.gradeAndPlace);
  }
  drawCenteredField(data.certificateNumber, CERTIFICATE_BASE_POSITIONS.certificateNumber);

  return doc;
}

function fitAndWrapCenteredText(doc, text, centerX, startY, options) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return { bottomY: startY, widestWidth: 0, linesCount: 0, fontSize: options.initialFontSize };
  }

  const lineHeightRatio = options.lineHeightRatio ?? 0.42;
  let fontSize = options.initialFontSize;
  const singleLineMin = Math.max(options.minFontSize, options.initialFontSize * 0.72);

  doc.setFontSize(fontSize);
  while (doc.getTextWidth(clean) > options.maxWidth && fontSize > singleLineMin) {
    fontSize -= 0.5;
    doc.setFontSize(fontSize);
  }

  let lines = [clean];
  if (doc.getTextWidth(clean) > options.maxWidth) {
    fontSize = Math.min(options.initialFontSize * 0.85, singleLineMin);
    doc.setFontSize(fontSize);
    lines = doc.splitTextToSize(clean, options.maxWidth);
    while (lines.length > options.maxLines && fontSize > options.minFontSize) {
      fontSize -= 0.5;
      doc.setFontSize(fontSize);
      lines = doc.splitTextToSize(clean, options.maxWidth);
    }
    if (lines.length > options.maxLines) {
      lines = lines.slice(0, options.maxLines);
      const last = lines[options.maxLines - 1];
      let trimmed = last;
      while (trimmed.length > 3 && doc.getTextWidth(`${trimmed}...`) > options.maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines[options.maxLines - 1] = `${trimmed.trimEnd()}...`;
    }
  }

  const stepY = fontSize * lineHeightRatio;
  let curY = startY;
  let widestWidth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const w = doc.getTextWidth(line);
    if (w > widestWidth) widestWidth = w;
    doc.text(line, centerX, curY, { align: 'center' });
    if (i < lines.length - 1) {
      curY += stepY;
    }
  }

  return {
    bottomY: curY,
    widestWidth,
    linesCount: lines.length,
    fontSize,
  };
}

function drawCornerDecorations(doc, layout, width, height) {
  if (layout === 'classic') {
    const s = 46 / 160;
    doc.setFillColor(21, 94, 50);
    doc.setDrawColor(21, 94, 50);
    doc.lines(
      [
        [105, 0],
        [-15, 18, -47, 32, -67, 65],
        [-16, 27, -26, 43, -38, 53],
        [0, -118],
      ],
      0,
      0,
      [s, s],
      'F',
      true
    );

    doc.setFillColor(245, 158, 11);
    doc.setDrawColor(245, 158, 11);
    doc.lines(
      [
        [12, -10, 22, -26, 38, -53],
        [20, -33, 52, -47, 67, -65],
        [15, 0],
        [-15, 20, -50, 36, -71, 70],
        [-18, 28, -33, 52, -49, 64],
        [0, -16],
      ],
      0,
      118 * s,
      [s, s],
      'F',
      true
    );

    doc.setFillColor(21, 94, 50);
    doc.setDrawColor(21, 94, 50);
    doc.lines(
      [
        [-105, 0],
        [15, -18, 47, -32, 67, -65],
        [16, -27, 26, -43, 38, -53],
        [0, 118],
      ],
      width,
      height,
      [s, s],
      'F',
      true
    );

    doc.setFillColor(245, 158, 11);
    doc.setDrawColor(245, 158, 11);
    doc.lines(
      [
        [-12, 10, -22, 26, -38, 53],
        [-20, 33, -52, 47, -67, 65],
        [-15, 0],
        [15, -20, 50, -36, 71, -70],
        [18, -28, 33, -52, 49, -64],
        [0, 16],
      ],
      width,
      height - 118 * s,
      [s, s],
      'F',
      true
    );
  } else if (layout === 'modern') {
    doc.setFillColor(236, 253, 245);
    doc.rect(0, 0, width, 46, 'F');

    doc.setFillColor(5, 150, 105);
    doc.lines([[42, 0], [-42, 30]], 0, 0, [1, 1], 'F', true);
    doc.setFillColor(16, 185, 129);
    doc.lines([[48, 0], [-48, 35], [6, -5]], 0, 0, [1, 1], 'F', true);

    doc.setFillColor(5, 150, 105);
    doc.lines([[-42, 0], [42, -30]], width, height, [1, 1], 'F', true);
    doc.setFillColor(16, 185, 129);
    doc.lines([[-48, 0], [48, -35], [-6, 5]], width, height, [1, 1], 'F', true);
  } else if (layout === 'executive') {
    doc.setFillColor(245, 158, 11);
    doc.lines([[22, 0], [-22, 22]], 7, 7, [1, 1], 'F', true);
    doc.lines([[-22, 0], [22, -22]], width - 7, height - 7, [1, 1], 'F', true);
  } else {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.6);
    doc.line(7, 7, 19, 7);
    doc.line(7, 7, 7, 19);
    doc.line(width - 19, height - 7, width - 7, height - 7);
    doc.line(width - 7, height - 19, width - 7, height - 7);
  }
}

function drawFrameBorders(doc, layout, theme, width, height) {
  if (layout === 'executive') {
    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(2.2);
    doc.roundedRect(7.5, 7.5, width - 15, height - 15, 4.5, 4.5, 'S');

    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.35);
    doc.roundedRect(11, 11, width - 22, height - 22, 3, 3, 'S');
  } else if (layout === 'minimalist') {
    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(0.9);
    doc.roundedRect(7, 7, width - 14, height - 14, 3, 3, 'S');

    doc.setDrawColor(...theme.borderSecondaryHex);
    doc.setLineWidth(0.25);
    doc.roundedRect(10.5, 10.5, width - 21, height - 21, 2, 2, 'S');
  } else {
    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(1.3);
    doc.roundedRect(7.5, 7.5, width - 15, height - 15, 4.5, 4.5, 'S');
  }
}

/**
 * SINGLE shared drawing function for the Default TNV certificate design (used by BOTH browser and Edge Function).
 */
export function drawDefaultCertificateToPdfDoc(doc, data, assets) {
  const validation = validateCertificateData(data);
  if (!validation.valid) {
    throw new Error(`Invalid certificate data: ${validation.errors.join(', ')}`);
  }

  const charCheck = validatePdfRenderableCharacters(data);
  if (!charCheck.valid) {
    throw new Error(charCheck.message || 'Certificate contains characters unsupported by PDF fonts.');
  }

  const width = 297;
  const height = 210;
  const centerX = width / 2;

  const layout = normalizeCertificateLayout(data.layout);
  const theme = CERTIFICATE_THEMES[layout];
  const { score, grade } = computeCertificateScoreAndGrade(data.overallScore, data.grade);
  const logoImg = assets?.logoDataUrl ?? null;
  const signatureImg = assets?.signatureDataUrl ?? null;

  const academyName = (data.organizationName || CERTIFICATE_DEFAULT_ACADEMY_NAME).trim();
  const academySubtitle = (data.organizationSubtitle || CERTIFICATE_DEFAULT_SUBTITLE).trim();
  const badgeTitle = (data.badgeTitle || CERTIFICATE_DEFAULT_BADGE_TITLE).trim();
  const signatoryName = (data.signatoryName || CERTIFICATE_DEFAULT_SIGNATORY_NAME).trim();
  const signatoryTitle = (data.signatoryTitle || CERTIFICATE_DEFAULT_SIGNATORY_TITLE).trim();

  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, 'F');

  drawCornerDecorations(doc, layout, width, height);
  drawFrameBorders(doc, layout, theme, width, height);

  if (logoImg) {
    try {
      const GStateCtor = doc.GState;
      if (typeof GStateCtor === 'function' && typeof doc.setGState === 'function') {
        doc.setGState(new GStateCtor({ opacity: 0.045 }));
        doc.addImage(logoImg, 'PNG', centerX - 46, height / 2 - 46, 92, 92, undefined, 'FAST');
        doc.setGState(new GStateCtor({ opacity: 1.0 }));
      }
    } catch {
      // Safe fallback if GState unavailable
    }
  }

  const emblemY = 23;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(251, 191, 36);
  doc.setLineWidth(0.75);
  doc.circle(centerX, emblemY, 10, 'FD');

  if (logoImg) {
    try {
      doc.addImage(logoImg, 'PNG', centerX - 8.5, emblemY - 8.5, 17, 17, undefined, 'FAST');
    } catch {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...theme.academyColorHex);
      doc.text('TNV', centerX, emblemY + 2.5, { align: 'center' });
    }
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...theme.academyColorHex);
    doc.text('TNV', centerX, emblemY + 2.5, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(...theme.academyColorHex);
  doc.text(academyName, centerX, 38.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(academySubtitle, centerX, 43.2, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const badgeMaxTextWidth = 175;
  const badgeRaw = badgeTitle.toUpperCase();
  let badgeLines = doc.splitTextToSize(badgeRaw, badgeMaxTextWidth);
  if (badgeLines.length > 2) {
    doc.setFontSize(8);
    badgeLines = doc.splitTextToSize(badgeRaw, badgeMaxTextWidth).slice(0, 2);
  }
  const badgeLineW = Math.max(...badgeLines.map((l) => doc.getTextWidth(l)));
  const pillW = Math.min(Math.max(badgeLineW + 14, 72), 200);
  const pillH = badgeLines.length > 1 ? 11.5 : 7.8;
  const badgePillTopY = 47.5;

  doc.setFillColor(...theme.badgeBgHex);
  doc.setDrawColor(...theme.badgeBorderHex);
  doc.setLineWidth(0.4);
  doc.roundedRect(centerX - pillW / 2, badgePillTopY, pillW, pillH, 3.8, 3.8, 'FD');

  doc.setTextColor(...theme.badgeTextHex);
  const firstBadgeY = badgeLines.length > 1 ? badgePillTopY + 4.8 : badgePillTopY + 5.2;
  badgeLines.forEach((line, idx) => {
    doc.text(line, centerX, firstBadgeY + idx * 3.8, { align: 'center' });
  });

  let curY = badgePillTopY + pillH + 6.5;

  doc.setFont('times', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text('This is proudly presented to', centerX, curY, { align: 'center' });

  curY += 9.5;

  doc.setFont('times', 'bold');
  doc.setTextColor(15, 23, 42);
  const nameMetrics = fitAndWrapCenteredText(doc, data.studentName.trim().toUpperCase(), centerX, curY, {
    maxWidth: 215,
    maxLines: 2,
    initialFontSize: 22,
    minFontSize: 11.5,
    lineHeightRatio: 0.41,
  });

  const underlineY = nameMetrics.bottomY + 3.2;
  const underlineHalf = Math.min(Math.max(nameMetrics.widestWidth / 2 + 12, 42), 112);
  doc.setDrawColor(...theme.underlineHex);
  doc.setLineWidth(0.65);
  doc.line(centerX - underlineHalf, underlineY, centerX + underlineHalf, underlineY);

  curY = underlineY + 5.2;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  const collegeInfo = (data.collegeName || 'TNV Workshop Academy').trim();
  const deptInfo = data.department && data.department.trim() ? `${data.department.trim()}, ` : '';
  const affiliationMetrics = fitAndWrapCenteredText(doc, `of ${deptInfo}${collegeInfo}`, centerX, curY, {
    maxWidth: 215,
    maxLines: 2,
    initialFontSize: 9.5,
    minFontSize: 7.5,
    lineHeightRatio: 0.42,
  });

  curY = affiliationMetrics.bottomY + 6.2;

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const stmtText =
    'for successfully completing theoretical curriculum, laboratory sessions, examinations, and project coursework in';
  const stmtLines = doc.splitTextToSize(stmtText, 175).slice(0, 2);
  stmtLines.forEach((line, idx) => {
    doc.text(line, centerX, curY + idx * 4.2, { align: 'center' });
  });

  curY += stmtLines.length * 4.2 + 3.8;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...theme.titleColorHex);
  const courseMetrics = fitAndWrapCenteredText(doc, data.workshopTitle.trim(), centerX, curY, {
    maxWidth: 225,
    maxLines: 2,
    initialFontSize: 16,
    minFontSize: 9.5,
    lineHeightRatio: 0.42,
  });

  let afterProgramY = courseMetrics.bottomY;
  if (data.batchName && String(data.batchName).trim()) {
    const batchLine = `Batch: ${String(data.batchName).trim()}${
      data.batchDateRange && String(data.batchDateRange).trim()
        ? `  •  ${String(data.batchDateRange).trim()}`
        : ''
    }`;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);
    const batchMetrics = fitAndWrapCenteredText(doc, batchLine, centerX, afterProgramY + 4.4, {
      maxWidth: 215,
      maxLines: 1,
      initialFontSize: 9.5,
      minFontSize: 7,
      lineHeightRatio: 0.4,
    });
    afterProgramY = batchMetrics.bottomY;
  }

  const scoreBannerTopY = Math.min(afterProgramY + 4.8, 143.5);
  const progressText =
    data.isForceIssued && score !== null
      ? `Course Progress: ${score}% (Admin)`
      : 'Course Progress: 100%';
  const creditsText =
    data.creditsScore && String(data.creditsScore).trim()
      ? `Credits: ${String(data.creditsScore).trim()}`
      : null;
  const scoreText = score !== null ? `Score: ${score}%` : null;
  const gradeText = grade !== null ? `Grade: ${grade}` : null;
  const placeText = data.place && String(data.place).trim() ? `Place: ${String(data.place).trim()}` : null;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const parts = [progressText];
  if (creditsText) parts.push(creditsText);
  if (scoreText) parts.push(scoreText);
  if (placeText) parts.push(placeText);
  const leftText = parts.join('   •   ');
  const leftWidth = doc.getTextWidth(leftText);

  doc.setFontSize(7.5);
  const gradeWidth = gradeText ? doc.getTextWidth(gradeText) + 7 : 0;
  const forceChipText = data.isForceIssued ? 'Force Issued' : '';
  const forceChipWidth = data.isForceIssued ? doc.getTextWidth(forceChipText) + 7 : 0;

  let extraWidth = 0;
  if (gradeWidth) extraWidth += gradeWidth + 4;
  if (forceChipWidth) extraWidth += forceChipWidth + 4;

  const scorePillWidth = Math.min(leftWidth + extraWidth + 14, 240);
  const scorePillStartX = centerX - scorePillWidth / 2;

  doc.setFillColor(...theme.pillBgHex);
  doc.setDrawColor(...theme.pillBorderHex);
  doc.setLineWidth(0.35);
  doc.roundedRect(scorePillStartX, scoreBannerTopY, scorePillWidth, 8.8, 2.5, 2.5, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(...theme.pillTextHex);
  doc.text(leftText, scorePillStartX + 6, scoreBannerTopY + 5.7);

  let chipCursorX = scorePillStartX + 6 + leftWidth + 4;

  if (gradeText) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(252, 211, 77);
    doc.roundedRect(chipCursorX, scoreBannerTopY + 1.5, gradeWidth, 5.8, 1.5, 1.5, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 53, 15);
    doc.text(gradeText, chipCursorX + gradeWidth / 2, scoreBannerTopY + 5.4, { align: 'center' });
    chipCursorX += gradeWidth + 3;
  }

  if (data.isForceIssued) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(chipCursorX, scoreBannerTopY + 1.5, forceChipWidth, 5.8, 1.5, 1.5, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 53, 15);
    doc.text(forceChipText, chipCursorX + forceChipWidth / 2, scoreBannerTopY + 5.4, { align: 'center' });
  }

  const gridDividerY = 156;
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(0.35);
  doc.line(22, gridDividerY, width - 22, gridDividerY);

  const leftColX = 64;
  const rightColX = width - 64;
  const sigLineY = 172;

  if (signatureImg) {
    try {
      doc.addImage(signatureImg, 'PNG', leftColX - 18, sigLineY - 12.5, 36, 11, undefined, 'FAST');
    } catch {
      doc.setFont('times', 'bolditalic');
      doc.setTextColor(30, 41, 59);
      fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY - 2.5, {
        maxWidth: 52,
        maxLines: 1,
        initialFontSize: 11,
        minFontSize: 7.5,
      });
    }
  } else {
    doc.setFont('times', 'bolditalic');
    doc.setTextColor(30, 41, 59);
    fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY - 2.5, {
      maxWidth: 52,
      maxLines: 1,
      initialFontSize: 11.5,
      minFontSize: 7.5,
    });
  }

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(leftColX - 24, sigLineY, leftColX + 24, sigLineY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  const sigNameMetrics = fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY + 4.3, {
    maxWidth: 62,
    maxLines: 1,
    initialFontSize: 8.5,
    minFontSize: 6.5,
  });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  fitAndWrapCenteredText(doc, signatoryTitle, leftColX, sigNameMetrics.bottomY + 3.6, {
    maxWidth: 66,
    maxLines: 2,
    initialFontSize: 7.2,
    minFontSize: 6,
    lineHeightRatio: 0.44,
  });

  const medalY = 169;
  doc.setFillColor(251, 191, 36);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.8);
  doc.circle(centerX, medalY, 7.5, 'FD');
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.35);
  doc.circle(centerX, medalY, 5.4, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TNV', centerX, medalY + 1.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(180, 83, 9);
  doc.text('VERIFIED', centerX, medalY + 10.5, { align: 'center' });

  doc.setFont('times', 'bolditalic');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  doc.text('TNV Academic Board', rightColX, sigLineY - 2.5, { align: 'center' });

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(rightColX - 24, sigLineY, rightColX + 24, sigLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Council of Studies', rightColX, sigLineY + 4.3, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('Tamil Nadu Volunteers', rightColX, sigLineY + 7.9, { align: 'center' });

  const footerDividerY = 187.5;
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(0.35);
  doc.line(22, footerDividerY, width - 22, footerDividerY);

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Credential ID: ${data.certificateNumber}`, 23, 193.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Issued: ${data.issueDate}`, centerX, 193.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...theme.titleColorHex);
  doc.text(`TNV Verified Registry • /verify-certificate/${data.certificateNumber}`, width - 23, 193.5, {
    align: 'right',
  });

  return doc;
}
