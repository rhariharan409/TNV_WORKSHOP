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
import { localizeCourse, localizeModule } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course, CourseEnrollment, Payment } from '../../types/database';
import { formatCourseDurationDisplay, isCourseDraft } from '../../lib/courseUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

const APPROVED_ENROLLMENT_STATUSES = new Set(['active', 'approved', 'completed', 'enrolled']);

export const PaidCourseEnrollPage: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [rawCourse, setCourse] = useState<Course | null>(null);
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
        setErrorMsg('Course ID is missing.');
        return;
      }

      setIsLoading(true);
      setErrorMsg(null);
      try {
        const fetched = await dataProvider.getCourseById(courseId);
        if (!fetched) {
          if (active) setErrorMsg('Course could not be found.');
          return;
        }

        if (isCourseDraft(fetched) && (!user || user.role === 'student')) {
          if (active) setErrorMsg('This course is still a draft and is not open for enrollment.');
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
          {isEnrollingFree ? 'Enrolling in free course...' : 'Loading course overview...'}
        </p>
      </div>
    );
  }

  if (errorMsg || !rawCourse) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {errorMsg || 'Course unavailable'}
        </h2>
        <Link to="/student/available-courses">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Available Courses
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
              src={course.thumbnail_url || '/tnv-logo.png'}
              alt={course.title}
              className="w-full max-h-56 object-contain rounded-xl"
            />
          </div>

          <div className="md:col-span-7 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {course.category && <Badge variant="brand">{course.category}</Badge>}
                {course.level && (
                  <Badge variant="outline" className="capitalize">
                    {course.level.replace(/_/g, ' ')}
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
                    ? 'Approved'
                    : isPending
                    ? 'Under review'
                    : isRejected
                    ? 'Rejected'
                    : isAwaitingPayment
                    ? `Awaiting payment • ₹${Number(course.price || 0).toLocaleString('en-IN')}`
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
                <span className="text-slate-400 block text-[11px]">Instructor</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <User className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {course.instructor_name || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Duration</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {formatCourseDurationDisplay(course, '—')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Curriculum</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                  <Layers className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {modules.length} Modules • {totalSessions} Sessions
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
            <span>What You Will Learn</span>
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
            <span>Course Modules Outline</span>
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {modules.length} Module{modules.length === 1 ? '' : 's'}
          </span>
        </div>

        {modules.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No modules published yet.</p>
        ) : (
          <div className="space-y-3">
            {modules.map((mod, idx) => (
              <div
                key={mod.id || idx}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Module {idx + 1}: {mod.title}
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                    {mod.sessions?.length || 0} Session{(mod.sessions?.length || 0) === 1 ? '' : 's'}
                  </span>
                </div>
                {mod.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{mod.description}</p>
                )}
                {mod.sessions && mod.sessions.length > 0 && (
                  <div className="space-y-1.5 pt-1 pl-3 border-l-2 border-[#1b6b3a]/40">
                    {mod.sessions.map((s, sIdx) => (
                      <div
                        key={s.id || sIdx}
                        className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <PlayCircle className="w-3.5 h-3.5 text-[#1b6b3a] shrink-0" />
                          <span className="truncate">{s.title}</span>
                        </span>
                        {s.duration_minutes ? (
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {s.duration_minutes}m
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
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
                  Enrollment Approved
                </h3>
                <p className="text-xs text-slate-500">
                  You have full access to this course.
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
                Continue learning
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
                  Under review
                </h3>
                <p className="text-xs text-slate-500">
                  Payment submitted{latestPayment?.reference_code ? ` (Ref: ${latestPayment.reference_code})` : ''}{latestPayment?.utr ? ` • UTR: ${latestPayment.utr}` : ''}. Our team is verifying your bank transfer.
                </p>
              </div>
            </div>
            <Badge variant="warning" className="px-3 py-1.5 text-xs font-bold self-start sm:self-center">
              Under review
            </Badge>
          </div>
        ) : (
          <div className="space-y-4">
            {isRejected && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Previous payment was rejected</span>
                  <span>
                    {latestPayment?.rejection_reason || 'Please submit a clear payment screenshot or valid 12-digit UTR.'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block">Total Course Fee</span>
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
                  Pay ₹{Number(course.price || 0).toLocaleString('en-IN')}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
