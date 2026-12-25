import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  courseHasModules,
  getDisplayGradeLabel,
  isCourseGradeNotStarted,
  mergeLiveAttendanceRecords,
} from '../src/lib/gradingUtils.js';

describe('Batch 1 bug fixes (Not Started vs F, zero-module progress hiding, live attendance sync)', () => {
  it('detects Not Started courses and does not label unstarted enrollments as grade F', () => {
    const unstartedGrade = {
      progress_percentage: 0,
      is_completed: false,
      completed_at: null,
      final_score: 0,
      exam_pct: null,
      assignment_pct: null,
      quiz_pct: null,
      attendance_pct: null,
      grade_letter: 'F',
      passed: false,
    };

    assert.equal(isCourseGradeNotStarted(unstartedGrade), true);
    assert.equal(getDisplayGradeLabel(unstartedGrade), 'Not Started');

    const rpcZeroedCourseGrade = {
      ...unstartedGrade,
      exam_pct: 0,
      assignment_pct: 0,
    };
    assert.equal(isCourseGradeNotStarted(rpcZeroedCourseGrade), true);
    assert.equal(getDisplayGradeLabel(rpcZeroedCourseGrade), 'Not Started');

    const startedLowScore = {
      progress_percentage: 40,
      is_completed: false,
      final_score: 25,
      exam_pct: 25,
      assignment_pct: null,
      quiz_pct: null,
      attendance_pct: null,
      grade_letter: 'F',
      passed: false,
    };
    assert.equal(isCourseGradeNotStarted(startedLowScore), false);
    assert.equal(getDisplayGradeLabel(startedLowScore), 'F');
  });

  it('hides course progress when modules_count or modules length is zero', () => {
    assert.equal(courseHasModules({ modules_count: 0 }, { modules_count: 0, total_sessions: 0 }), false);
    assert.equal(courseHasModules({ modules: [] }, { total_sessions: 0 }), false);
    assert.equal(courseHasModules({ modules_count: 2 }, { modules_count: 2, total_sessions: 4 }), true);
    assert.equal(courseHasModules(undefined, { total_sessions: 3 }), true);
  });

  it('immediately merges live attendanceMap edits over fetched session records for summary cards', () => {
    const dbRecords = [
      { id: 'a1', live_session_id: 's1', student_id: 'u1', status: 'absent' as const, marked_at: '2026-12-25T00:00:00Z' },
      { id: 'a2', live_session_id: 's1', student_id: 'u2', status: 'absent' as const, marked_at: '2026-12-25T00:00:00Z' },
      { id: 'a3', live_session_id: 's2', student_id: 'u1', status: 'present' as const, marked_at: '2026-12-25T00:00:00Z' },
    ];

    const updated = mergeLiveAttendanceRecords(dbRecords, 's1', {
      u1: 'present',
      u2: 'late',
    });

    const s1 = updated.filter((r) => r.live_session_id === 's1');
    const s2 = updated.filter((r) => r.live_session_id === 's2');
    assert.equal(s1.find((r) => r.student_id === 'u1')?.status, 'present');
    assert.equal(s1.find((r) => r.student_id === 'u2')?.status, 'late');
    assert.equal(s2.length, 1);
    assert.equal(s2[0].status, 'present');
  });
});
