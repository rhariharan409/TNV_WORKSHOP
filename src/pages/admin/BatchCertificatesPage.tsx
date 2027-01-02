import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Download,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { formatUserFriendlyError } from '../../lib/authSession';
import {
  buildCertificateDataFromRecord,
  downloadCertificate,
  generateCertificateBase64,
  resolveCertificateTemplateForCourse,
} from '../../lib/certificateGenerator';
import {
  createBatchKey,
  runBulkCertificateBatch,
  type BulkBatchReport,
  type BulkCandidateInput,
} from '../../lib/bulkCertificateService';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { FinalizeBatchModal } from '../../components/admin/FinalizeBatchModal';
import type {
  AdminBatchCertificatesOverview,
  AdminBatchWithStats,
  AdminSettings,
  Certificate,
  CertificateTemplate,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';

export const AdminBatchCertificatesPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { can, isAnyAdmin, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canIssue = isAnyAdmin || can('certificates.issue') || can('batches.manage');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(searchParams.get('batchId') || '');
  const [overview, setOverview] = useState<AdminBatchCertificatesOverview | null>(null);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [includeCreditsScore, setIncludeCreditsScore] = useState(true);
  const [simulateFailure, setSimulateFailure] = useState(false);

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  const [bulkReport, setBulkReport] = useState<BulkBatchReport | null>(null);
  const [lastCandidates, setLastCandidates] = useState<BulkCandidateInput[]>([]);

  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Certificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [resendingCertId, setResendingCertId] = useState<string | null>(null);

  const loadData = useCallback(
    async (explicitBatchId?: string) => {
      setIsLoading(true);
      try {
        const [batchList, tplList, settingsRow] = await Promise.all([
          dataProvider.adminGetBatchesWithStats(),
          dataProvider.getCertificateTemplates().catch(() => []),
          dataProvider.getAdminSettings().catch(() => null),
        ]);
        setBatches(batchList);
        setTemplates(tplList || []);
        setAdminSettings(settingsRow);

        const targetId =
          explicitBatchId && batchList.some((b) => b.id === explicitBatchId)
            ? explicitBatchId
            : selectedBatchId && batchList.some((b) => b.id === selectedBatchId)
            ? selectedBatchId
            : batchList[0]?.id || '';

        setSelectedBatchId(targetId);

        if (targetId) {
          const ov = await dataProvider.adminGetBatchCertificatesOverview(targetId);
          setOverview(ov);
          const courseTplId = ov.course?.certificate_template_id || '';
          setSelectedTemplateId((prev) => prev || courseTplId);
        } else {
          setOverview(null);
        }
      } catch (err: any) {
        showToast(formatUserFriendlyError(err, 'Failed to load batch certificates.'), 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [selectedBatchId, showToast]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBatchSwitch = (nextId: string) => {
    setSelectedBatchId(nextId);
    setSelectedStudentIds([]);
    setBulkReport(null);
    setSelectedTemplateId('');
    setSearchParams(nextId ? { batchId: nextId } : {}, { replace: true });
  };

  const activeTemplate = useMemo(() => {
    if (selectedTemplateId) {
      return templates.find((tpl) => tpl.id === selectedTemplateId) || null;
    }
    return resolveCertificateTemplateForCourse(
      templates,
      overview?.course?.certificate_template_id ?? null
    );
  }, [selectedTemplateId, templates, overview?.course?.certificate_template_id]);

  const eligibleCandidates = useMemo(
    () => (overview?.candidates || []).filter((c) => c.eligible),
    [overview?.candidates]
  );

  const buildBatchDeps = () => ({
    issueCertificate: async (
      studentId: string,
      _courseId: string,
      _score?: number,
      isForceIssued = false
    ) => {
      if (!overview?.batch?.id) throw new Error('No batch selected');
      return await dataProvider.issueBatchCertificate(
        overview.batch.id,
        studentId,
        user?.id,
        Boolean(isForceIssued)
      );
    },
    buildCertificatePayload: (cert: Certificate, opts: any) =>
      buildCertificateDataFromRecord(cert, {
        ...opts,
        templates,
        adminSettings,
        explicitTemplate: opts.explicitTemplate ?? activeTemplate,
        includeCreditsScore,
      }),
    renderPdfBase64: async (data: any) => await generateCertificateBase64(data),
    sendEmail: async (params: any) =>
      await dataProvider.sendCertificateEmail(params),
  });

  const buildCandidateInputs = (studentIds: string[]): BulkCandidateInput[] => {
    if (!overview) return [];
    const idSet = new Set(studentIds);
    return overview.candidates
      .filter((c) => idSet.has(c.student_id))
      .map((c) => ({
        key: `${overview.batch.id}:${c.student_id}`,
        studentId: c.student_id,
        studentName: c.full_name || 'Student',
        email: c.email,
        student: {
          id: c.student_id,
          full_name: c.full_name,
          email: c.email,
          college_name: c.college_name || undefined,
          department: c.department || undefined,
        },
        courseId: overview.batch.course_id,
        courseTitle: overview.course?.title || 'Batch Course',
        course: {
          id: overview.batch.course_id,
          title: overview.course?.title || 'Batch Course',
          place: overview.course?.place ?? null,
          certificate_template_id:
            selectedTemplateId || overview.course?.certificate_template_id || null,
        },
        batchId: overview.batch.id,
        batch: overview.batch,
        creditsEarned: c.earned_credits,
        includeCreditsScore,
        score: c.score_percent ?? null,
        allModulesCompleted: c.eligible,
        isCompleted: c.eligible,
        hasCourseExam: false,
        isExamPassed: c.eligible,
        existingCertificate: c.existing_certificate || null,
      }));
  };

  const handleBulkRun = async (sendEmails: boolean, overrideIds?: string[]) => {
    const ids = overrideIds ?? selectedStudentIds;
    if (ids.length === 0 || !overview) return;
    const candidates = buildCandidateInputs(ids);
    if (candidates.length === 0) return;

    setIsBulkRunning(true);
    setBulkReport(null);
    setLastCandidates(candidates);
    try {
      const report = await runBulkCertificateBatch({
        candidates,
        template: activeTemplate,
        templates,
        adminSettings,
        sendEmails,
        action: sendEmails ? 'generate_and_email' : 'generate',
        batchKey: createBatchKey(sendEmails ? 'batch-cert-email' : 'batch-cert'),
        simulateFailure: sendEmails ? simulateFailure : false,
        deps: buildBatchDeps(),
      });
      setBulkReport(report);
      setSelectedStudentIds([]);
      await loadData(overview.batch.id);
      if (report.failed > 0) {
        showToast(
          `Completed with ${report.succeeded} succeeded and ${report.failed} failed.`,
          'warning',
          6000
        );
      } else {
        showToast(
          sendEmails
            ? `Issued and emailed ${report.succeeded} batch certificate(s).`
            : `Generated ${report.succeeded} batch certificate(s).`,
          'success',
          5000
        );
      }
    } catch (err: any) {
      showToast(formatUserFriendlyError(err, 'Bulk batch certificate processing failed.'), 'error', 6000);
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleRetryFailedOnly = async () => {
    if (!bulkReport || bulkReport.failed === 0 || !overview) return;
    const failedKeys = new Set(
      bulkReport.details.filter((d) => d.status === 'failed').map((d) => d.key)
    );
    const retryCandidates = lastCandidates
      .filter((c) => failedKeys.has(c.key))
      .map((c) => {
        const prior = bulkReport.details.find((d) => d.key === c.key);
        const freshCert =
          prior?.issuedCertificate ||
          overview.certificates.find(
            (cert) => cert.student_id === c.studentId && cert.status === 'issued'
          ) ||
          c.existingCertificate ||
          null;
        return { ...c, existingCertificate: freshCert };
      });

    setIsBulkRunning(true);
    try {
      const retryReport = await runBulkCertificateBatch({
        candidates: retryCandidates,
        template: activeTemplate,
        templates,
        adminSettings,
        sendEmails: bulkReport.action !== 'generate',
        action: bulkReport.action,
        batchKey: bulkReport.batchKey,
        simulateFailure: bulkReport.action !== 'generate' ? simulateFailure : false,
        priorResults: bulkReport.details,
        deps: buildBatchDeps(),
      });
      setBulkReport(retryReport);
      await loadData(overview.batch.id);
    } catch (err: any) {
      showToast(formatUserFriendlyError(err, 'Retry failed.'), 'error');
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleServerAutoIssueAndEmail = async (cert: Certificate) => {
    if (!overview?.batch?.id) return;
    setResendingCertId(cert.id);
    try {
      const res = await dataProvider.autoIssueAndEmailCertificate({
        courseId: overview.batch.course_id,
        batchId: overview.batch.id,
        studentId: cert.student_id,
        manualResend: true,
        includeCreditsScore,
      });
      if (!res.success) {
        throw new Error(res.error || 'Failed to email certificate');
      }
      showToast(res.message || 'Batch certificate emailed successfully.', 'success');
    } catch (err: any) {
      showToast(formatUserFriendlyError(err, 'Failed to email batch certificate.'), 'error', 6000);
    } finally {
      setResendingCertId(null);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await dataProvider.revokeCertificate(
        revokeTarget.id,
        revokeReason.trim() || 'Revoked by administrator'
      );
      showToast('Batch certificate revoked.', 'info');
      setRevokeTarget(null);
      setRevokeReason('');
      await loadData(overview?.batch?.id);
    } catch (err: any) {
      showToast(err?.message || 'Failed to revoke certificate.', 'error');
    }
  };

  const buildPayloadForCert = (cert: Certificate) => {
    const enriched: Certificate = {
      ...cert,
      batch: overview?.batch || cert.batch,
      course: {
        ...(overview?.course as any),
        ...(cert.course as any),
        certificate_template_id:
          selectedTemplateId || overview?.course?.certificate_template_id || null,
      },
    };
    return buildCertificateDataFromRecord(enriched, {
      templates,
      explicitTemplate: activeTemplate,
      adminSettings,
      includeCreditsScore,
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchCertificates')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Issue and email certificates to finalized cohort passers using the shared certificate templates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {overview && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFinalizeOpen(true)}
              leftIcon={<CheckCircle2 className="w-4 h-4 text-[#1b6b3a]" />}
            >
              {overview.batch.finalized_at ? 'Finalized (Reopen)' : 'Finalize Batch'}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(selectedBatchId)}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Controls */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <Select
          label="Batch"
          value={selectedBatchId}
          onChange={(e) => handleBatchSwitch(e.target.value)}
        >
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} — {b.course?.title || ''} ({b.finalized_at ? 'Finalized' : b.status})
            </option>
          ))}
        </Select>

        <Select
          label="Certificate Template"
          value={selectedTemplateId}
          onChange={(e) => setSelectedTemplateId(e.target.value)}
        >
          <option value="">Course Default Template</option>
          {templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.template_name} ({tpl.file_path ? '3:2 Upload' : tpl.layout})
            </option>
          ))}
        </Select>

        <div className="flex flex-col gap-2 text-xs pb-1">
          <label className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCreditsScore}
              onChange={(e) => setIncludeCreditsScore(e.target.checked)}
            />
            <span>Show credits score on certificate</span>
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
            />
            <span>Simulate email send failure (test mode)</span>
          </label>
        </div>
      </Card>

      {isLoading ? (
        <div className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : !overview ? (
        <Card className="p-10 text-center text-xs text-slate-500">
          No batches available yet.
        </Card>
      ) : (
        <>
          {/* Finalization Gate Notice */}
          {!overview.batch.finalized_at ? (
            <Card className="p-4 border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Batch is not finalized yet</p>
                  <p>
                    Students become eligible for batch certificates only after you finalize the batch (after its end date) AND they meet the pass rules.
                  </p>
                </div>
              </div>
              <Button variant="primary" size="sm" onClick={() => setFinalizeOpen(true)}>
                Open Finalize Preview
              </Button>
            </Card>
          ) : (
            <Card className="p-4 border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Batch finalized. {eligibleCandidates.length} student(s) eligible for batch certificate.
                </span>
              </div>
              {canIssue && eligibleCandidates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedStudentIds(eligibleCandidates.map((c) => c.student_id))
                    }
                  >
                    Select All Passers ({eligibleCandidates.length})
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="bg-[#1b6b3a] text-white"
                    isLoading={isBulkRunning}
                    onClick={() =>
                      void handleBulkRun(
                        true,
                        eligibleCandidates.map((c) => c.student_id)
                      )
                    }
                    leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                  >
                    Issue & Email All Passers
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Bulk Dispatch Summary */}
          {bulkReport && (
            <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 font-bold">
                  <span>Batch Dispatch Summary:</span>
                  <Badge variant="success">{bulkReport.succeeded} succeeded</Badge>
                  {bulkReport.failed > 0 && (
                    <Badge variant="destructive">{bulkReport.failed} failed</Badge>
                  )}
                  <span className="text-slate-500 font-normal">
                    Template: {bulkReport.templateName}
                  </span>
                </div>
                {bulkReport.failed > 0 && (
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={isBulkRunning}
                    onClick={handleRetryFailedOnly}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Retry Failed Only ({bulkReport.failed})
                  </Button>
                )}
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                {bulkReport.details.map((d) => (
                  <div key={d.key} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{d.studentName}</strong> ({d.email || 'no email'}) — {d.certificateNumber || '—'}
                    </span>
                    <span className={d.status === 'success' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                      {d.reason}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Candidates Table */}
          <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Batch Roster & Eligibility ({overview.candidates.length})
              </h2>
              {canIssue && selectedStudentIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={isBulkRunning}
                    onClick={() => void handleBulkRun(false)}
                    leftIcon={<Award className="w-3.5 h-3.5" />}
                  >
                    Generate Selected ({selectedStudentIds.length})
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={isBulkRunning}
                    onClick={() => void handleBulkRun(true)}
                    leftIcon={<Mail className="w-3.5 h-3.5" />}
                  >
                    Generate & Email Selected ({selectedStudentIds.length})
                  </Button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="px-4 py-3 w-8" />
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-4 py-3">Attendance</th>
                    <th className="px-4 py-3">Eligibility</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.candidates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No active students in this batch.
                      </td>
                    </tr>
                  ) : (
                    overview.candidates.map((c) => {
                      const hasCert = Boolean(c.existing_certificate);
                      const checked = selectedStudentIds.includes(c.student_id);
                      return (
                        <tr key={c.student_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-3">
                            {c.eligible && (
                              <input
                                type="checkbox"
                                aria-label={`Select ${c.full_name || 'student'} for batch certificate`}
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedStudentIds((prev) =>
                                    e.target.checked
                                      ? [...prev, c.student_id]
                                      : prev.filter((id) => id !== c.student_id)
                                  )
                                }
                              />
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900 dark:text-white">{c.full_name}</p>
                            <p className="text-slate-500">{c.email}</p>
                          </td>
                          <td className="px-4 py-3 font-bold">
                            {c.earned_credits} / {c.effective_max} (pass {overview.batch.pass_credits})
                          </td>
                          <td className="px-4 py-3">{c.attendance_percent}%</td>
                          <td className="px-4 py-3">
                            {hasCert ? (
                              <Badge variant="success">Issued ({c.existing_certificate?.certificate_number})</Badge>
                            ) : c.eligible ? (
                              <Badge variant="brand">Eligible</Badge>
                            ) : !overview.batch.finalized_at ? (
                              <Badge variant="warning">Awaiting Finalization</Badge>
                            ) : (
                              <Badge variant="destructive">
                                {c.mandatory_unmet_count > 0
                                  ? `Unmet mandatory (${c.mandatory_unmet_count})`
                                  : 'Did not pass'}
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canIssue && c.eligible && !hasCert && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => void handleBulkRun(true, [c.student_id])}
                              >
                                Issue & Email
                              </Button>
                            )}
                            {isSuperAdmin && !c.eligible && !hasCert && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    await dataProvider.issueBatchCertificate(
                                      overview.batch.id,
                                      c.student_id,
                                      user?.id,
                                      true,
                                      'Admin manual override'
                                    );
                                    showToast('Force-issued batch certificate.', 'success');
                                    await loadData(overview.batch.id);
                                  } catch (err: any) {
                                    showToast(err?.message || 'Force issue failed.', 'error');
                                  }
                                }}
                                leftIcon={<ShieldAlert className="w-3.5 h-3.5 text-amber-500" />}
                              >
                                Force Issue
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Issued Batch Certificates */}
          <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Issued Batch Certificates ({overview.certificates.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="px-4 py-3">Certificate ID</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Score / Credits</th>
                    <th className="px-4 py-3">Issue Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.certificates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No certificates issued for this batch yet.
                      </td>
                    </tr>
                  ) : (
                    overview.certificates.map((cert) => (
                      <tr key={cert.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block">
                            {cert.certificate_number}
                          </span>
                          <Link
                            to={`/verify-certificate/${cert.certificate_number}`}
                            className="text-[10px] text-[#1b6b3a] hover:underline"
                          >
                            Verify Link
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {cert.student?.full_name || 'Student'}
                          </p>
                          <p className="text-slate-500">{cert.student?.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {cert.overall_score !== undefined && cert.overall_score !== null
                            ? `${cert.overall_score}%`
                            : '—'}
                          {cert.credits_earned !== undefined && cert.credits_earned !== null
                            ? ` (${cert.credits_earned} cr)`
                            : ''}
                        </td>
                        <td className="px-4 py-3">{cert.issue_date}</td>
                        <td className="px-4 py-3">
                          <Badge variant={cert.status === 'issued' ? 'success' : 'destructive'} className="capitalize">
                            {cert.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewCert(cert)}
                            >
                              Preview
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void downloadCertificate(buildPayloadForCert(cert))}
                              leftIcon={<Download className="w-3.5 h-3.5" />}
                            >
                              PDF
                            </Button>
                            {canIssue && cert.status === 'issued' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  isLoading={resendingCertId === cert.id}
                                  onClick={() => void handleServerAutoIssueAndEmail(cert)}
                                  leftIcon={<Mail className="w-3.5 h-3.5" />}
                                >
                                  Email
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRevokeTarget(cert);
                                    setRevokeReason('');
                                  }}
                                  leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-500" />}
                                >
                                  Revoke
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <FinalizeBatchModal
        batch={overview?.batch || null}
        isOpen={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        onCompleted={() => loadData(selectedBatchId)}
      />

      <Modal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={`Certificate Preview: ${previewCert?.certificate_number || ''}`}
        maxWidth="4xl"
      >
        {previewCert && <CertificateRenderer data={buildPayloadForCert(previewCert)} compact />}
      </Modal>

      <Modal
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title={`Revoke Certificate ${revokeTarget?.certificate_number || ''}`}
      >
        <div className="space-y-4 text-xs">
          <textarea
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            rows={3}
            placeholder="Reason for revoking this batch certificate..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleRevoke}>
              Confirm Revoke
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
