import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedEligibilityLabel, localizeCourse } from '../../lib/localization';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { matchesDeliveryMode } from '../../lib/batchUtils';
import { AdminSettings, Certificate, CertificateTemplate, CourseEnrollment, WorkshopEnrollment } from '../../types/database';
import { buildCertificateDataFromRecord, downloadCertificate } from '../../lib/certificateGenerator';
import {
  evaluateCertificateEligibility,
  type CertificateEligibilityStatusLabel,
} from '../../lib/moduleProgress';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  Award,
  CheckCircle2,
  XCircle,
  Download,
  ExternalLink,
  ShieldCheck,
  FileCheck2,
  FolderGit2,
  GraduationCap,
  Clock,
  Sparkles,
  Printer,
} from 'lucide-react';

interface CourseEligibilityState {
  courseId: string;
  courseTitle: string;
  is_eligible: boolean;
  sessions_completed: boolean;
  completed_sessions: number;
  total_sessions: number;
  assignments_satisfied: boolean;
  exams_satisfied: boolean;
  has_exam?: boolean;
  status_label?: CertificateEligibilityStatusLabel;
  already_issued: boolean;
  existing_certificate?: Certificate | null;
}

export const Certificates: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [courseEnrollments, setCourseEnrollments] = useState<CourseEnrollment[]>([]);
  const [workshopEnrollments, setWorkshopEnrollments] = useState<WorkshopEnrollment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [certificateTemplates, setCertificateTemplates] = useState<CertificateTemplate[]>([]);
  const [adminSettings, setAdminSettings] = useState<AdminSettings | null>(null);
  const [courseEligibilities, setCourseEligibilities] = useState<CourseEligibilityState[]>([]);
  const [workshopEligibility, setWorkshopEligibility] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    if (!user?.id) return;
    try {
      setIsLoading(true);
      const [cEnrs, wEnrs, certs, tpls, appSettings] = await Promise.all([
        dataProvider.getStudentCourseEnrollments(user.id),
        dataProvider.getStudentEnrollments(user.id),
        dataProvider.getStudentCertificates(user.id),
        dataProvider.getCertificateTemplates().catch(() => []),
        dataProvider.getAdminSettings().catch(() => null),
      ]);

      const spEnrollments = cEnrs.filter((e) => matchesDeliveryMode(e, 'self_paced'));
      const spCerts = certs.filter((c) => matchesDeliveryMode(c, 'self_paced'));
      setCourseEnrollments(spEnrollments);
      setWorkshopEnrollments(wEnrs);
      setCertificates(spCerts);
      setCertificateTemplates(tpls || []);
      setAdminSettings(appSettings);

      // Check eligibility for each enrolled course
      const eligPromises = spEnrollments.map(async (enr) => {
        try {
          const res = await dataProvider.checkCourseCertificateEligibility(user.id, enr.course_id);
          const hasCert = spCerts.some((c) => c.course_id === enr.course_id && c.status === 'issued');
          return {
            courseId: enr.course_id,
            courseTitle: enr.course?.title || 'Course',
            ...res,
            already_issued: hasCert || res?.already_issued,
          };
        } catch {
          const hasCert = spCerts.some((c) => c.course_id === enr.course_id && c.status === 'issued');
          const progress = Number(enr.progress_percentage) || 0;
          const activeCourseExam = await dataProvider.getCourseFinalExam(enr.course_id).catch(() => null);
          const examStatus = activeCourseExam
            ? await dataProvider.getStudentCourseExamStatus(user.id, enr.course_id).catch(() => null)
            : null;
          const evaluated = evaluateCertificateEligibility({
            courseId: enr.course_id,
            progressPercentage: progress,
            isCompleted: Boolean(enr.is_completed),
            completedSessions: enr.completed_sessions,
            totalSessions: enr.total_sessions,
            hasCourseExam: Boolean(activeCourseExam),
            isExamPassed: Boolean(examStatus?.isPassed),
          });
          return {
            courseId: enr.course_id,
            courseTitle: enr.course?.title || 'Course',
            is_eligible: evaluated.eligible,
            sessions_completed: evaluated.modulesCompleted,
            completed_sessions: enr.completed_sessions || 0,
            total_sessions: enr.total_sessions || 0,
            assignments_satisfied: true,
            exams_satisfied: evaluated.examPassed,
            has_exam: evaluated.hasPublishedExam,
            status_label: evaluated.statusLabel,
            already_issued: hasCert,
          };
        }
      });

      const eligResults = (await Promise.all(eligPromises)).filter(Boolean) as CourseEligibilityState[];
      setCourseEligibilities(eligResults);

      if (wEnrs.length > 0) {
        const wElig = await dataProvider.checkEligibility(user.id, wEnrs[0].workshop_id);
        setWorkshopEligibility(wElig);
      }
    } catch (err) {
      console.error('Failed to load certificates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const buildCertificatePayload = (cert: Certificate) => {
    const enrolledCourse = courseEnrollments.find((e) => e.course_id === cert.course_id)?.course;
    const enrichedCert = enrolledCourse
      ? {
          ...cert,
          course: {
            ...enrolledCourse,
            ...cert.course,
            certificate_template_id:
              cert.course?.certificate_template_id ?? enrolledCourse.certificate_template_id,
          },
        }
      : cert;

    return buildCertificateDataFromRecord(enrichedCert, {
      templates: certificateTemplates,
      adminSettings,
      fallbackStudent: user,
    });
  };

  const handleDownload = async (cert: Certificate) => {
    if (!user) return;
    setDownloadError(null);
    try {
      await downloadCertificate(buildCertificatePayload(cert));
    } catch (err: any) {
      const msg = err?.message || 'Failed to generate certificate PDF.';
      setDownloadError(msg);
      showToast(msg, 'error', 6000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
          {t('student.certificates.verifyingRecords')}
        </p>
      </div>
    );
  }

  const issuedCerts = certificates.filter((c) => c.status === 'issued');

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* Page Header */}
      <div>
        <Badge variant="brand" className="bg-emerald-50 text-emerald-800 border-emerald-200">
          {t('sidebar.student.certificates')}
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
          {t('student.certificates.title')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('student.certificates.subtitle')}
        </p>
      </div>

      {/* 1. ISSUED CERTIFICATES (OFFICIAL TEMPLATE SHOWCASE) */}
      {issuedCerts.length > 0 && (
        <div className="space-y-6">
          {downloadError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-semibold">
              {downloadError}
            </div>
          )}
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>{t('student.certificates.earnedCount', { count: issuedCerts.length })}</span>
            </h2>
            <span className="text-xs text-slate-400 font-medium">
              {t('student.certificates.verifiedAvailable')}
            </span>
          </div>

          <div className="space-y-8">
            {issuedCerts.map((cert) => {
              const certRenderData = buildCertificatePayload(cert);

              return (
                <div key={cert.id} className="space-y-3">
                  {/* Action Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50/45 dark:bg-emerald-950/25 border border-emerald-200/75 dark:border-emerald-800/45 rounded-2xl shadow-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="success" className="px-3 py-1 font-bold">
                        {t('student.certificates.verifiedActiveBadge')}
                      </Badge>
                      <span className="text-xs font-mono text-slate-500">
                        ID: <strong className="text-slate-800 dark:text-slate-200">{cert.certificate_number}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleDownload(cert)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm"
                        leftIcon={<Download className="w-4 h-4" />}
                      >
                        {t('student.certificates.downloadPdf')}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePrint}
                        className="font-bold hidden sm:inline-flex"
                        leftIcon={<Printer className="w-4 h-4" />}
                      >
                        {t('student.certificates.print')}
                      </Button>

                      <Link
                        to={`/verify-certificate/${cert.certificate_number}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
                        title={t('student.certificates.verifyPublicly')}
                      >
                        <span>{t('student.certificates.verifyPublicly')}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </div>
                  </div>

                  {/* Shared Official Certificate Renderer */}
                  <CertificateRenderer data={certRenderData} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. COURSE CERTIFICATE ELIGIBILITY AUDIT */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-600" />
            <span>{t('student.certificates.tracksHeading')}</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">
            {t('student.certificates.completionReqHint')}
          </span>
        </div>

        {courseEligibilities.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500 space-y-3">
            <p>{t('student.certificates.noEnrolledCourses')}</p>
            <Link to="/student/available-courses">
              <Button variant="primary" size="sm">{t('student.certificates.exploreAvailableBtn')}</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {courseEligibilities.map((elig) => {
              const sessionPct = elig.total_sessions > 0
                ? Math.round((elig.completed_sessions / elig.total_sessions) * 100)
                : 0;

              return (
                <Card key={elig.courseId} className="p-6 space-y-5 border-slate-200 dark:border-slate-800 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                        {t('student.certificates.trackTag')}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {(() => {
                          const matched = courseEnrollments.find((e) => e.course_id === elig.courseId)?.course;
                          return matched ? localizeCourse(matched, language).title : elig.courseTitle;
                        })()}
                      </h3>
                    </div>

                    <div>
                      {elig.already_issued ? (
                        <Badge variant="success">{t('student.certificates.certActiveIssued')}</Badge>
                      ) : elig.is_eligible ? (
                        <Badge variant="brand" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          {t('student.certificates.eligiblePendingIssuance', { label: getLocalizedEligibilityLabel(elig.status_label || 'Eligible', t) })}
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          {getLocalizedEligibilityLabel(
                            elig.status_label ||
                              (elig.sessions_completed && !elig.exams_satisfied
                                ? 'Pending: pass the examination'
                                : 'Pending: complete all modules'),
                            t
                          )}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Checklist */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Sessions */}
                    <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('student.certificates.step1Sessions')}</span>
                        {elig.sessions_completed || sessionPct >= 100 ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <ProgressBar value={sessionPct} size="sm" />
                      <p className="text-[11px] text-slate-500">
                        {t('student.certificates.sessionsProgress', { done: elig.completed_sessions, total: elig.total_sessions, pct: sessionPct })}
                      </p>
                    </div>

                    {/* Assignments */}
                    <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('student.certificates.step2Assignments')}</span>
                        {elig.assignments_satisfied ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white pt-1">
                        {elig.assignments_satisfied ? t('student.certificates.passedSubmitted') : t('student.certificates.assignmentsPending')}
                      </p>
                      <p className="text-[11px] text-slate-500">{t('student.certificates.practicalTasksSub')}</p>
                    </div>

                    {/* Exam */}
                    <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t('student.certificates.step3Exam')}</span>
                        {elig.exams_satisfied ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white pt-1">
                        {elig.exams_satisfied ? t('student.certificates.examCleared') : t('student.certificates.examPending')}
                      </p>
                      <p className="text-[11px] text-slate-500">{t('student.certificates.finalEvalSub')}</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <Link to={`/student/courses/${elig.courseId}`}>
                      <Button variant="outline" size="sm">
                        {t('student.certificates.goToLearningBtn')}
                      </Button>
                    </Link>

                    {elig.already_issued ? (
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        {t('student.certificates.issuedAboveMsg')}
                      </p>
                    ) : elig.is_eligible ? (
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <Award className="w-4 h-4" />
                        {t('student.certificates.pendingIssuanceMsg')}
                      </p>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
