import React from 'react';
import { Link } from 'react-router-dom';
import { CourseStudentGrade } from '../../types/database';
import {
  isCourseGradeAwaitingFinalExam,
  isCourseGradeNotStarted,
} from '../../lib/gradingUtils.js';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Award, CheckCircle2, Clock, GraduationCap, Info, XCircle } from 'lucide-react';

interface StudentMyGradeCardProps {
  grade: CourseStudentGrade | null;
  isLoading?: boolean;
}

export const StudentMyGradeCard: React.FC<StudentMyGradeCardProps> = ({
  grade,
  isLoading = false,
}) => {
  const { t } = useLanguage();
  if (isLoading) {
    return (
      <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 animate-pulse space-y-4">
        <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
        {t('student.gradeCard.enrollPrompt')}
      </Card>
    );
  }

  const awaitingExam = isCourseGradeAwaitingFinalExam(grade);
  const notStarted = !awaitingExam && isCourseGradeNotStarted(grade);

  const components = [
    {
      label: t('student.gradeCard.examsLabel'),
      value: grade.exam_pct,
      weight: grade.effective_weights?.exams ?? 0,
      emptyLabel: awaitingExam ? t('student.gradeCard.attendFinalExam') : t('student.gradeCard.noExamConfigured'),
      isExamPending: awaitingExam,
    },
    {
      label: t('student.gradeCard.assignmentsLabel'),
      value: grade.assignment_pct,
      weight: grade.effective_weights?.assignments ?? 0,
      emptyLabel: t('student.gradeCard.noAssignmentsYet'),
      isExamPending: false,
    },
    {
      label: t('student.gradeCard.quizzesLabel'),
      value: grade.quiz_pct,
      weight: grade.effective_weights?.quizzes ?? 0,
      emptyLabel: t('student.gradeCard.noQuizzesYet'),
      isExamPending: false,
    },
    {
      label: t('student.gradeCard.attendanceLabel'),
      value: grade.attendance_pct,
      weight: grade.effective_weights?.attendance ?? 0,
      emptyLabel: t('student.gradeCard.notYetCounted'),
      isExamPending: false,
    },
  ];

  const letterBg = awaitingExam
    ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800'
    : notStarted
    ? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    : !grade.passed || grade.grade_letter === 'F'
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
              <span>{t('student.gradeCard.title')}</span>
            </h3>
            {awaitingExam ? (
              <Badge variant="warning" className="gap-1">
                <GraduationCap className="w-3 h-3" /> {t('student.courses.attendFinalExamBadge')}
              </Badge>
            ) : notStarted ? (
              <Badge variant="outline" className="gap-1">
                <Clock className="w-3 h-3" /> {t('status.not_started')}
              </Badge>
            ) : (
              <>
                {grade.is_provisional ? (
                  <Badge variant="warning" className="gap-1">
                    <Clock className="w-3 h-3" /> {t('student.gradeCard.provisionalBadge')}
                  </Badge>
                ) : (
                  <Badge variant="success">{t('student.gradeCard.finalGradeBadge')}</Badge>
                )}
                <Badge variant={grade.passed ? 'success' : 'destructive'} className="gap-1">
                  {grade.passed ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> {t('status.passed') !== 'status.passed' ? t('status.passed') : t('status.approved')}
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3 h-3" /> {t('student.gradeCard.belowPassBadge', { pass: grade.pass_mark })}
                    </>
                  )}
                </Badge>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {awaitingExam ? (
              t('student.gradeCard.awaitingExamMsg')
            ) : notStarted ? (
              t('student.gradeCard.notStartedMsg')
            ) : (
              <>
                {t('student.gradeCard.weightedScoreLine', { score: grade.final_score, pass: grade.pass_mark })}
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {awaitingExam ? (
            <Link
              to="/student/examinations"
              className={`px-3.5 py-2.5 rounded-2xl border-2 flex flex-col items-center justify-center shadow-sm hover:opacity-90 transition-opacity ${letterBg}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                {t('student.gradeCard.gradeStatusLabel')}
              </span>
              <span className="text-xs font-black leading-tight text-center flex items-center gap-1 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>{t('student.gradeCard.attendExamLabel')}</span>
              </span>
            </Link>
          ) : (
            <div
              className={`px-3 min-w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-sm ${letterBg}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                {notStarted ? t('student.gradeCard.gradeStatusLabel') : t('student.gradeCard.gradeLabel')}
              </span>
              <span className={notStarted ? 'text-xs font-black leading-tight text-center' : 'text-2xl font-black leading-none'}>
                {notStarted ? t('status.not_started') : grade.grade_letter}
              </span>
            </div>
          )}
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
              {(comp.value !== null || comp.isExamPending) && (
                <span className="font-bold text-[#1b6b3a] dark:text-emerald-400">
                  {t('student.gradeCard.wtSuffix', { wt: comp.weight })}
                </span>
              )}
            </div>
            {comp.isExamPending ? (
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300 pt-0.5">
                {t('student.gradeCard.attendExamForGrade')}
              </p>
            ) : comp.value === null ? (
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
          {awaitingExam
            ? t('student.gradeCard.footerAwaitingExam')
            : grade.is_provisional
            ? t('student.gradeCard.footerProvisional')
            : t('student.gradeCard.footerCompleted')}
        </span>
      </div>
    </Card>
  );
};
