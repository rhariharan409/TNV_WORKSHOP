import type { Examination, ExamAttempt } from '../types/database';

export type CertificateEligibilityStatusLabel =
  | 'Eligible'
  | 'Pending: complete all modules'
  | 'Pending: pass the examination';

export interface CertificateEligibilityInput {
  courseId?: string;
  allModulesCompleted?: boolean;
  progressPercentage?: number;
  isCompleted?: boolean;
  completedSessions?: number;
  totalSessions?: number;
  hasCourseExam?: boolean;
  hasPublishedExam?: boolean;
  exam?: Partial<Examination> | { is_published?: boolean | null; questions?: unknown[] | null; questions_count?: number | null } | null;
  exams?: Array<Partial<Examination> & { questions_count?: number | null }> | null;
  isExamPassed?: boolean;
  isForceIssued?: boolean;
  existingCertificateStatus?: string | null;
}

export interface CertificateEligibilityEvaluation {
  eligible: boolean;
  modulesCompleted: boolean;
  hasPublishedExam: boolean;
  examPassed: boolean;
  statusLabel: CertificateEligibilityStatusLabel;
  reason: string | null;
}

export function isPublishedExamWithQuestions(
  exam:
    | Partial<Examination>
    | { is_published?: boolean | null; questions?: unknown[] | null; questions_count?: number | null }
    | null
    | undefined
): boolean;

export function findActiveCourseExam<T extends Partial<Examination>>(
  exams: T[] | null | undefined,
  courseId: string
): T | null;

export function getPassedExamAttempt(
  attempts: Array<Partial<ExamAttempt> & { examination_id?: string }> | null | undefined,
  exam: Partial<Examination> | null | undefined
): (Partial<ExamAttempt> & { examination_id?: string }) | null;

export function didStudentPassCourseExam(
  attempts: Array<Partial<ExamAttempt> & { examination_id?: string }> | null | undefined,
  exam: Partial<Examination> | null | undefined
): boolean;

export function evaluateCertificateEligibility(
  input: CertificateEligibilityInput
): CertificateEligibilityEvaluation;
