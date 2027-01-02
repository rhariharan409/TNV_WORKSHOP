import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import {
  formatBatchDateTime,
  formatCountdownDuration,
  getBatchCatalogCardState,
} from '../../lib/batchUtils';
import { formatLocalizedCourseDuration, getLocalizedLevelLabel, localizeCourse } from '../../lib/localization';
import type { BatchDetailResponse } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  MapPin,
  RefreshCw,
  Users,
  Video,
} from 'lucide-react';

function mapEnrollErrorToMessage(rawMessage: string): string {
  const m = rawMessage || '';
  if (m.includes('WINDOW_CLOSED')) return 'Enrollment for this batch is currently closed.';
  if (m.includes('BATCH_FULL')) return 'This batch is full and does not have an open waitlist.';
  if (m.includes('REMOVED')) return 'You were removed from this batch by an administrator.';
  if (m.includes('ALREADY_ENROLLED')) return 'You already have an active enrollment in this batch.';
  return m || 'Unable to process your batch enrollment. Please try again.';
}

export const BatchDetailPage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const { serverNowMs } = useServerClock();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<BatchDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!batchId) {
      setIsLoading(false);
      setLoadError('Batch ID is missing.');
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await dataProvider.getBatchDetailForStudent(batchId);
      setDetail(data);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load batch details.');
    } finally {
      setIsLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleEnroll = async () => {
    if (!batchId) return;
    setIsEnrolling(true);
    setActionError(null);
    try {
      const res = await dataProvider.enrollInBatch(batchId);
      await loadDetail();
      if (res.status === 'confirmed') {
        showToast(t('batch.seatConfirmed'), 'success');
      } else if (res.status === 'reserved') {
        showToast('Seat reserved. Complete payment before the hold timer ends.', 'info');
      } else if (res.status === 'waitlisted') {
        showToast(
          t('batch.waitlistPosition', { position: String(res.waitlist_position || 1) }),
          'info'
        );
      }
    } catch (err: any) {
      const msg = mapEnrollErrorToMessage(err?.message || '');
      setActionError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleCancelEnrollment = async () => {
    if (!batchId) return;
    setIsCancelling(true);
    setActionError(null);
    try {
      await dataProvider.cancelBatchEnrollment(batchId, 'Cancelled by student');
      setConfirmCancelOpen(false);
      showToast('Batch enrollment cancelled.', 'info');
      await loadDetail();
    } catch (err: any) {
      const msg = err?.message || 'Could not cancel batch enrollment.';
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1b6b3a] border-t-transparent mx-auto" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Loading batch details...
        </p>
      </div>
    );
  }

  if (loadError || !detail) {
    return (
      <div className="max-w-md mx-auto py-14">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Unable to load batch
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || 'Batch not found.'}
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={loadDetail}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="bg-[#1b6b3a] text-white"
            >
              {t('staff.live.retryBtn')}
            </Button>
            <Link to="/student/batch-courses">
              <Button variant="outline" size="sm">
                {t('sidebar.student.batchCourses')}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { batch, course, seat_summary, modules, schedule_summary, credit_rules, enrollment, latest_payment } = detail;
  const displayCourse = localizeCourse(course, language);
  const cardState = getBatchCatalogCardState(batch, seat_summary.seats_used, serverNowMs);
  const holdCountdown = formatCountdownDuration(enrollment?.reserved_until, serverNowMs);
  const isConfirmed = enrollment?.status === 'confirmed' || enrollment?.status === 'completed';
  const isReserved = enrollment?.status === 'reserved';
  const isWaitlisted = enrollment?.status === 'waitlisted';
  const isPaymentPendingReview =
    isReserved &&
    (latest_payment?.status === 'pending_review' || latest_payment?.status === 'pending');

  const learnList: string[] = Array.isArray(course.what_you_will_learn)
    ? course.what_you_will_learn
    : typeof course.what_you_will_learn === 'string'
    ? (course.what_you_will_learn as string)
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/student/batch-courses"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b6b3a]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('sidebar.student.batchCourses')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Badge variant={batch.is_paid ? 'warning' : 'success'}>
            {batch.is_paid
              ? `${t('batch.paid')} · ₹${Number(batch.price || course.price || 0).toLocaleString('en-IN')}`
              : t('batch.free')}
          </Badge>
          <Badge
            variant={
              cardState.chipType === 'full'
                ? 'destructive'
                : cardState.chipType === 'closed'
                ? 'outline'
                : 'success'
            }
          >
            {cardState.chipType === 'starts_in'
              ? t('batch.startsInDays', { days: String(cardState.startsInDays ?? 1) })
              : t(`batch.${cardState.chipType}` as any)}
          </Badge>
        </div>
      </div>

      {actionError && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </Card>
      )}

      {/* Header Summary Card */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1b6b3a] dark:text-emerald-400">
              {batch.name} • {getLocalizedLevelLabel(course.level || 'Beginner', t)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {displayCourse.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {displayCourse.description || 'Structured instructor-led batch cohort.'}
            </p>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#1b6b3a]" />
                <strong>{course.instructor_name || 'Instructor'}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#1b6b3a]" />
                {formatBatchDateTime(batch.starts_on, batch.timezone)} —{' '}
                {formatBatchDateTime(batch.ends_on, batch.timezone)} ({batch.timezone})
              </span>
              <span className="inline-flex items-center gap-1.5 capitalize">
                {batch.mode === 'in_person' ? (
                  <MapPin className="w-4 h-4 text-[#1b6b3a]" />
                ) : (
                  <Video className="w-4 h-4 text-[#1b6b3a]" />
                )}
                {batch.mode.replace('_', ' ')}
                {batch.venue ? ` · ${batch.venue}` : ''}
              </span>
              {course.duration_hours ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#1b6b3a]" />
                  {formatLocalizedCourseDuration(course, `${course.duration_hours} hours`, t)}
                </span>
              ) : null}
            </div>
          </div>

          {/* Seat & Enrollment Action Box */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span>Seat Availability</span>
                <span>
                  {t('batch.seatsLeftOf', {
                    left: String(seat_summary.seats_available),
                    total: String(seat_summary.seats_total),
                  })}
                </span>
              </div>
              {seat_summary.waitlisted_count > 0 && (
                <p className="text-[11px] text-slate-500">
                  {seat_summary.waitlisted_count} currently on waitlist
                </p>
              )}
            </div>

            {isConfirmed ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t('batch.seatConfirmed')}</span>
                </div>
                <Link to={`/student/batches/${batch.id}`} className="block">
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full bg-[#1b6b3a] text-white"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    {t('batch.openBatchHome')}
                  </Button>
                </Link>
              </div>
            ) : isReserved ? (
              <div className="space-y-3">
                {batch.is_paid ? (
                  <>
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
                      <p
                        className="font-bold text-amber-900 dark:text-amber-200"
                        aria-live="polite"
                      >
                        {isPaymentPendingReview
                          ? 'Payment proof submitted — verification in progress'
                          : holdCountdown.expired
                          ? 'Reservation hold window expired'
                          : t('batch.seatHeldFor', { countdown: holdCountdown.label })}
                      </p>
                      {enrollment?.reserved_until && !isPaymentPendingReview && !holdCountdown.expired && (
                        <span className="sr-only">
                          Seat hold expires at {formatBatchDateTime(enrollment.reserved_until, batch.timezone)}
                        </span>
                      )}
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        {isPaymentPendingReview
                          ? 'An admin will verify your transfer and confirm your seat.'
                          : 'Upload payment proof before your reservation timer runs out.'}
                      </p>
                    </div>
                    {!isPaymentPendingReview && !holdCountdown.expired && (
                      <Button
                        variant="primary"
                        size="md"
                        className="w-full bg-[#1b6b3a] text-white"
                        leftIcon={<CreditCard className="w-4 h-4" />}
                        onClick={() => navigate(`/student/batch-courses/${batch.id}/pay`)}
                      >
                        Pay ₹{Number(batch.price || course.price || 0).toLocaleString('en-IN')} & Upload Proof
                      </Button>
                    )}
                  </>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200">
                    {t('batch.waitingForApproval')}
                  </div>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  Cancel seat hold
                </Button>
              </div>
            ) : isWaitlisted ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200">
                  {t('batch.waitlistPosition', {
                    position: String(enrollment?.waitlist_position || 1),
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  Leave waitlist
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cardState.chipType === 'full' ? (
                  batch.waitlist_enabled ? (
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full bg-[#1b6b3a] text-white"
                      isLoading={isEnrolling}
                      onClick={handleEnroll}
                    >
                      {t('batch.joinWaitlist')}
                    </Button>
                  ) : (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 text-center">
                      {t('batch.full')}
                    </div>
                  )
                ) : cardState.chipType === 'closed' || cardState.chipType === 'completed' ? (
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 text-center">
                    {t(`batch.${cardState.chipType}` as any)}
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full bg-[#1b6b3a] text-white"
                    isLoading={isEnrolling}
                    onClick={handleEnroll}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    {batch.is_paid
                      ? `Reserve Seat · ₹${Number(batch.price || course.price || 0).toLocaleString('en-IN')}`
                      : t('batch.enrollNow')}
                  </Button>
                )}

                {enrollment?.status && ['expired', 'cancelled'].includes(enrollment.status) && (
                  <p className="text-[11px] text-slate-500 text-center">
                    Previous enrollment status: {t(`batch.${enrollment.status}` as any)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Credit Rules Summary */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#1b6b3a]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Credit & Pass Rules
          </h2>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">
          Attendance {credit_rules.live_class_credits_each} credits per live class (
          {credit_rules.live_class_count} sessions), assignments {credit_rules.assignment_credits_each}{' '}
          each ({credit_rules.assignment_count}), final exam {credit_rules.exam_credits_total}.{' '}
          <strong>
            Pass mark {credit_rules.pass_credits} of {credit_rules.total_possible_credits}.
          </strong>
        </p>
        <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Late join after {credit_rules.late_after_minutes} min</span>
          <span>•</span>
          <span>
            Late submission penalty {credit_rules.late_penalty_percent_per_day}%/day (cutoff{' '}
            {credit_rules.late_cutoff_days} days)
          </span>
          {credit_rules.min_attendance_percent ? (
            <>
              <span>•</span>
              <span>Minimum attendance: {credit_rules.min_attendance_percent}%</span>
            </>
          ) : null}
        </div>
      </Card>

      {/* What you will learn + Modules Outline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {learnList.length > 0 && (
          <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              What you will gain
            </h2>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {learnList.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1b6b3a] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card className={`p-6 border-slate-200 dark:border-slate-800 space-y-3 ${learnList.length === 0 ? 'lg:col-span-2' : ''}`}>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1b6b3a]" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Modules ({modules.length})
            </h2>
          </div>
          {modules.length === 0 ? (
            <p className="text-xs text-slate-500">Module outline will appear once published.</p>
          ) : (
            <div className="space-y-2">
              {modules.map((mod, idx) => (
                <div
                  key={mod.id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {idx + 1}. {mod.title}
                    </span>
                    {mod.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {mod.description}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline">{mod.session_count} lessons</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Schedule Summary */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#1b6b3a]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Schedule Summary ({batch.timezone})
          </h2>
        </div>
        {schedule_summary.length === 0 ? (
          <p className="text-xs text-slate-500">
            Session dates will be published inside the Batch Schedule timeline.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {schedule_summary.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {item.kind.replace('_', ' ')}
                  </Badge>
                  <span className="font-bold text-slate-900 dark:text-white">{item.title}</span>
                  {item.credits_max > 0 && (
                    <span className="text-[11px] text-slate-500">({item.credits_max} cr)</span>
                  )}
                </div>
                <span className="text-slate-600 dark:text-slate-300">
                  {formatBatchDateTime(item.opens_at, batch.timezone)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={confirmCancelOpen}
        title={isWaitlisted ? 'Leave Waitlist' : 'Cancel Seat Reservation'}
        message="Are you sure you want to release your spot? If the batch is in demand, your seat will go to the next waitlisted student."
        confirmLabel="Yes, release seat"
        cancelLabel="Keep seat"
        variant="yellow"
        isLoading={isCancelling}
        onConfirm={handleCancelEnrollment}
        onClose={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
};
