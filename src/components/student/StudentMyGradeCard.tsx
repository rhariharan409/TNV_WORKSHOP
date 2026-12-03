import React from 'react';
import { CourseStudentGrade } from '../../types/database';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Award, CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

interface StudentMyGradeCardProps {
  grade: CourseStudentGrade | null;
  isLoading?: boolean;
}

export const StudentMyGradeCard: React.FC<StudentMyGradeCardProps> = ({
  grade,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 animate-pulse space-y-4">
        <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      </Card>
    );
  }

  if (!grade) {
    return (
      <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        Enroll in this course to view your grade breakdown and progress.
      </Card>
    );
  }

  const components = [
    {
      label: 'Exams (Best Attempt)',
      value: grade.exam_pct,
      weight: grade.effective_weights?.exams ?? 0,
      emptyLabel: 'No exam configured',
    },
    {
      label: 'Assignments',
      value: grade.assignment_pct,
      weight: grade.effective_weights?.assignments ?? 0,
      emptyLabel: 'No assignments yet',
    },
    {
      label: 'Quizzes',
      value: grade.quiz_pct,
      weight: grade.effective_weights?.quizzes ?? 0,
      emptyLabel: 'No quizzes yet',
    },
    {
      label: 'Attendance',
      value: grade.attendance_pct,
      weight: grade.effective_weights?.attendance ?? 0,
      emptyLabel: 'Not yet counted',
    },
  ];

  const letterBg =
    !grade.passed || grade.grade_letter === 'F'
      ? 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800'
      : grade.grade_letter === 'A+' || grade.grade_letter === 'A'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800'
      : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800';

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#1b6b3a] dark:text-emerald-400" />
              <span>My Grade</span>
            </h3>
            {grade.is_provisional ? (
              <Badge variant="warning" className="gap-1">
                <Clock className="w-3 h-3" /> Provisional
              </Badge>
            ) : (
              <Badge variant="success">Final Grade</Badge>
            )}
            <Badge variant={grade.passed ? 'success' : 'destructive'} className="gap-1">
              {grade.passed ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Passed
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3" /> Below Pass Mark ({grade.pass_mark}%)
                </>
              )}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Weighted score: <strong className="text-slate-900 dark:text-white">{grade.final_score}%</strong> (Pass mark: {grade.pass_mark}%)
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div
            className={`w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-sm ${letterBg}`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Grade</span>
            <span className="text-2xl font-black leading-none">{grade.grade_letter}</span>
          </div>
        </div>
      </div>

      {/* Component Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {components.map((comp) => (
          <div
            key={comp.label}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold">{comp.label}</span>
              {comp.value !== null && (
                <span className="font-bold text-[#1b6b3a] dark:text-emerald-400">
                  {comp.weight}% wt
                </span>
              )}
            </div>
            {comp.value === null ? (
              <p className="text-xs font-semibold text-slate-400 italic pt-0.5">
                {comp.emptyLabel}
              </p>
            ) : (
              <p className="text-xl font-black text-slate-900 dark:text-white">{comp.value}%</p>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-xl p-3">
        <Info className="w-4 h-4 shrink-0 text-[#1b6b3a] dark:text-emerald-400 mt-0.5" />
        <span>
          {grade.is_provisional
            ? 'Your grade is marked provisional until you complete 100% of this course. Components that do not exist for this course (such as unrecorded attendance or courses without quizzes) have their weights redistributed automatically.'
            : 'Course completed. Your final grade and pass status determine certificate eligibility.'}
        </span>
      </div>
    </Card>
  );
};
