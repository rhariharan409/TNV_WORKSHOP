import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { isGmailDailyLimitWarning } from '../../lib/batchUtils';
import type { SchedulerHealth } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Activity, AlertCircle, Mail, Play, RefreshCw } from 'lucide-react';

export const BatchSchedulerHealthPage: React.FC = () => {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [health, setHealth] = useState<SchedulerHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunningNow, setIsRunningNow] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await dataProvider.getSchedulerHealth();
      setHealth(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load scheduler health.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleRunNow = async () => {
    setIsRunningNow(true);
    try {
      await dataProvider.adminRunSchedulerNow('all');
      showToast('Scheduler jobs executed cleanly.', 'success');
      await loadHealth();
    } catch (err: any) {
      showToast(err?.message || 'Failed to run scheduler jobs.', 'error');
    } finally {
      setIsRunningNow(false);
    }
  };

  const nearGmailLimit = isGmailDailyLimitWarning(health?.outbox?.sent_last_24h || 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.schedulerHealth')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor pg_cron batch automation runs and queued email outbox delivery.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadHealth}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleRunNow}
            isLoading={isRunningNow}
            leftIcon={<Play className="w-3.5 h-3.5" />}
          >
            Run now
          </Button>
        </div>
      </div>

      {health?.stale_alert && (
        <Card className="p-4 border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>
              Scheduler Alert: batch_minute_tick has not completed within the last 5 minutes. Verify pg_cron is active in Supabase or click "Run now".
            </span>
          </div>
          <Button variant="danger" size="sm" onClick={handleRunNow} isLoading={isRunningNow}>
            Run now
          </Button>
        </Card>
      )}

      {errorMsg && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </Card>
      )}

      {nearGmailLimit && (
        <Card className="p-4 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs">
          Outbox volume reached {health?.outbox.sent_last_24h} emails in the last 24h (close to Gmail SMTP ~500/day limit). Consider moving to a transactional provider before expanding cohort sizes.
        </Card>
      )}

      {health && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Queued', value: health.outbox.queued },
              { label: 'Sending', value: health.outbox.sending },
              { label: 'Sent (Total)', value: health.outbox.sent },
              { label: 'Sent (24h)', value: health.outbox.sent_last_24h },
              { label: 'Failed', value: health.outbox.failed },
            ].map((stat) => (
              <Card key={stat.label} className="p-4 border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {stat.value}
                </p>
              </Card>
            ))}
          </div>

          {health.latest_by_job && health.latest_by_job.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {health.latest_by_job.map((j) => (
                <Card key={j.job_name} className="p-4 border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-white truncate">
                      {j.job_name}
                    </span>
                    <Badge variant={j.status === 'success' || j.status === 'ok' ? 'success' : j.status === 'failed' ? 'destructive' : 'outline'}>
                      {j.status}
                    </Badge>
                  </div>
                  <p className="text-slate-500">
                    Last run: {new Date(j.last_run_at).toLocaleString()}
                  </p>
                  <p className="text-slate-500">Rows affected: {j.rows_affected}</p>
                </Card>
              ))}
            </div>
          )}

          <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#1b6b3a]" />
                <span>Recent Scheduler Runs</span>
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Server: {new Date(health.server_time).toLocaleString()}
              </span>
            </div>

            {health.runs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Mail className="w-4 h-4" />
                <span>No scheduler runs logged yet. Click "Run now" or verify pg_cron is enabled.</span>
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {health.runs.map((run) => (
                  <div key={run.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {run.job_name}
                      </span>
                      <span className="text-slate-500 ml-2">
                        {new Date(run.started_at).toLocaleString()}
                      </span>
                      {run.error && (
                        <p className="text-rose-600 dark:text-rose-400 mt-0.5">{run.error}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{run.rows_affected} rows</span>
                      <Badge
                        variant={
                          run.status === 'success' || run.status === 'ok'
                            ? 'success'
                            : run.status === 'failed' || run.status === 'error'
                            ? 'destructive'
                            : 'outline'
                        }
                        className="capitalize"
                      >
                        {run.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Setup & Troubleshooting Help
            </h2>
            <ul className="space-y-2 text-slate-600 dark:text-slate-300 list-disc pl-5">
              <li>
                <strong>Enable pg_cron &amp; pg_net:</strong> In Supabase Dashboard &rarr; Database &rarr; Extensions, enable both <code className="font-mono">pg_cron</code> and <code className="font-mono">pg_net</code>, then ensure migration <code className="font-mono">000043_batch_learning_part1b_pg_cron.sql</code> scheduled all 4 jobs (<code className="font-mono">batch-minute-tick</code>, <code className="font-mono">batch-close-items-tick</code>, <code className="font-mono">batch-dispatch-emails</code>, <code className="font-mono">batch-nightly-reconcile</code>).
              </li>
              <li>
                <strong>Email Outbox Dispatch:</strong> <code className="font-mono">batch_cron_dispatch_emails()</code> requires Postgres settings <code className="font-mono">app.supabase_functions_url</code> and <code className="font-mono">app.service_role_key</code> plus deployed Edge Function <code className="font-mono">batch-send-emails</code> (<code className="font-mono">--no-verify-jwt</code>) with Gmail SMTP secrets configured in Supabase Secrets.
              </li>
              <li>
                <strong>Daily Quota Notice:</strong> Standard Gmail SMTP allows roughly 500 emails/24h. Failed sends retry automatically with exponential backoff up to 60 minutes (max 5 attempts).
              </li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
};
