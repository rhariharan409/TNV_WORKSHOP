import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { evaluateBatchPassStatusAdvisor, exportBatchCreditsCsv } from '../../lib/batchUtils';
import type {
  AdminBatchCreditsOverview,
  AdminBatchStudentCreditRow,
  AdminBatchWithStats,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FinalizeBatchModal } from '../../components/admin/FinalizeBatchModal';
import { BatchLeaderboardPanel } from '../../components/batch/BatchLeaderboardPanel';
import {
  CheckCircle2,
  Coins,
  Download,
  Eye,
  EyeOff,
  History,
  RefreshCw,
  Settings2,
  Trophy,
} from 'lucide-react';

export const AdminBatchCreditsPage: React.FC = () => {
  const { t } = useLanguage();
  const { can, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();

  const canEditCredits = isSuperAdmin || can('batches.credits');
  const canEditRules = isSuperAdmin || can('batches.manage') || can('batches.credits');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [overview, setOverview] = useState<AdminBatchCreditsOverview | null>(null);
  const [filterRisk, setFilterRisk] = useState<'all' | 'at_risk' | 'passed'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'earned_desc' | 'earned_asc'>('name');
  const [isLoading, setIsLoading] = useState(true);
  const [isRecalculating, setIsRecalculating] = useState(false);

  // Mid-batch Rule Change + Impact Confirmation
  const [passCreditsInput, setPassCreditsInput] = useState('');
  const [selectedRuleItemId, setSelectedRuleItemId] = useState('');
  const [itemCreditsInput, setItemCreditsInput] = useState('');
  const [recEnabledInput, setRecEnabledInput] = useState(false);
  const [recPercentInput, setRecPercentInput] = useState('25');
  const [ruleConfirmOpen, setRuleConfirmOpen] = useState(false);
  const [isSavingRule, setIsSavingRule] = useState(false);

  // Student Drilldown + Manual Override
  const [drilldownStudent, setDrilldownStudent] = useState<AdminBatchStudentCreditRow | null>(null);
  const [overrideItemId, setOverrideItemId] = useState('');
  const [overrideCredits, setOverrideCredits] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [isOverriding, setIsOverriding] = useState(false);
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [isTogglingHideNames, setIsTogglingHideNames] = useState(false);

  const loadCredits = useCallback(
    async (explicitBatchId?: string) => {
      setIsLoading(true);
      try {
        const list = await dataProvider.adminGetBatchesWithStats();
        setBatches(list);
        const targetId =
          explicitBatchId && list.some((b) => b.id === explicitBatchId)
            ? explicitBatchId
            : selectedBatchId && list.some((b) => b.id === selectedBatchId)
            ? selectedBatchId
            : list[0]?.id || '';
        setSelectedBatchId(targetId);

        if (targetId) {
          const ov = await dataProvider.adminGetBatchCreditsOverview(targetId);
          setOverview(ov);
          setPassCreditsInput(String(ov.batch.pass_credits ?? 0));
          setRecEnabledInput(Boolean(ov.batch.recording_partial_credit_enabled));
          setRecPercentInput(String(ov.batch.recording_partial_credit_percent ?? 25));
          if (ov.items.length > 0 && !selectedRuleItemId) {
            setSelectedRuleItemId(ov.items[0].id);
            setItemCreditsInput(String(ov.items[0].credits_max));
          }
        } else {
          setOverview(null);
        }
      } catch (err: any) {
        showToast(err?.message || 'Unable to load batch credits.', 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [selectedBatchId, selectedRuleItemId, showToast]
  );

  useEffect(() => {
    loadCredits();
  }, [loadCredits]);

  const displayedStudents = useMemo(() => {
    if (!overview) return [];
    const pass = Number(overview.batch.pass_credits || 0);
    let rows = overview.students.map((s) => ({
      ...s,
      advisorStatus: evaluateBatchPassStatusAdvisor({
        earnedCredits: s.earned_credits,
        passCredits: pass,
        remainingEarnable: s.remaining_earnable,
        eligible: s.eligible,
      }),
    }));

    if (filterRisk === 'at_risk') {
      rows = rows.filter((r) => r.advisorStatus === 'at_risk' || r.advisorStatus === 'cannot_pass');
    } else if (filterRisk === 'passed') {
      rows = rows.filter((r) => r.advisorStatus === 'passed');
    }

    rows.sort((a, b) => {
      if (sortBy === 'earned_desc') return b.earned_credits - a.earned_credits;
      if (sortBy === 'earned_asc') return a.earned_credits - b.earned_credits;
      return (a.full_name || '').localeCompare(b.full_name || '');
    });

    return rows;
  }, [overview, filterRisk, sortBy]);

  const handleRecalcAll = async () => {
    if (!selectedBatchId) return;
    setIsRecalculating(true);
    try {
      await dataProvider.recalculateBatchCredits(selectedBatchId);
      showToast('Recalculated all student credits.', 'success');
      await loadCredits(selectedBatchId);
    } catch (err: any) {
      showToast(err?.message || 'Recalculation failed.', 'error');
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleConfirmRuleChange = async () => {
    if (!selectedBatchId) return;
    setIsSavingRule(true);
    try {
      const res = await dataProvider.adminUpdateBatchCreditRules(selectedBatchId, {
        passCredits: parseFloat(passCreditsInput) || 0,
        itemId: selectedRuleItemId || null,
        itemCreditsMax: selectedRuleItemId ? parseFloat(itemCreditsInput) || 0 : null,
        recordingEnabled: recEnabledInput,
        recordingPercent: parseFloat(recPercentInput) || 25,
      });
      setRuleConfirmOpen(false);
      showToast(
        `Rules saved and recalculated for ${res.students_affected} enrolled student(s).`,
        'success'
      );
      await loadCredits(selectedBatchId);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update rules.', 'error');
    } finally {
      setIsSavingRule(false);
    }
  };

  const handleApplyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !drilldownStudent || !overrideItemId) return;
    if (!overrideReason.trim()) {
      showToast('An audit reason is required when overriding credits.', 'warning');
      return;
    }
    setIsOverriding(true);
    try {
      await dataProvider.adminOverrideBatchCredit(
        selectedBatchId,
        drilldownStudent.student_id,
        overrideItemId,
        parseFloat(overrideCredits) || 0,
        overrideReason.trim()
      );
      showToast('Credit override saved and recorded in audit trail.', 'success');
      setOverrideReason('');
      await loadCredits(selectedBatchId);
      setDrilldownStudent(null);
    } catch (err: any) {
      showToast(err?.message || 'Override failed.', 'error');
    } finally {
      setIsOverriding(false);
    }
  };

  const handleExportCsv = () => {
    if (!overview) return;
    const csv = exportBatchCreditsCsv(displayedStudents, Number(overview.batch.pass_credits || 0));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(overview.batch.name || 'batch').replace(/\s+/g, '_')}_credits.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const affectedStudentCount = overview?.students.length ?? 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchCredits')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor student credit totals, edit batch credit rules, export reports, and apply audited overrides.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {overview && (
            <>
              <Button variant="outline" size="sm" onClick={() => setLeaderboardOpen(true)} leftIcon={<Trophy className="w-4 h-4 text-amber-500" />}>
                Leaderboard
              </Button>
              <Button variant="outline" size="sm" onClick={() => setFinalizeOpen(true)} leftIcon={<CheckCircle2 className="w-4 h-4 text-[#1b6b3a]" />}>
                {overview.batch.finalized_at ? 'Finalized (Reopen)' : 'Finalize Batch'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
                Export CSV
              </Button>
              <Button variant="primary" size="sm" isLoading={isRecalculating} onClick={handleRecalcAll} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Recalculate All
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters + Batch Picker */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select label="Batch" value={selectedBatchId} onChange={(e) => loadCredits(e.target.value)}>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} — {b.course?.title || ''}
            </option>
          ))}
        </Select>

        <Select label="Filter" value={filterRisk} onChange={(e) => setFilterRisk(e.target.value as any)}>
          <option value="all">All students</option>
          <option value="at_risk">At risk / Cannot pass</option>
          <option value="passed">Passed</option>
        </Select>

        <Select label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
          <option value="name">Name (A–Z)</option>
          <option value="earned_desc">Earned Credits (High → Low)</option>
          <option value="earned_asc">Earned Credits (Low → High)</option>
        </Select>
      </Card>

      {isLoading ? (
        <div className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : overview ? (
        <>
          {/* Mid-Batch Rule Change Control */}
          {canEditRules && (
            <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#1b6b3a]" />
                <span>Batch Pass & Recording Credit Rules</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <Input
                  label="Pass Credits"
                  type="number"
                  min="0"
                  value={passCreditsInput}
                  onChange={(e) => setPassCreditsInput(e.target.value)}
                />
                <Select
                  label="Item Max Credits"
                  value={selectedRuleItemId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedRuleItemId(id);
                    const found = overview.items.find((i) => i.id === id);
                    if (found) setItemCreditsInput(String(found.credits_max));
                  }}
                >
                  {overview.items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.title} ({it.kind})
                    </option>
                  ))}
                </Select>
                <Input
                  label="Selected Item Max Credits"
                  type="number"
                  min="0"
                  value={itemCreditsInput}
                  onChange={(e) => setItemCreditsInput(e.target.value)}
                />
                <Button type="button" variant="primary" size="md" onClick={() => setRuleConfirmOpen(true)}>
                  Apply & Recalculate
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recEnabledInput}
                    onChange={(e) => setRecEnabledInput(e.target.checked)}
                  />
                  <span>Enable partial attendance credit for watching recording</span>
                </label>
                {recEnabledInput && (
                  <div className="w-36">
                    <Input
                      label="Recording %"
                      type="number"
                      min="1"
                      max="100"
                      value={recPercentInput}
                      onChange={(e) => setRecPercentInput(e.target.value)}
                    />
                  </div>
                )}
                <label className="flex items-center gap-2 font-bold cursor-pointer ml-auto">
                  <input
                    type="checkbox"
                    disabled={isTogglingHideNames}
                    checked={Boolean(overview.batch.leaderboard_hide_names)}
                    onChange={async (e) => {
                      const next = e.target.checked;
                      setIsTogglingHideNames(true);
                      try {
                        await dataProvider.adminSetBatchLeaderboardVisibility(selectedBatchId, next);
                        showToast(
                          next
                            ? 'Leaderboard updated: showing student initials only.'
                            : 'Leaderboard updated: showing student names.',
                          'success'
                        );
                        await loadCredits(selectedBatchId);
                      } catch (err: any) {
                        showToast(err?.message || 'Failed to update leaderboard setting.', 'error');
                      } finally {
                        setIsTogglingHideNames(false);
                      }
                    }}
                  />
                  <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  <span>Hide names on batch leaderboard (show initials)</span>
                </label>
              </div>
            </Card>
          )}

          {/* Students Credits Table */}
          <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
            {displayedStudents.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                <Coins className="w-9 h-9 text-slate-300 mx-auto mb-2" />
                No students match your filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[11px] font-bold">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Earned / Max</th>
                      <th className="px-4 py-3">Still Earnable</th>
                      <th className="px-4 py-3">Pass Status</th>
                      <th className="px-4 py-3 text-right">Details / Override</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {displayedStudents.map((stu) => (
                      <tr key={stu.student_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{stu.full_name}</p>
                          <p className="text-slate-500">{stu.email}</p>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                          {stu.earned_credits} / {stu.effective_max} (pass {overview.batch.pass_credits})
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          +{stu.remaining_earnable} cr
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              stu.advisorStatus === 'passed' || stu.advisorStatus === 'on_track'
                                ? 'success'
                                : stu.advisorStatus === 'at_risk'
                                ? 'warning'
                                : 'destructive'
                            }
                            className="capitalize"
                          >
                            {stu.advisorStatus.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setDrilldownStudent(stu);
                              if (stu.ledger_rows[0]) {
                                setOverrideItemId(stu.ledger_rows[0].batch_item_id);
                                setOverrideCredits(String(stu.ledger_rows[0].credits_awarded));
                              }
                            }}
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                          >
                            Drilldown
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Credit Audit Trail */}
          {overview.audits.length > 0 && (
            <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-[#1b6b3a]" />
                <span>Manual Credit Override Audit Trail ({overview.audits.length})</span>
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {overview.audits.map((a) => (
                  <div key={a.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{a.student_name}</span>
                      <span className="text-slate-500"> · {a.item_title}</span>
                      <p className="text-slate-500">
                        Reason: {a.reason} {a.changed_by_name ? `(by ${a.changed_by_name})` : ''}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {a.old_value ?? 0} → {a.new_value} cr
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : null}

      {/* Confirm Rule Change Dialog showing affected student count */}
      <ConfirmDialog
        isOpen={ruleConfirmOpen}
        onClose={() => setRuleConfirmOpen(false)}
        onConfirm={handleConfirmRuleChange}
        isLoading={isSavingRule}
        title="Recalculate Cohort Credits?"
        message={`This batch currently has ${affectedStudentCount} confirmed/completed student(s). Changing pass credits or item max credits will recalculate everyone's credit ledger and log an audit entry.`}
        confirmLabel="Yes, Apply & Recalculate"
        variant="yellow"
      />

      {/* Per-student Drilldown & Manual Override Modal */}
      <Modal
        isOpen={Boolean(drilldownStudent)}
        onClose={() => setDrilldownStudent(null)}
        title={`Credits Drilldown: ${drilldownStudent?.full_name || ''}`}
      >
        {drilldownStudent && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
              {drilldownStudent.ledger_rows.map((row) => (
                <div key={row.batch_item_id} className="p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">{row.title}</span>
                    <span className="text-slate-500">{row.calculation_detail}</span>
                  </div>
                  <Badge variant="outline">
                    {row.credits_awarded} / {row.credits_max}
                  </Badge>
                </div>
              ))}
            </div>

            {canEditCredits && drilldownStudent.ledger_rows.length > 0 && (
              <form
                onSubmit={handleApplyOverride}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <p className="font-extrabold text-slate-900 dark:text-white">
                  Manual Credit Override (Audit Logged)
                </p>
                <Select
                  label="Select Item"
                  value={overrideItemId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setOverrideItemId(id);
                    const found = drilldownStudent.ledger_rows.find((r) => r.batch_item_id === id);
                    if (found) setOverrideCredits(String(found.credits_awarded));
                  }}
                >
                  {drilldownStudent.ledger_rows.map((r) => (
                    <option key={r.batch_item_id} value={r.batch_item_id}>
                      {r.title} (current {r.credits_awarded}/{r.credits_max})
                    </option>
                  ))}
                </Select>
                <Input
                  label="New Credits"
                  type="number"
                  step="0.5"
                  min="0"
                  value={overrideCredits}
                  onChange={(e) => setOverrideCredits(e.target.value)}
                />
                <Input
                  label="Audit Reason (required)"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  required
                  placeholder="e.g. Verified alternate project demo"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setDrilldownStudent(null)}>
                    Close
                  </Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={isOverriding}>
                    Save Override
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      <FinalizeBatchModal
        batch={overview?.batch || null}
        isOpen={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        onCompleted={() => loadCredits(selectedBatchId)}
      />

      <Modal
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        title={`Batch Leaderboard: ${overview?.batch?.name || ''}`}
        maxWidth="3xl"
      >
        {selectedBatchId && (
          <BatchLeaderboardPanel
            batchId={selectedBatchId}
            batchName={overview?.batch?.name}
          />
        )}
      </Modal>
    </div>
  );
};
