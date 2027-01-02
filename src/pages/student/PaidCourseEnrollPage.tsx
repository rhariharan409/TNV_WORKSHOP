import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Layers,
  PlayCircle,
  AlertTriangle,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatLocalizedCourseDuration,
  getLocalizedCategoryLabel,
  getLocalizedLevelLabel,
  localizeCourse,
  localizeModule,
} from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course, CourseEnrollment, Payment } from '../../types/database';
import { isCourseDraft } from '../../lib/courseUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { LOGO_MARK } from '../../config/brand';
import { usePageTitle } from '../../hooks/usePageTitle';

const APPROVED_ENROLLMENT_STATUSES = new Set(['active', 'approved', 'completed', 'enrolled']);

export const PaidCourseEnrollPage: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [rawCourse, setCourse] = useState<Course | null>(null);
  usePageTitle(rawCourse ? localizeCourse(rawCourse, language).title : null);
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [latestPayment, setLatestPayment] = useState<Payment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrollingFree, setIsEnrollingFree] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadCourse = async () => {
      if (!courseId) {
        setIsLoading(false);
        setErrorMsg(t('student.paidEnroll.missingCourseId'));
        return;
      }

      setIsLoading(true);
      setErrorMsg(null);
      try {
        const fetched = await dataProvider.getCourseById(courseId);
        if (!fetched) {
          if (active) setErrorMsg(t('student.paidEnroll.courseNotFound'));
          return;
        }

        if (isCourseDraft(fetched) && (!user || user.role === 'student')) {
          if (active) setErrorMsg(t('student.paidEnroll.draftNotOpen'));
          return;
        }

        // Free courses skip this page and enroll directly
        if (!fetched.is_paid && user?.id) {
          if (active) setIsEnrollingFree(true);
          await dataProvider.enrollInCourse(fetched.id, user.id);
          if (active) {
            navigate(`/student/courses/${fetched.id}`, { replace: true });
          }
          return;
        }

        let enr: CourseEnrollment | null = null;
        let pay: Payment | null = null;
        if (user?.id) {
          const res = await dataProvider.getStudentCoursePaymentStatus(fetched.id, user.id);
          enr = res.enrollment;
          pay = res.latestPayment;
        }

        if (active) {
          setCourse(fetched);
          setEnrollment(enr);
          setLatestPayment(pay);
        }
      } catch (err: any) {
        if (active) {
          setErrorMsg(err?.message || 'Failed to load course details.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
          setIsEnrollingFree(false);
        }
      }
    };

    loadCourse();
    return () => {
      active = false;
    };
  }, [courseId, user?.id, navigate]);

  if (isLoading || isEnrollingFree) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1b6b3a] border-t-transparent mx-auto" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {isEnrollingFree ? t('student.paidEnroll.enrollingFree') : t('student.paidEnroll.loadingOverview')}
        </p>
      </div>
    );
  }

  if (errorMsg || !rawCourse) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {errorMsg || t('student.paidEnroll.courseNotFound')}
        </h2>
        <Link to="/student/available-courses">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            {t('sidebar.student.availableCourses')}
          </Button>
        </Link>
      </div>
    );
  }

  const isApproved =
    Boolean(enrollment?.status && APPROVED_ENROLLMENT_STATUSES.has(enrollment.status)) ||
    latestPayment?.status === 'approved' ||
    latestPayment?.status === 'verified';

  const isPending =
    !isApproved &&
    (enrollment?.status === 'payment_verification_pending' ||
      latestPayment?.status === 'pending_review' ||
      latestPayment?.status === 'pending');

  const isAwaitingPayment = !isApproved && !isPending && latestPayment?.status === 'awaiting_proof';

  const isRejected =
    !isApproved &&
    !isPending &&
    (enrollment?.status === 'rejected' || latestPayment?.status === 'rejected');

  const course = localizeCourse(rawCourse, language);
  const modules = (course.modules || []).map((m) => localizeModule(m, language));
  const totalSessions = modules.reduce((sum, m) => sum + (m.sessions?.length || 0), 0);

  // Use admin-entered learning outcomes when provided; otherwise derive from published modules
  const learningPoints =
    course.what_you_will_learn && course.what_you_will_learn.length > 0
      ? course.what_you_will_learn
      : modules.map((m) => m.title).filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <Link
          to="/student/available-courses"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b6b3a] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('sidebar.student.availableCourses')}</span>
        </Link>
      </div>

      {/* Course Cover & Summary Header */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
            <img
              src={course.thumbnail_url || LOGO_MARK}
              alt={course.title}
              className="w-full max-h-56 object-contain rounded-xl"
            />
          </div>

          <div className="md:col-span-7 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {course.category && <Badge variant="brand">{getLocalizedCategoryLabel(course.category, t)}</Badge>}
                {course.level && (
                  <Badge variant="outline" className="capitalize">
                    {getLocalizedLevelLabel(course.level, t)}
                  </Badge>
                )}
                <Badge
                  variant={
                    isApproved
                      ? 'success'
                      : isPending
                      ? 'warning'
                      : isRejected
                      ? 'destructive'
                      : 'warning'
                  }
                  className="font-extrabold"
                >
                  {isApproved
                    ? t('status.approved')
                    : isPending
                    ? t('status.under_review')
                    : isRejected
                    ? t('status.rejected')
                    : isAwaitingPayment
                    ? t('student.paidEnroll.awaitingAmount', { price: Number(course.price || 0).toLocaleString('en-IN') })
                    : `₹${Number(course.price || 0).toLocaleString('en-IN')} INR`}
                </Badge>
              </div>

              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {course.title}
              </h1>

              {course.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">{t('role.instructor')}</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <User className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {course.instructor_name || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">{t('student.courses.durationLabel')}</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {formatLocalizedCourseDuration(course, '—', t)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">{t('student.paidEnroll.curriculumLabel')}</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <Layers className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {modules.length} {t('student.courses.modules')} • {totalSessions} {t('student.courses.sessionsCountWord', { count: totalSessions })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* What You Will Learn */}
      {learningPoints.length > 0 && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#1b6b3a]" />
            <span>{t('student.paidEnroll.whatYouLearn')}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {learningPoints.map((point, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50"
              >
                <CheckCircle2 className="w-4 h-4 text-[#1b6b3a] shrink-0 mt-0.5" />
                <span className="font-medium text-slate-800 dark:text-slate-200">{point}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modules Outline */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1b6b3a]" />
            <span>{t('student.paidEnroll.modulesOutline')}</span>
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {modules.length} {t('student.courses.modules')}
          </span>
        </div>

        {modules.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">{t('student.courseView.noModuleSessions')}</p>
        ) : (
          <div className="space-y-3">
            {modules.map((mod, idx) => {
              const modMins = (mod.sessions || []).reduce(
                (sum, s) => sum + (Number(s.duration_minutes) || 0),
                0
              );
              const moduleStatusLabel = isApproved
                ? t('status.in_progress')
                : t('status.not_started');
              return (
              <div
                key={mod.id || idx}
                className="hover-row p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto] sm:grid-cols-[2rem_minmax(0,1fr)_4.5rem_auto] items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#1b6b3a] dark:text-emerald-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="hover-row-title font-semibold text-sm text-slate-900 dark:text-white min-w-0">
                    {mod.title}
                  </h3>
                  <span className="hidden sm:inline-block text-[11px] font-mono text-slate-500 text-right tabular-nums">
                    {modMins > 0 ? `${modMins}m` : `${mod.sessions?.length || 0}`}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                    {moduleStatusLabel}
                  </span>
                </div>
                {mod.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pl-10">{mod.description}</p>
                )}
                {mod.sessions && mod.sessions.length > 0 && (
                  <div className="space-y-1 pt-1 pl-4 border-l-2 border-[#1b6b3a]/30">
                    {mod.sessions.map((s, sIdx) => (
                      <div
                        key={s.id || sIdx}
                        className="hover-row rounded-lg px-2.5 py-1.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <PlayCircle className="w-3.5 h-3.5 text-[#1b6b3a] shrink-0" />
                        <span className="hover-row-title font-semibold min-w-0">{s.title}</span>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
                          {s.duration_minutes ? `${s.duration_minutes}m` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Bottom Enrollment / Payment CTA */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        {isApproved ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('student.paidEnroll.enrollmentApproved')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('student.paidEnroll.fullAccessMsg')}
                </p>
              </div>
            </div>
            <Link to={`/student/courses/${course.id}`} className="w-full sm:w-auto">
              <Button
                variant="primary"
                size="md"
                className="w-full sm:w-auto bg-[#1b6b3a] hover:bg-[#14532d] text-white font-bold"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {t('student.courses.continueLearning')}
              </Button>
            </Link>
          </div>
        ) : isPending ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('status.under_review')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('student.paidEnroll.verifyingBankMsg')}
                  {latestPayment?.reference_code ? ` (${latestPayment.reference_code})` : ''}
                  {latestPayment?.utr ? ` • UTR: ${latestPayment.utr}` : ''}
                </p>
              </div>
            </div>
            <Badge variant="warning" className="px-3 py-1.5 text-xs font-bold self-start sm:self-center">
              {t('status.under_review')}
            </Badge>
          </div>
        ) : (
          <div className="space-y-4">
            {isRejected && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">{t('student.paidEnroll.prevRejected')}</span>
                  <span>
                    {latestPayment?.rejection_reason || t('student.paidEnroll.defaultRejectMsg')}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block">{t('student.paidEnroll.totalFeeLabel')}</span>
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  ₹{Number(course.price || 0).toLocaleString('en-IN')}
                </span>
              </div>

              <Link to={`/student/courses/${course.id}/pay`} className="w-full sm:w-auto">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto bg-[#1b6b3a] hover:bg-[#14532d] text-white font-extrabold shadow-md"
                  leftIcon={<CreditCard className="w-4 h-4" />}
                >
                  {t('student.paidEnroll.payAmountBtn', { price: Number(course.price || 0).toLocaleString('en-IN') })}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
