import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime } from '../../lib/batchUtils';
import type { AdminBatchWithStats } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FinalizeBatchModal } from '../../components/admin/FinalizeBatchModal';
import {
  AlertCircle,
  Archive,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  Edit2,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';

export const BatchManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { can, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();

  const canManage = isSuperAdmin || can('batches.manage');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Duplicate Modal State
  const [duplicateTarget, setDuplicateTarget] = useState<AdminBatchWithStats | null>(null);
  const [dupName, setDupName] = useState('');
  const [dupShiftDays, setDupShiftDays] = useState('7');
  const [isDuplicating, setIsDuplicating] = useState(false);

  // Cancel Modal State
  const [cancelTarget, setCancelTarget] = useState<AdminBatchWithStats | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  // Confirm Dialogs for Close Enrollment / Archive / Delete Empty
  const [closeTarget, setCloseTarget] = useState<AdminBatchWithStats | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminBatchWithStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBatchWithStats | null>(null);
  const [finalizeTarget, setFinalizeTarget] = useState<AdminBatchWithStats | null>(null);
  const [isActionRunning, setIsActionRunning] = useState(false);

  const loadBatches = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await dataProvider.adminGetBatchesWithStats();
      setBatches(list);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load batches.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (q) {
        const hay = `${b.name} ${b.course?.title || ''} ${b.course?.instructor_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [batches, statusFilter, search]);

  const handleDuplicate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duplicateTarget) return;
    setIsDuplicating(true);
    try {
      await dataProvider.adminDuplicateBatch(
        duplicateTarget.id,
        dupName.trim() || `${duplicateTarget.name} (Copy)`,
        parseInt(dupShiftDays, 10) || 7
      );
      showToast('Batch duplicated as draft with shifted dates.', 'success');
      setDuplicateTarget(null);
      await loadBatches();
    } catch (err: any) {
      showToast(err?.message || 'Failed to duplicate batch.', 'error');
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      showToast('Enter a cancellation reason to notify students.', 'warning');
      return;
    }
    setIsCancelling(true);
    try {
      const res = await dataProvider.adminCancelBatch(cancelTarget.id, cancelReason.trim());
      showToast(
        `Batch cancelled. Notified ${res.notified_students} student(s); ${res.refund_followup_count} marked for refund follow-up.`,
        'info',
        6000
      );
      setCancelTarget(null);
      setCancelReason('');
      await loadBatches();
    } catch (err: any) {
      showToast(err?.message || 'Failed to cancel batch.', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCloseEnrollment = async () => {
    if (!closeTarget) return;
    setIsActionRunning(true);
    try {
      await dataProvider.adminCloseBatchEnrollment(closeTarget.id);
      showToast('Batch enrollment closed.', 'success');
      setCloseTarget(null);
      await loadBatches();
    } catch (err: any) {
      showToast(err?.message || 'Failed to close enrollment.', 'error');
    } finally {
      setIsActionRunning(false);
    }
  };

  const handleArchiveBatch = async () => {
    if (!archiveTarget) return;
    setIsActionRunning(true);
    try {
      await dataProvider.adminArchiveBatch(archiveTarget.id);
      showToast('Batch archived.', 'success');
      setArchiveTarget(null);
      await loadBatches();
    } catch (err: any) {
      showToast(err?.message || 'Failed to archive batch.', 'error');
    } finally {
      setIsActionRunning(false);
    }
  };

  const handleDeleteEmpty = async () => {
    if (!deleteTarget) return;
    setIsActionRunning(true);
    try {
      await dataProvider.adminDeleteEmptyBatch(deleteTarget.id);
      showToast('Empty batch deleted.', 'success');
      setDeleteTarget(null);
      await loadBatches();
    } catch (err: any) {
      showToast(err?.message || 'Cannot delete batch with enrollments.', 'error', 6000);
    } finally {
      setIsActionRunning(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchCourses')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, duplicate, close enrollment, cancel, or archive batch cohorts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/paid-enrollments?tab=refunds">
            <Button variant="outline" size="sm" leftIcon={<CreditCard className="w-4 h-4" />}>
              Refund Queue
            </Button>
          </Link>
          <Link to="/admin/batches/applicants">
            <Button variant="outline" size="sm" leftIcon={<Users className="w-4 h-4" />}>
              {t('sidebar.admin.batchApplicants')}
            </Button>
          </Link>
          {canManage && (
            <Link to="/admin/courses/create">
              <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                New Batch Course
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch or parent course..."
              className="pl-9"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadBatches}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['all', 'open', 'running', 'draft', 'completed', 'cancelled', 'archived'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-[#1b6b3a] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      {errorMsg && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No batches match your filter</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((batch) => {
            const hasEnrollments = batch.total_enrollments > 0;
            return (
              <Card key={batch.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          batch.status === 'open' || batch.status === 'running'
                            ? 'success'
                            : batch.status === 'cancelled'
                            ? 'destructive'
                            : 'outline'
                        }
                        className="capitalize"
                      >
                        {batch.status}
                      </Badge>
                      <Badge variant={batch.is_paid ? 'warning' : 'success'}>
                        {batch.is_paid
                          ? `₹${Number(batch.price || 0).toLocaleString('en-IN')}`
                          : 'Free'}
                      </Badge>
                      <span className="text-xs font-semibold text-slate-500">
                        {batch.course?.title || 'Batch Course'}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {batch.name}
                    </h2>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatBatchDateTime(batch.starts_on, batch.timezone)} —{' '}
                        {formatBatchDateTime(batch.ends_on, batch.timezone)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
                        <Users className="w-3.5 h-3.5 text-[#1b6b3a]" />
                        {batch.seats_used} / {batch.seats_total} seats used
                        {batch.waitlisted_count > 0 ? ` (${batch.waitlisted_count} waitlisted)` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link to={`/admin/batches/applicants?batchId=${batch.id}`}>
                      <Button variant="primary" size="sm" leftIcon={<Users className="w-3.5 h-3.5" />}>
                        Applicants & Seats
                      </Button>
                    </Link>

                    {canManage && (
                      <>
                        <Link to={`/admin/courses/edit/${batch.course_id}?step=batch`}>
                          <Button variant="outline" size="sm" leftIcon={<Edit2 className="w-3.5 h-3.5" />}>
                            Edit
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setDuplicateTarget(batch);
                            setDupName(`${batch.name} (Next Cohort)`);
                            setDupShiftDays('7');
                          }}
                          leftIcon={<Copy className="w-3.5 h-3.5" />}
                        >
                          Duplicate
                        </Button>

                        {['open', 'running'].includes(batch.status) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCloseTarget(batch)}
                            leftIcon={<Lock className="w-3.5 h-3.5" />}
                          >
                            Close Enrollment
                          </Button>
                        )}

                        {['open', 'running', 'completed'].includes(batch.status) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setFinalizeTarget(batch)}
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-[#1b6b3a]" />}
                          >
                            {batch.finalized_at ? 'Finalized (Reopen)' : 'Finalize Batch'}
                          </Button>
                        )}

                        {batch.status !== 'cancelled' && batch.status !== 'archived' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setCancelTarget(batch);
                              setCancelReason('');
                            }}
                            leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-500" />}
                          >
                            Cancel
                          </Button>
                        )}

                        {batch.status !== 'archived' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setArchiveTarget(batch)}
                            leftIcon={<Archive className="w-3.5 h-3.5" />}
                          >
                            Archive
                          </Button>
                        )}

                        {!hasEnrollments && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteTarget(batch)}
                            leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                          >
                            Delete
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Duplicate Batch Modal */}
      <Modal
        isOpen={Boolean(duplicateTarget)}
        onClose={() => setDuplicateTarget(null)}
        title={`Duplicate Batch: ${duplicateTarget?.name || ''}`}
      >
        <form onSubmit={handleDuplicate} className="space-y-4">
          <Input
            label="New Batch Name"
            value={dupName}
            onChange={(e) => setDupName(e.target.value)}
            required
          />
          <Input
            label="Shift all schedule & enrollment dates forward (days)"
            type="number"
            min="0"
            value={dupShiftDays}
            onChange={(e) => setDupShiftDays(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDuplicateTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isDuplicating}>
              Create Draft Copy
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Batch Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Batch: ${cancelTarget?.name || ''}`}
      >
        <form onSubmit={handleConfirmCancel} className="space-y-4">
          <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
            All enrolled students will be notified, and any paid students will be flagged for refund follow-up.
          </p>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Reason for Cancellation
            </label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              required
              placeholder="e.g. Cohort rescheduled due to low minimum enrollment..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCancelTarget(null)}>
              Keep Batch
            </Button>
            <Button type="submit" variant="danger" size="sm" isLoading={isCancelling}>
              Confirm Cancel Batch
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={handleCloseEnrollment}
        isLoading={isActionRunning}
        title="Close Batch Enrollment?"
        message={`Students will no longer be able to reserve or join "${closeTarget?.name || ''}".`}
        confirmLabel="Close Enrollment"
        variant="yellow"
      />

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveBatch}
        isLoading={isActionRunning}
        title="Archive Batch?"
        message={`"${archiveTarget?.name || ''}" will move to Archived while preserving all student records and certificates.`}
        confirmLabel="Archive"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteEmpty}
        isLoading={isActionRunning}
        title="Delete Empty Batch?"
        message={`This batch has 0 enrollments. Deleting "${deleteTarget?.name || ''}" cannot be undone.`}
        confirmLabel="Delete Batch"
        variant="danger"
      />

      <FinalizeBatchModal
        batch={finalizeTarget}
        isOpen={Boolean(finalizeTarget)}
        onClose={() => setFinalizeTarget(null)}
        onCompleted={loadBatches}
      />
    </div>
  );
};
