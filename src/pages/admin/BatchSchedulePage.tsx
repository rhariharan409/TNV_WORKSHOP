import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime } from '../../lib/batchUtils';
import {
  buildBatchCalendarCSVTemplate,
  generateBatchWizardSchedulePreview,
  generateCalendarUploadErrorsCSV,
  parseBatchCalendarUploadFile,
  type BatchScheduleWizardRow,
  type CalendarUploadParseResult,
} from '../../lib/batchCalendarUtils';
import { isoToLocalDateTime, localDateTimeToIso, type LocalDateTimeParts } from '../../lib/examDateTime';
import { BatchCalendarGrid } from '../../components/batch/BatchCalendarGrid';
import type {
  AdminBatchTimelineItem,
  AdminBatchTimelineResponse,
  AdminBatchWithStats,
  BatchItemKind,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import {
  AlertTriangle,
  Calendar,
  Download,
  Edit2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';

type ScheduleTab = 'timeline' | 'calendar' | 'wizard' | 'import';

export const BatchSchedulePage: React.FC = () => {
  const { t } = useLanguage();
  const { can, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canManage = isSuperAdmin || can('batches.manage');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(searchParams.get('batchId') || '');
  const [timeline, setTimeline] = useState<AdminBatchTimelineResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ScheduleTab>('timeline');
  const [isLoading, setIsLoading] = useState(true);

  // Add/Edit/Reschedule modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminBatchTimelineItem | null>(null);
  const [itemKind, setItemKind] = useState<BatchItemKind>('live_class');
  const [itemRefId, setItemRefId] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemOpens, setItemOpens] = useState<LocalDateTimeParts>({ date: '', time24: '18:00' });
  const [itemCloses, setItemCloses] = useState<LocalDateTimeParts>({ date: '', time24: '19:30' });
  const [itemCredits, setItemCredits] = useState('2');
  const [itemMandatory, setItemMandatory] = useState(false);
  const [itemMeetingLink, setItemMeetingLink] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminBatchTimelineItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Auto-Schedule Wizard state
  const [wizWeeks, setWizWeeks] = useState('4');
  const [wizDays, setWizDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [wizLiveTime, setWizLiveTime] = useState('18:00');
  const [wizLiveDuration, setWizLiveDuration] = useState('90');
  const [wizLessonEveryDays, setWizLessonEveryDays] = useState('7');
  const [wizLessonTime, setWizLessonTime] = useState('09:00');
  const [wizAsgAfterMod, setWizAsgAfterMod] = useState(true);
  const [wizAsgDueDays, setWizAsgDueDays] = useState('5');
  const [wizExamOpens, setWizExamOpens] = useState<LocalDateTimeParts>({ date: '', time24: '18:00' });
  const [wizPreview, setWizPreview] = useState<BatchScheduleWizardRow[]>([]);
  const [isApplyingWiz, setIsApplyingWiz] = useState(false);

  // Import state (.csv / .xlsx / .ics)
  const [importResult, setImportResult] = useState<CalendarUploadParseResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await dataProvider.adminGetBatchesWithStats();
      setBatches(list);
      const targetId =
        selectedBatchId && list.some((b) => b.id === selectedBatchId)
          ? selectedBatchId
          : list[0]?.id || '';
      setSelectedBatchId(targetId);

      if (targetId) {
        const tl = await dataProvider.adminGetBatchTimeline(targetId);
        setTimeline(tl);
        setWizDays(tl.batch.class_days || ['Mon', 'Wed', 'Fri']);
        setWizLiveTime(tl.batch.class_start_time || '18:00');
      } else {
        setTimeline(null);
      }
    } catch (err: any) {
      showToast(err?.message || 'Unable to load batch schedule.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [selectedBatchId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectBatch = (nextId: string) => {
    setSelectedBatchId(nextId);
    setSearchParams(nextId ? { batchId: nextId } : {}, { replace: true });
    setWizPreview([]);
    setImportResult(null);
  };

  const openCreateModal = () => {
    if (!timeline) return;
    setEditingItem(null);
    setItemKind('live_class');
    setItemRefId('');
    setItemTitle('');
    setItemOpens(isoToLocalDateTime(timeline.batch.starts_on));
    setItemCloses({ date: isoToLocalDateTime(timeline.batch.starts_on).date, time24: '19:30' });
    setItemCredits(String(timeline.batch.default_live_credits ?? 2));
    setItemMandatory(false);
    setItemMeetingLink(timeline.batch.meeting_link || '');
    setRescheduleReason('');
    setModalOpen(true);
  };

  const openEditModal = (item: AdminBatchTimelineItem) => {
    setEditingItem(item);
    setItemKind(item.kind);
    setItemRefId(item.ref_id || '');
    setItemTitle(item.title);
    setItemOpens(isoToLocalDateTime(item.opens_at));
    setItemCloses(isoToLocalDateTime(item.closes_at));
    setItemCredits(String(item.credits_max ?? 0));
    setItemMandatory(Boolean(item.is_mandatory));
    setItemMeetingLink(item.meeting_link || '');
    setRescheduleReason('');
    setModalOpen(true);
  };

  const modalWarnings = useMemo(() => {
    if (!timeline) return [];
    const warns: string[] = [];
    const openIso = localDateTimeToIso(itemOpens.date, itemOpens.time24);
    const closeIso = localDateTimeToIso(itemCloses.date, itemCloses.time24);
    if (openIso && openIso < timeline.batch.enrollment_opens_at) {
      warns.push('Opens before batch enrollment opens (blocked on save).');
    }
    if (openIso && openIso > timeline.batch.ends_on) {
      warns.push('Warning: item starts after the batch end date.');
    }
    if (openIso && itemKind === 'live_class') {
      const sMs = new Date(openIso).getTime();
      const eMs = closeIso ? new Date(closeIso).getTime() : sMs + 90 * 60 * 1000;
      const conflict = timeline.items.find(
        (other) =>
          other.id !== editingItem?.id &&
          other.kind === 'live_class' &&
          sMs < new Date(other.closes_at || other.opens_at).getTime() &&
          eMs > new Date(other.opens_at).getTime()
      );
      if (conflict) {
        warns.push(`Overlap warning: overlaps with live class "${conflict.title}".`);
      }
    }
    return warns;
  }, [timeline, itemOpens, itemCloses, itemKind, editingItem]);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || !timeline) return;
    const opensIso = localDateTimeToIso(itemOpens.date, itemOpens.time24);
    const closesIso = itemCloses.date ? localDateTimeToIso(itemCloses.date, itemCloses.time24) : null;
    if (!opensIso) {
      showToast('Choose a valid Opens At date and time.', 'warning');
      return;
    }
    if (closesIso && new Date(closesIso) <= new Date(opensIso)) {
      showToast('Closes At must be after Opens At.', 'warning');
      return;
    }

    setIsSavingItem(true);
    try {
      await dataProvider.adminSaveBatchItem(selectedBatchId, {
        ...(editingItem ? { id: editingItem.id } : {}),
        kind: itemKind,
        ...(itemRefId ? { ref_id: itemRefId } : {}),
        title: itemTitle.trim(),
        opens_at: opensIso,
        closes_at: closesIso,
        credits_max: Math.max(0, parseFloat(itemCredits) || 0),
        is_mandatory: itemMandatory,
        meeting_link: itemMeetingLink.trim() || null,
        reschedule_reason: rescheduleReason.trim() || null,
      });
      showToast(editingItem ? 'Schedule item updated.' : 'Schedule item added.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save schedule item.', 'error', 6000);
    } finally {
      setIsSavingItem(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!selectedBatchId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await dataProvider.adminDeleteBatchItem(selectedBatchId, deleteTarget.id);
      showToast('Schedule item deleted.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete item.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleGeneratePreview = () => {
    if (!timeline) return;
    const examOpensIso = wizExamOpens.date
      ? localDateTimeToIso(wizExamOpens.date, wizExamOpens.time24)
      : null;

    const preview = generateBatchWizardSchedulePreview({
      startsOnIso: timeline.batch.starts_on,
      endsOnIso: timeline.batch.ends_on,
      weeksCount: Math.max(1, parseInt(wizWeeks, 10) || 4),
      classDays: wizDays,
      classStartTime24: wizLiveTime,
      liveDurationMinutes: Math.max(15, parseInt(wizLiveDuration, 10) || 90),
      modules: timeline.modules,
      lessonReleaseEveryDays: Math.max(1, parseInt(wizLessonEveryDays, 10) || 7),
      lessonReleaseTime24: wizLessonTime,
      liveCredits: Number(timeline.batch.default_live_credits ?? 2),
      assignmentAfterModule: wizAsgAfterMod,
      assignmentDueDays: Math.max(1, parseInt(wizAsgDueDays, 10) || 5),
      assignmentCredits: Number(timeline.batch.default_assignment_credits ?? 5),
      finalExamOpensIso: examOpensIso,
      finalExamCredits: Number(timeline.batch.default_exam_credits ?? 20),
      defaultMeetingLink: timeline.batch.meeting_link || null,
      existingItems: timeline.items,
    });
    setWizPreview(preview);
  };

  const handleApplyWizard = async () => {
    if (!selectedBatchId || wizPreview.length === 0) return;
    setIsApplyingWiz(true);
    try {
      const res = await dataProvider.adminBulkApplyBatchSchedule(
        selectedBatchId,
        wizPreview.map((r) => ({
          kind: r.kind,
          ref_id: r.ref_id || null,
          title: r.title,
          opens_at: r.opens_at,
          closes_at: r.closes_at || null,
          credits_max: r.credits_max,
          is_mandatory: r.is_mandatory,
          meeting_link: r.meeting_link || null,
        })),
        'wizard'
      );
      showToast(
        `Applied schedule: ${res.inserted} created, ${res.skipped_duplicates} duplicate(s) skipped.`,
        'success'
      );
      setWizPreview([]);
      setActiveTab('timeline');
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to apply generated schedule.', 'error', 6000);
    } finally {
      setIsApplyingWiz(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = buildBatchCalendarCSVTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TNV_Batch_Calendar_Template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCalendarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !timeline) return;
    try {
      const parsed = await parseBatchCalendarUploadFile(file, {
        modules: timeline.modules,
        existingItems: timeline.items,
      });
      setImportResult(parsed);
    } catch (err: any) {
      showToast(err?.message || 'Could not parse uploaded calendar file.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedBatchId || !importResult || importResult.errors.length > 0 || importResult.validRows.length === 0) {
      return;
    }
    setIsImporting(true);
    try {
      const res = await dataProvider.adminBulkApplyBatchSchedule(
        selectedBatchId,
        importResult.validRows,
        'import'
      );
      showToast(`Imported ${res.inserted} item(s); ${res.skipped_duplicates} skipped.`, 'success');
      setImportResult(null);
      setActiveTab('timeline');
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to import calendar.', 'error', 6000);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchSchedule')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage timed releases, reschedule notifications, auto-generate schedules, or import CSV/XLSX/ICS.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadData} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          {canManage && timeline && (
            <Button variant="primary" size="sm" onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
              Add Schedule Item
            </Button>
          )}
        </div>
      </div>

      {/* Batch Selector + Sub-navigation */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <Select
            label="Select Batch"
            value={selectedBatchId}
            onChange={(e) => handleSelectBatch(e.target.value)}
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.course?.title || ''} ({b.timezone})
              </option>
            ))}
          </Select>

          <div className="flex flex-wrap gap-1.5 justify-start md:justify-end">
            {(
              [
                { id: 'timeline', label: 'Timeline Editor' },
                { id: 'calendar', label: 'Calendar View' },
                { id: 'wizard', label: 'Generate Schedule' },
                { id: 'import', label: 'Import CSV / XLSX / ICS' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#1b6b3a] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {isLoading || !timeline ? (
        <div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : (
        <>
          {/* Tab 1: Timeline Editor */}
          {activeTab === 'timeline' && (
            <div className="space-y-5">
              <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#1b6b3a]" />
                    <span>Scheduled Items ({timeline.items.length})</span>
                  </h2>
                  <Badge variant="outline">Feed v{timeline.batch.calendar_feed_version || 1}</Badge>
                </div>

                {timeline.items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    No items scheduled yet. Click "Add Schedule Item" or use the "Generate Schedule" wizard.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {timeline.items.map((it) => (
                      <div key={it.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="capitalize">{it.kind.replace('_', ' ')}</Badge>
                            <span className="font-bold text-slate-900 dark:text-white text-sm">{it.title}</span>
                            {it.is_mandatory && <Badge variant="warning">Mandatory</Badge>}
                            <span className="text-slate-500">{it.credits_max} cr</span>
                          </div>
                          <p className="text-slate-500">
                            {formatBatchDateTime(it.opens_at, timeline.batch.timezone)}
                            {it.closes_at ? ` → ${formatBatchDateTime(it.closes_at, timeline.batch.timezone)}` : ''}
                            {it.feed_sequence ? ` • Seq ${it.feed_sequence}` : ''}
                          </p>
                        </div>

                        {canManage && (
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => openEditModal(it)} leftIcon={<Edit2 className="w-3.5 h-3.5" />}>
                              Edit / Reschedule
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(it)} leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}>
                              Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {timeline.schedule_changes.length > 0 && (
                <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Reschedule History ({timeline.schedule_changes.length})
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {timeline.schedule_changes.map((chg) => (
                      <div key={chg.id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">{chg.item_title}</span>
                          {chg.reason && <span className="text-slate-500 ml-2">— {chg.reason}</span>}
                        </div>
                        <span className="text-slate-500">
                          {formatBatchDateTime(chg.old_opens_at, timeline.batch.timezone)} →{' '}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {formatBatchDateTime(chg.new_opens_at, timeline.batch.timezone)}
                          </strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* Tab 2: Admin Calendar View */}
          {activeTab === 'calendar' && (
            <BatchCalendarGrid
              showLockState={false}
              events={timeline.items.map((it) => ({
                ...it,
                timezone: timeline.batch.timezone,
              }))}
              onSelectEvent={(ev) => {
                const found = timeline.items.find((i) => i.id === ev.id);
                if (found && canManage) openEditModal(found);
              }}
            />
          )}

          {/* Tab 3: Auto-Schedule Wizard */}
          {activeTab === 'wizard' && (
            <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-[#1b6b3a]" />
                  <span>Auto-Schedule Wizard</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="Weeks" type="number" min="1" value={wizWeeks} onChange={(e) => setWizWeeks(e.target.value)} />
                <Input label="Live Start Time (HH:mm)" value={wizLiveTime} onChange={(e) => setWizLiveTime(e.target.value)} />
                <Input label="Live Duration (min)" type="number" min="15" value={wizLiveDuration} onChange={(e) => setWizLiveDuration(e.target.value)} />
                <Input label="Release Module Every (days)" type="number" min="1" value={wizLessonEveryDays} onChange={(e) => setWizLessonEveryDays(e.target.value)} />
                <Input label="Lesson Release Time (HH:mm)" value={wizLessonTime} onChange={(e) => setWizLessonTime(e.target.value)} />
                <Input label="Assignment Due After (days)" type="number" min="1" value={wizAsgDueDays} onChange={(e) => setWizAsgDueDays(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <DateTimePicker
                  label="Final Exam Opens (optional)"
                  value={wizExamOpens}
                  onChange={setWizExamOpens}
                />
                <label className="flex items-center gap-2 text-xs font-bold pb-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wizAsgAfterMod}
                    onChange={(e) => setWizAsgAfterMod(e.target.checked)}
                  />
                  <span>Create assignment after each module</span>
                </label>
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" onClick={handleGeneratePreview} leftIcon={<Wand2 className="w-4 h-4" />}>
                  Generate Preview
                </Button>
              </div>

              {wizPreview.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      Editable Preview ({wizPreview.length} rows)
                    </h3>
                    <Button variant="primary" size="sm" isLoading={isApplyingWiz} onClick={handleApplyWizard}>
                      Apply Schedule (Idempotent)
                    </Button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                    {wizPreview.map((row) => (
                      <div key={row.tempId} className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <Badge variant="outline">{row.kind}</Badge>
                          <input
                            value={row.title}
                            onChange={(e) =>
                              setWizPreview((prev) =>
                                prev.map((r) => (r.tempId === row.tempId ? { ...r, title: e.target.value } : r))
                              )
                            }
                            className="border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs flex-1 bg-white dark:bg-slate-900"
                          />
                          {row.alreadyExists && <Badge variant="warning">Already scheduled (skipped)</Badge>}
                        </div>
                        <span className="text-slate-500">
                          {formatBatchDateTime(row.opens_at, timeline.batch.timezone)} • {row.credits_max} cr
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Tab 4: Calendar Upload (.csv / .xlsx / .ics) */}
          {activeTab === 'import' && (
            <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Upload Schedule (.csv, .xlsx, .ics)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nothing is saved if any row fails validation. Download the template to match required columns.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleDownloadTemplate} leftIcon={<Download className="w-4 h-4" />}>
                  Download CSV Template
                </Button>
              </div>

              <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1b6b3a] cursor-pointer text-xs">
                <Upload className="w-7 h-7 text-[#1b6b3a] mb-2" />
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Choose .csv, .xlsx, or .ics file
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.ics"
                  onChange={handleCalendarFileChange}
                  className="hidden"
                />
              </label>

              {importResult && (
                <div className="space-y-4">
                  {importResult.errors.length > 0 ? (
                    <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          <span>
                            {importResult.errors.length} validation error(s) — nothing was imported.
                          </span>
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const csv = generateCalendarUploadErrorsCSV(importResult.errors);
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'calendar_import_errors.csv';
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          Download Errors CSV
                        </Button>
                      </div>
                      <ul className="space-y-1 text-rose-700 dark:text-rose-300">
                        {importResult.errors.map((err, i) => (
                          <li key={i}>
                            Row {err.rowNumber} {err.title ? `(${err.title})` : ''}: {err.error}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {importResult.validRows.length} valid item(s) ready to import.
                        </span>
                        <Button variant="primary" size="sm" isLoading={isImporting} onClick={handleConfirmImport}>
                          Confirm & Import Schedule
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </>
      )}

      {/* Add/Edit/Reschedule Item Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit / Reschedule: ${editingItem.title}` : 'Add Schedule Item'}
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          {!editingItem && (
            <Select label="Item Type" value={itemKind} onChange={(e) => setItemKind(e.target.value as BatchItemKind)}>
              <option value="live_class">Live Class</option>
              <option value="lesson">Lesson Release</option>
              <option value="assignment">Assignment</option>
              <option value="exam">Exam</option>
            </Select>
          )}

          {itemKind === 'lesson' && timeline && (
            <Select label="Course Session" value={itemRefId} onChange={(e) => setItemRefId(e.target.value)}>
              <option value="">First published session</option>
              {timeline.modules.flatMap((m) =>
                m.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {m.title} — {s.title}
                  </option>
                ))
              )}
            </Select>
          )}

          <Input label="Title" value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} required />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DateTimePicker label="Opens At" value={itemOpens} onChange={setItemOpens} />
            <DateTimePicker label="Closes / Ends At" value={itemCloses} onChange={setItemCloses} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <Input
              label="Credits"
              type="number"
              min="0"
              value={itemCredits}
              onChange={(e) => setItemCredits(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs font-bold pt-5 cursor-pointer">
              <input type="checkbox" checked={itemMandatory} onChange={(e) => setItemMandatory(e.target.checked)} />
              <span>Mandatory for batch completion</span>
            </label>
          </div>

          {itemKind === 'live_class' && (
            <Input
              label="Meeting Link"
              value={itemMeetingLink}
              onChange={(e) => setItemMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
            />
          )}

          {editingItem && (
            <Input
              label="Reschedule Reason (sent to students if time changed)"
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="e.g. Moved to accommodate exam prep"
            />
          )}

          {modalWarnings.map((w, i) => (
            <p key={i} className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
              {w}
            </p>
          ))}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSavingItem}>
              {editingItem ? 'Save Changes' : 'Add Item'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteItem}
        isLoading={isDeleting}
        title="Delete Schedule Item?"
        message={`Remove "${deleteTarget?.title || ''}" from the batch timeline?`}
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
};
