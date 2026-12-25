/**
 * Feature toggle gating automatic server-side certificate issuance & email triggers.
 * Kept false until visual comparison (PDF vs app preview) on a single test student passes.
 */
export const AUTO_CERT_TRIGGERS_ENABLED = false;

export type AutoCertTriggerSource =
  | 'module_completion'
  | 'exam_submission'
  | 'assignment_grading'
  | 'attendance_marking'
  | 'meet_attendance_import';

export async function runAutoCertificateTriggerIfEnabled(params: {
  studentId: string;
  courseId: string;
  source: AutoCertTriggerSource;
  checkEligibility: (studentId: string, courseId: string) => Promise<{ is_eligible?: boolean } | null>;
  invokeAutoIssueAndEmail: (studentId: string, courseId: string) => Promise<void>;
  enabled?: boolean;
}): Promise<{ triggered: boolean; skippedReason?: string }> {
  const isEnabled = params.enabled ?? AUTO_CERT_TRIGGERS_ENABLED;
  if (!isEnabled) {
    return { triggered: false, skippedReason: 'triggers_disabled' };
  }
  if (!params.studentId || !params.courseId) {
    return { triggered: false, skippedReason: 'missing_ids' };
  }

  try {
    const elig = await params.checkEligibility(params.studentId, params.courseId);
    if (!elig?.is_eligible) {
      return { triggered: false, skippedReason: 'not_eligible' };
    }
    await params.invokeAutoIssueAndEmail(params.studentId, params.courseId);
    return { triggered: true };
  } catch (err) {
    console.warn(`Auto certificate trigger (${params.source}) non-fatal error:`, err);
    return { triggered: false, skippedReason: 'error' };
  }
}
