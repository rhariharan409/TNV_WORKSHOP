import type { AdminSettings, Batch, Certificate, CertificateTemplate, Course, Profile } from '../types/database';
import type { CertificateData } from './certificateGenerator';
import {
  evaluateCertificateEligibility,
  type CertificateEligibilityStatusLabel,
} from './certificateEligibilityRule.js';
import { resolveCourseTemplateWithFallback } from './certificateBaseLayout.js';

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
  batchId?: string | null;
  batch?: Partial<Batch> | null;
  creditsEarned?: number | null;
  includeCreditsScore?: boolean;
  score?: number | null;
  isForceIssued?: boolean;
  allModulesCompleted?: boolean;
  progressPercentage?: number;
  isCompleted?: boolean;
  completedSessions?: number;
  totalSessions?: number;
  hasCourseExam?: boolean;
  isExamPassed?: boolean;
  existingCertificate?: Certificate | null;
}

export function isCandidateEligibleForNewCertificate(candidate: BulkCandidateInput): {
  eligible: boolean;
  reason?: string;
  statusLabel: CertificateEligibilityStatusLabel;
} {
  const result = evaluateCertificateEligibility({
    isForceIssued: candidate.isForceIssued,
    existingCertificateStatus: candidate.existingCertificate?.status ?? null,
    allModulesCompleted: candidate.allModulesCompleted,
    progressPercentage: candidate.progressPercentage,
    isCompleted: candidate.isCompleted,
    completedSessions: candidate.completedSessions,
    totalSessions: candidate.totalSessions,
    hasCourseExam: candidate.hasCourseExam,
    isExamPassed: candidate.isExamPassed,
  });

  return {
    eligible: result.eligible,
    reason: result.reason ?? undefined,
    statusLabel: result.statusLabel,
  };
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
  resolvedTemplateId?: string | null;
  resolvedTemplateName?: string | null;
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
      fallbackTemplate?: CertificateTemplate | null;
      templates?: CertificateTemplate[];
      adminSettings?: Partial<AdminSettings> | null;
      fallbackStudent?: Partial<Profile> | null;
      fallbackCourseTitle?: string;
      includeCreditsScore?: boolean;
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

    const effectiveCourseTemplateId =
      certRecord?.course?.certificate_template_id ??
      candidate.course?.certificate_template_id ??
      null;

    const studentTemplate = resolveCourseTemplateWithFallback(
      templates,
      effectiveCourseTemplateId,
      template
    );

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
        resolvedTemplateId: studentTemplate?.id ?? null,
        resolvedTemplateName: studentTemplate?.template_name ?? null,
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
        resolvedTemplateId: studentTemplate?.id ?? null,
        resolvedTemplateName: studentTemplate?.template_name ?? null,
      });
      continue;
    }

    // Step 3: Render PDF using the single template resolved once for this student
    try {
      const mergedCourse: Partial<Course> | undefined =
        certRecord.course || candidate.course
          ? {
              ...(candidate.course as Course | undefined),
              ...(certRecord.course as Course | undefined),
              certificate_template_id: effectiveCourseTemplateId,
            }
          : undefined;

      const enrichedCert: Certificate = {
        ...certRecord,
        batch_id: certRecord.batch_id ?? candidate.batchId ?? null,
        batch: certRecord.batch || (candidate.batch as Batch | undefined),
        credits_earned:
          (certRecord as any).credits_earned ?? candidate.creditsEarned ?? undefined,
        student: certRecord.student || (candidate.student as Profile | undefined),
        course: mergedCourse as Course | undefined,
      };
      const payload = deps.buildCertificatePayload(enrichedCert, {
        explicitTemplate: studentTemplate,
        fallbackTemplate: template,
        templates,
        adminSettings,
        fallbackStudent: {
          full_name: candidate.studentName,
          email: recipientEmail,
          college_name: candidate.student?.college_name,
          department: candidate.student?.department,
        },
        fallbackCourseTitle: candidate.courseTitle,
        includeCreditsScore: candidate.includeCreditsScore,
      });

      const pdfBase64 = await pdfRenderer(payload);

      const emailRes = await deps.sendEmail({
        batchKey,
        certificateId: certRecord.id,
        certificateNumber: certRecord.certificate_number,
        studentId: candidate.studentId,
        courseId: candidate.courseId,
        templateId: studentTemplate?.id || null,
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
          ? `Email sent using ${studentTemplate?.template_name || 'default template'} (${certRecord.certificate_number})`
          : `Issued & emailed using ${studentTemplate?.template_name || 'default template'} (${certRecord.certificate_number})`,
        attempts,
        resolvedTemplateId: studentTemplate?.id ?? null,
        resolvedTemplateName: studentTemplate?.template_name ?? null,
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
        resolvedTemplateId: studentTemplate?.id ?? null,
        resolvedTemplateName: studentTemplate?.template_name ?? null,
      });
    }
  }

  // Preserve any untouched prior rows (e.g., if retrying failed subset)
  const finalDetails =
    priorResults.length > 0
      ? priorResults.map((orig) => updatedResults.find((u) => u.key === orig.key) || orig)
      : updatedResults;

  const uniqueTemplates = new Map<string, string>();
  finalDetails.forEach((item) => {
    if (item.resolvedTemplateId) {
      uniqueTemplates.set(
        item.resolvedTemplateId,
        item.resolvedTemplateName || 'Certificate Template'
      );
    }
  });

  let reportTemplateId = template?.id || '';
  let reportTemplateName = template?.template_name || 'Default Certificate Template';
  if (uniqueTemplates.size > 1) {
    reportTemplateId = '';
    reportTemplateName = 'Multiple templates';
  } else if (uniqueTemplates.size === 1) {
    const [onlyEntry] = Array.from(uniqueTemplates.entries());
    reportTemplateId = onlyEntry[0];
    reportTemplateName = onlyEntry[1];
  }

  const succeeded = finalDetails.filter((d) => d.status === 'success').length;
  return {
    batchKey,
    action,
    templateId: reportTemplateId,
    templateName: reportTemplateName,
    total: finalDetails.length,
    succeeded,
    failed: finalDetails.length - succeeded,
    details: finalDetails,
  };
}
