/**
 * Single shared certificate eligibility evaluation rules.
 *
 * Rules:
 * 1. Student must have completed ALL required modules/sessions (100%).
 * 2. If the course has a published examination with at least 1 question, the student must also have passed it.
 * 3. If the course has NO examination (none exists, unpublished, or 0 questions), the exam condition is skipped.
 */

export function isPublishedExamWithQuestions(exam) {
  if (!exam || exam.is_published !== true) return false;
  if (Array.isArray(exam.questions)) {
    return exam.questions.length > 0;
  }
  if (typeof exam.questions_count === 'number') {
    return exam.questions_count > 0;
  }
  return false;
}

export function findActiveCourseExam(exams, courseId) {
  if (!Array.isArray(exams) || !courseId) return null;
  return (
    exams.find(
      (e) =>
        (e.course_id === courseId || (e.course && e.course.id === courseId)) &&
        isPublishedExamWithQuestions(e)
    ) || null
  );
}

export function getPassedExamAttempt(attempts, exam) {
  if (!exam || !Array.isArray(attempts)) return null;
  const passingPct = Number(exam.passing_percentage ?? 50);
  return (
    attempts.find((a) => {
      const belongsToExam = a.exam_id === exam.id || a.examination_id === exam.id;
      if (!belongsToExam) return false;
      return (
        Boolean(a.is_passed) ||
        (a.status === 'evaluated' && Number(a.percentage ?? 0) >= passingPct)
      );
    }) || null
  );
}

export function didStudentPassCourseExam(attempts, exam) {
  return Boolean(getPassedExamAttempt(attempts, exam));
}

export function evaluateCertificateEligibility(input) {
  const safeInput = input || {};
  const isForceIssued = Boolean(safeInput.isForceIssued);
  const existingIssued = safeInput.existingCertificateStatus === 'issued';

  const hasSessionCounts =
    safeInput.totalSessions !== undefined && Number(safeInput.totalSessions) > 0;
  const hasProgress =
    safeInput.progressPercentage !== undefined && safeInput.progressPercentage !== null;
  const hasPartialProgress = hasProgress && Number(safeInput.progressPercentage) < 100;

  let modulesCompleted;
  if (hasSessionCounts) {
    modulesCompleted =
      Number(safeInput.completedSessions ?? 0) >= Number(safeInput.totalSessions) &&
      !hasPartialProgress &&
      safeInput.allModulesCompleted !== false;
  } else if (safeInput.allModulesCompleted !== undefined) {
    modulesCompleted = Boolean(safeInput.allModulesCompleted) && !hasPartialProgress;
  } else if (hasProgress) {
    modulesCompleted = Number(safeInput.progressPercentage) >= 100;
  } else {
    modulesCompleted = safeInput.isCompleted !== false;
  }

  let hasPublishedExam;
  if (safeInput.exam !== undefined) {
    hasPublishedExam = isPublishedExamWithQuestions(safeInput.exam);
  } else if (Array.isArray(safeInput.exams) && safeInput.courseId) {
    hasPublishedExam = Boolean(findActiveCourseExam(safeInput.exams, safeInput.courseId));
  } else {
    hasPublishedExam = Boolean(safeInput.hasCourseExam ?? safeInput.hasPublishedExam);
  }

  const examPassed = !hasPublishedExam || Boolean(safeInput.isExamPassed);
  const eligible = isForceIssued || existingIssued || (modulesCompleted && examPassed);

  let statusLabel;
  let reason = null;
  if (eligible) {
    statusLabel = 'Eligible';
  } else if (!modulesCompleted) {
    statusLabel = 'Pending: complete all modules';
    reason = 'All required modules must be completed (100%) before issuing a certificate.';
  } else {
    statusLabel = 'Pending: pass the examination';
    reason = 'Course final examination must be passed before issuing a certificate.';
  }

  return {
    eligible,
    modulesCompleted,
    hasPublishedExam,
    examPassed,
    statusLabel,
    reason,
  };
}
