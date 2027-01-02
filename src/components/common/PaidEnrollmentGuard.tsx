import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Clock, CreditCard, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dataProvider } from '../../lib/dataProvider';
import { Course, CourseEnrollment, Payment } from '../../types/database';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface PaidEnrollmentGuardProps {
  children: React.ReactNode;
}

const APPROVED_ENROLLMENT_STATUSES = new Set(['active', 'approved', 'completed', 'enrolled']);

export const PaidEnrollmentGuard: React.FC<PaidEnrollmentGuardProps> = ({ children }) => {
  const { id: routeId } = useParams<{ id: string }>();
  const { user, role } = useAuth();
  const { t } = useLanguage();

  const [isChecking, setIsChecking] = useState(true);
  const [isAllowed, setIsAllowed] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [latestPayment, setLatestPayment] = useState<Payment | null>(null);

  const isStaff =
    role === 'master_admin' ||
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'instructor';

  useEffect(() => {
    let active = true;

    const verifyAccess = async () => {
      if (isStaff) {
        if (active) {
          setIsAllowed(true);
          setIsChecking(false);
        }
        return;
      }

      if (!routeId || routeId === 'undefined' || !user?.id) {
        if (active) {
          setIsAllowed(true);
          setIsChecking(false);
        }
        return;
      }

      setIsChecking(true);
      try {
        const fetchedCourse = await dataProvider.getCourseById(routeId).catch(() => null);
        if (!fetchedCourse) {
          if (active) {
            setIsAllowed(true);
            setIsChecking(false);
          }
          return;
        }

        if (!fetchedCourse.is_paid) {
          if (active) {
            setCourse(fetchedCourse);
            setIsAllowed(true);
            setIsChecking(false);
          }
          return;
        }

        const { enrollment: enr, latestPayment: pay } =
          await dataProvider.getStudentCoursePaymentStatus(fetchedCourse.id, user.id);

        const hasApprovedEnr = Boolean(enr?.status && APPROVED_ENROLLMENT_STATUSES.has(enr.status));
        const hasApprovedPay = Boolean(
          pay?.status === 'approved' || pay?.status === 'verified'
        );

        if (active) {
          setCourse(fetchedCourse);
          setEnrollment(enr);
          setLatestPayment(pay);
          setIsAllowed(hasApprovedEnr || hasApprovedPay);
        }
      } catch (err) {
        console.warn('PaidEnrollmentGuard verification note:', err);
        if (active) {
          setIsAllowed(false);
        }
      } finally {
        if (active) setIsChecking(false);
      }
    };

    verifyAccess();
    return () => {
      active = false;
    };
  }, [routeId, user?.id, isStaff]);

  if (isChecking) {
    return (
      <div data-portal="student" className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#1b6b3a] border-t-transparent" />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            {t('shared.paidGuard.verifyingAccess')}
          </p>
        </div>
      </div>
    );
  }

  if (isAllowed) {
    return <>{children}</>;
  }

  const isPending =
    enrollment?.status === 'payment_verification_pending' ||
    latestPayment?.status === 'pending_review' ||
    latestPayment?.status === 'pending';
  const isAwaitingPayment = !isPending && latestPayment?.status === 'awaiting_proof';
  const isRejected =
    enrollment?.status === 'rejected' || latestPayment?.status === 'rejected';

  return (
    <div data-portal="student" className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-6 sm:p-8 text-center space-y-5 border-slate-200 dark:border-slate-800 shadow-lg">
        <div
          className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
            isPending
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600'
              : isRejected
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-[#1b6b3a]'
          }`}
        >
          {isPending ? (
            <Clock className="w-7 h-7" />
          ) : isRejected ? (
            <AlertTriangle className="w-7 h-7" />
          ) : (
            <Lock className="w-7 h-7" />
          )}
        </div>

        <div className="space-y-2">
          <Badge variant={isPending || isAwaitingPayment ? 'warning' : isRejected ? 'destructive' : 'brand'}>
            {isPending
              ? t('status.under_review')
              : isRejected
              ? t('status.rejected')
              : isAwaitingPayment
              ? t('status.awaiting_proof')
              : t('shared.paidGuard.paidCourseTag', { price: course?.price || 0 })}
          </Badge>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            {course?.title || t('shared.paidGuard.paidCourseLocked')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {isPending
              ? t('shared.paidGuard.pendingBody')
              : isRejected
              ? t('shared.paidGuard.rejectedBody', {
                  reason: latestPayment?.rejection_reason ? ` ("${latestPayment.rejection_reason}")` : '',
                })
              : t('shared.paidGuard.unpaidBody')}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          {course && !isPending && (
            <Link to={isRejected ? `/student/courses/${course.id}/pay` : `/student/courses/${course.id}/enroll`}>
              <Button
                variant="primary"
                size="md"
                className="w-full bg-[#1b6b3a] hover:bg-[#14532d] text-white font-bold"
                leftIcon={<CreditCard className="w-4 h-4" />}
              >
                {isRejected
                  ? t('shared.paidGuard.resubmitBtn', { price: course.price || 0 })
                  : t('shared.paidGuard.enrollPayBtn', { price: course.price || 0 })}
              </Button>
            </Link>
          )}

          {course && isPending && (
            <Link to={`/student/courses/${course.id}/enroll`}>
              <Button variant="outline" size="md" className="w-full font-bold">
                {t('shared.paidGuard.viewStatusBtn')}
              </Button>
            </Link>
          )}

          <Link to="/student/available-courses">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              {t('shared.paidGuard.backCoursesBtn')}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};
