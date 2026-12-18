import type { Certificate, Session, SessionProgress } from '../types/database';

/**
 * When true, enrolled students can access and complete course modules in any order.
 * Set to false to re-enforce strict sequential module locking (Module N-1 must complete first).
 */
export const ALLOW_ANY_MODULE_ORDER = true;

export function isQuizSessionItem(session: {
  session_type?: string | null;
  description?: string | null;
  title?: string | null;
}): boolean {
  const titleLower = String(session.title || '').toLowerCase();
  return (
    session.session_type === 'quiz' ||
    Boolean(session.description?.includes('"is_quiz":true')) ||
    titleLower.includes('assessment') ||
    titleLower.includes('quiz')
  );
}

export interface ModuleCompletionSummary {
  moduleId: string;
  title: string;
  totalSessions: number;
  completedSessions: number;
  allNonQuizCompleted: boolean;
  quizPassed: boolean;
  isCompleted: boolean;
  percentage: number;
}

export interface CourseCompletionSummary {
  moduleSummaries: ModuleCompletionSummary[];
  completedModulesCount: number;
  totalModulesCount: number;
  requiredModulesCount: number;
  totalSessionsCount: number;
  completedSessionsCount: number;
  allSessionsCompleted: boolean;
  allModulesCompleted: boolean;
  canEarnCertificate: boolean;
  progressPercent: number;
}

export function isModuleUnlocked(params: {
  moduleIndex: number;
  modules: Array<{ id: string }>;
  sessionsByModule: Record<string, Session[]>;
  progressList: SessionProgress[];
  passedQuizzes?: Set<string>;
  isEnrolled?: boolean;
  allowAnyModuleOrder?: boolean;
}): boolean {
  const {
    moduleIndex,
    modules,
    sessionsByModule,
    progressList,
    passedQuizzes = new Set<string>(),
    isEnrolled = true,
    allowAnyModuleOrder = ALLOW_ANY_MODULE_ORDER,
  } = params;

  if (!isEnrolled) {
    return false;
  }

  if (allowAnyModuleOrder) {
    return true;
  }

  // Sequential locking (active when ALLOW_ANY_MODULE_ORDER === false)
  if (moduleIndex <= 0) return true;
  const prevModule = modules[moduleIndex - 1];
  if (!prevModule) return true;

  const prevSessions = sessionsByModule[prevModule.id] || [];
  if (prevSessions.length === 0) return true;

  const nonQuizSessions = prevSessions.filter((s) => !isQuizSessionItem(s));
  const prevQuiz = prevSessions.find((s) => isQuizSessionItem(s));

  const allNonQuizCompleted =
    nonQuizSessions.length === 0 ||
    nonQuizSessions.every((s) => progressList.some((p) => p.session_id === s.id && p.is_completed));

  if (!allNonQuizCompleted) {
    return false;
  }

  if (prevQuiz) {
    return (
      passedQuizzes.has(prevModule.id) ||
      passedQuizzes.has(prevQuiz.id) ||
      progressList.some((p) => p.session_id === prevQuiz.id && p.is_completed)
    );
  }

  return true;
}

export function computeModuleCompletionSummary(
  module: { id: string; title?: string },
  sessions: Session[],
  progressList: SessionProgress[],
  passedQuizzes: Set<string> = new Set<string>()
): ModuleCompletionSummary {
  const isDone = (sessId: string) =>
    progressList.some((p) => p.session_id === sessId && p.is_completed);

  const totalSessions = sessions.length;
  const completedSessions = sessions.filter((s) => isDone(s.id)).length;
  const modQuiz = sessions.find((s) => isQuizSessionItem(s));
  const nonQuiz = sessions.filter((s) => !isQuizSessionItem(s));

  const allNonQuizCompleted = nonQuiz.length === 0 || nonQuiz.every((s) => isDone(s.id));
  const quizPassed = modQuiz
    ? passedQuizzes.has(module.id) || passedQuizzes.has(modQuiz.id) || isDone(modQuiz.id)
    : true;

  const isCompleted =
    totalSessions > 0 &&
    (modQuiz ? allNonQuizCompleted && quizPassed : completedSessions === totalSessions);

  const percentage =
    totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  return {
    moduleId: module.id,
    title: module.title || 'Module',
    totalSessions,
    completedSessions,
    allNonQuizCompleted,
    quizPassed,
    isCompleted,
    percentage,
  };
}

export function computeCourseCompletionStatus(params: {
  modules: Array<{ id: string; title?: string }>;
  sessionsByModule: Record<string, Session[]>;
  progressList: SessionProgress[];
  passedQuizzes?: Set<string>;
  hasCourseExam: boolean;
  isExamPassed: boolean;
}): CourseCompletionSummary {
  const {
    modules,
    sessionsByModule,
    progressList,
    passedQuizzes = new Set<string>(),
    hasCourseExam,
    isExamPassed,
  } = params;

  const moduleSummaries = modules.map((mod) =>
    computeModuleCompletionSummary(mod, sessionsByModule[mod.id] || [], progressList, passedQuizzes)
  );

  const requiredModules = moduleSummaries.filter((m) => m.totalSessions > 0);
  const completedModulesCount = moduleSummaries.filter((m) => m.isCompleted).length;
  const totalSessionsCount = moduleSummaries.reduce((sum, m) => sum + m.totalSessions, 0);
  const completedSessionsCount = moduleSummaries.reduce((sum, m) => sum + m.completedSessions, 0);

  const allSessionsCompleted =
    totalSessionsCount > 0 && completedSessionsCount >= totalSessionsCount;

  // Every required module (with >= 1 session) must be completed and course must contain content
  const allModulesCompleted =
    requiredModules.length > 0 && requiredModules.every((m) => m.isCompleted) && allSessionsCompleted;

  const canEarnCertificate = allModulesCompleted && (!hasCourseExam || isExamPassed);

  const progressPercent = (() => {
    if (totalSessionsCount === 0) return 0;
    if (!hasCourseExam) {
      return allModulesCompleted
        ? 100
        : Math.min(99, Math.round((completedSessionsCount / totalSessionsCount) * 100));
    }
    if (allModulesCompleted && isExamPassed) {
      return 100;
    }
    if (allModulesCompleted && !isExamPassed) {
      return 80;
    }
    return Math.round((completedSessionsCount / totalSessionsCount) * 80);
  })();

  return {
    moduleSummaries,
    completedModulesCount,
    totalModulesCount: modules.length,
    requiredModulesCount: requiredModules.length,
    totalSessionsCount,
    completedSessionsCount,
    allSessionsCompleted,
    allModulesCompleted,
    canEarnCertificate,
    progressPercent,
  };
}

export function checkBulkCertificateCandidateEligibility(candidate: {
  existingCertificate?: Certificate | null;
  isForceIssued?: boolean;
  allModulesCompleted?: boolean;
  progressPercentage?: number;
  isCompleted?: boolean;
  hasCourseExam?: boolean;
  isExamPassed?: boolean;
  templateMinProgressPercentage?: number | null; // Ignored intentionally: 100% of required modules is always mandatory
}): { eligible: boolean; reason?: string } {
  if (candidate.existingCertificate && candidate.existingCertificate.status === 'issued') {
    return { eligible: true };
  }
  if (candidate.isForceIssued) {
    return { eligible: true };
  }

  const hasPartialProgress =
    candidate.progressPercentage !== undefined && Number(candidate.progressPercentage) < 100;

  const modulesDone =
    candidate.allModulesCompleted !== undefined
      ? candidate.allModulesCompleted && !hasPartialProgress
      : !hasPartialProgress &&
        (candidate.progressPercentage !== undefined
          ? Number(candidate.progressPercentage) >= 100
          : candidate.isCompleted !== false);

  if (!modulesDone) {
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

/**
 * Normalizes backend/fallback certificate eligibility responses so that
 * 100% completion of all required modules is always mandatory regardless of
 * certificate_templates.min_course_progress_percentage.
 */
export function enforceStrict100PercentCourseEligibility<T extends Record<string, any>>(
  rawResult: T | null | undefined
): T & { is_eligible: boolean; all_modules_completed: boolean; reason?: string | null } {
  if (!rawResult || typeof rawResult !== 'object') {
    return {
      is_eligible: false,
      all_modules_completed: false,
      reason: 'All required modules must be completed (100%) before issuing a certificate.',
    } as any;
  }

  const totalModules = Number(rawResult.total_modules ?? 0);
  const completedModules = Number(rawResult.completed_modules ?? 0);
  const totalSessions = Number(rawResult.total_sessions ?? 0);
  const completedSessions = Number(rawResult.completed_sessions ?? 0);
  const hasProgressField =
    rawResult.progress_percentage !== undefined && rawResult.progress_percentage !== null;
  const progressPct = hasProgressField ? Number(rawResult.progress_percentage) : 0;

  const modulesOk =
    rawResult.all_modules_completed !== false &&
    (totalModules === 0 || completedModules >= totalModules) &&
    (totalSessions === 0 || completedSessions >= totalSessions) &&
    (!hasProgressField || progressPct >= 100);

  const examsOk = rawResult.exams_satisfied !== false;
  const assignmentsOk = rawResult.assignments_satisfied !== false;
  const projectsOk = rawResult.projects_satisfied !== false;

  const strictEligible = Boolean(rawResult.is_eligible) && modulesOk && examsOk && assignmentsOk && projectsOk;
  const reason = !strictEligible
    ? rawResult.reason ||
      (!modulesOk
        ? 'All required modules must be completed (100%) before a certificate can be issued.'
        : 'Certificate eligibility requirements have not been met.')
    : rawResult.reason ?? null;

  return {
    ...rawResult,
    is_eligible: strictEligible,
    all_modules_completed: modulesOk,
    reason,
  };
}
