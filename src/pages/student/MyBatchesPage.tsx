import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import { supabase } from '../../lib/supabase';
import { formatBatchDateTime, formatCountdownDuration } from '../../lib/batchUtils';
import type { BatchEnrollment, BatchItem } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Coins,
  Compass,
  CreditCard,
  Layers,
  RefreshCw,
} from 'lucide-react';

interface BatchExtraSummary {
  nextItem?: BatchItem | null;
  creditsEarned: number;
}

export const MyBatchesPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { serverNowMs } = useServerClock();

  const [enrollments, setEnrollments] = useState<BatchEnrollment[]>([]);
  const [extrasByBatch, setExtrasByBatch] = useState<Record<string, BatchExtraSummary>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadMyBatches = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await dataProvider.getMyBatchEnrollments(user.id);
      setEnrollments(list);

      const confirmedBatchIds = list
        .filter((e) => e.status === 'confirmed' || e.status === 'completed')
        .map((e) => e.batch_id);

      if (confirmedBatchIds.length > 0) {
        const [{ data: itemsData }, { data: ledgerData }] = await Promise.all([
          supabase
            .from('batch_items')
            .select('*')
            .in('batch_id', confirmedBatchIds)
            .order('opens_at', { ascending: true }),
          supabase
            .from('batch_credit_ledger')
            .select('batch_id, credits_awarded')
            .eq('student_id', user.id)
            .in('batch_id', confirmedBatchIds),
        ]);

        const map: Record<string, BatchExtraSummary> = {};
        for (const id of confirmedBatchIds) {
          map[id] = { nextItem: null, creditsEarned: 0 };
        }
        const nowIso = new Date().toISOString();
        for (const row of (itemsData || []) as BatchItem[]) {
          const entry = map[row.batch_id];
          if (!entry) continue;
          if (!entry.nextItem && ((row.closes_at && row.closes_at >= nowIso) || row.opens_at >= nowIso)) {
            entry.nextItem = row;
          }
        }
        for (const row of (ledgerData || []) as Array<{ batch_id: string; credits_awarded: number }>) {
          const entry = map[row.batch_id];
          if (entry) entry.creditsEarned += Number(row.credits_awarded || 0);
        }
        setExtrasByBatch(map);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load your batches.');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadMyBatches();
  }, [loadMyBatches]);

  const getDisplayStatusBadge = (enr: BatchEnrollment) => {
    if (enr.status === 'confirmed' && enr.batch?.status === 'running') {
      return <Badge variant="success">{t('batch.running')}</Badge>;
    }
    if (enr.status === 'completed' || enr.batch?.status === 'completed') {
      return <Badge variant="success">{t('batch.completed')}</Badge>;
    }
    if (enr.status === 'confirmed') return <Badge variant="success">{t('batch.confirmed')}</Badge>;
    if (enr.status === 'reserved' || enr.status === 'waitlisted') {
      return <Badge variant="warning">{t(`batch.${enr.status}` as any)}</Badge>;
    }
    if (enr.status === 'removed' || enr.status === 'expired') {
      return <Badge variant="destructive">{t(`batch.${enr.status}` as any)}</Badge>;
    }
    return <Badge variant="outline">{t(`batch.${enr.status}` as any)}</Badge>;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.myBatches')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track your reserved, waitlisted, active, and completed batch cohorts.
          </p>
        </div>

        <Link to="/student/batch-courses">
          <Button variant="outline" size="sm" leftIcon={<Compass className="w-4 h-4" />}>
            {t('sidebar.student.batchCourses')}
          </Button>
        </Link>
      </div>

      {errorMsg && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadMyBatches}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            {t('staff.live.retryBtn')}
          </Button>
        </Card>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((n) => (
            <div key={n} className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : enrollments.length === 0 ? (
        <Card className="p-10 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            You have not joined any batches yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Browse upcoming cohorts to reserve a seat or join a waitlist.
          </p>
          <Link to="/student/batch-courses">
            <Button variant="primary" size="sm" leftIcon={<Compass className="w-4 h-4" />}>
              {t('sidebar.student.batchCourses')}
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {enrollments.map((enr) => {
            const batch = enr.batch;
            const course = batch?.course;
            const extra = extrasByBatch[enr.batch_id];
            const passMark = Number(batch?.pass_credits || 0);
            const creditsEarned = Number(extra?.creditsEarned || 0);
            const creditPct = passMark > 0 ? Math.min(100, Math.round((creditsEarned / passMark) * 100)) : 0;
            const holdCountdown = formatCountdownDuration(enr.reserved_until, serverNowMs);
            const isConfirmed = enr.status === 'confirmed' || enr.status === 'completed';

            return (
              <Card key={enr.id} className="p-5 border-slate-200 dark:border-slate-800 flex flex-col space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1b6b3a] dark:text-emerald-400">
                      {batch?.name || 'Cohort Batch'}
                    </p>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                      {course?.title || 'Batch Course'}
                    </h2>
                    {batch && (
                      <p className="text-xs text-slate-500">
                        {formatBatchDateTime(batch.starts_on, batch.timezone)} —{' '}
                        {formatBatchDateTime(batch.ends_on, batch.timezone)}
                      </p>
                    )}
                  </div>
                  {getDisplayStatusBadge(enr)}
                </div>

                {enr.status === 'reserved' && batch?.is_paid && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                    {enr.payment?.status === 'pending_review' || enr.payment?.status === 'pending'
                      ? 'Payment proof submitted — verification in progress.'
                      : holdCountdown.expired
                      ? 'Seat reservation hold expired.'
                      : t('batch.seatHeldFor', { countdown: holdCountdown.label })}
                    {enr.reserved_until && !holdCountdown.expired && (
                      <span className="sr-only">
                        Expires at {formatBatchDateTime(enr.reserved_until, batch.timezone)}
                      </span>
                    )}
                  </div>
                )}

                {isConfirmed && batch && (
                  <div className="space-y-3 pt-1">
                    {extra?.nextItem && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs flex items-start gap-2">
                        <Calendar className="w-4 h-4 text-[#1b6b3a] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white block">
                            Next: {extra.nextItem.title}
                          </span>
                          <span className="text-slate-500">
                            {formatBatchDateTime(extra.nextItem.opens_at, batch.timezone)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span className="inline-flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 text-[#1b6b3a]" />
                          Credits Earned
                        </span>
                        <span>
                          {creditsEarned} / {passMark} pass mark
                        </span>
                      </div>
                      <ProgressBar value={creditPct} showLabel={false} size="sm" />
                    </div>
                  </div>
                )}

                <div className="pt-2 mt-auto flex flex-wrap gap-2 justify-end border-t border-slate-100 dark:border-slate-800">
                  {isConfirmed ? (
                    <Link to={`/student/batches/${enr.batch_id}`} className="w-full sm:w-auto">
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full bg-[#1b6b3a] text-white"
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        {t('batch.openBatchHome')}
                      </Button>
                    </Link>
                  ) : enr.status === 'reserved' && batch?.is_paid ? (
                    <Link to={`/student/batch-courses/${enr.batch_id}/pay`} className="w-full sm:w-auto">
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full bg-[#1b6b3a] text-white"
                        leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                      >
                        Complete Payment
                      </Button>
                    </Link>
                  ) : (
                    <Link to={`/student/batch-courses/${enr.batch_id}`} className="w-full sm:w-auto">
                      <Button variant="outline" size="sm" className="w-full">
                        View Details
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
