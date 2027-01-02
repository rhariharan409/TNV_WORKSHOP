import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedCategoryLabel, localizeCourse } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { matchesDeliveryMode } from '../../lib/batchUtils';
import { CourseStudentGrade } from '../../types/database';
import { LOGO_MARK } from '../../config/brand';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Modal } from '../../components/ui/Modal';
import { cn, getCardAccent } from '../../lib/utils';
import {
  courseHasModules,
  isCourseGradeAwaitingFinalExam,
  isCourseGradeNotStarted,
} from '../../lib/gradingUtils.js';
import {
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  Sparkles,
  AlertTriangle,
  Trash2,
  Award,
  Trophy,
} from 'lucide-react';
import { CourseLeaderboardModal } from '../../components/common/CourseLeaderboardModal';

export const MyCourses: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [courseEnrollments, setCourseEnrollments] = useState<any[]>([]);
  const [gradesMap, setGradesMap] = useState<Record<string, CourseStudentGrade>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [unenrollTarget, setUnenrollTarget] = useState<{ id: string; courseId: string; title: string } | null>(null);
  const [isUnenrolling, setIsUnenrolling] = useState(false);
  const [leaderboardCourse, setLeaderboardCourse] = useState<{ id: string; title: string } | null>(null);

  const loadData = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    const [cEnrs, gradeList] = await Promise.all([
      dataProvider.getStudentCourseEnrollments(user.id),
      dataProvider.getCourseStudentGrades(undefined, user.id).catch(() => []),
    ]);
    const gMap: Record<string, CourseStudentGrade> = {};
    gradeList.forEach((g) => {
      gMap[g.course_id] = g;
    });
    setGradesMap(gMap);
    setCourseEnrollments(cEnrs.filter((e) => matchesDeliveryMode(e, 'self_paced')));
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const handleConfirmUnenroll = async () => {
    if (!unenrollTarget || !user?.id) return;
    setIsUnenrolling(true);
    try {
      await dataProvider.unenrollCourse(unenrollTarget.id, user.id, unenrollTarget.courseId);
      setUnenrollTarget(null);
      await loadData();
    } catch (err: any) {
      alert(t('student.courses.unenrollFailed', { message: err.message }));
    } finally {
      setIsUnenrolling(false);
    }
  };

  const totalEnrollments = courseEnrollments.length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('student.courses.myTitle')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('student.courses.mySubtitle')}
          </p>
        </div>

        <Link to="/student/available-courses">
          <Button variant="outline" size="sm" leftIcon={<Compass className="w-4 h-4" />}>
            {t('student.dashboard.exploreCatalog')}
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : totalEnrollments === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="font-bold text-base text-slate-900 dark:text-white">{t('student.courses.noCourses')}</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {t('student.courses.mySubtitle')}
          </p>
          <Link to="/student/available-courses">
            <Button variant="primary" size="sm" leftIcon={<Compass className="w-4 h-4" />}>
              {t('student.courses.browseCourses')}
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Direct Course Enrollments */}
          {courseEnrollments.map((enr) => {
            const rawCourse = (Array.isArray(enr.course) ? enr.course[0] : enr.course) || {};
            const course = localizeCourse(rawCourse, language);
            const courseId = course?.id || enr.course_id;
            const courseTitle = course?.title || (enr as any).course_title || 'Enrolled Course';
            const progress = enr.progress_percentage || 0;
            const isCompleted = enr.is_completed || progress >= 100;

            const accent = getCardAccent(course?.category || enr.id);
            const courseGrade = gradesMap[courseId];
            const isPaidPending =
              Boolean(course?.is_paid) &&
              (enr.status === 'payment_verification_pending' || enr.status === 'payment_pending');
            const isPaidRejected = Boolean(course?.is_paid) && enr.status === 'rejected';

            return (
              <Card
                key={enr.id}
                className={cn(
                  "hover-card overflow-hidden shadow-sm flex flex-col justify-between",
                  accent.topBorder
                )}
              >
                <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
                  {/* Compact Header & Metadata */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={course?.thumbnail_url || LOGO_MARK}
                        alt={courseTitle}
                        className="w-12 h-12 rounded-xl object-contain shrink-0 p-1 bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-800/50"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="brand" className="text-[10px] px-2 py-0.5">
                            {getLocalizedCategoryLabel(course?.category, t)}
                          </Badge>
                          <Badge variant={course?.is_paid ? 'warning' : 'outline'} className="text-[10px] px-2 py-0.5">
                            {course?.is_paid
                              ? `${t('common.paid')} • ₹${course.price || 0}`
                              : t('common.free')}
                          </Badge>
                          <Badge
                            variant={
                              isPaidPending
                                ? 'warning'
                                : isPaidRejected
                                ? 'destructive'
                                : isCompleted
                                ? 'success'
                                : progress > 0
                                ? 'brand'
                                : 'outline'
                            }
                            className="text-[10px] px-2 py-0.5 uppercase"
                          >
                            {isPaidPending
                              ? t('status.pending')
                              : isPaidRejected
                              ? t('status.rejected')
                              : isCompleted
                              ? t('status.completed')
                              : progress > 0
                              ? t('status.in_progress')
                              : t('status.not_started')}
                          </Badge>
                          {courseGrade && (
                            isCourseGradeAwaitingFinalExam(courseGrade) ? (
                              <Badge variant="warning" className="gap-1 text-[10px] px-2 py-0.5">
                                <GraduationCap className="w-3 h-3" />
                                {t('student.courses.attendFinalExamBadge')}
                              </Badge>
                            ) : isCourseGradeNotStarted(courseGrade) ? (
                              <Badge variant="outline" className="gap-1 text-[10px] px-2 py-0.5">
                                <Clock className="w-3 h-3" />
                                {t('status.not_started')}
                              </Badge>
                            ) : (
                              <Badge
                                variant={
                                  !courseGrade.passed || courseGrade.grade_letter === 'F'
                                    ? 'destructive'
                                    : courseGrade.grade_letter === 'A+' || courseGrade.grade_letter === 'A'
                                    ? 'success'
                                    : 'warning'
                                }
                                className="gap-1 text-[10px] px-2 py-0.5"
                              >
                                <Award className="w-3 h-3" />
                                {t('student.courses.gradeBadgePrefix', {
                                  letter: courseGrade.grade_letter,
                                  score: courseGrade.final_score,
                                })}
                                {courseGrade.is_provisional ? ` ${t('student.courses.provSuffix')}` : ''}
                              </Badge>
                            )
                          )}
                        </div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {courseTitle}
                        </h2>
                        {course?.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {course.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Real Database Progress Statistics (hidden if course has 0 modules) */}
                    {courseHasModules(course, enr) && (
                      <div className="space-y-2.5 pt-2 border-t border-emerald-200/50 dark:border-emerald-800/40">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {t('student.courses.progressSessions', {
                              done: enr.completed_sessions || 0,
                              total: enr.total_sessions || 0,
                            })}
                          </span>
                          <span className="font-extrabold text-brand-600 dark:text-brand-400">
                            {progress}%
                          </span>
                        </div>
                        <ProgressBar value={progress} size="sm" />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2 rounded-lg bg-white/75 dark:bg-slate-900/60 border border-emerald-100/80 dark:border-emerald-900/40 min-w-0">
                            <span className="text-slate-400 block truncate">{t('student.courses.nextActivity')}</span>
                            <span className="font-semibold text-brand-600 dark:text-brand-400 truncate block">
                              {enr.next_activity || t('student.courses.allSessionsDone')}
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-white/75 dark:bg-slate-900/60 border border-emerald-100/80 dark:border-emerald-900/40 min-w-0">
                            <span className="text-slate-400 block">{t('student.courses.enrolledDate')}</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300 truncate block">
                              {new Date(enr.enrolled_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Compact Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-emerald-200/50 dark:border-emerald-800/40">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setLeaderboardCourse({ id: courseId, title: courseTitle })}
                        leftIcon={<Trophy className="w-3.5 h-3.5 text-amber-500" />}
                        title={t('student.courses.leaderboardBtn')}
                      >
                        {t('student.courses.ranksBtn')}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setUnenrollTarget({ id: enr.id, courseId, title: courseTitle })}
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-xs font-semibold"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        title={t('student.courses.unenrollModalTitle')}
                      >
                        {t('student.courses.unenrollBtn')}
                      </Button>
                    </div>

                    {isPaidPending ? (
                      <Link to={`/student/courses/${courseId}/enroll`}>
                        <Button variant="outline" size="sm" leftIcon={<Clock className="w-3.5 h-3.5 text-amber-500" />}>
                          {t('student.courses.pendingBtn')}
                        </Button>
                      </Link>
                    ) : isPaidRejected ? (
                      <Link to={`/student/courses/${courseId}/pay`}>
                        <Button variant="primary" size="sm" className="bg-amber-600 hover:bg-amber-700 text-white" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          {t('student.courses.resubmitBtn')}
                        </Button>
                      </Link>
                    ) : (
                      <Link to={`/student/courses/${courseId}`}>
                        <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          {t('common.continue')}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Unenroll Confirmation Modal */}
      <Modal
        isOpen={Boolean(unenrollTarget)}
        onClose={() => setUnenrollTarget(null)}
        title={t('student.courses.unenrollModalTitle')}
        description={t('student.courses.unenrollModalDesc')}
        maxWidth="sm"
      >
        <div className="space-y-4 py-2 text-xs">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-sm block">{t('student.courses.unenrollConfirmHeading')}</span>
              <p className="text-[11px] leading-relaxed">
                {t('student.courses.unenrollConfirmBody', { title: unenrollTarget?.title || '' })}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUnenrolling}
              onClick={() => setUnenrollTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isUnenrolling}
              onClick={handleConfirmUnenroll}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              {t('student.courses.confirmUnenrollBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      <CourseLeaderboardModal
        isOpen={Boolean(leaderboardCourse)}
        onClose={() => setLeaderboardCourse(null)}
        courseId={leaderboardCourse?.id}
        courseTitle={leaderboardCourse?.title}
      />
    </div>
  );
};
