/**
 * Returns true when a student has not started any part of a course yet
 * (0% progress, not completed, and 0/null score across all graded components),
 * so UI surfaces show "Not Started" instead of a failing "F" grade.
 */
export function isCourseGradeNotStarted(grade) {
  if (!grade) return false;
  if (grade.not_started === true || String(grade.grade_letter || '').toLowerCase() === 'not started') {
    return true;
  }
  const progressZero = Number(grade.progress_percentage ?? 0) <= 0;
  const notCompleted = !grade.is_completed && !grade.completed_at;
  const scoreZero = Number(grade.final_score ?? 0) <= 0;
  const noExam = grade.exam_pct === null || grade.exam_pct === undefined || Number(grade.exam_pct) <= 0;
  const noAssign = grade.assignment_pct === null || grade.assignment_pct === undefined || Number(grade.assignment_pct) <= 0;
  const noQuiz = grade.quiz_pct === null || grade.quiz_pct === undefined || Number(grade.quiz_pct) <= 0;
  const noAtt = grade.attendance_pct === null || grade.attendance_pct === undefined || Number(grade.attendance_pct) <= 0;
  return progressZero && notCompleted && scoreZero && noExam && noAssign && noQuiz && noAtt;
}

/**
 * Returns true when the course has a Final Exam and the student has not
 * finished/submitted any attempt yet, so UI surfaces prompt the student to
 * attend the final exam instead of showing a premature "F" grade.
 */
export function isCourseGradeAwaitingFinalExam(grade) {
  if (!grade) return false;
  if (
    grade.awaiting_final_exam === true ||
    String(grade.grade_letter || '').toLowerCase() === 'attend final exam'
  ) {
    return true;
  }
  return false;
}

/**
 * Applies awaiting-final-exam status when a course has a published exam and
 * the student has no submitted/evaluated/timed_out attempt yet.
 */
export function applyPendingFinalExamStatus(grade, hasCourseExam, hasFinishedExamAttempt) {
  if (!grade) return grade;
  if (hasCourseExam && !hasFinishedExamAttempt) {
    grade.awaiting_final_exam = true;
    grade.not_started = false;
    grade.passed = false;
    grade.grade_letter = 'Attend Final Exam';
    return grade;
  }
  grade.awaiting_final_exam = false;
  return grade;
}

export function getDisplayGradeLabel(grade) {
  if (!grade) return 'Not Started';
  if (isCourseGradeAwaitingFinalExam(grade)) return 'Attend Final Exam';
  if (isCourseGradeNotStarted(grade)) return 'Not Started';
  return String(grade.grade_letter || 'F');
}

/**
 * Returns false when a course clearly has 0 modules so progress percentages/bars are hidden.
 */
export function courseHasModules(course, enrollment) {
  if (typeof enrollment?.modules_count === 'number') {
    return enrollment.modules_count > 0;
  }
  if (typeof course?.modules_count === 'number') {
    return course.modules_count > 0;
  }
  if (Array.isArray(course?.modules)) {
    return course.modules.length > 0;
  }
  if (typeof enrollment?.total_sessions === 'number') {
    return enrollment.total_sessions > 0;
  }
  return true;
}

/**
 * Merges unsaved/live per-student attendance map edits into fetched DB records for instant summary updates.
 */
export function mergeLiveAttendanceRecords(records = [], liveSessionId, liveAttendanceMap) {
  if (!liveSessionId || !liveAttendanceMap) return records;
  const retained = records.filter((r) => r.live_session_id !== liveSessionId);
  const existingForSession = new Map();
  records
    .filter((r) => r.live_session_id === liveSessionId)
    .forEach((r) => existingForSession.set(r.student_id, r));

  const liveEntries = Object.entries(liveAttendanceMap).map(([studentId, status]) => {
    const prev = existingForSession.get(studentId);
    return {
      ...(prev || {
        id: `live-${liveSessionId}-${studentId}`,
        live_session_id: liveSessionId,
        student_id: studentId,
        marked_at: new Date().toISOString(),
      }),
      status,
    };
  });

  return [...retained, ...liveEntries];
}
