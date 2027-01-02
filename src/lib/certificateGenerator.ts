import { jsPDF } from "jspdf";
import confetti from "canvas-confetti";
import type { AdminSettings, Certificate, CertificateTemplate, Profile } from "../types/database";
import {
  CERT_ISSUER_NAME,
  CERT_ORGANIZATION_NAME,
  LOGO_MARK,
} from "../config/brand.js";
import {
  CERTIFICATE_DEFAULT_ACADEMY_NAME as _RAW_DEFAULT_ACADEMY_NAME,
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  CERTIFICATE_DEFAULT_SUBTITLE,
  CERTIFICATE_THEMES,
  computeCertificateScoreAndGrade,
  drawDefaultCertificateToPdfDoc,
  formatBatchCertificateDateRange,
  normalizeCertificateLayout,
  validateCertificateData,
  type CertificateLayoutType,
} from "./certificateBaseLayout.js";

export const CERTIFICATE_DEFAULT_ACADEMY_NAME = CERT_ISSUER_NAME;

export type CertificateLayout = CertificateLayoutType;

export interface CertificateData {
  studentName: string;
  collegeName?: string;
  department?: string;
  workshopTitle: string;
  certificateNumber: string;
  completionDate: string;
  issueDate: string;
  place?: string | null;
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
  templateFilePath?: string | null;
  requestedTemplateError?: string | null;
  batchName?: string | null;
  batchDateRange?: string | null;
  creditsScore?: string | null;
}

export interface CertificateValidationResult {
  valid: boolean;
  errors: string[];
}

export interface CertificateRenderAssets {
  logoDataUrl?: string | null;
  signatureDataUrl?: string | null;
}

export {
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  CERTIFICATE_DEFAULT_SUBTITLE,
  CERTIFICATE_THEMES,
  computeCertificateScoreAndGrade,
  formatBatchCertificateDateRange,
  normalizeCertificateLayout,
  validateCertificateData,
};

export function resolveCertificateTemplateForCourse(
  templates: CertificateTemplate[] = [],
  courseTemplateId?: string | null
): CertificateTemplate | null {
  if (!Array.isArray(templates) || templates.length === 0) return null;
  if (courseTemplateId) {
    const matched = templates.find((t) => t.id === courseTemplateId);
    if (matched) return matched;
  }
  const active = templates.find((t) => !t.file_path && t.is_active) || templates.find((t) => t.is_active);
  return active || templates.find((t) => !t.file_path) || templates[0] || null;
}

export function buildCertificateDataFromRecord(
  cert: Certificate,
  options?: {
    templates?: CertificateTemplate[];
    adminSettings?: Partial<AdminSettings> | null;
    fallbackStudent?: Partial<Profile> | null;
    fallbackCourseTitle?: string;
    explicitTemplate?: CertificateTemplate | null;
    includeCreditsScore?: boolean;
  }
): CertificateData {
  const requestedTemplateId = cert.course?.certificate_template_id ?? null;
  let tpl: CertificateTemplate | null = options?.explicitTemplate ?? null;
  let requestedTemplateError: string | null = null;

  if (!tpl) {
    if (requestedTemplateId) {
      if (Array.isArray(options?.templates) && options.templates.length > 0) {
        const exactMatch = options.templates.find((t) => t.id === requestedTemplateId) || null;
        if (!exactMatch) {
          requestedTemplateError =
            "The uploaded certificate template assigned to this course could not be found.";
        } else {
          tpl = exactMatch;
        }
      }
    } else {
      // Course uses Default (or an explicit template list without uploaded files)
      const builtInTemplates = (options?.templates || []).filter((t) => !t.file_path);
      tpl = resolveCertificateTemplateForCourse(builtInTemplates, null);
    }
  }

  const courseTitle =
    cert.course?.title ||
    cert.workshop?.title ||
    options?.fallbackCourseTitle ||
    "Technical Workshop Program";

  const { score, grade } = computeCertificateScoreAndGrade(cert.overall_score, cert.grade);
  const batchInfo = (cert as any).batch;
  const batchName = batchInfo?.name ? String(batchInfo.name).trim() : null;
  const batchDateRange =
    batchInfo?.starts_on && batchInfo?.ends_on
      ? formatBatchCertificateDateRange(batchInfo.starts_on, batchInfo.ends_on, batchInfo.timezone)
      : null;
  const rawCreditsEarned = (cert as any).credits_earned;
  const showCredits = options?.includeCreditsScore !== false;
  const creditsScore =
    showCredits && rawCreditsEarned !== undefined && rawCreditsEarned !== null
      ? `${Number(rawCreditsEarned)}${
          batchInfo?.pass_credits !== undefined && batchInfo?.pass_credits !== null
            ? ` (Pass: ${Number(batchInfo.pass_credits)})`
            : ''
        }`
      : null;

  return {
    studentName: cert.student?.full_name || options?.fallbackStudent?.full_name || "Enrolled Student",
    collegeName:
      cert.student?.college_name ||
      options?.fallbackStudent?.college_name ||
      CERT_ORGANIZATION_NAME,
    department:
      cert.student?.department ||
      options?.fallbackStudent?.department ||
      "",
    workshopTitle: courseTitle,
    certificateNumber: cert.certificate_number,
    completionDate: cert.completion_date || cert.issue_date,
    issueDate: cert.issue_date,
    place: cert.course?.place ?? null,
    batchName,
    batchDateRange,
    creditsScore,
    overallScore: score ?? undefined,
    grade: grade ?? undefined,
    isForceIssued: Boolean(cert.is_force_issued),
    layout: normalizeCertificateLayout(tpl?.layout),
    badgeTitle: tpl?.badge_title?.trim() || CERTIFICATE_DEFAULT_BADGE_TITLE,
    signatoryName:
      tpl?.signatory_name?.trim() ||
      options?.adminSettings?.certificate_signatory?.trim() ||
      CERTIFICATE_DEFAULT_SIGNATORY_NAME,
    signatoryTitle:
      tpl?.signatory_title?.trim() ||
      options?.adminSettings?.certificate_title?.trim() ||
      CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
    signatureImageUrl: tpl?.signature_image_url || null,
    templateFilePath: tpl?.file_path ?? null,
    requestedTemplateError,
  };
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
  logoLoadPromise = loadImageAsPngDataUrl(LOGO_MARK, 3000).then((url) => {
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

export function generateCertificatePDF(
  data: CertificateData,
  assets?: CertificateRenderAssets
): jsPDF {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const resolvedAssets: CertificateRenderAssets = {
    logoDataUrl: assets?.logoDataUrl ?? cachedLogoDataUrl,
    signatureDataUrl: assets?.signatureDataUrl ?? null,
  };

  return drawDefaultCertificateToPdfDoc(
    doc,
    {
      ...data,
      organizationName: data.organizationName || CERT_ISSUER_NAME,
    },
    resolvedAssets
  );
}

export async function generateCertificatePDFAsync(data: CertificateData): Promise<jsPDF> {
  if (data.requestedTemplateError) {
    throw new Error(data.requestedTemplateError);
  }

  if (data.templateFilePath && data.templateFilePath.trim()) {
    const validation = validateCertificateData(data);
    if (!validation.valid) {
      throw new Error(`Invalid certificate data: ${validation.errors.join(", ")}`);
    }
    const { score, grade } = computeCertificateScoreAndGrade(data.overallScore, data.grade);
    const { generateOverlayCertificatePDF } = await import("./certificateOverlay");
    return await generateOverlayCertificatePDF({
      studentName: data.studentName,
      workshopTitle: data.workshopTitle,
      certificateNumber: data.certificateNumber,
      issueDate: data.issueDate,
      completionDate: data.completionDate,
      overallScore: score,
      grade,
      place: data.place ?? null,
      batchName: data.batchName ?? null,
      batchDateRange: data.batchDateRange ?? null,
      creditsScore: data.creditsScore ?? null,
      templateFilePath: data.templateFilePath,
    });
  }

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
