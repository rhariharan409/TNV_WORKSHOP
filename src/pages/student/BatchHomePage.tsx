import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import {
  evaluateBatchItemLockState,
  formatBatchDateTime,
  formatOpensAtBadge,
} from '../../lib/batchUtils';
import { isSafeJoinableMeetingUrl } from '../../lib/liveSessionUtils';
import {
  buildCertificateDataFromRecord,
  downloadCertificate,
} from '../../lib/certificateGenerator';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { BatchLeaderboardPanel } from '../../components/batch/BatchLeaderboardPanel';
import type {
  AdminSettings,
  BatchHomeItem,
  BatchHomeResponse,
  CertificateTemplate,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Lock,
  PlayCircle,
  RefreshCw,
  Send,
  UserCheck,
  Video,
} from 'lucide-react';

type BatchHomeTab =
  | 'overview'
  | 'schedule'
  | 'lessons'
  | 'live_classes'
  | 'assignments'
  | 'exams'
  | 'attendance'
  | 'credits'
  | 'leaderboard'
  | 'certificate';

export const BatchHomePage: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { serverNowMs, isSynced } = useServerClock();

  const [activeTab, setActiveTab] = useState<BatchHomeTab>('overview');
  const [homeData, setHomeData] = useState<BatchHomeResponse | null>(null);
  const [certTemplates, setCertTemplates] = useState<CertificateTemplate[]>([]);
  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Live Class check-in & join state
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [checkInCodes, setCheckInCodes] = useState<Record<string, string>>({});
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

  // Assignment submission modal state
  const [activeAssignmentItem, setActiveAssignmentItem] = useState<BatchHomeItem | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);

  // Exam runner modal state
  const [activeExamItem, setActiveExamItem] = useState<BatchHomeItem | null>(null);
  const [examAttempt, setExamAttempt] = useState<any>(null);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, any>>({});
  const [isLoadingExam, setIsLoadingExam] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);

  // Excuse request modal state
  const [excuseItem, setExcuseItem] = useState<BatchHomeItem | null>(null);
  const [excuseReason, setExcuseReason] = useState('');
  const [isSubmittingExcuse, setIsSubmittingExcuse] = useState(false);

  const loadBatchHome = useCallback(async () => {
    if (!batchId) {
      setIsLoading(false);
      setLoadError('Batch ID is missing.');
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [data, templates, settings] = await Promise.all([
        dataProvider.getStudentBatchHome(batchId),
        dataProvider.getCertificateTemplates().catch(() => []),
        dataProvider.getAdminSettings().catch(() => null),
      ]);
      setHomeData(data);
      setCertTemplates(templates || []);
      setAdminSettings(settings);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load Batch Home.');
    } finally {
      setIsLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadBatchHome();
  }, [loadBatchHome]);

  const itemsWithLockState = useMemo(() => {
    if (!homeData) return [];
    const lateCutoffDays = Number(homeData.batch.late_cutoff_days ?? 0);
    return homeData.items.map((item) => ({
      item,
      lock: evaluateBatchItemLockState(item, serverNowMs, { lateCutoffDays }),
    }));
  }, [homeData, serverNowMs]);

  const liveClassItems = useMemo(
    () => itemsWithLockState.filter((x) => x.item.kind === 'live_class'),
    [itemsWithLockState]
  );
  const assignmentItems = useMemo(
    () => itemsWithLockState.filter((x) => x.item.kind === 'assignment'),
    [itemsWithLockState]
  );
  const examItems = useMemo(
    () => itemsWithLockState.filter((x) => x.item.kind === 'exam'),
    [itemsWithLockState]
  );

  const nextUpcoming = useMemo(
    () =>
      itemsWithLockState.find(
        ({ lock }) => lock.state === 'locked' || lock.state === 'open'
      ) || null,
    [itemsWithLockState]
  );

  const handleJoinLiveClass = async (item: BatchHomeItem) => {
    const lsId = item.live_session?.id || item.ref_id;
    if (!lsId) return;
    setJoiningSessionId(lsId);
    try {
      const linkInfo = await dataProvider.batchGetLiveMeetingLink(lsId);
      if (!linkInfo.is_open || !linkInfo.meeting_link) {
        showToast('Live class is not open yet.', 'warning');
        await loadBatchHome();
        return;
      }
      if (!isSafeJoinableMeetingUrl(linkInfo.meeting_link)) {
        showToast('Invalid meeting link configured for this live class.', 'error');
        return;
      }
      await dataProvider.batchLogJoin(lsId);
      window.open(linkInfo.meeting_link, '_blank', 'noopener,noreferrer');
      showToast('Join recorded. Enter your check-in code during class if required.', 'success');
      await loadBatchHome();
    } catch (err: any) {
      showToast(err?.message || 'Unable to join live class.', 'error');
    } finally {
      setJoiningSessionId(null);
    }
  };

  const handleCheckIn = async (item: BatchHomeItem) => {
    const lsId = item.live_session?.id || item.ref_id;
    if (!lsId) return;
    const code = (checkInCodes[lsId] || '').trim();
    if (!code) {
      showToast('Enter the 6-digit check-in code from your instructor.', 'warning');
      return;
    }
    setCheckingInId(lsId);
    try {
      await dataProvider.batchSubmitCheckIn(lsId, code);
      showToast('Attendance checked in successfully.', 'success');
      await loadBatchHome();
    } catch (err: any) {
      showToast(err?.message || 'Check-in failed.', 'error');
    } finally {
      setCheckingInId(null);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignmentItem) return;
    const asgId = activeAssignmentItem.assignment?.id || activeAssignmentItem.ref_id;
    if (!asgId) return;
    if (!submissionText.trim() && !submissionUrl.trim()) {
      showToast('Provide submission notes or a work link.', 'warning');
      return;
    }
    setIsSubmittingAssignment(true);
    try {
      await dataProvider.batchSubmitAssignment(
        asgId,
        submissionText.trim(),
        submissionUrl.trim() || undefined
      );
      showToast('Assignment submitted.', 'success');
      setActiveAssignmentItem(null);
      setSubmissionText('');
      setSubmissionUrl('');
      await loadBatchHome();
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit assignment.', 'error');
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  const handleOpenExam = async (item: BatchHomeItem) => {
    const examId = item.exam?.id || item.ref_id;
    if (!examId) return;
    setActiveExamItem(item);
    setIsLoadingExam(true);
    setExamAnswers({});
    try {
      const [attemptRes, qList] = await Promise.all([
        dataProvider.batchStartExam(examId),
        dataProvider.batchGetExamQuestions(examId),
      ]);
      setExamAttempt(attemptRes);
      setExamQuestions(qList);
    } catch (err: any) {
      showToast(err?.message || 'Unable to start exam right now.', 'error');
      setActiveExamItem(null);
    } finally {
      setIsLoadingExam(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!examAttempt?.id) return;
    setIsSubmittingExam(true);
    try {
      const formattedAnswers = examQuestions.map((q) => {
        const val = examAnswers[q.id];
        const qType = q.question_type || 'multiple_choice';
        if (qType === 'short_answer') {
          return { question_id: q.id, answer_text: String(val ?? '') };
        }
        if (qType === 'checkboxes') {
          return {
            question_id: q.id,
            selected_option_indices: Array.isArray(val) ? val : [],
          };
        }
        return {
          question_id: q.id,
          selected_option_index: typeof val === 'number' ? val : null,
        };
      });
      await dataProvider.batchSubmitExam(examAttempt.id, formattedAnswers);
      showToast('Exam submitted and graded.', 'success');
      setActiveExamItem(null);
      setExamAttempt(null);
      await loadBatchHome();
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit exam.', 'error');
    } finally {
      setIsSubmittingExam(false);
    }
  };

  const handleSubmitExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId || !excuseItem || !excuseReason.trim()) return;
    setIsSubmittingExcuse(true);
    try {
      await dataProvider.submitBatchExcuseRequest(batchId, excuseItem.id, excuseReason.trim());
      showToast('Excuse request submitted for review.', 'success');
      setExcuseItem(null);
      setExcuseReason('');
      await loadBatchHome();
    } catch (err: any) {
      showToast(err?.message || 'Could not submit excuse request.', 'error');
    } finally {
      setIsSubmittingExcuse(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1b6b3a] border-t-transparent mx-auto" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Loading Batch Home...
        </p>
      </div>
    );
  }

  if (loadError || !homeData) {
    return (
      <div className="max-w-md mx-auto py-16">
        <Card className="p-8 text-center space-y-4 border-slate-200 dark:border-slate-800">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Unable to open Batch Home
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || 'Confirmed enrollment required.'}
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={loadBatchHome}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="bg-[#1b6b3a] text-white"
            >
              {t('staff.live.retryBtn')}
            </Button>
            <Link to="/student/my-batches">
              <Button variant="outline" size="sm">{t('sidebar.student.myBatches')}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { batch, course, credit_summary, lessons, attendance, credit_ledger, excuse_requests, certificate, eligibility } = homeData;
  const passMark = Number(credit_summary.pass_credits || batch.pass_credits || 0);
  const creditPct = passMark > 0 ? Math.min(100, Math.round((credit_summary.earned / passMark) * 100)) : 0;

  const tabs: Array<{ id: BatchHomeTab; label: string }> = [
    { id: 'overview', label: t('batch.overview') },
    { id: 'schedule', label: t('batch.schedule') },
    { id: 'lessons', label: t('batch.lessons') },
    { id: 'live_classes', label: t('batch.liveClasses') },
    { id: 'assignments', label: t('batch.assignments') },
    { id: 'exams', label: t('batch.exams') },
    { id: 'attendance', label: t('batch.attendance') },
    { id: 'credits', label: t('batch.credits') },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'certificate', label: t('batch.certificate') },
  ];

  const renderLockBadge = (item: BatchHomeItem, lock: ReturnType<typeof evaluateBatchItemLockState>) => {
    if (lock.state === 'locked') {
      const openFormatted = formatOpensAtBadge(item.opens_at, batch.timezone);
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="gap-1">
            <Lock className="w-3 h-3" />
            <span>{t('batch.opensAt', { date: openFormatted })}</span>
          </Badge>
          {lock.opensCountdown && (
            <span
              className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300"
              aria-label={`Opens in ${lock.opensCountdown} (${openFormatted})`}
            >
              in {lock.opensCountdown}
            </span>
          )}
        </div>
      );
    }
    if (lock.state === 'closed') {
      return <Badge variant="outline">Closed</Badge>;
    }
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="success">{t('batch.open')}</Badge>
        {lock.closesCountdown && (
          <span
            className="text-[11px] font-mono text-slate-600 dark:text-slate-300"
            aria-label={`Closes in ${lock.closesCountdown}`}
          >
            Closes in {lock.closesCountdown}
          </span>
        )}
      </div>
    );
  };

  const certTemplate =
    certTemplates.find((tpl) => tpl.id === course.certificate_template_id) ||
    certTemplates.find((tpl) => tpl.is_active) ||
    null;

  const certData = certificate
    ? buildCertificateDataFromRecord(
        {
          ...certificate,
          batch: batch,
          credits_earned: credit_summary.earned,
        },
        {
          templates: certTemplates,
          explicitTemplate: certTemplate,
          fallbackStudent: user || undefined,
          adminSettings: adminSettings || undefined,
        }
      )
    : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/student/my-batches"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1b6b3a]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('sidebar.student.myBatches')}</span>
          </Link>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1b6b3a] dark:text-emerald-400">
            {batch.name} • {batch.timezone}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {course.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-[11px]">
            <Clock className="w-3 h-3 mr-1" />
            {isSynced ? 'Server clock synced' : 'Syncing clock...'}
          </Badge>
          <Badge variant="success">{t(`batch.${batch.status}` as any)}</Badge>
        </div>
      </div>

      {/* Wrapped Tab Bar (no overflow scrollbar clipping) */}
      <div
        role="tablist"
        aria-label="Batch sections"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === tab.id
                ? 'bg-[#1b6b3a] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 p-6 space-y-5 border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Cohort Overview
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {course.description || 'Structured instructor-led batch cohort.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 block">Batch Dates</span>
                <strong className="text-slate-900 dark:text-white mt-1 block">
                  {formatBatchDateTime(batch.starts_on, batch.timezone)}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 block">Attendance</span>
                <strong className="text-slate-900 dark:text-white mt-1 block">
                  {credit_summary.attendance_percent}% ({credit_summary.live_attended}/
                  {credit_summary.live_total})
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 block">Credits</span>
                <strong className="text-slate-900 dark:text-white mt-1 block">
                  {credit_summary.earned} / {passMark} pass mark
                </strong>
              </div>
            </div>

            {nextUpcoming && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Next Timeline Item
                  </span>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {nextUpcoming.item.title}
                  </p>
                </div>
                {renderLockBadge(nextUpcoming.item, nextUpcoming.lock)}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-4 border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#1b6b3a]" />
              <span>Progress to Pass Mark</span>
            </h3>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span>Earned Credits</span>
                <span>
                  {credit_summary.earned} / {passMark}
                </span>
              </div>
              <ProgressBar value={creditPct} showLabel={false} size="md" />
            </div>
            <p className="text-xs text-slate-500">
              Max credits available (excluding excused): {credit_summary.effective_max}
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setActiveTab('schedule')}>
                View Schedule
              </Button>
              <Button size="sm" variant="primary" className="bg-[#1b6b3a] text-white" onClick={() => setActiveTab('live_classes')}>
                Live Classes
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Schedule Timeline */}
      {activeTab === 'schedule' && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1b6b3a]" />
            <span>Cohort Schedule ({batch.timezone})</span>
          </h2>
          {itemsWithLockState.length === 0 ? (
            <p className="text-xs text-slate-500">No timeline items have been scheduled yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {itemsWithLockState.map(({ item, lock }) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {item.kind.replace('_', ' ')}
                      </Badge>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                      {item.credits_max > 0 && (
                        <span className="text-xs text-slate-500">({item.credits_max} credits)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatBatchDateTime(item.opens_at, batch.timezone)}
                      {item.closes_at ? ` → ${formatBatchDateTime(item.closes_at, batch.timezone)}` : ''}
                    </p>
                  </div>
                  {renderLockBadge(item, lock)}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Lessons */}
      {activeTab === 'lessons' && (
        <div className="space-y-4">
          {lessons.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No scheduled lessons in this batch yet.
            </Card>
          ) : (
            lessons.map((lesson) => {
              const lock = evaluateBatchItemLockState(
                { kind: 'lesson', opens_at: lesson.opens_at },
                serverNowMs
              );
              const unlocked = lesson.is_open && lock.state !== 'locked';
              return (
                <Card key={lesson.batch_item_id} className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {lesson.module_title}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {lesson.title}
                      </h3>
                    </div>
                    {unlocked ? (
                      <Badge variant="success">Unlocked</Badge>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="gap-1">
                          <Lock className="w-3 h-3" />
                          <span>{t('batch.opensAt', { date: formatOpensAtBadge(lesson.opens_at, batch.timezone) })}</span>
                        </Badge>
                        {lock.opensCountdown && (
                          <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">
                            in {lock.opensCountdown}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {unlocked && (
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      {lesson.videos.map((v) => (
                        <a
                          key={v.id}
                          href={v.drive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                            <PlayCircle className="w-4 h-4 text-[#1b6b3a]" />
                            {v.title}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </a>
                      ))}
                      {lesson.materials.map((m) => (
                        <a
                          key={m.id}
                          href={m.file_url || m.external_link || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                            <BookOpen className="w-4 h-4 text-[#1b6b3a]" />
                            {m.title}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </a>
                      ))}
                      {lesson.videos.length === 0 && lesson.materials.length === 0 && (
                        <p className="text-slate-500">Lesson unlocked — check live session or notes above.</p>
                      )}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 4: Live Classes */}
      {activeTab === 'live_classes' && (
        <div className="space-y-4">
          {liveClassItems.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No live classes scheduled for this batch yet.
            </Card>
          ) : (
            liveClassItems.map(({ item, lock }) => {
              const ls = item.live_session;
              const lsId = ls?.id || item.ref_id;
              return (
                <Card key={item.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Video className="w-4 h-4 text-[#1b6b3a]" />
                        <span>{item.title}</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatBatchDateTime(item.opens_at, batch.timezone)} • {item.credits_max} credits
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {ls?.attendance_status && (
                        <Badge variant={ls.attendance_status === 'absent' ? 'destructive' : 'success'} className="capitalize">
                          Attendance: {ls.attendance_status}
                        </Badge>
                      )}
                      {renderLockBadge(item, lock)}
                    </div>
                  </div>

                  {lock.state === 'open' && lsId && (
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center pt-2 border-t border-slate-100 dark:border-slate-800">
                      <Button
                        variant="primary"
                        size="sm"
                        className="bg-[#1b6b3a] text-white"
                        isLoading={joiningSessionId === lsId}
                        onClick={() => handleJoinLiveClass(item)}
                        leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      >
                        Join Live Class
                      </Button>

                      {ls?.require_check_in_code && (
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <Input
                            value={checkInCodes[lsId] || ''}
                            onChange={(e) =>
                              setCheckInCodes((prev) => ({ ...prev, [lsId]: e.target.value }))
                            }
                            placeholder="6-digit check-in code"
                            maxLength={6}
                            inputMode="numeric"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={checkingInId === lsId}
                            onClick={() => handleCheckIn(item)}
                            leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                          >
                            Check In
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 5: Assignments */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {assignmentItems.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No assignments scheduled for this batch yet.
            </Card>
          ) : (
            assignmentItems.map(({ item, lock }) => {
              const asg = item.assignment;
              return (
                <Card key={item.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <FileCheck2 className="w-4 h-4 text-[#1b6b3a]" />
                        <span>{item.title}</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Due: {item.closes_at ? formatBatchDateTime(item.closes_at, batch.timezone) : 'See schedule'} •{' '}
                        {item.credits_max} credits
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {asg?.submission_status && (
                        <Badge variant="success" className="capitalize">
                          {asg.submission_status}
                          {asg.marks_obtained !== null && asg.marks_obtained !== undefined
                            ? ` (${asg.marks_obtained} marks)`
                            : ''}
                        </Badge>
                      )}
                      {renderLockBadge(item, lock)}
                    </div>
                  </div>

                  {lock.state !== 'locked' && asg?.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                      {asg.description}
                    </p>
                  )}

                  {lock.state === 'open' && (
                    <div className="pt-2 flex justify-end">
                      <Button
                        variant="primary"
                        size="sm"
                        className="bg-[#1b6b3a] text-white"
                        leftIcon={<Send className="w-3.5 h-3.5" />}
                        onClick={() => setActiveAssignmentItem(item)}
                      >
                        {asg?.submission_status ? 'Update Submission' : 'Submit Assignment'}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 6: Exams */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          {examItems.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No exams scheduled for this batch yet.
            </Card>
          ) : (
            examItems.map(({ item, lock }) => {
              const ex = item.exam;
              return (
                <Card key={item.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-[#1b6b3a]" />
                        <span>{item.title}</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        {ex?.duration_minutes || 60} min • Passing marks: {ex?.passing_marks || 0}/{ex?.total_marks || 0} •{' '}
                        {item.credits_max} credits
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {ex?.attempt_status && (
                        <Badge variant={ex.attempt_passed ? 'success' : 'warning'} className="capitalize">
                          {ex.attempt_status}: {ex.attempt_score ?? 0}/{ex.total_marks}
                        </Badge>
                      )}
                      {renderLockBadge(item, lock)}
                    </div>
                  </div>

                  {lock.state === 'open' && ex?.attempt_status !== 'submitted' && (
                    <div className="pt-2 flex justify-end">
                      <Button
                        variant="primary"
                        size="sm"
                        className="bg-[#1b6b3a] text-white"
                        onClick={() => handleOpenExam(item)}
                      >
                        {ex?.attempt_status === 'in_progress' ? 'Resume Exam' : 'Start Exam'}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 7: Attendance */}
      {activeTab === 'attendance' && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1b6b3a]" />
              <span>Attendance ({credit_summary.attendance_percent}%)</span>
            </h2>
            {batch.min_attendance_percent ? (
              <Badge variant="outline">Required min: {batch.min_attendance_percent}%</Badge>
            ) : null}
          </div>

          {liveClassItems.length === 0 ? (
            <p className="text-xs text-slate-500">No live sessions recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {liveClassItems.map(({ item }) => {
                const lsId = item.live_session?.id || item.ref_id;
                const rec = attendance.find((a) => a.live_session_id === lsId);
                const excuse = excuse_requests.find((er) => er.batch_item_id === item.id);
                return (
                  <div
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {item.title}
                      </span>
                      <span className="text-slate-500">
                        {formatBatchDateTime(item.opens_at, batch.timezone)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          rec?.status === 'present' || rec?.status === 'excused'
                            ? 'success'
                            : rec?.status === 'late'
                            ? 'warning'
                            : 'outline'
                        }
                        className="capitalize"
                      >
                        {rec?.status || 'pending'}
                      </Badge>
                      {excuse ? (
                        <Badge variant="outline" className="capitalize">
                          Excuse: {excuse.status}
                        </Badge>
                      ) : (
                        (!rec || rec.status === 'absent') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setExcuseItem(item)}
                          >
                            Request Excuse
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 8: Credits */}
      {activeTab === 'credits' && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#1b6b3a]" />
              <span>
                Credits Breakdown ({credit_summary.earned} / {passMark} pass mark)
              </span>
            </h2>
            <Badge variant={credit_summary.earned >= passMark ? 'success' : 'warning'}>
              {credit_summary.earned >= passMark ? 'Pass mark met' : 'In progress'}
            </Badge>
          </div>

          {credit_ledger.length === 0 ? (
            <p className="text-xs text-slate-500">
              Credits appear here as you attend live classes, submit assignments, and complete exams.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {credit_ledger.map((row) => {
                const matchedItem = homeData.items.find((i) => i.id === row.batch_item_id);
                return (
                  <div
                    key={row.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {matchedItem?.title || 'Batch Activity'}
                      </span>
                      <span className="text-slate-500 capitalize">
                        Reason: {row.reason.replace('_', ' ')} ({row.source})
                      </span>
                    </div>
                    <Badge variant={row.reason === 'excused' ? 'outline' : 'success'}>
                      {row.reason === 'excused'
                        ? 'Excused (excluded from max)'
                        : `${row.credits_awarded} / ${row.credits_max} cr`}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 9: Leaderboard */}
      {activeTab === 'leaderboard' && (
        <BatchLeaderboardPanel batchId={batch.id} batchName={batch.name} />
      )}

      {/* Tab 10: Certificate */}
      {activeTab === 'certificate' && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
          {certificate && certData ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Issued: {certificate.certificate_number}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="bg-[#1b6b3a] text-white"
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    onClick={() => downloadCertificate(certData)}
                  >
                    Download PDF
                  </Button>
                  <Link to={`/verify-certificate/${certificate.certificate_number}`}>
                    <Button variant="outline" size="sm">Verify Publicly</Button>
                  </Link>
                </div>
              </div>
              <CertificateRenderer data={certData} />
            </div>
          ) : (
            <div className="text-center py-8 space-y-3">
              <Award className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {!batch.finalized_at
                  ? 'Certificates unlock once this batch is finalized'
                  : eligibility?.eligible
                  ? 'You are eligible for your Batch Certificate'
                  : 'Complete batch requirements to unlock your certificate'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Earned {credit_summary.earned} of {passMark} required pass credits • Attendance{' '}
                {credit_summary.attendance_percent}%
                {batch.min_attendance_percent ? ` (min ${batch.min_attendance_percent}%)` : ''}.
              </p>
            </div>
          )}
        </Card>
      )}

      {/* Assignment Submit Modal */}
      <Modal
        isOpen={Boolean(activeAssignmentItem)}
        onClose={() => setActiveAssignmentItem(null)}
        title={`Submit: ${activeAssignmentItem?.title || 'Assignment'}`}
      >
        <form onSubmit={handleSubmitAssignment} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Submission Notes / Answer
            </label>
            <textarea
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              rows={4}
              placeholder="Write your solution summary or notes..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Work / Repository Link (optional)
            </label>
            <Input
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setActiveAssignmentItem(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="bg-[#1b6b3a] text-white"
              isLoading={isSubmittingAssignment}
            >
              Submit Assignment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Exam Runner Modal */}
      <Modal
        isOpen={Boolean(activeExamItem)}
        onClose={() => !isSubmittingExam && setActiveExamItem(null)}
        title={activeExamItem?.title || 'Batch Examination'}
      >
        {isLoadingExam ? (
          <div className="py-10 text-center text-xs text-slate-500">Loading questions...</div>
        ) : (
          <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            {examQuestions.length === 0 ? (
              <p className="text-xs text-slate-500">No questions configured for this exam.</p>
            ) : (
              examQuestions.map((q, idx) => {
                const opts: string[] = Array.isArray(q.options) ? q.options : [];
                const qType = q.question_type || 'multiple_choice';
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">
                      {idx + 1}. {q.question_text} ({q.marks || 1} marks)
                    </p>
                    {qType === 'short_answer' ? (
                      <Input
                        value={String(examAnswers[q.id] || '')}
                        onChange={(e) =>
                          setExamAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Type your answer"
                      />
                    ) : qType === 'checkboxes' ? (
                      <div className="space-y-1.5">
                        {opts.map((opt, optIdx) => {
                          const currentArr: number[] = Array.isArray(examAnswers[q.id])
                            ? examAnswers[q.id]
                            : [];
                          const checked = currentArr.includes(optIdx);
                          return (
                            <label key={optIdx} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...currentArr, optIdx]
                                    : currentArr.filter((i) => i !== optIdx);
                                  setExamAnswers((prev) => ({ ...prev, [q.id]: next }));
                                }}
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {opts.map((opt, optIdx) => (
                          <label key={optIdx} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`exam-q-${q.id}`}
                              checked={examAnswers[q.id] === optIdx}
                              onChange={() =>
                                setExamAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmittingExam}
                onClick={() => setActiveExamItem(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="bg-[#1b6b3a] text-white"
                isLoading={isSubmittingExam}
                onClick={handleSubmitExam}
              >
                Submit Exam
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Excuse Request Modal */}
      <Modal
        isOpen={Boolean(excuseItem)}
        onClose={() => setExcuseItem(null)}
        title={`Request Excuse: ${excuseItem?.title || ''}`}
      >
        <form onSubmit={handleSubmitExcuse} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Reason for absence
            </label>
            <textarea
              value={excuseReason}
              onChange={(e) => setExcuseReason(e.target.value)}
              rows={3}
              required
              placeholder="Explain why you missed this session..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setExcuseItem(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="bg-[#1b6b3a] text-white"
              isLoading={isSubmittingExcuse}
            >
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
