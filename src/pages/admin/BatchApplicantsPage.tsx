import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { exportBatchApplicantsCsv } from '../../lib/batchUtils';
import type {
  AdminBatchApplicantRow,
  AdminBatchApplicantsResponse,
  AdminBatchWithStats,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  RefreshCw,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';

export const BatchApplicantsPage: React.FC = () => {
  const { t } = useLanguage();
  const { can, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canManage = isSuperAdmin || can('batches.manage');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(searchParams.get('batchId') || '');
  const [roster, setRoster] = useState<AdminBatchApplicantsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Seat adjustment state
  const [seatCountInput, setSeatCountInput] = useState('');
  const [isUpdatingSeats, setIsUpdatingSeats] = useState(false);

  // Manual Add Student + Capacity Override state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [studentEmailInput, setStudentEmailInput] = useState('');
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [overrideConfirmOpen, setOverrideConfirmOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  // Approve / Remove confirm dialog
  const [decisionTarget, setDecisionTarget] = useState<{
    row: AdminBatchApplicantRow;
    decision: 'approve' | 'remove';
  } | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [isDeciding, setIsDeciding] = useState(false);

  const loadBatchesAndRoster = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await dataProvider.adminGetBatchesWithStats();
      setBatches(list);
      const targetId =
        selectedBatchId && list.some((b) => b.id === selectedBatchId)
          ? selectedBatchId
          : list[0]?.id || '';
      setSelectedBatchId(targetId);

      if (targetId) {
        const res = await dataProvider.adminGetBatchApplicants(targetId);
        setRoster(res);
        setSeatCountInput(String(res.seat_summary.seats_total));
      } else {
        setRoster(null);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load batch applicants.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedBatchId]);

  useEffect(() => {
    loadBatchesAndRoster();
  }, [loadBatchesAndRoster]);

  const handleSelectBatch = (nextId: string) => {
    setSelectedBatchId(nextId);
    setSearchParams(nextId ? { batchId: nextId } : {}, { replace: true });
  };

  const handleUpdateSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    const nextSeats = parseInt(seatCountInput, 10);
    if (!Number.isInteger(nextSeats) || nextSeats < 1) {
      showToast('Enter a seat count of at least 1.', 'warning');
      return;
    }
    setIsUpdatingSeats(true);
    try {
      const res = await dataProvider.adminUpdateBatchSeats(selectedBatchId, nextSeats);
      showToast(
        res.promoted_count > 0
          ? `Seats updated to ${nextSeats}. ${res.promoted_count} waitlisted student(s) promoted!`
          : `Seats updated to ${nextSeats}.`,
        'success'
      );
      await loadBatchesAndRoster();
    } catch (err: any) {
      showToast(err?.message || 'Could not update seat capacity.', 'error', 6000);
    } finally {
      setIsUpdatingSeats(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !studentEmailInput.trim()) return;
    setIsAddingStudent(true);
    try {
      await dataProvider.adminAddStudentToBatch(selectedBatchId, studentEmailInput.trim(), false);
      showToast('Student added and confirmed in batch.', 'success');
      setAddModalOpen(false);
      setStudentEmailInput('');
      await loadBatchesAndRoster();
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('CAPACITY_EXCEEDED_CONFIRM_OVERRIDE')) {
        setOverrideConfirmOpen(true);
      } else {
        showToast(msg || 'Failed to add student.', 'error', 6000);
      }
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleConfirmCapacityOverride = async () => {
    if (!selectedBatchId || !studentEmailInput.trim()) return;
    if (!overrideReason.trim()) {
      showToast('Enter an audit reason for capacity override.', 'warning');
      return;
    }
    setIsAddingStudent(true);
    try {
      await dataProvider.adminAddStudentToBatch(
        selectedBatchId,
        studentEmailInput.trim(),
        true,
        overrideReason.trim()
      );
      showToast('Student added with capacity override (audit logged).', 'success');
      setOverrideConfirmOpen(false);
      setAddModalOpen(false);
      setStudentEmailInput('');
      setOverrideReason('');
      await loadBatchesAndRoster();
    } catch (err: any) {
      showToast(err?.message || 'Override failed.', 'error', 6000);
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleDecision = async () => {
    if (!decisionTarget) return;
    setIsDeciding(true);
    try {
      const res = await dataProvider.adminDecideBatchApplication(
        decisionTarget.row.id,
        decisionTarget.decision,
        decisionReason.trim() || undefined
      );
      showToast(
        decisionTarget.decision === 'approve'
          ? 'Seat approved and confirmed.'
          : res.promoted_count > 0
          ? `Student removed and ${res.promoted_count} waitlisted student promoted.`
          : 'Student removed from batch.',
        'success'
      );
      setDecisionTarget(null);
      setDecisionReason('');
      await loadBatchesAndRoster();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update applicant.', 'error', 6000);
    } finally {
      setIsDeciding(false);
    }
  };

  const handleExportCsv = () => {
    if (!roster) return;
    const csv = exportBatchApplicantsCsv(roster.applicants);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(roster.batch.name || 'batch').replace(/\s+/g, '_')}_applicants.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = roster?.seat_summary;
  const confirmedCount = roster?.applicants.filter((a) => ['confirmed', 'completed'].includes(a.status)).length ?? 0;
  const reservedCount = Math.max(0, (summary?.seats_used || 0) - confirmedCount);
  const availableCount = summary?.seats_available ?? 0;
  const totalSeats = summary?.seats_total ?? 1;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchApplicants')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Inspect seats, waitlist positions, payment verification state, and manage applicants.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/paid-enrollments">
            <Button variant="outline" size="sm" leftIcon={<CreditCard className="w-4 h-4" />}>
              Verify Batch Payments
            </Button>
          </Link>
          {roster && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
          )}
          {canManage && selectedBatchId && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setAddModalOpen(true)}
              leftIcon={<UserPlus className="w-4 h-4" />}
            >
              Add Student
            </Button>
          )}
        </div>
      </div>

      {/* Batch Picker & Seat Capacity Control */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-6 space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Select Batch
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => handleSelectBatch(e.target.value)}
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {batches.length === 0 ? (
              <option value="">No batches available</option>
            ) : (
              batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} — {b.course?.title || ''} ({b.seats_used}/{b.seats_total} seats)
                </option>
              ))
            )}
          </select>
        </div>

        {canManage && selectedBatchId && (
          <form onSubmit={handleUpdateSeats} className="md:col-span-4 flex items-end gap-2">
            <Input
              label="Total Seats"
              type="number"
              min="1"
              value={seatCountInput}
              onChange={(e) => setSeatCountInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="md" isLoading={isUpdatingSeats}>
              Update
            </Button>
          </form>
        )}

        <div className="md:col-span-2 flex justify-end">
          <Button
            variant="outline"
            size="md"
            onClick={loadBatchesAndRoster}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>
        </div>
      </Card>

      {errorMsg && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </Card>
      )}

      {isLoading ? (
        <div className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : roster && summary ? (
        <>
          {/* Visual Seat Chart */}
          <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1b6b3a]" />
                <span>Seat Allocation ({summary.seats_used} / {summary.seats_total})</span>
              </h2>
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                <span className="text-emerald-700 dark:text-emerald-400">Confirmed: {confirmedCount}</span>
                <span className="text-amber-600 dark:text-amber-400">Reserved Hold: {reservedCount}</span>
                <span className="text-slate-500">Available: {availableCount}</span>
                <span className="text-blue-600 dark:text-blue-400">Waitlisted: {summary.waitlisted_count}</span>
              </div>
            </div>

            <div className="w-full h-4 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                style={{ width: `${Math.min(100, (confirmedCount / Math.max(1, totalSeats)) * 100)}%` }}
                className="bg-[#1b6b3a] transition-all"
                title={`Confirmed: ${confirmedCount}`}
              />
              <div
                style={{ width: `${Math.min(100, (reservedCount / Math.max(1, totalSeats)) * 100)}%` }}
                className="bg-[#f5c518] transition-all"
                title={`Reserved: ${reservedCount}`}
              />
            </div>

            {totalSeats <= 80 && (
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: totalSeats }).map((_, idx) => {
                  const tone =
                    idx < confirmedCount
                      ? 'bg-[#1b6b3a]'
                      : idx < confirmedCount + reservedCount
                      ? 'bg-[#f5c518]'
                      : 'bg-slate-200 dark:bg-slate-700';
                  return <span key={idx} className={`w-3 h-3 rounded-xs ${tone}`} />;
                })}
              </div>
            )}
          </Card>

          {/* Applicants & Waitlist Table */}
          <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
            {roster.applicants.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No applicants or enrolled students in this batch yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[11px] font-bold">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Seat Status</th>
                      <th className="px-4 py-3">Payment State</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {roster.applicants.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {row.student?.full_name || 'Student'}
                          </p>
                          <p className="text-slate-500">
                            {row.student?.email} {row.student?.phone ? `• ${row.student.phone}` : ''}
                          </p>
                          {row.student?.college_name && (
                            <p className="text-[11px] text-slate-400">{row.student.college_name}</p>
                          )}
                        </td>

                        <td className="px-4 py-3 space-y-1">
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <Badge
                              variant={
                                row.status === 'confirmed' || row.status === 'completed'
                                  ? 'success'
                                  : row.status === 'waitlisted' || row.status === 'reserved'
                                  ? 'warning'
                                  : 'destructive'
                              }
                              className="capitalize"
                            >
                              {row.status}
                            </Badge>
                            {row.waitlist_position ? (
                              <Badge variant="outline">#{row.waitlist_position}</Badge>
                            ) : null}
                            {row.refund_followup_needed && (
                              <Badge variant="destructive">Refund Follow-up</Badge>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          {row.payment ? (
                            <div className="space-y-0.5">
                              <span className="font-bold capitalize text-slate-800 dark:text-slate-200 block">
                                {row.payment.status.replace('_', ' ')} · ₹{row.payment.amount}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500">
                                {row.payment.utr || row.payment.reference_code || ''}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {row.payment?.status === 'pending_review' && (
                              <Link to="/admin/paid-enrollments">
                                <Button variant="outline" size="sm">Verify Payment</Button>
                              </Link>
                            )}
                            {canManage &&
                              !roster.batch.is_paid &&
                              ['reserved', 'waitlisted'].includes(row.status) && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => {
                                    setDecisionReason('');
                                    setDecisionTarget({ row, decision: 'approve' });
                                  }}
                                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                                >
                                  Approve
                                </Button>
                              )}
                            {canManage &&
                              ['confirmed', 'reserved', 'waitlisted'].includes(row.status) && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setDecisionReason('');
                                    setDecisionTarget({ row, decision: 'remove' });
                                  }}
                                  leftIcon={<UserMinus className="w-3.5 h-3.5 text-rose-500" />}
                                >
                                  Remove
                                </Button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}

      {/* Manual Add Student Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Student Manually to Batch"
      >
        <form onSubmit={handleManualAdd} className="space-y-4">
          <Input
            label="Student Registered Email"
            type="email"
            required
            value={studentEmailInput}
            onChange={(e) => setStudentEmailInput(e.target.value)}
            placeholder="student@example.com"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isAddingStudent}>
              Confirm Add Student
            </Button>
          </div>
        </form>
      </Modal>

      {/* Capacity Override Explicit Confirmation */}
      <ConfirmDialog
        isOpen={overrideConfirmOpen}
        onClose={() => setOverrideConfirmOpen(false)}
        onConfirm={handleConfirmCapacityOverride}
        isLoading={isAddingStudent}
        title="Batch Full — Override Seat Capacity?"
        description="This batch has reached seats_total. Adding this student manually will exceed capacity and record an audit log entry."
        message={
          <div className="mt-2">
            <Input
              label="Audit Reason for Capacity Override"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g. Approved sponsor exception"
              required
            />
          </div>
        }
        confirmLabel="Override & Confirm Seat"
        variant="yellow"
      />

      {/* Approve / Remove Applicant Confirm */}
      <ConfirmDialog
        isOpen={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        onConfirm={handleDecision}
        isLoading={isDeciding}
        title={
          decisionTarget?.decision === 'approve'
            ? 'Approve & Confirm Seat?'
            : 'Remove Student from Batch?'
        }
        message={
          decisionTarget?.decision === 'remove' ? (
            <div className="space-y-2 mt-2">
              <p className="text-xs text-slate-500">
                Removing this student will free their seat and auto-promote the next waitlisted applicant if applicable.
              </p>
              <Input
                label="Reason (optional)"
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Reason for removal"
              />
            </div>
          ) : (
            `Confirm seat for ${decisionTarget?.row.student?.full_name || 'student'}?`
          )
        }
        confirmLabel={decisionTarget?.decision === 'approve' ? 'Approve Seat' : 'Remove Student'}
        variant={decisionTarget?.decision === 'remove' ? 'danger' : 'primary'}
      />
    </div>
  );
};
