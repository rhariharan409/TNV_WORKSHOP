import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPendingFinalExamStatus,
  getDisplayGradeLabel,
  isCourseGradeAwaitingFinalExam,
} from '../src/lib/gradingUtils.js';

describe('Awaiting Final Exam grade status', () => {
  it('replaces premature F with Attend Final Exam when student has not finished the Final Exam yet', () => {
    const enrolledBeforeExam = {
      course_id: 'c1',
      course_title: 'Test',
      student_id: 's1',
      student_name: 'Student One',
      student_email: 'student@example.com',
      progress_percentage: 80,
      is_completed: false,
      courses_completed_count: 0,
      assignment_pct: null,
      quiz_pct: null,
      exam_pct: 0,
      attendance_pct: null,
      final_score: 0,
      grade_letter: 'F',
      passed: false,
      is_provisional: true,
      pass_mark: 50,
      effective_weights: { exams: 100, assignments: 0, quizzes: 0, attendance: 0 },
    };

    applyPendingFinalExamStatus(enrolledBeforeExam, true, false);

    assert.equal(isCourseGradeAwaitingFinalExam(enrolledBeforeExam), true);
    assert.equal(getDisplayGradeLabel(enrolledBeforeExam), 'Attend Final Exam');
    assert.equal(enrolledBeforeExam.passed, false);
  });

  it('shows actual calculated grade once the student finishes the Final Exam (even if 0%)', () => {
    const finishedExamZero = {
      progress_percentage: 100,
      is_completed: true,
      final_score: 0,
      exam_pct: 0,
      grade_letter: 'F',
      passed: false,
    };

    applyPendingFinalExamStatus(finishedExamZero, true, true);

    assert.equal(isCourseGradeAwaitingFinalExam(finishedExamZero), false);
    assert.equal(getDisplayGradeLabel(finishedExamZero), 'F');
  });

  it('does not mark courses without a Final Exam as awaiting final exam', () => {
    const noExamCourse = {
      progress_percentage: 50,
      is_completed: false,
      final_score: 82,
      exam_pct: null,
      grade_letter: 'A',
      passed: true,
    };

    applyPendingFinalExamStatus(noExamCourse, false, false);

    assert.equal(isCourseGradeAwaitingFinalExam(noExamCourse), false);
    assert.equal(getDisplayGradeLabel(noExamCourse), 'A');
  });
});
