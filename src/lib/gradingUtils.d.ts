import type { Attendance, Course, CourseEnrollment, CourseStudentGrade } from '../types/database';

export declare function isCourseGradeNotStarted(
  grade?: Partial<CourseStudentGrade> | null
): boolean;

export declare function isCourseGradeAwaitingFinalExam(
  grade?: Partial<CourseStudentGrade> | null
): boolean;

export declare function applyPendingFinalExamStatus<T extends Partial<CourseStudentGrade>>(
  grade: T,
  hasCourseExam: boolean,
  hasFinishedExamAttempt: boolean
): T;

export declare function getDisplayGradeLabel(
  grade?: Partial<CourseStudentGrade> | null
): string;

export declare function courseHasModules(
  course?: Partial<Course> | null,
  enrollment?: Partial<CourseEnrollment> | null
): boolean;

export declare function mergeLiveAttendanceRecords(
  records: Attendance[],
  liveSessionId?: string,
  liveAttendanceMap?: Record<string, Attendance['status']>
): Attendance[];
