import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { evaluateBatchPassStatusAdvisor, formatBatchDateTime } from '../../lib/batchUtils';
import type {
  BatchEnrollment,
  StudentBatchCreditItemDetail,
  StudentBatchCreditsDetail,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coins,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';

export const BatchCreditsPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [enrollments, setEnrollments] = useState<BatchEnrollment[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [detail, setDetail] = useState<StudentBatchCreditsDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [excuseTarget, setExcuseTarget] = useState<StudentBatchCreditItemDetail | null>(null);
  const [excuseReason, setExcuseReason] = useState('');
  const [isSubmittingExcuse, setIsSubmittingExcuse] = useState(false);

  const loadCredits = useCallback(
    async (explicitBatchId?: string) => {
      if (!user?.id) return;
      setIsLoading(true);
      try {
        const list = await dataProvider.getMyBatchEnrollments(user.id);
        const active = list.filter((e) => e.status === 'confirmed' || e.status === 'completed');
        setEnrollments(active);

        const targetId =
          explicitBatchId && active.some((a) => a.batch_id === explicitBatchId)
            ? explicitBatchId
            : selectedBatchId && active.some((a) => a.batch_id === selectedBatchId)
            ? selectedBatchId
            : active[0]?.batch_id || '';
        setSelectedBatchId(targetId);

        if (targetId) {
          const res = await dataProvider.getStudentBatchCreditsDetail(targetId);
          setDetail(res);
        } else {
          setDetail(null);
        }
      } catch (err: any) {
        showToast(err?.message || 'Unable to load batch credits.', 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [user?.id, selectedBatchId, showToast]
  );

  useEffect(() => {
    loadCredits();
  }, [loadCredits]);

  const handleSubmitExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !excuseTarget || !excuseReason.trim()) return;
    setIsSubmittingExcuse(true);
    try {
      await dataProvider.submitBatchExcuseRequest(
        selectedBatchId,
        excuseTarget.batch_item_id,
        excuseReason.trim()
      );
      showToast('Excuse request submitted for instructor review.', 'success');
      setExcuseTarget(null);
      setExcuseReason('');
      await loadCredits(selectedBatchId);
    } catch (err: any) {
      showToast(err?.message || 'Could not submit excuse request.', 'error');
    } finally {
      setIsSubmittingExcuse(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-14 space-y-4">
        <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {t('sidebar.student.batchCredits')}
        </h1>
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Coins className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No active batches yet</p>
          <Link to="/student/batch-courses">
            <Button variant="primary" size="sm">{t('sidebar.student.batchCourses')}</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const summary = detail?.summary;
  const batch = detail?.batch;
  const earned = Number(summary?.earned_credits || 0);
  const effectiveMax = Math.max(1, Number(summary?.effective_max || 0));
  const passMark = Number(summary?.pass_credits || batch?.pass_credits || 0);
  const remaining = Number(detail?.remaining_earnable || 0);
  const attPct = Number(summary?.attendance_percent ?? 100);

  const pctFilled = Math.min(100, Math.round((earned / effectiveMax) * 100));
  const passPctOnRing = Math.min(100, Math.round((passMark / effectiveMax) * 100));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pctFilled / 100) * circumference;

  const advisor = evaluateBatchPassStatusAdvisor({
    earnedCredits: earned,
    passCredits: passMark,
    remainingEarnable: remaining,
    attendancePercent: attPct,
    minAttendancePercent: batch?.min_attendance_percent,
    eligible: summary?.eligible,
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.batchCredits')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Earned credits, attendance percentage, remaining earnable points, and pass status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBatchId}
            onChange={(e) => {
              setSelectedBatchId(e.target.value);
              loadCredits(e.target.value);
            }}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold"
          >
            {enrollments.map((enr) => (
              <option key={enr.batch_id} value={enr.batch_id}>
                {enr.batch?.course?.title || 'Course'} · {enr.batch?.name}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadCredits(selectedBatchId)}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          {selectedBatchId && (
            <Link to={`/student/batches/${selectedBatchId}`}>
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                {t('batch.openBatchHome')}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {detail && (
        <>
          {/* Progress Ring + Stats Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5 p-6 border-slate-200 dark:border-slate-800 flex items-center gap-6">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 124 124">
                  <circle
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  {/* Pass Mark Marker Tick */}
                  <circle
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke="#f5c518"
                    strokeWidth="12"
                    strokeDasharray={`2 ${circumference}`}
                    strokeDashoffset={-Math.max(0, (passPctOnRing / 100) * circumference - 1)}
                  />
                  <circle
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke="#1b6b3a"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-xl font-black text-slate-900 dark:text-white block leading-none">
                    {earned}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    of {effectiveMax}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Credit Progress
                </h2>
                <p className="text-slate-600 dark:text-slate-300">
                  Pass mark: <strong className="text-[#1b6b3a] dark:text-emerald-400">{passMark}</strong> credits
                  (gold marker)
                </p>
                <p className="text-slate-500">
                  What you can still earn: <strong className="text-slate-900 dark:text-white">{remaining} cr</strong>
                </p>
              </div>
            </Card>

            <Card className="lg:col-span-7 p-6 border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#1b6b3a]" /> Attendance
                  </span>
                  <strong className="text-xl font-black text-slate-900 dark:text-white mt-1 block">
                    {attPct}%
                  </strong>
                  {batch?.min_attendance_percent ? (
                    <span className="text-[11px] text-slate-400">
                      Required: {batch.min_attendance_percent}%
                    </span>
                  ) : null}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 block">Still Earnable</span>
                  <strong className="text-xl font-black text-slate-900 dark:text-white mt-1 block">
                    +{remaining} cr
                  </strong>
                  <span className="text-[11px] text-slate-400">
                    Max possible: {earned + remaining} cr
                  </span>
                </div>
              </div>

              {advisor === 'passed' ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>You have met all credit and attendance requirements for this batch!</span>
                </div>
              ) : advisor === 'cannot_pass' ? (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2 font-bold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    Cannot reach pass mark ({passMark} cr) from remaining scheduled items ({earned + remaining} max). Contact your instructor for excused absences or review.
                  </span>
                </div>
              ) : advisor === 'at_risk' ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    At risk: keep up with remaining sessions and assignments ({passMark - earned} more credits needed).
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    On track: earn {Math.max(0, passMark - earned)} more credits from the +{remaining} remaining credits to pass.
                  </span>
                </div>
              )}
            </Card>
          </div>

          {/* Per-item Breakdown Table */}
          <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-4 py-3">Reason / Calculation</th>
                    <th className="px-4 py-3 text-right">Excuse</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detail.items.map((row) => (
                    <tr key={row.batch_item_id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">{row.kind.replace('_', ' ')}</Badge>
                          <span className="font-bold text-slate-900 dark:text-white">{row.title}</span>
                          {row.is_mandatory && <Badge variant="warning">Mandatory</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatBatchDateTime(row.opens_at, batch?.timezone || 'Asia/Kolkata')}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            row.reason === 'present' || row.reason === 'graded' || row.reason === 'override'
                              ? 'success'
                              : row.reason === 'late' || row.reason === 'submitted_late'
                              ? 'warning'
                              : row.reason === 'absent' || row.reason === 'missed'
                              ? 'destructive'
                              : 'outline'
                          }
                          className="capitalize"
                        >
                          {row.reason.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                        {row.reason === 'excused'
                          ? 'Excused'
                          : `${row.credits_awarded} / ${row.credits_max}`}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.calculation_detail}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {row.kind === 'live_class' &&
                          (row.excuse_status ? (
                            <Badge variant="outline" className="capitalize">
                              {row.excuse_status}
                            </Badge>
                          ) : (
                            (row.reason === 'absent' || row.reason === 'pending' || row.reason === 'missed') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setExcuseReason('');
                                  setExcuseTarget(row);
                                }}
                              >
                                Request Excuse
                              </Button>
                            )
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <Modal
        isOpen={Boolean(excuseTarget)}
        onClose={() => setExcuseTarget(null)}
        title={`Request Excuse: ${excuseTarget?.title || ''}`}
      >
        <form onSubmit={handleSubmitExcuse} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Reason (required)
            </label>
            <textarea
              value={excuseReason}
              onChange={(e) => setExcuseReason(e.target.value)}
              rows={3}
              required
              placeholder="Explain why you missed or will miss this live session..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setExcuseTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingExcuse}>
              Submit Excuse
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
