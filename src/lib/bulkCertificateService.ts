import type { AdminSettings, Certificate, CertificateTemplate, Course, Profile } from '../types/database';
import type { CertificateData } from './certificateGenerator';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidRecipientEmail(email?: string | null): boolean {
  if (!email) return false;
  return EMAIL_REGEX.test(email.trim());
}

export interface BulkCandidateInput {
  key: string; // unique e.g. `${studentId}:${courseId}` or `cert:${certificate.id}`
  studentId: string;
  studentName: string;
  email?: string | null;
  student?: Partial<Profile> | null;
  courseId: string;
  courseTitle: string;
  course?: Partial<Course> | null;
  score?: number | null;
  isForceIssued?: boolean;
  allModulesCompleted?: boolean;
  progressPercentage?: number;
  isCompleted?: boolean;
  hasCourseExam?: boolean;
  isExamPassed?: boolean;
  existingCertificate?: Certificate | null;
}

export function isCandidateEligibleForNewCertificate(candidate: BulkCandidateInput): {
  eligible: boolean;
  reason?: string;
} {
  if (candidate.isForceIssued) return { eligible: true };
  // Enforce 100% completion of all required modules regardless of template min_course_progress_percentage
  const hasPartialProgress =
    candidate.progressPercentage !== undefined && Number(candidate.progressPercentage) < 100;
  if (
    candidate.allModulesCompleted === false ||
    hasPartialProgress ||
    (candidate.allModulesCompleted === undefined &&
      candidate.progressPercentage === undefined &&
      candidate.isCompleted === false)
  ) {
    return {
      eligible: false,
      reason: 'All required modules must be completed (100%) before issuing a certificate.',
    };
  }
  if (candidate.hasCourseExam && !candidate.isExamPassed) {
    return {
      eligible: false,
      reason: 'Course final examination must be passed before issuing a certificate.',
    };
  }
  return { eligible: true };
}

export interface BulkBatchItemResult {
  key: string;
  studentId: string;
  studentName: string;
  email?: string | null;
  courseId: string;
  courseTitle: string;
  score?: number | null;
  isForceIssued?: boolean;
  certificateId?: string;
  certificateNumber?: string;
  issuedCertificate?: Certificate | null;
  certStatus: 'issued' | 'existing' | 'failed';
  emailStatus: 'sent' | 'failed' | 'skipped';
  status: 'success' | 'failed';
  reason: string;
  attempts: number;
}

export interface BulkBatchReport {
  batchKey: string;
  action: 'generate' | 'generate_and_email' | 'email';
  templateId: string;
  templateName: string;
  total: number;
  succeeded: number;
  failed: number;
  details: BulkBatchItemResult[];
}

export interface SendCertificateEmailParams {
  batchKey: string;
  certificateId: string;
  certificateNumber: string;
  studentId: string;
  courseId: string;
  templateId?: string | null;
  toEmail: string;
  studentName: string;
  courseTitle: string;
  issueDate: string;
  pdfBase64: string;
  verifyUrl?: string;
  simulateFailure?: boolean;
}

export interface SendCertificateEmailResponse {
  success: boolean;
  alreadySent?: boolean;
  messageId?: string | null;
  error?: string;
  message?: string;
}

export interface BulkExecutionDeps {
  issueCertificate: (
    studentId: string,
    courseId: string,
    score?: number,
    isForceIssued?: boolean
  ) => Promise<Certificate>;
  buildCertificatePayload: (
    cert: Certificate,
    options: {
      explicitTemplate: CertificateTemplate | null;
      templates?: CertificateTemplate[];
      adminSettings?: Partial<AdminSettings> | null;
      fallbackStudent?: Partial<Profile> | null;
      fallbackCourseTitle?: string;
    }
  ) => CertificateData;
  renderPdfBase64: (data: CertificateData) => Promise<string>;
  sendEmail: (params: SendCertificateEmailParams) => Promise<SendCertificateEmailResponse>;
  buildVerifyUrl?: (certificateNumber: string) => string | undefined;
}

export function isLocalhostUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.localhost')
    );
  } catch {
    return true;
  }
}

export function resolveCertificateVerifyUrl(
  certificateNumber: string,
  options?: {
    configuredSiteUrl?: string | null;
    windowOrigin?: string | null;
  }
): string | undefined {
  const path = `/verify-certificate/${encodeURIComponent(certificateNumber)}`;
  const envRecord =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | undefined> }).env
      : undefined;

  const candidates = [
    options?.configuredSiteUrl,
    envRecord?.VITE_SITE_URL,
    envRecord?.VITE_APP_URL,
    options?.windowOrigin,
    typeof window !== 'undefined' ? window.location?.origin : undefined,
  ];

  for (const base of candidates) {
    const trimmed = (base || '').trim();
    if (trimmed && /^https?:\/\//i.test(trimmed) && !isLocalhostUrl(trimmed)) {
      return `${trimmed.replace(/\/+$/, '')}${path}`;
    }
  }

  return undefined;
}

export function createBatchKey(prefix = 'batch'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Processes a batch of selected candidates using ONE shared CertificateTemplate.
 * - One failure never stops the batch.
 * - Reuses existing certificates without creating duplicates.
 * - Supports both initial batch execution and "retry failed only" keeping the same batchKey.
 */
export async function runBulkCertificateBatch(params: {
  candidates: BulkCandidateInput[];
  template: CertificateTemplate | null;
  templates?: CertificateTemplate[];
  adminSettings?: Partial<AdminSettings> | null;
  sendEmails: boolean;
  action: BulkBatchReport['action'];
  batchKey?: string;
  simulateFailure?: boolean;
  priorResults?: BulkBatchItemResult[];
  deps: BulkExecutionDeps;
}): Promise<BulkBatchReport> {
  const {
    candidates,
    template,
    templates = [],
    adminSettings = null,
    sendEmails,
    action,
    batchKey = createBatchKey(),
    simulateFailure = false,
    priorResults = [],
    deps,
  } = params;

  const pdfRenderer = deps.renderPdfBase64;
  const makeVerifyUrl =
    deps.buildVerifyUrl ??
    ((certNumber: string) => resolveCertificateVerifyUrl(certNumber));

  const priorMap = new Map<string, BulkBatchItemResult>();
  priorResults.forEach((item) => priorMap.set(item.key, item));

  const updatedResults: BulkBatchItemResult[] = [];

  for (const candidate of candidates) {
    const previous = priorMap.get(candidate.key);

    // On retry: never re-run or re-email already-succeeded students
    if (previous && previous.status === 'success') {
      updatedResults.push(previous);
      continue;
    }

    const attempts = (previous?.attempts ?? 0) + 1;
    let certRecord: Certificate | null =
      previous?.issuedCertificate || candidate.existingCertificate || null;
    let certStatus: BulkBatchItemResult['certStatus'] = certRecord ? 'existing' : 'issued';

    // Step 1: Issue certificate if not yet issued (idempotent reuse on retry)
    if (!certRecord) {
      const eligibility = isCandidateEligibleForNewCertificate(candidate);
      if (!eligibility.eligible) {
        updatedResults.push({
          key: candidate.key,
          studentId: candidate.studentId,
          studentName: candidate.studentName,
          email: candidate.email,
          courseId: candidate.courseId,
          courseTitle: candidate.courseTitle,
          score: candidate.score,
          isForceIssued: candidate.isForceIssued,
          certStatus: 'failed',
          emailStatus: 'skipped',
          status: 'failed',
          reason: `Ineligible: ${eligibility.reason}`,
          attempts,
        });
        continue;
      }

      try {
        certRecord = await deps.issueCertificate(
          candidate.studentId,
          candidate.courseId,
          candidate.score ?? undefined,
          Boolean(candidate.isForceIssued)
        );
        certStatus = 'issued';
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'Certificate issuance failed';
        updatedResults.push({
          key: candidate.key,
          studentId: candidate.studentId,
          studentName: candidate.studentName,
          email: candidate.email,
          courseId: candidate.courseId,
          courseTitle: candidate.courseTitle,
          score: candidate.score,
          isForceIssued: candidate.isForceIssued,
          certStatus: 'failed',
          emailStatus: 'skipped',
          status: 'failed',
          reason: `Certificate error: ${reason}`,
          attempts,
        });
        continue;
      }
    }

    if (!sendEmails) {
      updatedResults.push({
        key: candidate.key,
        studentId: candidate.studentId,
        studentName: candidate.studentName,
        email: candidate.email,
        courseId: candidate.courseId,
        courseTitle: candidate.courseTitle,
        score: candidate.score,
        isForceIssued: candidate.isForceIssued,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        issuedCertificate: certRecord,
        certStatus,
        emailStatus: 'skipped',
        status: 'success',
        reason:
          certStatus === 'existing'
            ? `Existing certificate kept (${certRecord.certificate_number})`
            : `Certificate issued (${certRecord.certificate_number})`,
        attempts,
      });
      continue;
    }

    // Step 2: Validate email cleanly without aborting batch
    const recipientEmail = (candidate.email || certRecord.student?.email || '').trim();
    if (!isValidRecipientEmail(recipientEmail)) {
      updatedResults.push({
        key: candidate.key,
        studentId: candidate.studentId,
        studentName: candidate.studentName,
        email: recipientEmail || null,
        courseId: candidate.courseId,
        courseTitle: candidate.courseTitle,
        score: candidate.score,
        isForceIssued: candidate.isForceIssued,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        issuedCertificate: certRecord,
        certStatus,
        emailStatus: 'failed',
        status: 'failed',
        reason: `Invalid or missing email address${recipientEmail ? ` ("${recipientEmail}")` : ''}`,
        attempts,
      });
      continue;
    }

    // Step 3: Render PDF using the single shared batch template
    try {
      const enrichedCert: Certificate = {
        ...certRecord,
        student: certRecord.student || (candidate.student as Profile | undefined),
        course: certRecord.course || (candidate.course as Course | undefined),
      };
      const payload = deps.buildCertificatePayload(enrichedCert, {
        explicitTemplate: template,
        templates,
        adminSettings,
        fallbackStudent: {
          full_name: candidate.studentName,
          email: recipientEmail,
          college_name: candidate.student?.college_name,
          department: candidate.student?.department,
        },
        fallbackCourseTitle: candidate.courseTitle,
      });

      const pdfBase64 = await pdfRenderer(payload);

      const emailRes = await deps.sendEmail({
        batchKey,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        studentId: candidate.studentId,
        courseId: candidate.courseId,
        templateId: template?.id || null,
        toEmail: recipientEmail,
        studentName: payload.studentName,
        courseTitle: payload.workshopTitle,
        issueDate: payload.issueDate,
        pdfBase64,
        verifyUrl: makeVerifyUrl(certRecord.certificate_number),
        simulateFailure,
      });

      if (!emailRes.success) {
        throw new Error(emailRes.error || 'Email delivery failed');
      }

      updatedResults.push({
        key: candidate.key,
        studentId: candidate.studentId,
        studentName: candidate.studentName,
        email: recipientEmail,
        courseId: candidate.courseId,
        courseTitle: payload.workshopTitle,
        score: candidate.score,
        isForceIssued: candidate.isForceIssued,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        issuedCertificate: certRecord,
        certStatus,
        emailStatus: 'sent',
        status: 'success',
        reason: emailRes.alreadySent
          ? `Already delivered (${certRecord.certificate_number})`
          : certStatus === 'existing'
          ? `Email sent using ${template?.template_name || 'batch template'} (${certRecord.certificate_number})`
          : `Issued & emailed (${certRecord.certificate_number})`,
        attempts,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Email delivery failed';
      updatedResults.push({
        key: candidate.key,
        studentId: candidate.studentId,
        studentName: candidate.studentName,
        email: recipientEmail,
        courseId: candidate.courseId,
        courseTitle: candidate.courseTitle,
        score: candidate.score,
        isForceIssued: candidate.isForceIssued,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        issuedCertificate: certRecord,
        certStatus,
        emailStatus: 'failed',
        status: 'failed',
        reason: errMsg,
        attempts,
      });
    }
  }

  // Preserve any untouched prior rows (e.g., if retrying failed subset)
  const finalDetails =
    priorResults.length > 0
      ? priorResults.map((orig) => updatedResults.find((u) => u.key === orig.key) || orig)
      : updatedResults;

  const succeeded = finalDetails.filter((d) => d.status === 'success').length;
  return {
    batchKey,
    action,
    templateId: template?.id || '',
    templateName: template?.template_name || 'Default Certificate Template',
    total: finalDetails.length,
    succeeded,
    failed: finalDetails.length - succeeded,
    details: finalDetails,
  };
}
