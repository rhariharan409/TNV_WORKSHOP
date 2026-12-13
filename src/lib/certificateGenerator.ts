import { jsPDF } from "jspdf";
import confetti from "canvas-confetti";
import type { AdminSettings, Certificate, CertificateTemplate, Profile } from "../types/database";

export type CertificateLayout = "classic" | "modern" | "executive" | "minimalist";

export interface CertificateData {
  studentName: string;
  collegeName?: string;
  department?: string;
  workshopTitle: string;
  certificateNumber: string;
  completionDate: string;
  issueDate: string;
  signatoryName?: string;
  signatoryTitle?: string;
  signatureImageUrl?: string | null;
  badgeTitle?: string;
  layout?: CertificateLayout;
  overallScore?: number | string;
  grade?: string;
  isForceIssued?: boolean;
  organizationName?: string;
  organizationSubtitle?: string;
}

export interface CertificateValidationResult {
  valid: boolean;
  errors: string[];
}

export interface CertificateThemeSpec {
  id: CertificateLayout;
  label: string;
  cardClass: string;
  badgeClass: string;
  titleColorHex: [number, number, number];
  academyColorHex: [number, number, number];
  borderPrimaryHex: [number, number, number];
  borderSecondaryHex: [number, number, number];
  badgeBgHex: [number, number, number];
  badgeBorderHex: [number, number, number];
  badgeTextHex: [number, number, number];
  underlineHex: [number, number, number];
  pillBgHex: [number, number, number];
  pillBorderHex: [number, number, number];
  pillTextHex: [number, number, number];
  hasWavyCorners: boolean;
}

export const CERTIFICATE_DEFAULT_ACADEMY_NAME = "TNV WORKSHOP ACADEMY";
export const CERTIFICATE_DEFAULT_SUBTITLE =
  "TAMIL NADU VOLUNTEERS • CENTRE OF SYSTEMS & SOFTWARE EXCELLENCE";
export const CERTIFICATE_DEFAULT_BADGE_TITLE =
  "Certificate of Industry Excellence & Completion";
export const CERTIFICATE_DEFAULT_SIGNATORY_NAME = "Authorized Signatory";
export const CERTIFICATE_DEFAULT_SIGNATORY_TITLE = "Program Director";

export const CERTIFICATE_THEMES: Record<CertificateLayout, CertificateThemeSpec> = {
  classic: {
    id: "classic",
    label: "Classic Royal",
    cardClass: "border-4 border-slate-200 bg-white",
    badgeClass: "bg-emerald-50 border border-emerald-200 text-emerald-800",
    academyColorHex: [6, 95, 70], // emerald-800 (#065f46)
    titleColorHex: [4, 120, 87], // emerald-700 (#047857)
    borderPrimaryHex: [226, 232, 240], // slate-200 (#e2e8f0)
    borderSecondaryHex: [209, 250, 229], // emerald-100
    badgeBgHex: [236, 253, 245], // emerald-50
    badgeBorderHex: [167, 243, 208], // emerald-200
    badgeTextHex: [6, 95, 70], // emerald-800
    underlineHex: [5, 150, 105], // emerald-600
    pillBgHex: [236, 253, 245], // emerald-50
    pillBorderHex: [167, 243, 208], // emerald-200
    pillTextHex: [6, 95, 70], // emerald-800
    hasWavyCorners: true,
  },
  modern: {
    id: "modern",
    label: "Modern Emerald",
    cardClass: "border-4 border-emerald-600 bg-gradient-to-b from-emerald-50/30 via-white to-white",
    badgeClass: "bg-emerald-600 text-white shadow-xs",
    academyColorHex: [6, 95, 70],
    titleColorHex: [4, 120, 87],
    borderPrimaryHex: [5, 150, 105], // emerald-600
    borderSecondaryHex: [16, 185, 129], // emerald-500
    badgeBgHex: [5, 150, 105], // emerald-600
    badgeBorderHex: [5, 150, 105],
    badgeTextHex: [255, 255, 255],
    underlineHex: [5, 150, 105],
    pillBgHex: [236, 253, 245],
    pillBorderHex: [167, 243, 208],
    pillTextHex: [6, 95, 70],
    hasWavyCorners: false,
  },
  executive: {
    id: "executive",
    label: "Executive Gold",
    cardClass: "border-8 border-amber-500/80 bg-white ring-4 ring-amber-200/50",
    badgeClass: "bg-amber-100 text-amber-900 border border-amber-300",
    academyColorHex: [6, 95, 70],
    titleColorHex: [180, 83, 9], // amber-700
    borderPrimaryHex: [245, 158, 11], // amber-500
    borderSecondaryHex: [253, 230, 138], // amber-200
    badgeBgHex: [254, 243, 199], // amber-100
    badgeBorderHex: [252, 211, 77], // amber-300
    badgeTextHex: [120, 53, 15], // amber-900
    underlineHex: [217, 119, 6], // amber-600
    pillBgHex: [255, 251, 235], // amber-50
    pillBorderHex: [252, 211, 77], // amber-300
    pillTextHex: [120, 53, 15],
    hasWavyCorners: false,
  },
  minimalist: {
    id: "minimalist",
    label: "Clean Tech",
    cardClass: "border-2 border-slate-900 bg-white",
    badgeClass: "bg-slate-900 text-white",
    academyColorHex: [15, 23, 42], // slate-900
    titleColorHex: [15, 23, 42],
    borderPrimaryHex: [15, 23, 42],
    borderSecondaryHex: [203, 213, 225], // slate-300
    badgeBgHex: [15, 23, 42],
    badgeBorderHex: [15, 23, 42],
    badgeTextHex: [255, 255, 255],
    underlineHex: [15, 23, 42],
    pillBgHex: [248, 250, 252], // slate-50
    pillBorderHex: [203, 213, 225],
    pillTextHex: [15, 23, 42],
    hasWavyCorners: false,
  },
};

export function normalizeCertificateLayout(layout?: string | null): CertificateLayout {
  if (layout === "modern" || layout === "executive" || layout === "minimalist" || layout === "classic") {
    return layout;
  }
  return "classic";
}

export function computeCertificateScoreAndGrade(
  overallScore?: number | string | null,
  explicitGrade?: string | null
): {
  score: number | null;
  grade: string | null;
} {
  const hasScore =
    overallScore !== undefined &&
    overallScore !== null &&
    String(overallScore).trim() !== "" &&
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

export function resolveCertificateTemplateForCourse(
  templates: CertificateTemplate[] = [],
  courseTemplateId?: string | null
): CertificateTemplate | null {
  if (!Array.isArray(templates) || templates.length === 0) return null;
  if (courseTemplateId) {
    const matched = templates.find((t) => t.id === courseTemplateId);
    if (matched) return matched;
  }
  const active = templates.find((t) => t.is_active);
  return active || templates[0] || null;
}

export function buildCertificateDataFromRecord(
  cert: Certificate,
  options?: {
    templates?: CertificateTemplate[];
    adminSettings?: Partial<AdminSettings> | null;
    fallbackStudent?: Partial<Profile> | null;
    fallbackCourseTitle?: string;
    explicitTemplate?: CertificateTemplate | null;
  }
): CertificateData {
  const tpl =
    options?.explicitTemplate ||
    resolveCertificateTemplateForCourse(options?.templates || [], cert.course?.certificate_template_id);

  const courseTitle =
    cert.course?.title ||
    cert.workshop?.title ||
    options?.fallbackCourseTitle ||
    "Technical Workshop Program";

  const { score, grade } = computeCertificateScoreAndGrade(cert.overall_score, cert.grade);

  return {
    studentName: cert.student?.full_name || options?.fallbackStudent?.full_name || "Enrolled Student",
    collegeName:
      cert.student?.college_name ||
      options?.fallbackStudent?.college_name ||
      "TNV Workshop Academy",
    department:
      cert.student?.department ||
      options?.fallbackStudent?.department ||
      "",
    workshopTitle: courseTitle,
    certificateNumber: cert.certificate_number,
    completionDate: cert.completion_date || cert.issue_date,
    issueDate: cert.issue_date,
    overallScore: score ?? undefined,
    grade: grade ?? undefined,
    isForceIssued: Boolean(cert.is_force_issued),
    layout: normalizeCertificateLayout(tpl?.layout),
    badgeTitle:
      tpl?.badge_title?.trim() ||
      CERTIFICATE_DEFAULT_BADGE_TITLE,
    signatoryName:
      tpl?.signatory_name?.trim() ||
      options?.adminSettings?.certificate_signatory?.trim() ||
      CERTIFICATE_DEFAULT_SIGNATORY_NAME,
    signatoryTitle:
      tpl?.signatory_title?.trim() ||
      options?.adminSettings?.certificate_title?.trim() ||
      CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
    signatureImageUrl: tpl?.signature_image_url || null,
  };
}

export function validateCertificateData(data: CertificateData): CertificateValidationResult {
  const errors: string[] = [];
  if (!data.studentName || !data.studentName.trim()) errors.push("studentName is required");
  if (!data.workshopTitle || !data.workshopTitle.trim()) errors.push("workshopTitle is required");
  if (!data.certificateNumber || !data.certificateNumber.trim()) errors.push("certificateNumber is required");
  if (!data.issueDate || !data.issueDate.trim()) errors.push("issueDate is required");
  if (data.overallScore !== undefined && data.overallScore !== null && Number.isNaN(Number(data.overallScore))) {
    errors.push("overallScore must be a valid number");
  }
  return { valid: errors.length === 0, errors };
}

export interface CertificateRenderAssets {
  logoDataUrl?: string | null;
  signatureDataUrl?: string | null;
}

let cachedLogoDataUrl: string | null = null;
let logoLoadPromise: Promise<string | null> | null = null;
const signatureDataCache = new Map<string, string | null>();

async function loadImageAsPngDataUrl(src: string, timeoutMs = 2500): Promise<string | null> {
  if (typeof window === "undefined" || typeof document === "undefined" || !src) {
    return null;
  }
  if (src.startsWith("data:image/png") || src.startsWith("data:image/jpeg")) {
    return src;
  }

  return new Promise<string | null>((resolve) => {
    let settled = false;
    const done = (val: string | null) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };

    const timer = window.setTimeout(() => done(null), timeoutMs);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const w = img.naturalWidth || img.width || 256;
        const h = img.naturalHeight || img.height || 256;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          done(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        done(canvas.toDataURL("image/png"));
      } catch {
        done(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    img.src = src;
  });
}

export async function preloadCertificateLogo(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (logoLoadPromise) return logoLoadPromise;
  logoLoadPromise = loadImageAsPngDataUrl("/tnv-logo.png", 3000).then((url) => {
    cachedLogoDataUrl = url;
    return url;
  });
  return logoLoadPromise;
}

export async function ensureCertificateAssets(
  signatureImageUrl?: string | null
): Promise<CertificateRenderAssets> {
  const logoDataUrl = await preloadCertificateLogo();

  let signatureDataUrl: string | null = null;
  const cleanSig = (signatureImageUrl || "").trim();
  if (cleanSig) {
    if (signatureDataCache.has(cleanSig)) {
      signatureDataUrl = signatureDataCache.get(cleanSig) || null;
    } else {
      signatureDataUrl = await loadImageAsPngDataUrl(cleanSig, 2500);
      signatureDataCache.set(cleanSig, signatureDataUrl);
    }
  }

  return { logoDataUrl, signatureDataUrl };
}

if (typeof window !== "undefined") {
  void preloadCertificateLogo();
}

function fitAndWrapCenteredText(
  doc: jsPDF,
  text: string,
  centerX: number,
  startY: number,
  options: {
    maxWidth: number;
    maxLines: number;
    initialFontSize: number;
    minFontSize: number;
    lineHeightRatio?: number;
  }
): { bottomY: number; widestWidth: number; linesCount: number; fontSize: number } {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) {
    return { bottomY: startY, widestWidth: 0, linesCount: 0, fontSize: options.initialFontSize };
  }

  const lineHeightRatio = options.lineHeightRatio ?? 0.42;
  let fontSize = options.initialFontSize;
  const singleLineMin = Math.max(options.minFontSize, options.initialFontSize * 0.72);

  // First try fitting on a single line down to singleLineMin
  doc.setFontSize(fontSize);
  while (doc.getTextWidth(clean) > options.maxWidth && fontSize > singleLineMin) {
    fontSize -= 0.5;
    doc.setFontSize(fontSize);
  }

  let lines: string[] = [clean];
  if (doc.getTextWidth(clean) > options.maxWidth) {
    // Allow multi-line wrapping cleanly up to maxLines while shrinking down to minFontSize
    fontSize = Math.min(options.initialFontSize * 0.85, singleLineMin);
    doc.setFontSize(fontSize);
    lines = doc.splitTextToSize(clean, options.maxWidth) as string[];
    while (lines.length > options.maxLines && fontSize > options.minFontSize) {
      fontSize -= 0.5;
      doc.setFontSize(fontSize);
      lines = doc.splitTextToSize(clean, options.maxWidth) as string[];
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
    doc.text(line, centerX, curY, { align: "center" });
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

function drawCornerDecorations(doc: jsPDF, layout: CertificateLayout, width: number, height: number): void {
  if (layout === "classic") {
    // Exact bezier geometry matching TopLeftWavyAccent & BottomRightWavyAccent (viewBox 160x160 scaled to 46x46mm)
    const s = 46 / 160;

    // Top-Left Outer Green Wave (#155e32)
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
      "F",
      true
    );

    // Top-Left Inner Gold Ribbon (#f59e0b)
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
      "F",
      true
    );

    // Bottom-Right Outer Green Wave (#155e32)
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
      "F",
      true
    );

    // Bottom-Right Inner Gold Ribbon (#f59e0b)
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
      "F",
      true
    );
  } else if (layout === "modern") {
    // Modern Emerald gradient top wash + crisp angled emerald corner stripes
    doc.setFillColor(236, 253, 245); // soft top tint
    doc.rect(0, 0, width, 46, "F");

    doc.setFillColor(5, 150, 105); // emerald-600
    doc.lines([[42, 0], [-42, 30]], 0, 0, [1, 1], "F", true);
    doc.setFillColor(16, 185, 129); // emerald-500
    doc.lines([[48, 0], [-48, 35], [6, -5]], 0, 0, [1, 1], "F", true);

    doc.setFillColor(5, 150, 105);
    doc.lines([[-42, 0], [42, -30]], width, height, [1, 1], "F", true);
    doc.setFillColor(16, 185, 129);
    doc.lines([[-48, 0], [48, -35], [-6, 5]], width, height, [1, 1], "F", true);
  } else if (layout === "executive") {
    // Subtle corner geometric gold chevrons
    doc.setFillColor(245, 158, 11);
    doc.lines([[22, 0], [-22, 22]], 7, 7, [1, 1], "F", true);
    doc.lines([[-22, 0], [22, -22]], width - 7, height - 7, [1, 1], "F", true);
  } else {
    // Minimalist subtle slate corner L-ticks
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.7);
    doc.line(12, 12, 24, 12);
    doc.line(12, 12, 12, 24);
    doc.line(width - 12, height - 12, width - 24, height - 12);
    doc.line(width - 12, height - 12, width - 12, height - 24);
  }
}

function drawFrameBorders(doc: jsPDF, layout: CertificateLayout, theme: CertificateThemeSpec, width: number, height: number): void {
  if (layout === "executive") {
    doc.setDrawColor(...theme.borderSecondaryHex);
    doc.setLineWidth(1.6);
    doc.roundedRect(5.5, 5.5, width - 11, height - 11, 5, 5, "S");

    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(2.2);
    doc.roundedRect(7.5, 7.5, width - 15, height - 15, 4.5, 4.5, "S");

    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.35);
    doc.roundedRect(11, 11, width - 22, height - 22, 3, 3, "S");
  } else if (layout === "minimalist") {
    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(0.9);
    doc.roundedRect(7, 7, width - 14, height - 14, 3, 3, "S");

    doc.setDrawColor(...theme.borderSecondaryHex);
    doc.setLineWidth(0.25);
    doc.roundedRect(10.5, 10.5, width - 21, height - 21, 2, 2, "S");
  } else {
    doc.setDrawColor(...theme.borderPrimaryHex);
    doc.setLineWidth(1.3);
    doc.roundedRect(7.5, 7.5, width - 15, height - 15, 4.5, 4.5, "S");
  }
}

export function generateCertificatePDF(
  data: CertificateData,
  assets?: CertificateRenderAssets
): jsPDF {
  const validation = validateCertificateData(data);
  if (!validation.valid) {
    throw new Error(`Invalid certificate data: ${validation.errors.join(", ")}`);
  }

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const width = 297;
  const height = 210;
  const centerX = width / 2;

  const layout = normalizeCertificateLayout(data.layout);
  const theme = CERTIFICATE_THEMES[layout];
  const { score, grade } = computeCertificateScoreAndGrade(data.overallScore, data.grade);
  const logoImg = assets?.logoDataUrl ?? cachedLogoDataUrl;
  const signatureImg = assets?.signatureDataUrl ?? null;

  const academyName = (data.organizationName || CERTIFICATE_DEFAULT_ACADEMY_NAME).trim();
  const academySubtitle = (data.organizationSubtitle || CERTIFICATE_DEFAULT_SUBTITLE).trim();
  const badgeTitle = (data.badgeTitle || CERTIFICATE_DEFAULT_BADGE_TITLE).trim();
  const signatoryName = (data.signatoryName || CERTIFICATE_DEFAULT_SIGNATORY_NAME).trim();
  const signatoryTitle = (data.signatoryTitle || CERTIFICATE_DEFAULT_SIGNATORY_TITLE).trim();

  // 1. White Canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, width, height, "F");

  // 2. Corner Accents (drawn before border so borders cleanly frame edges)
  drawCornerDecorations(doc, layout, width, height);

  // 3. Outer Theme Frame
  drawFrameBorders(doc, layout, theme, width, height);

  // 4. Center Faint TNV Watermark (matching Admin Live Preview opacity-[0.035])
  if (logoImg) {
    try {
      const GStateCtor = (doc as any).GState;
      if (typeof GStateCtor === "function" && typeof (doc as any).setGState === "function") {
        (doc as any).setGState(new GStateCtor({ opacity: 0.045 }));
        doc.addImage(logoImg, "PNG", centerX - 46, height / 2 - 46, 92, 92, undefined, "FAST");
        (doc as any).setGState(new GStateCtor({ opacity: 1.0 }));
      }
    } catch {
      // Fallback safely if GState is unavailable
    }
  }

  // 5. Top Emblem: Real TNV Logo Seal inside White + Amber-400 Ring
  const emblemY = 23;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(251, 191, 36); // amber-400
  doc.setLineWidth(0.75);
  doc.circle(centerX, emblemY, 10, "FD");

  if (logoImg) {
    try {
      doc.addImage(logoImg, "PNG", centerX - 8.5, emblemY - 8.5, 17, 17, undefined, "FAST");
    } catch {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...theme.academyColorHex);
      doc.text("TNV", centerX, emblemY + 2.5, { align: "center" });
    }
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...theme.academyColorHex);
    doc.text("TNV", centerX, emblemY + 2.5, { align: "center" });
  }

  // 6. Academy Titles
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15.5);
  doc.setTextColor(...theme.academyColorHex);
  doc.text(academyName, centerX, 38.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(academySubtitle, centerX, 43.2, { align: "center" });

  // 7. Dynamic Badge Pill Heading (wraps cleanly if long)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  const badgeMaxTextWidth = 175;
  const badgeRaw = badgeTitle.toUpperCase();
  let badgeLines = doc.splitTextToSize(badgeRaw, badgeMaxTextWidth) as string[];
  let badgeFontSize = 9.5;
  if (badgeLines.length > 2) {
    badgeFontSize = 8;
    doc.setFontSize(badgeFontSize);
    badgeLines = (doc.splitTextToSize(badgeRaw, badgeMaxTextWidth) as string[]).slice(0, 2);
  }
  const badgeLineW = Math.max(...badgeLines.map((l) => doc.getTextWidth(l)));
  const pillW = Math.min(Math.max(badgeLineW + 14, 72), 200);
  const pillH = badgeLines.length > 1 ? 11.5 : 7.8;
  const badgePillTopY = 47.5;

  doc.setFillColor(...theme.badgeBgHex);
  doc.setDrawColor(...theme.badgeBorderHex);
  doc.setLineWidth(0.4);
  doc.roundedRect(centerX - pillW / 2, badgePillTopY, pillW, pillH, 3.8, 3.8, "FD");

  doc.setTextColor(...theme.badgeTextHex);
  const firstBadgeY = badgeLines.length > 1 ? badgePillTopY + 4.8 : badgePillTopY + 5.2;
  badgeLines.forEach((line, idx) => {
    doc.text(line, centerX, firstBadgeY + idx * 3.8, { align: "center" });
  });

  // 8. Dynamic Vertical Content Flow (handles long multi-line names & course titles cleanly)
  let curY = badgePillTopY + pillH + 6.5;

  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text("This is proudly presented to", centerX, curY, { align: "center" });

  curY += 9.5;

  // Student Full Name (auto-shrink + up to 2 wrapped lines)
  doc.setFont("times", "bold");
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

  // College & Department (auto-shrink + wrap up to 2 lines)
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  const collegeInfo = (data.collegeName || "TNV Workshop Academy").trim();
  const deptInfo = data.department && data.department.trim() ? `${data.department.trim()}, ` : "";
  const affiliationMetrics = fitAndWrapCenteredText(doc, `of ${deptInfo}${collegeInfo}`, centerX, curY, {
    maxWidth: 215,
    maxLines: 2,
    initialFontSize: 9.5,
    minFontSize: 7.5,
    lineHeightRatio: 0.42,
  });

  curY = affiliationMetrics.bottomY + 6.2;

  // Completion Statement
  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const stmtText =
    "for successfully completing theoretical curriculum, laboratory sessions, examinations, and project coursework in";
  const stmtLines = (doc.splitTextToSize(stmtText, 175) as string[]).slice(0, 2);
  stmtLines.forEach((line, idx) => {
    doc.text(line, centerX, curY + idx * 4.2, { align: "center" });
  });

  curY += stmtLines.length * 4.2 + 3.8;

  // Real Course Name (auto-shrink + wrap up to 2 lines)
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...theme.titleColorHex);
  const courseMetrics = fitAndWrapCenteredText(doc, data.workshopTitle.trim(), centerX, curY, {
    maxWidth: 225,
    maxLines: 2,
    initialFontSize: 16,
    minFontSize: 9.5,
    lineHeightRatio: 0.42,
  });

  // 9. Performance Pill (positioned cleanly without colliding with signatures)
  const scoreBannerTopY = Math.min(courseMetrics.bottomY + 4.8, 141.5);
  const progressText =
    data.isForceIssued && score !== null
      ? `Course Progress: ${score}% (Admin)`
      : "Course Progress: 100%";
  const scoreText = score !== null ? `Score: ${score}%` : null;
  const gradeText = grade !== null ? `Grade: ${grade}` : null;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  const leftText = scoreText ? `${progressText}   •   ${scoreText}` : progressText;
  const leftWidth = doc.getTextWidth(leftText);

  doc.setFontSize(7.5);
  const gradeWidth = gradeText ? doc.getTextWidth(gradeText) + 7 : 0;
  const forceChipText = data.isForceIssued ? "Force Issued" : "";
  const forceChipWidth = data.isForceIssued ? doc.getTextWidth(forceChipText) + 7 : 0;

  let extraWidth = 0;
  if (gradeWidth) extraWidth += gradeWidth + 4;
  if (forceChipWidth) extraWidth += forceChipWidth + 4;

  const scorePillWidth = Math.min(leftWidth + extraWidth + 14, 210);
  const scorePillStartX = centerX - scorePillWidth / 2;

  doc.setFillColor(...theme.pillBgHex);
  doc.setDrawColor(...theme.pillBorderHex);
  doc.setLineWidth(0.35);
  doc.roundedRect(scorePillStartX, scoreBannerTopY, scorePillWidth, 8.8, 2.5, 2.5, "FD");

  doc.setFontSize(8.5);
  doc.setTextColor(...theme.pillTextHex);
  doc.text(leftText, scorePillStartX + 6, scoreBannerTopY + 5.7);

  let chipCursorX = scorePillStartX + 6 + leftWidth + 4;

  if (gradeText) {
    doc.setFillColor(254, 243, 199); // amber-100
    doc.setDrawColor(252, 211, 77); // amber-300
    doc.roundedRect(chipCursorX, scoreBannerTopY + 1.5, gradeWidth, 5.8, 1.5, 1.5, "FD");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 53, 15);
    doc.text(gradeText, chipCursorX + gradeWidth / 2, scoreBannerTopY + 5.4, { align: "center" });
    chipCursorX += gradeWidth + 3;
  }

  if (data.isForceIssued) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(chipCursorX, scoreBannerTopY + 1.5, forceChipWidth, 5.8, 1.5, 1.5, "FD");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 53, 15);
    doc.text(forceChipText, chipCursorX + forceChipWidth / 2, scoreBannerTopY + 5.4, { align: "center" });
  }

  // 10. Signature & Seal 3-Column Grid (matching Admin Live Preview)
  const gridDividerY = 156;
  doc.setDrawColor(241, 245, 249); // slate-100
  doc.setLineWidth(0.35);
  doc.line(22, gridDividerY, width - 22, gridDividerY);

  const leftColX = 64;
  const rightColX = width - 64;
  const sigLineY = 172;

  // Left: Selected Course Template Signatory + optional signature image
  if (signatureImg) {
    try {
      doc.addImage(signatureImg, "PNG", leftColX - 18, sigLineY - 12.5, 36, 11, undefined, "FAST");
    } catch {
      doc.setFont("times", "bolditalic");
      doc.setTextColor(30, 41, 59);
      fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY - 2.5, {
        maxWidth: 52,
        maxLines: 1,
        initialFontSize: 11,
        minFontSize: 7.5,
      });
    }
  } else {
    doc.setFont("times", "bolditalic");
    doc.setTextColor(30, 41, 59);
    fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY - 2.5, {
      maxWidth: 52,
      maxLines: 1,
      initialFontSize: 11.5,
      minFontSize: 7.5,
    });
  }

  doc.setDrawColor(148, 163, 184); // slate-400
  doc.setLineWidth(0.35);
  doc.line(leftColX - 24, sigLineY, leftColX + 24, sigLineY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  const sigNameMetrics = fitAndWrapCenteredText(doc, signatoryName, leftColX, sigLineY + 4.3, {
    maxWidth: 62,
    maxLines: 1,
    initialFontSize: 8.5,
    minFontSize: 6.5,
  });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  fitAndWrapCenteredText(doc, signatoryTitle, leftColX, sigNameMetrics.bottomY + 3.6, {
    maxWidth: 66,
    maxLines: 2,
    initialFontSize: 7.2,
    minFontSize: 6,
    lineHeightRatio: 0.44,
  });

  // Center: Verified Gold Medal (matching Lucide Award + VERIFIED label)
  const medalY = 169;
  doc.setFillColor(251, 191, 36); // amber-400
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.8);
  doc.circle(centerX, medalY, 7.5, "FD");
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.35);
  doc.circle(centerX, medalY, 5.4, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(15, 23, 42);
  doc.text("TNV", centerX, medalY + 1.8, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(180, 83, 9);
  doc.text("VERIFIED", centerX, medalY + 10.5, { align: "center" });

  // Right: Academic Council
  doc.setFont("times", "bolditalic");
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  doc.text("TNV Academic Board", rightColX, sigLineY - 2.5, { align: "center" });

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(rightColX - 24, sigLineY, rightColX + 24, sigLineY);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text("Council of Studies", rightColX, sigLineY + 4.3, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text("Tamil Nadu Volunteers", rightColX, sigLineY + 7.9, { align: "center" });

  // 11. Footer Metadata Row (border-t border-slate-100)
  const footerDividerY = 187.5;
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(0.35);
  doc.line(22, footerDividerY, width - 22, footerDividerY);

  doc.setFont("courier", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Credential ID: ${data.certificateNumber}`, 23, 193.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Issued: ${data.issueDate}`, centerX, 193.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...theme.titleColorHex);
  doc.text(`TNV Verified Registry • /verify-certificate/${data.certificateNumber}`, width - 23, 193.5, {
    align: "right",
  });

  return doc;
}

export async function generateCertificatePDFAsync(data: CertificateData): Promise<jsPDF> {
  const assets = await ensureCertificateAssets(data.signatureImageUrl);
  return generateCertificatePDF(data, assets);
}

export function isValidEmail(email?: string | null): boolean {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function generateCertificateBase64(data: CertificateData): Promise<string> {
  const doc = await generateCertificatePDFAsync(data);
  const dataUri = doc.output("datauristring");
  return dataUri.split(",")[1] || "";
}

export async function getCertificatePreviewUrl(data: CertificateData): Promise<string> {
  const doc = await generateCertificatePDFAsync(data);
  return doc.output("bloburl").toString();
}

export async function downloadCertificate(data: CertificateData): Promise<void> {
  const doc = await generateCertificatePDFAsync(data);
  const fileName = `TNV-Certificate-${data.certificateNumber}.pdf`;
  doc.save(fileName);

  try {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  } catch {
    // Ignore confetti errors if DOM is busy
  }
}
