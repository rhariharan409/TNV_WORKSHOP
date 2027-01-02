import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { getLocalizedEligibilityLabel, getLocalizedStatusLabel } from '../../lib/localization';
import { formatUserFriendlyError } from '../../lib/authSession';
import { dataProvider } from '../../lib/dataProvider';
import { AdminSettings, Certificate, CertificateTemplate, Course, CourseEnrollment, Workshop } from '../../types/database';
import {
  buildCertificateDataFromRecord,
  downloadCertificate,
  generateCertificateBase64,
  getCertificatePreviewUrl,
  resolveCertificateTemplateForCourse,
} from '../../lib/certificateGenerator';
import {
  createBatchKey,
  runBulkCertificateBatch,
  type BulkBatchReport,
  type BulkCandidateInput,
} from '../../lib/bulkCertificateService';
import {
  evaluateCertificateEligibility,
  findActiveCourseExam,
  getPassedExamAttempt,
  type CertificateEligibilityStatusLabel,
} from '../../lib/moduleProgress';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { formatDate } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Award, Download, ShieldCheck, XCircle, CheckCircle2, BookOpen, Sliders, AlertTriangle, Sparkles, Eye, Clock, GraduationCap, Mail, RefreshCw, ScrollText } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminCertificates: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isAnyAdmin, isRestrictedAdmin } = usePermissions();
  const { showToast } = useToast();
  const isAdminUser = isAnyAdmin;
  const adminId = isRestrictedAdmin ? user?.id : undefined;

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [resendingCertId, setResendingCertId] = useState<string | null>(null);
  const [testEmailModalCert, setTestEmailModalCert] = useState<Certificate | null>(null);
  const [testEmailRecipient, setTestEmailRecipient] = useState<string>('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [certificateTemplates, setCertificateTemplates] = useState<CertificateTemplate[]>([]);
  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [courseEnrollments, setCourseEnrollments] = useState<CourseEnrollment[]>([]);
  const [examinations, setExaminations] = useState<any[]>([]);
  const [examAttempts, setExamAttempts] = useState<any[]>([]);
  const [selectedCertIds, setSelectedCertIds] = useState<string[]>([]);
  const [selectedEligibleKeys, setSelectedEligibleKeys] = useState<string[]>([]);
  const [selectedBatchTemplateId, setSelectedBatchTemplateId] = useState<string>('');
  const [simulateBatchFailure, setSimulateBatchFailure] = useState(false);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [bulkReport, setBulkReport] = useState<BulkBatchReport | null>(null);
  const [lastBatchCandidates, setLastBatchCandidates] = useState<BulkCandidateInput[]>([]);
  const [revokeModalCert, setRevokeModalCert] = useState<Certificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [forceIssueModalData, setForceIssueModalData] = useState<{
    studentId: string;
    studentName: string;
    courseId: string;
    courseTitle: string;
    realScore: number;
    threshold: number;
  } | null>(null);
  const [reviewModalData, setReviewModalData] = useState<{
    enr: CourseEnrollment;
    courseExam: any | null;
    passedAttempt: any | null;
    latestAttempt: any | null;
    progress: number;
    isEligible: boolean;
    statusLabel: CertificateEligibilityStatusLabel;
  } | null>(null);
  const [courseMinThreshold, setCourseMinThreshold] = useState<number>(50);
  const [thresholdSavedNotice, setThresholdSavedNotice] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cList, courseList, wList, allCourseEnrs, allExams, allAttempts, tplList, appSettings, logsList] = await Promise.all([
        dataProvider.getCertificates(adminId),
        dataProvider.getCourses({ adminId, deliveryMode: 'self_paced' }),
        dataProvider.getWorkshops(adminId),
        dataProvider.getCourseEnrollments(undefined, undefined, adminId, 'self_paced'),
        dataProvider.getExaminations(undefined, adminId).catch(() => []),
        dataProvider.getExamAttempts(undefined, adminId).catch(() => []),
        dataProvider.getCertificateTemplates().catch(() => []),
        dataProvider.getAdminSettings().catch(() => null),
        dataProvider.getCertificateEmailLogs(selectedCourseId !== 'all' && selectedCourseId !== 'workshops' ? selectedCourseId : undefined).catch(() => []),
      ]);
      setCertificates(cList);
      setCourses(courseList);
      setWorkshops(wList);
      setCourseEnrollments(allCourseEnrs);
      setExaminations(allExams || []);
      setExamAttempts(allAttempts || []);
      setCertificateTemplates(tplList || []);
      setAdminSettings(appSettings);
      setEmailLogs(logsList || []);
    } catch (err) {
      console.error('Failed to load certificates data:', err);
      showToast(formatUserFriendlyError(err, 'Failed to load certificates data.'), 'error', 5000);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, isRestrictedAdmin]);

  useEffect(() => {
    if (selectedCourseId && selectedCourseId !== 'all' && selectedCourseId !== 'workshops') {
      const saved = dataProvider.getCourseMinThreshold(selectedCourseId);
      setCourseMinThreshold(saved);
      const selectedCourseObj = courses.find((c) => c.id === selectedCourseId);
      if (selectedCourseObj?.certificate_template_id) {
        setSelectedBatchTemplateId(selectedCourseObj.certificate_template_id);
        return;
      }
    } else {
      setCourseMinThreshold(50);
    }
    if (!selectedBatchTemplateId && certificateTemplates.length > 0) {
      const def = certificateTemplates.find((t) => !t.file_path && t.is_active) || certificateTemplates.find((t) => !t.file_path) || null;
      if (def) setSelectedBatchTemplateId(def.id);
    }
  }, [selectedCourseId, courses, certificateTemplates, selectedBatchTemplateId]);

  const handleSaveCourseThreshold = () => {
    if (selectedCourseId && selectedCourseId !== 'all' && selectedCourseId !== 'workshops') {
      dataProvider.setCourseMinThreshold(selectedCourseId, courseMinThreshold);
      setThresholdSavedNotice(true);
      setTimeout(() => setThresholdSavedNotice(false), 3000);
    }
  };

  const handleIssueCourseCert = async (studentId: string, courseId: string, score?: number, isForceIssued: boolean = false) => {
    setIsProcessing(true);
    try {
      const realScore = score !== undefined ? score : await dataProvider.getStudentCourseRealScore(studentId, courseId);
      const res = await dataProvider.issueCourseCertificate(studentId, courseId, user?.id, realScore, isForceIssued);
      if (res && res.success === false) {
        throw new Error(res.error || 'Certificate issuance rejected');
      }
      await loadData();
      showToast(
        isForceIssued
          ? t('admin.certs.toastIssuedOverride', { score: realScore })
          : t('admin.certs.toastIssuedNormal', { score: realScore }),
        'success',
        4500
      );
    } catch (err: any) {
      showToast(
        t('admin.certs.toastIssueFailed', { error: formatUserFriendlyError(err, t('common.error')) }),
        'error',
        6000
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const [previewModalCert, setPreviewModalCert] = useState<Certificate | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'design' | 'pdf'>('design');

  const buildCertificatePayload = (cert: Certificate) => {
    const matchedCourse = cert.course || courses.find((c) => c.id === cert.course_id);
    const enrichedCert = matchedCourse ? { ...cert, course: { ...matchedCourse, ...cert.course, certificate_template_id: cert.course?.certificate_template_id ?? matchedCourse.certificate_template_id } } : cert;
    return buildCertificateDataFromRecord(enrichedCert, {
      templates: certificateTemplates,
      adminSettings,
    });
  };

  const handleDownloadPDF = async (cert: Certificate) => {
    try {
      await downloadCertificate(buildCertificatePayload(cert));
    } catch (err: any) {
      showToast(formatUserFriendlyError(err, t('admin.certs.toastDownloadFailed')), 'error', 6000);
    }
  };

  const handlePreviewPDF = async (cert: Certificate) => {
    setPreviewTab('design');
    setPreviewModalCert(cert);
    setPreviewUrl('');
    setPreviewError(null);
    try {
      const url = await getCertificatePreviewUrl(buildCertificatePayload(cert));
      setPreviewUrl(url);
    } catch (err: any) {
      const msg = formatUserFriendlyError(err, t('admin.certs.errPreviewFailed'));
      console.warn('Could not build PDF preview blob:', err);
      setPreviewError(msg);
    }
  };

  const handleRevoke = async () => {
    if (!revokeModalCert) return;
    try {
      await dataProvider.revokeCertificate(revokeModalCert.id, revokeReason.trim() || t('admin.certs.revokeDefaultReason'));
      setRevokeModalCert(null);
      setRevokeReason('');
      await loadData();
    } catch (err: any) {
      alert(t('admin.certs.alertRevokeFailed', { error: err.message }));
    }
  };

  const handleServerResendCertificate = async (cert: Certificate, customEmail?: string) => {
    if (!cert.course_id) {
      showToast(t('admin.certs.toastServerEmailCourseOnly'), 'error', 5000);
      return;
    }
    setResendingCertId(cert.id);
    try {
      const res = await dataProvider.autoIssueAndEmailCertificate({
        courseId: cert.course_id,
        studentId: cert.student_id,
        manualResend: true,
        overrideToEmail: customEmail?.trim() || undefined,
      });
      await loadData();
      if (!res.success) {
        showToast(res.error || t('admin.certs.toastServerEmailFailed'), 'error', 7000);
      } else {
        setTestEmailModalCert(null);
        showToast(
          res.message || `Certificate email sent to ${customEmail?.trim() || cert.student?.email || 'student'}.`,
          'success',
          5000
        );
      }
    } catch (err: any) {
      showToast(formatUserFriendlyError(err, 'Failed to send certificate email.'), 'error', 6000);
    } finally {
      setResendingCertId(null);
    }
  };

  const getActiveBatchTemplate = (): CertificateTemplate | null => {
    return (
      resolveCertificateTemplateForCourse(certificateTemplates, selectedBatchTemplateId) ||
      certificateTemplates[0] ||
      null
    );
  };

  const makeBatchDeps = () => ({
    issueCertificate: async (
      studentId: string,
      courseId: string,
      score?: number,
      isForceIssued: boolean = false
    ) => {
      const realScore =
        score !== undefined
          ? score
          : await dataProvider.getStudentCourseRealScore(studentId, courseId);
      const res = await dataProvider.issueCourseCertificate(
        studentId,
        courseId,
        user?.id,
        realScore,
        isForceIssued
      );
      if (res && res.success === false) {
        throw new Error(res.error || 'Certificate issuance rejected');
      }
      return res as Certificate;
    },
    buildCertificatePayload: buildCertificateDataFromRecord,
    renderPdfBase64: generateCertificateBase64,
    sendEmail: (params: Parameters<typeof dataProvider.sendCertificateEmail>[0]) =>
      dataProvider.sendCertificateEmail(params),
  });

  const handleBulkEmail = async () => {
    const targets = filteredCerts.filter((c) => selectedCertIds.includes(c.id) && c.status === 'issued');
    if (targets.length === 0) return;

    const batchTemplate = getActiveBatchTemplate();
    const candidates: BulkCandidateInput[] = targets.map((cert) => {
      const matchedCourse = cert.course || courses.find((c) => c.id === cert.course_id);
      const mergedCourse = matchedCourse
        ? {
            ...matchedCourse,
            ...cert.course,
            certificate_template_id:
              cert.course?.certificate_template_id ?? matchedCourse.certificate_template_id,
          }
        : cert.course;
      return {
        key: `cert:${cert.id}`,
        studentId: cert.student_id,
        studentName: cert.student?.full_name || 'Enrolled Student',
        email: cert.student?.email,
        student: cert.student,
        courseId: cert.course_id || '',
        courseTitle:
          mergedCourse?.title || cert.workshop?.title || 'Technical Workshop Program',
        course: mergedCourse,
        score: cert.overall_score ?? undefined,
        isForceIssued: Boolean(cert.is_force_issued),
        existingCertificate: cert,
      };
    });

    setIsBulkProcessing(true);
    setBulkReport(null);
    setLastBatchCandidates(candidates);
    try {
      const report = await runBulkCertificateBatch({
        candidates,
        template: batchTemplate,
        templates: certificateTemplates,
        adminSettings,
        sendEmails: true,
        action: 'email',
        batchKey: createBatchKey('email'),
        simulateFailure: simulateBatchFailure,
        deps: makeBatchDeps(),
      });
      setBulkReport(report);
      setSelectedCertIds([]);
      if (report.failed > 0) {
        showToast(
          t('admin.certs.toastBulkPartial', { sent: report.succeeded, failed: report.failed }),
          'warning',
          6000
        );
      } else {
        showToast(t('admin.certs.toastBulkSuccess', { count: report.succeeded }), 'success', 4500);
      }
    } catch (err) {
      console.error('Bulk email failed:', err);
      showToast(formatUserFriendlyError(err, t('admin.certs.toastBulkFailed')), 'error', 6000);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const evaluateEnrollmentStatus = (enr: CourseEnrollment) => {
    const courseExam = findActiveCourseExam(examinations, enr.course_id);
    const studentAttempts = examAttempts.filter(
      (a) =>
        a.student_id === enr.student_id &&
        (a.exam_id === courseExam?.id || a.examination_id === courseExam?.id)
    );
    const passedAttempt = getPassedExamAttempt(studentAttempts, courseExam);
    const latestAttempt = studentAttempts[0] || null;
    const progress = Number(enr.progress_percentage) || 0;
    const eligibility = evaluateCertificateEligibility({
      courseId: enr.course_id,
      progressPercentage: progress,
      isCompleted: Boolean(enr.is_completed),
      completedSessions: enr.completed_sessions,
      totalSessions: enr.total_sessions,
      hasCourseExam: Boolean(courseExam),
      isExamPassed: Boolean(passedAttempt),
    });

    return {
      courseExam,
      isExamCourse: Boolean(courseExam),
      passedAttempt,
      latestAttempt,
      progress,
      eligibility,
      isEligible: eligibility.eligible,
      statusLabel: eligibility.statusLabel,
      score: passedAttempt ? passedAttempt.percentage : progress,
    };
  };

  const buildEligibleCandidateInputs = (keysToRun: string[]): BulkCandidateInput[] => {
    const keySet = new Set(keysToRun);
    return activeCourseEnrs
      .filter((enr) => keySet.has(`${enr.student_id}:${enr.course_id}`))
      .map((enr) => {
        const evalData = evaluateEnrollmentStatus(enr);
        const existingCert =
          certificates.find(
            (c) =>
              c.student_id === enr.student_id &&
              c.course_id === enr.course_id &&
              c.status === 'issued'
          ) || null;

        const matchedCourse = enr.course || courses.find((c) => c.id === enr.course_id);
        const mergedCourse = matchedCourse
          ? {
              ...matchedCourse,
              ...enr.course,
              certificate_template_id:
                enr.course?.certificate_template_id ?? matchedCourse.certificate_template_id,
            }
          : enr.course;

        return {
          key: `${enr.student_id}:${enr.course_id}`,
          studentId: enr.student_id,
          studentName: enr.student?.full_name || 'Enrolled Student',
          email: enr.student?.email,
          student: enr.student,
          courseId: enr.course_id,
          courseTitle: mergedCourse?.title || 'Technical Course',
          course: mergedCourse,
          score: evalData.score,
          allModulesCompleted: evalData.eligibility.modulesCompleted,
          progressPercentage: evalData.progress,
          completedSessions: enr.completed_sessions,
          totalSessions: enr.total_sessions,
          isCompleted: Boolean(enr.is_completed),
          hasCourseExam: evalData.isExamCourse,
          isExamPassed: evalData.eligibility.examPassed,
          isForceIssued: false,
          existingCertificate: existingCert,
        };
      });
  };

  const handleBulkSelectedAction = async (sendEmails: boolean) => {
    if (selectedEligibleKeys.length === 0) return;
    const batchTemplate = getActiveBatchTemplate();
    const candidates = buildEligibleCandidateInputs(selectedEligibleKeys);
    if (candidates.length === 0) return;

    setIsBulkProcessing(true);
    setBulkReport(null);
    setLastBatchCandidates(candidates);
    try {
      const report = await runBulkCertificateBatch({
        candidates,
        template: batchTemplate,
        templates: certificateTemplates,
        adminSettings,
        sendEmails,
        action: sendEmails ? 'generate_and_email' : 'generate',
        batchKey: createBatchKey(sendEmails ? 'issue-email' : 'issue'),
        simulateFailure: sendEmails ? simulateBatchFailure : false,
        deps: makeBatchDeps(),
      });
      setBulkReport(report);
      await loadData();
      setSelectedEligibleKeys([]);
      if (report.failed > 0) {
        showToast(
          `Batch finished with ${report.succeeded} succeeded and ${report.failed} failed. Check Dispatch Summary for details.`,
          'warning',
          6000
        );
      } else {
        showToast(
          sendEmails
            ? `Generated and emailed ${report.succeeded} certificate(s) successfully.`
            : `Generated ${report.succeeded} certificate(s) successfully.`,
          'success',
          4500
        );
      }
    } catch (err) {
      console.error('Bulk certificate batch failed:', err);
      showToast(formatUserFriendlyError(err, 'Bulk certificate generation failed unexpectedly.'), 'error', 6000);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleRetryFailedOnly = async () => {
    if (!bulkReport || bulkReport.failed === 0) return;
    const failedKeys = new Set(
      bulkReport.details.filter((d) => d.status === 'failed').map((d) => d.key)
    );
    if (failedKeys.size === 0) return;

    const retryCandidates = lastBatchCandidates.filter((c) => failedKeys.has(c.key)).map((c) => {
      const prior = bulkReport.details.find((d) => d.key === c.key);
      const freshCert =
        prior?.issuedCertificate ||
        c.existingCertificate ||
        certificates.find(
          (cert) =>
            cert.student_id === c.studentId &&
            cert.course_id === c.courseId &&
            cert.status === 'issued'
        ) ||
        null;
      return {
        ...c,
        existingCertificate: freshCert,
      };
    });

    const batchTemplate =
      (bulkReport.templateId
        ? resolveCertificateTemplateForCourse(certificateTemplates, bulkReport.templateId)
        : null) || getActiveBatchTemplate();

    setIsBulkProcessing(true);
    try {
      const retryReport = await runBulkCertificateBatch({
        candidates: retryCandidates,
        template: batchTemplate,
        templates: certificateTemplates,
        adminSettings,
        sendEmails: bulkReport.action !== 'generate',
        action: bulkReport.action,
        batchKey: bulkReport.batchKey,
        simulateFailure: bulkReport.action !== 'generate' ? simulateBatchFailure : false,
        priorResults: bulkReport.details,
        deps: makeBatchDeps(),
      });
      setBulkReport(retryReport);
      await loadData();
      if (retryReport.failed > 0) {
        showToast(
          t('admin.certs.toastRetryPartial', {
            succeeded: retryReport.succeeded,
            failed: retryReport.failed,
          }),
          'warning',
          6000
        );
      } else {
        showToast(t('admin.certs.toastRetryAllSuccess'), 'success', 4500);
      }
    } catch (err) {
      console.error('Retry failed batch error:', err);
      showToast(formatUserFriendlyError(err, t('admin.certs.toastRetryError')), 'error', 6000);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const filteredCerts = certificates.filter((c) => {
    if (c.batch_id) return false;
    if (selectedCourseId === 'all') return true;
    if (selectedCourseId === 'workshops') return Boolean(c.workshop_id);
    return c.course_id === selectedCourseId;
  });

  // Filter candidate students enrolled in courses for issuance review
  const activeCourseEnrs = courseEnrollments.filter((enr) => {
    if (selectedCourseId !== 'all' && selectedCourseId !== 'workshops') {
      return enr.course_id === selectedCourseId;
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('admin.certs.title')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.certs.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">{t('admin.certs.filterAll')}</option>
            <option value="workshops">{t('admin.certs.filterWorkshops')}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {t('admin.certs.filterCourse', { title: c.title })}
              </option>
            ))}
          </select>

          <Badge variant="brand" className="text-xs px-3 py-1 font-bold">
            {t('admin.certs.issuedBadge', { count: certificates.filter((c) => c.status === 'issued').length })}
          </Badge>
        </div>
      </div>

      {/* Force Issue Rules & Thresholds Configuration */}
      {selectedCourseId !== 'all' && selectedCourseId !== 'workshops' && (
        <Card className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                  {t('admin.certs.thresholdTitle')}
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                  {t('admin.certs.thresholdDesc')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 px-3 py-1.5 rounded-xl shadow-xs">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{t('admin.certs.minPctLabel')}</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={courseMinThreshold}
                  onChange={(e) => setCourseMinThreshold(Math.max(1, Math.min(100, Number(e.target.value) || 50)))}
                  className="w-14 text-center text-xs font-black text-amber-950 dark:text-amber-200 bg-transparent focus:outline-none"
                />
                <span className="text-xs font-black text-slate-400">%</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveCourseThreshold}
                className="bg-white dark:bg-slate-900 border-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-950 dark:text-amber-200 font-bold"
              >
                {t('admin.certs.saveRuleBtn')}
              </Button>
              {thresholdSavedNotice && (
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {t('admin.certs.savedLabel')}
                </span>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Bulk Operation Feedback Banner */}
      {bulkReport && (
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <span>
                  {bulkReport.action === 'generate_and_email'
                    ? t('admin.certs.bulkGenEmailTitle')
                    : bulkReport.action === 'email'
                    ? t('admin.certs.bulkEmailTitle')
                    : t('admin.certs.bulkGenTitle')}
                  :
                </span>
                <Badge variant="success">{t('admin.certs.succeededBadge', { count: bulkReport.succeeded })}</Badge>
                {bulkReport.failed > 0 && <Badge variant="destructive">{t('admin.certs.failedBadge', { count: bulkReport.failed })}</Badge>}
              </div>
              <p className="text-[11px] text-slate-500">
                {t('admin.certs.templateUsedBatch')} <strong>{bulkReport.templateName}</strong> • {t('admin.certs.batchIdLabel')}{' '}
                <code className="font-mono">{bulkReport.batchKey}</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {bulkReport.failed > 0 && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void handleRetryFailedOnly()}
                  isLoading={isBulkProcessing}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
                >
                  {t('admin.certs.retryFailedBtn', { count: bulkReport.failed })}
                </Button>
              )}
              <button
                onClick={() => setBulkReport(null)}
                className="text-xs text-slate-400 hover:text-slate-600 font-semibold px-2 py-1"
              >
                {t('common.dismiss')}
              </button>
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
            {bulkReport.details.map((d) => (
              <div key={d.key} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    {d.studentName}{' '}
                    <span className="font-mono font-normal text-slate-500">
                      {d.email ? `(${d.email})` : t('admin.certs.noEmailTag')}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                    <span>{d.courseTitle}</span>
                    {d.certificateNumber && (
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {t('admin.certs.certPrefix')} {d.certificateNumber}
                      </span>
                    )}
                    <span>
                      {t('admin.certs.certPrefix')} <strong>{getLocalizedStatusLabel(d.certStatus, t)}</strong> • {t('admin.certs.emailPrefix')} <strong>{getLocalizedStatusLabel(d.emailStatus, t)}</strong>
                    </span>
                  </div>
                </div>
                <span
                  className={`font-semibold shrink-0 ${
                    d.status === 'success' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {d.status === 'success' ? t('admin.certs.statusSuccess') : t('admin.certs.statusFailed')}: {d.reason}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Issued Certificates Table */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {t('admin.certs.activeIssuedHeading')}
          </h3>
          <div className="flex items-center gap-2">
            {selectedCertIds.length > 0 && (
              <Button
                size="sm"
                onClick={handleBulkEmail}
                isLoading={isBulkProcessing}
                leftIcon={<Mail className="w-3.5 h-3.5" />}
              >
                {t('admin.certs.bulkEmailSelectedBtn', { count: selectedCertIds.length })}
              </Button>
            )}
            <span className="text-xs text-slate-400">{t('admin.certs.totalCount', { count: filteredCerts.length })}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3.5 px-4 w-8">
                  <input
                    type="checkbox"
                    aria-label={t('admin.certs.selectAllIssuedAria')}
                    checked={
                      filteredCerts.filter((c) => c.status === 'issued').length > 0 &&
                      filteredCerts
                        .filter((c) => c.status === 'issued')
                        .every((c) => selectedCertIds.includes(c.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedCertIds(filteredCerts.filter((c) => c.status === 'issued').map((c) => c.id));
                      } else {
                        setSelectedCertIds([]);
                      }
                    }}
                  />
                </th>
                <th className="py-3.5 px-4">{t('admin.certs.colCertId')}</th>
                <th className="py-3.5 px-4">{t('admin.certs.colStudent')}</th>
                <th className="py-3.5 px-4">{t('admin.certs.colProgram')}</th>
                <th className="py-3.5 px-4">{t('admin.certs.colScore')}</th>
                <th className="py-3.5 px-4">{t('admin.certs.colIssueDate')}</th>
                <th className="py-3.5 px-4">{t('admin.certs.colStatusType')}</th>
                <th className="py-3.5 px-4 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
              {filteredCerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    {t('admin.certs.emptyIssued')}
                  </td>
                </tr>
              ) : (
                filteredCerts.map((cert) => {
                  const programTitle = cert.course?.title || cert.workshop?.title || 'Certification';
                  const hasScore = cert.overall_score !== undefined && cert.overall_score !== null;
                  return (
                    <tr key={cert.id} className="hover-row">
                      <td className="py-3.5 px-4">
                        {cert.status === 'issued' && (
                          <input
                            type="checkbox"
                            aria-label={`Select certificate for ${cert.student?.full_name || 'Student'}`}
                            checked={selectedCertIds.includes(cert.id)}
                            onChange={(e) => {
                              setSelectedCertIds((prev) =>
                                e.target.checked ? [...prev, cert.id] : prev.filter((id) => id !== cert.id)
                              );
                            }}
                          />
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-slate-900 dark:text-white block">
                          {cert.certificate_number}
                        </span>
                        <Link
                          to={`/verify-certificate/${cert.certificate_number}`}
                          className="text-[10px] text-brand-600 hover:underline"
                        >
                          {t('admin.certs.publicVerifyUrl')}
                        </Link>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {cert.student?.full_name}
                        </span>
                        <span className="text-[11px] text-slate-400">{cert.student?.email}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 dark:text-white truncate block max-w-[200px]">
                          {programTitle}
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">
                          {cert.course_id ? t('admin.certs.courseTag') : t('admin.certs.workshopTag')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {hasScore || cert.grade ? (
                          <>
                            {hasScore && (
                              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                                {cert.overall_score}%
                              </span>
                            )}
                            {cert.grade && (
                              <span className={`text-[10px] text-slate-400 font-bold ${hasScore ? 'ml-1' : ''}`}>
                                ({cert.grade})
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                        {formatDate(cert.issue_date)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                        <div>
                          <Badge variant={cert.status === 'issued' ? 'success' : 'destructive'}>
                            {cert.status === 'issued' ? t('admin.certs.activeIssuedBadge') : t('admin.certs.revokedBadge')}
                          </Badge>
                        </div>
                        {cert.is_force_issued && (
                          <div>
                            <Badge variant="warning" className="text-[10px] py-0 px-2 font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300">
                              {t('admin.certs.forceIssuedBadge')}
                            </Badge>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePreviewPDF(cert)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          {t('common.preview')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadPDF(cert)}
                          leftIcon={<Download className="w-3.5 h-3.5" />}
                        >
                          {t('admin.certs.downloadPdfBtn')}
                        </Button>

                        {cert.status === 'issued' && cert.course_id && (
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={resendingCertId === cert.id}
                            disabled={resendingCertId === cert.id}
                            onClick={() => {
                              setTestEmailRecipient(cert.student?.email || '');
                              setTestEmailModalCert(cert);
                            }}
                            leftIcon={<Mail className="w-3.5 h-3.5" />}
                          >
                            {t('admin.certs.sendResendBtn')}
                          </Button>
                        )}

                        {/* Revoke button is visible for every issued certificate */}
                        {cert.status === 'issued' && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setRevokeModalCert(cert);
                              setRevokeReason('Administrative revocation');
                            }}
                            leftIcon={<XCircle className="w-3.5 h-3.5" />}
                          >
                            {t('admin.certs.revokeBtn')}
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

      {/* Course Completion & Pending Issuance Section */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t('admin.certs.progressDispatchTitle')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('admin.certs.progressDispatchDesc')}
            </p>
          </div>

          {/* Batch Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
              <ScrollText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <select
                aria-label={t('admin.certs.batchTemplateAria')}
                value={selectedBatchTemplateId}
                onChange={(e) => setSelectedBatchTemplateId(e.target.value)}
                className="text-xs font-semibold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none max-w-[200px]"
              >
                {certificateTemplates.length === 0 ? (
                  <option value="">{t('admin.certs.defaultTemplateOption')}</option>
                ) : (
                  certificateTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {t('admin.certs.templateOption', { name: tpl.template_name, layout: tpl.layout || 'classic' })}
                    </option>
                  ))
                )}
              </select>
            </div>

            {(() => {
              const eligibleKeys = activeCourseEnrs
                .filter((enr) => evaluateEnrollmentStatus(enr).isEligible)
                .map((enr) => `${enr.student_id}:${enr.course_id}`);

              const allSelected =
                eligibleKeys.length > 0 && eligibleKeys.every((k) => selectedEligibleKeys.includes(k));

              return (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={eligibleKeys.length === 0}
                    onClick={() =>
                      setSelectedEligibleKeys(allSelected ? [] : eligibleKeys)
                    }
                  >
                    {allSelected
                      ? t('admin.certs.clearSelectionBtn')
                      : t('admin.certs.selectAllEligibleBtn', { count: eligibleKeys.length })}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={selectedEligibleKeys.length === 0 || isBulkProcessing}
                    isLoading={isBulkProcessing}
                    onClick={() => void handleBulkSelectedAction(false)}
                    leftIcon={<Award className="w-3.5 h-3.5" />}
                  >
                    {t('admin.certs.generateOnlyBtn', { count: selectedEligibleKeys.length })}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={selectedEligibleKeys.length === 0 || isBulkProcessing}
                    isLoading={isBulkProcessing}
                    onClick={() => void handleBulkSelectedAction(true)}
                    leftIcon={<Mail className="w-3.5 h-3.5" />}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    {t('admin.certs.generateEmailBtn', { count: selectedEligibleKeys.length })}
                  </Button>
                </>
              );
            })()}
          </div>
        </div>

        {/* Batch template notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {t('admin.certs.batchTplNotice')}
          </span>
          {import.meta.env.DEV && (
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={simulateBatchFailure}
                onChange={(e) => setSimulateBatchFailure(e.target.checked)}
                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <span>{t('admin.certs.simulateFailDev')}</span>
            </label>
          )}
        </div>

        <div className="space-y-3">
          {activeCourseEnrs.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {t('admin.certs.noEnrolled')}
            </p>
          ) : (
            activeCourseEnrs.map((enr) => {
              const alreadyHas = certificates.some(
                (c) => c.student_id === enr.student_id && c.course_id === enr.course_id && c.status === 'issued'
              );
              const {
                courseExam,
                isExamCourse,
                passedAttempt,
                latestAttempt,
                progress,
                isEligible,
                statusLabel,
                score: certScore,
              } = evaluateEnrollmentStatus(enr);
              const threshold = dataProvider.getCourseMinThreshold(enr.course_id);
              const canForceIssue = isAdminUser && progress >= threshold;
              const enrKey = `${enr.student_id}:${enr.course_id}`;
              const isSelected = selectedEligibleKeys.includes(enrKey);

              return (
                <div
                  key={enr.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs transition-colors ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-50/40 dark:border-emerald-700 dark:bg-emerald-950/20'
                      : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        aria-label={`Select eligible student ${enr.student?.full_name || 'Student'}`}
                        disabled={!isEligible}
                        checked={isSelected}
                        onChange={(e) => {
                          setSelectedEligibleKeys((prev) =>
                            e.target.checked ? [...prev, enrKey] : prev.filter((k) => k !== enrKey)
                          );
                        }}
                        title={
                          isEligible
                            ? 'Include in bulk certificate/email batch'
                            : 'Only eligible students can be added to a bulk batch'
                        }
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-40"
                      />
                    </div>
                    <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {enr.student?.full_name || t('common.student')}
                      </h4>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {enr.student?.email}
                      </span>
                      {isEligible && !alreadyHas ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white flex items-center gap-1 shadow-xs">
                          <CheckCircle2 className="w-3 h-3" /> {getLocalizedEligibilityLabel(statusLabel, t)}
                        </span>
                      ) : !alreadyHas ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          {getLocalizedEligibilityLabel(statusLabel, t)}
                        </span>
                      ) : null}
                    </div>

                    <p className="text-slate-500">
                      {t('admin.certs.courseProgressLine', {
                        title: enr.course?.title || '',
                        progress,
                        completed: enr.completed_sessions || 0,
                        total: enr.total_sessions || 0,
                      })}
                    </p>

                    {/* Final Exam Performance Indicator */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {isExamCourse ? (
                        passedAttempt ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            {t('admin.certs.examPassedBadge', {
                              score: passedAttempt.score,
                              total: passedAttempt.total_marks,
                              pct: passedAttempt.percentage,
                            })}
                          </span>
                        ) : latestAttempt ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            {t('admin.certs.examFailedBadge', {
                              score: latestAttempt.score,
                              total: latestAttempt.total_marks,
                              pct: latestAttempt.percentage,
                            })}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300">
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            {t('admin.certs.examPendingBadge')}
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {t('admin.certs.noExamTrackBadge')}
                        </span>
                      )}
                    </div>
                  </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setReviewModalData({
                          enr,
                          courseExam,
                          passedAttempt,
                          latestAttempt,
                          progress,
                          isEligible,
                          statusLabel,
                        })
                      }
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      {t('admin.certs.reviewBtn')}
                    </Button>

                    {alreadyHas ? (
                      <Badge variant="success">{t('admin.certs.certActiveBadge')}</Badge>
                    ) : isEligible ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleIssueCourseCert(enr.student_id, enr.course_id, certScore, false)}
                        leftIcon={<Award className="w-3.5 h-3.5" />}
                        disabled={isProcessing}
                        className="bg-emerald-600 hover:bg-emerald-700 shadow-sm font-bold"
                      >
                        {t('admin.certs.approveIssueBtn')}
                      </Button>
                    ) : (
                      <div className="space-y-1 text-right">
                        {isAdminUser && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (canForceIssue) {
                                  setForceIssueModalData({
                                    studentId: enr.student_id,
                                    studentName: enr.student?.full_name || 'Student',
                                    courseId: enr.course_id,
                                    courseTitle: enr.course?.title || 'Course',
                                    realScore: progress,
                                    threshold,
                                  });
                                } else {
                                  alert(t('admin.certs.alertForceIssueThreshold', { progress, threshold }));
                                }
                              }}
                              leftIcon={<Award className="w-3.5 h-3.5" />}
                              disabled={isProcessing || !canForceIssue}
                              className={canForceIssue ? 'border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 font-bold dark:bg-amber-950/40 dark:text-amber-200' : 'opacity-50 cursor-not-allowed'}
                            >
                              {t('admin.certs.forceIssueBtn')}
                            </Button>
                            {!canForceIssue && (
                              <span className="text-[10px] text-rose-500 block">
                                {t('admin.certs.needsMinPct', { threshold, progress })}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Academic & Certification Review Modal */}
      <Modal
        isOpen={Boolean(reviewModalData)}
        onClose={() => setReviewModalData(null)}
        title={t('admin.certs.reviewModalTitle')}
        description={t('admin.certs.reviewModalDesc')}
        maxWidth="lg"
      >
        {reviewModalData && (
          <div className="space-y-5 text-xs">
            {/* Student Profile Info */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  {reviewModalData.enr.student?.full_name}
                </h4>
                <p className="text-slate-500 text-[11px]">
                  {reviewModalData.enr.student?.email} • {reviewModalData.enr.student?.college_name || 'Engineering College'} ({reviewModalData.enr.student?.department || 'Information Technology'})
                </p>
              </div>
              <Badge variant={reviewModalData.isEligible ? 'success' : 'warning'}>
                {getLocalizedEligibilityLabel(reviewModalData.statusLabel, t)}
              </Badge>
            </div>

            {/* Curriculum Progress Breakdown */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-brand-600" />
                  {t('admin.certs.curriculumHeading')}
                </span>
                <span className="font-extrabold text-brand-600 dark:text-brand-400">
                  {t('admin.certs.progressPct', { progress: reviewModalData.progress })}
                </span>
              </div>
              <p className="text-slate-500">
                {t('common.course')}: <strong>{reviewModalData.enr.course?.title}</strong>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-slate-600 dark:text-slate-300">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">{t('admin.certs.completedSessionsLabel')}</span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {reviewModalData.enr.completed_sessions || 0} / {reviewModalData.enr.total_sessions || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">{t('admin.certs.curriculumStatusLabel')}</span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {(reviewModalData.enr.completed_sessions || 0) >= (reviewModalData.enr.total_sessions || 1)
                      ? t('admin.certs.allSessionsCompleted')
                      : t('admin.certs.inProgressStatus')}
                  </span>
                </div>
              </div>
            </div>

            {/* Proctored Final Exam Performance Breakdown */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-purple-600" />
                  {t('admin.certs.finalExamHeading')}
                </span>
                {reviewModalData.courseExam ? (
                  <Badge variant={reviewModalData.passedAttempt ? 'success' : 'destructive'}>
                    {reviewModalData.passedAttempt
                      ? t('admin.certs.examPassed')
                      : reviewModalData.latestAttempt
                      ? t('admin.certs.examFailed')
                      : t('admin.certs.notAttempted')}
                  </Badge>
                ) : (
                  <Badge variant="outline">{t('admin.certs.noExamRequired')}</Badge>
                )}
              </div>

              {reviewModalData.courseExam ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.certs.examTitleLabel')}</span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate block">
                        {reviewModalData.courseExam.title}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.certs.passingBenchmarkLabel')}</span>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {reviewModalData.courseExam.passing_percentage ?? 50}% ({reviewModalData.courseExam.passing_marks} Marks)
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.certs.marksScoredLabel')}</span>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {reviewModalData.latestAttempt
                          ? `${reviewModalData.latestAttempt.score} / ${reviewModalData.latestAttempt.total_marks}`
                          : t('common.na')}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.certs.studentScoreLabel')}</span>
                      <span className={`font-black text-sm block ${reviewModalData.passedAttempt ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {reviewModalData.latestAttempt ? `${reviewModalData.latestAttempt.percentage}%` : t('common.na')}
                      </span>
                    </div>
                  </div>

                  {reviewModalData.latestAttempt && (
                    <p className="text-[11px] text-slate-400">
                      {t('admin.certs.submittedOnLine', {
                        date: formatDate(reviewModalData.latestAttempt.submitted_at || reviewModalData.latestAttempt.started_at),
                        switches: reviewModalData.latestAttempt.tab_switches ?? 0,
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-slate-500 text-xs">
                  {t('admin.certs.standardTrackDesc')}
                </p>
              )}
            </div>

            {/* Recommendation Decision Box */}
            <div className={`p-4 rounded-2xl border ${reviewModalData.isEligible ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}>
              <h5 className="font-bold text-xs flex items-center gap-1.5 mb-1">
                {reviewModalData.isEligible ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {getLocalizedEligibilityLabel(reviewModalData.statusLabel, t)} {t('admin.certs.readyToIssueSuffix')}
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    {getLocalizedEligibilityLabel(reviewModalData.statusLabel, t)}
                  </>
                )}
              </h5>
              <p className="text-[11px]">
                {reviewModalData.isEligible
                  ? t('admin.certs.eligibleSummaryDesc', {
                      examNote: reviewModalData.courseExam ? ` (${reviewModalData.passedAttempt?.percentage}%)` : '',
                    })
                  : reviewModalData.courseExam
                    ? t('admin.certs.requiresExamDesc')
                    : t('admin.certs.requiresModulesDesc')}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setReviewModalData(null)}>
                {t('common.close')}
              </Button>
              {reviewModalData.isEligible && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const studentId = reviewModalData.enr.student_id;
                    const courseId = reviewModalData.enr.course_id;
                    const certScore = reviewModalData.passedAttempt ? reviewModalData.passedAttempt.percentage : reviewModalData.progress;
                    setReviewModalData(null);
                    handleIssueCourseCert(studentId, courseId, certScore, false);
                  }}
                  leftIcon={<Award className="w-3.5 h-3.5" />}
                  className="bg-emerald-600 hover:bg-emerald-700 font-bold"
                >
                  {t('admin.certs.approveIssueBtn')}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Force Issue Confirmation Modal */}
      <Modal
        isOpen={Boolean(forceIssueModalData)}
        onClose={() => setForceIssueModalData(null)}
        title={t('admin.certs.forceModalTitle')}
        description={t('admin.certs.forceModalDesc')}
        maxWidth="md"
      >
        {forceIssueModalData && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1.5">
              <h4 className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                {t('admin.certs.manualNoticeTitle')}
              </h4>
              <p>
                {t('admin.certs.manualNoticeIntro', {
                  studentName: forceIssueModalData.studentName,
                  courseTitle: forceIssueModalData.courseTitle,
                })}
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] pt-1">
                <li>{t('admin.certs.forceBulletScore', { score: forceIssueModalData.realScore })}</li>
                <li>{t('admin.certs.forceBulletThreshold', { threshold: forceIssueModalData.threshold })}</li>
                <li>{t('admin.certs.forceBulletAudit')}</li>
                <li>{t('admin.certs.forceBulletRevoke')}</li>
              </ul>
            </div>

            <p className="text-slate-600 dark:text-slate-300">
              {t('admin.certs.forceConfirmQ', { score: forceIssueModalData.realScore })}
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setForceIssueModalData(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
                onClick={() => {
                  const data = forceIssueModalData;
                  setForceIssueModalData(null);
                  handleIssueCourseCert(data.studentId, data.courseId, data.realScore, true);
                }}
              >
                {t('admin.certs.confirmForceIssueBtn')}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Server Auto-Send & Email Delivery Failures Log */}
      {emailLogs.filter((l) => l.status === 'failed' || l.status === 'sending').length > 0 && (
        <Card className="p-5 border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-900 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{t('admin.certs.emailAlertsTitle')}</span>
            </div>
            <span className="text-[11px] text-rose-700 dark:text-rose-300">
              {t('admin.certs.emailAlertsHint')}
            </span>
          </div>
          <div className="divide-y divide-rose-100 dark:divide-rose-900/40 bg-white dark:bg-slate-900 rounded-xl border border-rose-200/70 dark:border-rose-900/50 text-xs">
            {emailLogs
              .filter((l) => l.status === 'failed' || l.status === 'sending')
              .slice(0, 15)
              .map((log) => {
                const matchedCert = certificates.find((c) => c.id === log.certificate_id);
                return (
                  <div key={log.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{matchedCert?.student?.full_name || log.recipient_email}</span>
                        <Badge variant={log.status === 'failed' ? 'destructive' : 'warning'} className="text-[10px]">
                          {getLocalizedStatusLabel(log.status, t)}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-rose-700 dark:text-rose-300 break-words">
                        {log.error_message || t('admin.certs.deliveryPending')}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {t('admin.certs.certPrefix')} {matchedCert?.certificate_number || log.certificate_id} • Batch: {log.batch_key}
                      </p>
                    </div>
                    {matchedCert && matchedCert.course_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={resendingCertId === matchedCert.id}
                        disabled={resendingCertId === matchedCert.id}
                        onClick={() => void handleServerResendCertificate(matchedCert)}
                        leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      >
                        {t('admin.certs.retrySendBtn')}
                      </Button>
                    )}
                  </div>
                );
              })}
          </div>
        </Card>
      )}

      {/* Server Single Send / Resend Test Modal */}
      <Modal
        isOpen={Boolean(testEmailModalCert)}
        onClose={() => {
          if (!resendingCertId) setTestEmailModalCert(null);
        }}
        title={t('admin.certs.serverSendTitle')}
        description={
          testEmailModalCert
            ? t('admin.certs.serverSendDesc', {
                studentName: testEmailModalCert.student?.full_name || t('common.student'),
                certNumber: testEmailModalCert.certificate_number,
              })
            : undefined
        }
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <Input
            label={t('admin.certs.recipientEmailLabel')}
            type="email"
            placeholder={t('admin.certs.placeholderYourEmail')}
            value={testEmailRecipient}
            onChange={(e) => setTestEmailRecipient(e.target.value)}
            required
          />
          <p className="text-[11px] text-slate-500">
            {t('admin.certs.serverSendHint')}
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              disabled={Boolean(resendingCertId)}
              onClick={() => setTestEmailModalCert(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={Boolean(resendingCertId)}
              disabled={Boolean(resendingCertId) || !testEmailRecipient.trim()}
              onClick={() => {
                if (testEmailModalCert) {
                  void handleServerResendCertificate(testEmailModalCert, testEmailRecipient);
                }
              }}
              leftIcon={<Mail className="w-3.5 h-3.5" />}
            >
              {t('admin.certs.sendCertPdfBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Revocation Modal */}
      <Modal
        isOpen={Boolean(revokeModalCert)}
        onClose={() => setRevokeModalCert(null)}
        title={t('admin.certs.revokeModalTitle')}
        description={t('admin.certs.revokeModalDesc')}
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200">
            <p>
              {t('admin.certs.revokeConfirmQ', {
                certNumber: revokeModalCert?.certificate_number || '',
                studentName: revokeModalCert?.student?.full_name || '',
              })}
            </p>
          </div>

          <Input
            label={t('admin.certs.revocationReasonLabel')}
            placeholder={t('admin.certs.placeholderRevokeReason')}
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setRevokeModalCert(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" size="sm" onClick={handleRevoke}>
              {t('admin.certs.confirmRevokeBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!previewModalCert}
        onClose={() => {
          setPreviewModalCert(null);
          setPreviewUrl('');
          setPreviewError(null);
          setPreviewTab('design');
        }}
        title={
          previewModalCert
            ? t('admin.certs.previewModalTitle', {
                studentName: previewModalCert.student?.full_name || t('common.student'),
              })
            : t('common.preview')
        }
        maxWidth="xl"
      >
        <div className="space-y-4">
          {previewModalCert && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('design')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                      previewTab === 'design'
                        ? 'bg-[#1b6b3a] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t('admin.certs.previewLiveTab')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('pdf')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                      previewTab === 'pdf'
                        ? 'bg-[#1b6b3a] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t('admin.certs.previewPdfTab')}
                  </button>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {previewModalCert.certificate_number}
                </span>
              </div>

              {previewTab === 'design' ? (
                <div className="max-h-[70vh] overflow-y-auto rounded-2xl">
                  <CertificateRenderer data={buildCertificatePayload(previewModalCert)} compact />
                </div>
              ) : previewError ? (
                <div className="p-5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  <p className="font-bold">{t('admin.certs.pdfOutputError')}</p>
                  <p className="mt-1">{previewError}</p>
                </div>
              ) : previewUrl ? (
                <div className="w-full h-[70vh] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <iframe
                    src={previewUrl}
                    title={t('admin.certs.iframePreviewTitle')}
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">{t('admin.certs.generatingPdf')}</div>
              )}
            </>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPreviewModalCert(null);
                setPreviewUrl('');
                setPreviewTab('design');
              }}
            >
              {t('common.close')}
            </Button>
            {previewModalCert && (
              <Button
                size="sm"
                onClick={() => void handleDownloadPDF(previewModalCert)}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                {t('admin.certs.downloadPdfBtn')}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
