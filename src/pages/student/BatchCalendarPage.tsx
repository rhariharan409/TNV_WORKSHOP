import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import { supabase } from '../../lib/supabase';
import { buildBatchIcsString } from '../../lib/batchIcs.js';
import { BatchCalendarGrid, type BatchCalendarEventItem } from '../../components/batch/BatchCalendarGrid';
import type { BatchEnrollment, BatchItem } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { CalendarDays, Copy, Download, RefreshCw, Rss, Trash2 } from 'lucide-react';

async function generateOpaqueTokenAndHash(): Promise<{ rawToken: string; tokenHash: string }> {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rawToken = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawToken));
  const tokenHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { rawToken, tokenHash };
}

export const BatchCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { serverNowMs } = useServerClock();
  const navigate = useNavigate();

  const [confirmedBatches, setConfirmedBatches] = useState<BatchEnrollment[]>([]);
  const [events, setEvents] = useState<BatchCalendarEventItem[]>([]);
  const [feedTokensActive, setFeedTokensActive] = useState<Record<string, boolean>>({});
  const [generatedFeedUrls, setGeneratedFeedUrls] = useState<Record<string, string>>({});
  const [revokeBatchId, setRevokeBatchId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadCalendar = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const enrs = await dataProvider.getMyBatchEnrollments(user.id);
      const confirmed = enrs.filter((e) => e.status === 'confirmed' || e.status === 'completed');
      setConfirmedBatches(confirmed);
      if (confirmed.length === 0) {
        setEvents([]);
        return;
      }

      const batchIds = confirmed.map((e) => e.batch_id);
      const byId = new Map(confirmed.map((e) => [e.batch_id, e]));

      const [{ data: itemsData }, { data: ledgerData }] = await Promise.all([
        supabase.from('batch_items').select('*').in('batch_id', batchIds).order('opens_at', { ascending: true }),
        supabase
          .from('batch_credit_ledger')
          .select('batch_item_id, reason')
          .eq('student_id', user.id)
          .in('batch_id', batchIds),
      ]);

      const completedSet = new Set(
        (ledgerData || [])
          .filter((l: any) => l.reason !== 'missed' && l.reason !== 'absent')
          .map((l: any) => l.batch_item_id)
      );

      setEvents(
        ((itemsData || []) as BatchItem[]).map((item) => {
          const enr = byId.get(item.batch_id);
          return {
            id: item.id,
            batch_id: item.batch_id,
            kind: item.kind,
            title: item.title,
            opens_at: item.opens_at,
            closes_at: item.closes_at,
            credits_max: item.credits_max,
            timezone: enr?.batch?.timezone || 'Asia/Kolkata',
            batchName: enr?.batch?.name || 'Batch',
            courseTitle: enr?.batch?.course?.title || 'Cohort Course',
            completed: completedSet.has(item.id),
          };
        })
      );

      const statusEntries = await Promise.all(
        batchIds.map(async (bId) => {
          try {
            const st = await dataProvider.batchManageCalendarToken(bId, 'status');
            return [bId, Boolean(st.has_active_token)] as const;
          } catch {
            return [bId, false] as const;
          }
        })
      );
      setFeedTokensActive(Object.fromEntries(statusEntries));
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const handleDownloadIcs = async (batchId: string) => {
    try {
      const payload = await dataProvider.getBatchIcsPayload(batchId);
      const ics = buildBatchIcsString(payload);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(payload.batch_name || 'batch').replace(/\s+/g, '_')}.ics`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast(err?.message || 'Failed to download .ics calendar.', 'error');
    }
  };

  const handleRotateFeedToken = async (batchId: string) => {
    try {
      const { rawToken, tokenHash } = await generateOpaqueTokenAndHash();
      await dataProvider.batchManageCalendarToken(batchId, 'rotate', tokenHash);
      const httpsUrl = `${window.location.origin}/api/batch-calendar?batchId=${encodeURIComponent(
        batchId
      )}&token=${encodeURIComponent(rawToken)}`;
      setFeedTokensActive((prev) => ({ ...prev, [batchId]: true }));
      setGeneratedFeedUrls((prev) => ({ ...prev, [batchId]: httpsUrl }));
      showToast('Private calendar feed link generated. Copy and subscribe in your calendar app.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to create subscription link.', 'error');
    }
  };

  const handleRevokeFeedToken = async () => {
    if (!revokeBatchId) return;
    try {
      await dataProvider.batchManageCalendarToken(revokeBatchId, 'revoke');
      setFeedTokensActive((prev) => ({ ...prev, [revokeBatchId]: false }));
      setGeneratedFeedUrls((prev) => {
        const next = { ...prev };
        delete next[revokeBatchId];
        return next;
      });
      setRevokeBatchId(null);
      showToast('Calendar subscription token revoked.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to revoke token.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.batchCalendar')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Month, week, and agenda views plus .ics download & private webcal sync.
          </p>
        </div>
        <Link to="/student/my-batches">
          <Button variant="outline" size="sm">{t('sidebar.student.myBatches')}</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : confirmedBatches.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <CalendarDays className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No active batch schedules</p>
          <Link to="/student/batch-courses">
            <Button variant="primary" size="sm">{t('sidebar.student.batchCourses')}</Button>
          </Link>
        </Card>
      ) : (
        <>
          <BatchCalendarGrid
            events={events}
            nowMs={serverNowMs}
            showLockState
            onSelectEvent={(ev) => navigate(`/student/batches/${ev.batch_id}`)}
          />

          {/* Calendar Download (.ics) & Subscribe (webcal) per Batch */}
          <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Rss className="w-4 h-4 text-[#1b6b3a]" />
              <span>Sync with Google / Apple / Outlook Calendar</span>
            </h2>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {confirmedBatches.map((enr) => {
                const feedUrl = generatedFeedUrls[enr.batch_id];
                const webcalUrl = feedUrl ? feedUrl.replace(/^https?:\/\//i, 'webcal://') : null;
                const hasActive = Boolean(feedTokensActive[enr.batch_id]);

                return (
                  <div key={enr.id} className="py-3.5 space-y-2.5 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {enr.batch?.course?.title || 'Course'} · {enr.batch?.name}
                        </span>
                        <span className="text-slate-500">
                          {hasActive ? 'Subscription feed active' : 'No active subscription token'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadIcs(enr.batch_id)}
                          leftIcon={<Download className="w-3.5 h-3.5" />}
                        >
                          Add to Calendar (.ics)
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleRotateFeedToken(enr.batch_id)}
                          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                        >
                          {hasActive ? 'Regenerate Feed URL' : 'Subscribe (Private URL)'}
                        </Button>
                        {hasActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRevokeBatchId(enr.batch_id)}
                            leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>

                    {feedUrl && webcalUrl && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="success">Save this private URL now (shown once per rotation)</Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="text-[11px] break-all flex-1 text-slate-700 dark:text-slate-200">
                            {webcalUrl}
                          </code>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard?.writeText(webcalUrl);
                              showToast('Webcal URL copied!', 'success');
                            }}
                            leftIcon={<Copy className="w-3 h-3" />}
                          >
                            Copy Webcal
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard?.writeText(feedUrl);
                              showToast('HTTPS feed URL copied!', 'success');
                            }}
                            leftIcon={<Copy className="w-3 h-3" />}
                          >
                            Copy HTTPS
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(revokeBatchId)}
        onClose={() => setRevokeBatchId(null)}
        onConfirm={handleRevokeFeedToken}
        title="Revoke Private Calendar Feed?"
        message="Existing subscribed calendar apps using the old link will stop updating until you generate a new link."
        confirmLabel="Revoke Token"
        variant="danger"
      />
    </div>
  );
};
