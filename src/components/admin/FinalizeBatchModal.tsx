import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime } from '../../lib/batchUtils';
import { useToast } from '../../context/ToastContext';
import type { AdminBatchWithStats, Batch, FinalizeBatchPreview } from '../../types/database';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';

export interface FinalizeBatchModalProps {
  batch: Batch | AdminBatchWithStats | null;
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: () => Promise<void> | void;
}

export const FinalizeBatchModal: React.FC<FinalizeBatchModalProps> = ({
  batch,
  isOpen,
  onClose,
  onCompleted,
}) => {
  const { showToast } = useToast();
  const [preview, setPreview] = useState<FinalizeBatchPreview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const loadPreview = useCallback(async () => {
    if (!batch?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await dataProvider.adminPreviewFinalizeBatch(batch.id);
      setPreview(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to compute finalize preview.');
    } finally {
      setIsLoading(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    if (isOpen && batch?.id) {
      setReopenReason('');
      loadPreview();
    } else {
      setPreview(null);
      setErrorMsg(null);
    }
  }, [isOpen, batch?.id, loadPreview]);

  const handleConfirmFinalize = async () => {
    if (!batch?.id) return;
    setIsSubmitting(true);
    try {
      const res = await dataProvider.adminConfirmFinalizeBatch(batch.id);
      showToast(
        `Batch finalized. ${res.pass_count} passed, ${res.fail_count} did not pass, ${res.notified_students} student(s) notified.`,
        'success',
        6000
      );
      if (onCompleted) await onCompleted();
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Failed to finalize batch.', 'error', 6000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReopenResults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch?.id) return;
    const cleanReason = reopenReason.trim();
    if (!cleanReason) {
      showToast('Enter a reason before reopening batch results.', 'warning');
      return;
    }
    setIsSubmitting(true);
    try {
      await dataProvider.adminReopenBatchResults(batch.id, cleanReason);
      showToast('Batch results reopened and logged to audit trail.', 'info', 5000);
      if (onCompleted) await onCompleted();
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Failed to reopen results.', 'error', 6000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={
        preview?.is_finalized
          ? `Batch Results Finalized: ${batch?.name || ''}`
          : `Finalize Batch: ${batch?.name || ''}`
      }
      description="Runs a final close-out of past-due items and recalculates credits for every enrolled student."
      maxWidth="3xl"
    >
      <div className="space-y-5 text-xs">
        {isLoading ? (
          <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-[#1b6b3a]" />
            <span>Running final close-out and credit recalculation...</span>
          </div>
        ) : errorMsg ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : preview ? (
          <>
            {/* Status Banners */}
            {preview.is_finalized && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Finalized on {formatBatchDateTime(preview.batch.finalized_at, preview.batch.timezone)}
                  </p>
                  <p className="mt-0.5">
                    Enrollments are marked completed, notifications were sent, and passers can now receive batch certificates.
                  </p>
                </div>
              </div>
            )}

            {!preview.is_finalized && !preview.has_ended && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Batch has not ended yet</p>
                  <p className="mt-0.5">
                    Finalize unlocks after{' '}
                    <strong>{formatBatchDateTime(preview.batch.ends_on, preview.batch.timezone)}</strong>{' '}
                    ({preview.batch.timezone}).
                  </p>
                </div>
              </div>
            )}

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 block">Total Students</span>
                <strong className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  {preview.total_students}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <span className="text-emerald-700 dark:text-emerald-300 block">Passing</span>
                <strong className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5 block">
                  {preview.pass_count}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                <span className="text-rose-700 dark:text-rose-300 block">Not Passing</span>
                <strong className="text-xl font-black text-rose-700 dark:text-rose-300 mt-0.5 block">
                  {preview.fail_count}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <span className="text-amber-700 dark:text-amber-300 block">Borderline / Rules</span>
                <strong className="text-xl font-black text-amber-800 dark:text-amber-200 mt-0.5 block">
                  {preview.borderline_students.length}
                </strong>
              </div>
            </div>

            {/* Borderline Students */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Borderline Students ({preview.borderline_students.length})</span>
              </h3>
              {preview.borderline_students.length === 0 ? (
                <p className="text-slate-500 italic">No borderline students flagged.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.borderline_students.map((b) => (
                    <div key={b.student_id} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{b.full_name}</span>
                        <span className="text-slate-500 ml-1.5">({b.email})</span>
                        {b.mandatory_unmet_titles.length > 0 && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400">
                            Mandatory unmet: {b.mandatory_unmet_titles.join(', ')}
                          </p>
                        )}
                      </div>
                      <Badge variant="warning">
                        {b.earned_credits} / {b.pass_credits} pass cr ({b.attendance_percent}% att)
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mandatory Item Failures */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>Mandatory Item Failures ({preview.mandatory_failures.length})</span>
              </h3>
              {preview.mandatory_failures.length === 0 ? (
                <p className="text-slate-500 italic">All enrolled students met mandatory items.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.mandatory_failures.map((m) => (
                    <div key={m.student_id} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{m.full_name}</span>
                        <span className="text-slate-500 ml-1.5">({m.earned_credits} cr)</span>
                      </div>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        Unmet: {m.unmet_items.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reopen Form (when already finalized) */}
            {preview.is_finalized ? (
              <form
                onSubmit={handleReopenResults}
                className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 space-y-3"
              >
                <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                  <RotateCcw className="w-4 h-4" />
                  <span>Reopen Batch Results (Audit Logged)</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  Reopening results clears the finalized lock so credits or rules can be adjusted before finalizing again.
                </p>
                <Input
                  label="Reason for Reopening (Required)"
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="e.g. Approved late medical excuse request for 2 students"
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
                    Close
                  </Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                    Reopen Results
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-slate-500 max-w-md">
                  Confirming locks results, marks enrollments completed, notifies all students, and unlocks batch certificates for passers.
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="bg-[#1b6b3a] text-white"
                    disabled={!preview.can_finalize || isSubmitting}
                    isLoading={isSubmitting}
                    onClick={handleConfirmFinalize}
                  >
                    Confirm & Finalize Batch
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </Modal>
  );
};
