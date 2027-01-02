import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedCategoryLabel } from '../../lib/localization';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { exportToCSV } from '../../lib/csvExport';
import {
  exportBatchReport,
  type BatchReportFormat,
  type BatchReportKind,
} from '../../lib/batchReportsExport';
import { formatDate } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { AdminBatchReportData, Batch, Course } from '../../types/database';
import {
  FileSpreadsheet,
  Users,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Award,
  Video,
  Download,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  Percent,
} from 'lucide-react';

export const AdminReports: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { isRestrictedAdmin, isSuperAdmin } = usePermissions();
  const adminId = isRestrictedAdmin ? user?.id : undefined;

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [batchReportData, setBatchReportData] = useState<AdminBatchReportData | null>(null);
  const [selectedClassSessionId, setSelectedClassSessionId] = useState<string>('all');
  const [isLoadingBatchReport, setIsLoadingBatchReport] = useState(false);
  const [isExportingBatchKey, setIsExportingBatchKey] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      dataProvider.getCourses({ adminId, deliveryMode: 'all' }),
      dataProvider.getBatches({ adminId, isSuperAdmin }).catch(() => []),
      adminId ? dataProvider.getCourseEnrollments(undefined, undefined, adminId, 'all') : dataProvider.getEnrollments(),
      dataProvider.getAssignmentSubmissions(undefined, undefined, adminId),
      dataProvider.getExamAttempts(undefined, adminId),
      dataProvider.getAttendance(undefined, undefined, adminId),
      dataProvider.getCertificates(adminId),
    ])
      .then(([cList, bList, enrs, subs, exms, atts, certs]) => {
        setCourses(cList);
        setBatches(bList || []);
        if ((bList || []).length > 0 && !selectedBatchId) {
          setSelectedBatchId(bList[0].id);
        }
        setEnrollments(enrs);
        setSubmissions(subs);
        setExams(exms);
        setAttendance(atts);
        setCertificates(certs);
      })
      .finally(() => setIsLoading(false));
  }, [user?.id, isRestrictedAdmin, isSuperAdmin]);

  useEffect(() => {
    if (!selectedBatchId) {
      setBatchReportData(null);
      return;
    }
    let active = true;
    setIsLoadingBatchReport(true);
    setSelectedClassSessionId('all');
    dataProvider
      .adminGetBatchReportData(selectedBatchId)
      .then((res) => {
        if (active) setBatchReportData(res);
      })
      .catch((err) => {
        console.warn('Batch report fetch failed:', err);
        if (active) setBatchReportData(null);
      })
      .finally(() => {
        if (active) setIsLoadingBatchReport(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBatchId]);

  const handleDownloadBatchReport = async (kind: BatchReportKind, format: BatchReportFormat) => {
    if (!batchReportData) return;
    const key = `${kind}:${format}`;
    setIsExportingBatchKey(key);
    try {
      const count = await exportBatchReport(kind, format, batchReportData, {
        liveSessionId: selectedClassSessionId,
      });
      showToast(
        `Exported ${count} row(s) as ${format.toUpperCase()}.`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to export batch report.', 'error');
    } finally {
      setIsExportingBatchKey(null);
    }
  };

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  // Filtered dataset for selected course
  const courseEnrollments = selectedCourseId
    ? enrollments.filter((e) => e.workshop_id === selectedCourseId || e.course_id === selectedCourseId)
    : [];
  const courseSubmissions = selectedCourseId
    ? submissions.filter((s) => s.assignment?.course_id === selectedCourseId)
    : [];
  const courseExams = selectedCourseId
    ? exams.filter((ex) => ex.examination?.course_id === selectedCourseId)
    : [];
  const courseCertificates = selectedCourseId
    ? certificates.filter((c) => c.workshop_id === selectedCourseId || c.course_id === selectedCourseId)
    : [];

  // Export Comprehensive Course Report CSV
  const handleExportCourseComprehensive = () => {
    if (!selectedCourse) return;

    if (courseEnrollments.length === 0 && courseSubmissions.length === 0) {
      alert(t('admin.reports.alertNoStudentRecords'));
      return;
    }

    const rows = courseEnrollments.map((e) => {
      const studentSubs = courseSubmissions.filter((s) => s.student_id === e.student_id);
      const studentExams = courseExams.filter((ex) => ex.student_id === e.student_id);
      const studentCert = courseCertificates.find((c) => c.student_id === e.student_id);

      const totalMarksObtained = studentSubs.reduce((acc, curr) => acc + (Number(curr.marks_obtained) || 0), 0);
      const avgMarks = studentSubs.length > 0 ? Math.round(totalMarksObtained / studentSubs.length) : 'N/A';
      const bestExam = studentExams[0];

      return {
        Student_Name: e.student?.full_name || 'Student',
        Email: e.student?.email || 'N/A',
        Phone: e.student?.phone || 'N/A',
        College: e.student?.college_name || 'N/A',
        Department: e.student?.department || 'N/A',
        Year: e.student?.year_of_study || 'N/A',
        Course_Title: selectedCourse.title,
        Enrollment_Status: e.status,
        Registered_Date: formatDate(e.registered_at),
        Assignments_Submitted: studentSubs.length,
        Average_Assignment_Score: avgMarks,
        Exam_Attempted: bestExam ? 'YES' : 'NO',
        Exam_Score: bestExam ? `${bestExam.score} / ${bestExam.total_marks}` : 'N/A',
        Exam_Percentage: bestExam ? `${bestExam.percentage}%` : 'N/A',
        Exam_Passed: bestExam ? (bestExam.is_passed ? 'PASSED' : 'FAILED') : 'N/A',
        Certificate_Issued: studentCert ? 'YES' : 'NO',
        Certificate_Number: studentCert?.certificate_number || 'N/A',
        Issue_Date: studentCert?.issue_date ? formatDate(studentCert.issue_date) : 'N/A',
      };
    });

    const safeTitle = selectedCourse.title.replace(/[^a-zA-Z0-9_-]/g, '_');
    exportToCSV(`TNV_${safeTitle}_Comprehensive_Report`, rows);
  };

  // Specific course CSV exports
  const handleExportCourseEnrollments = () => {
    if (!selectedCourse) return;
    const rows = courseEnrollments.map((e) => ({
      Enrollment_ID: e.id,
      Student_Name: e.student?.full_name,
      Student_Email: e.student?.email,
      Phone: e.student?.phone || 'N/A',
      College: e.student?.college_name,
      Department: e.student?.department,
      Course: selectedCourse.title,
      Status: e.status,
      Registered_At: e.registered_at,
    }));
    exportToCSV(`TNV_${selectedCourse.title.replace(/\s+/g, '_')}_Enrollments`, rows);
  };

  const handleExportCourseSubmissions = () => {
    if (!selectedCourse) return;
    const rows = courseSubmissions.map((s) => ({
      Submission_ID: s.id,
      Student: s.student?.full_name,
      Email: s.student?.email,
      Assignment: s.assignment?.title,
      Submitted_Text_Link: s.submission_text || s.file_url || 'N/A',
      Marks_Obtained: s.marks_obtained,
      Status: s.status,
      Submitted_At: s.submitted_at,
      Feedback: s.feedback || 'None',
    }));
    exportToCSV(`TNV_${selectedCourse.title.replace(/\s+/g, '_')}_Submissions`, rows);
  };

  const handleExportCourseExams = () => {
    if (!selectedCourse) return;
    const rows = courseExams.map((ex) => ({
      Attempt_ID: ex.id,
      Student: ex.student?.full_name,
      Email: ex.student?.email,
      Score: ex.score,
      Total_Marks: ex.total_marks,
      Percentage: ex.percentage,
      Passed: ex.is_passed ? 'YES' : 'NO',
      Submitted_At: ex.submitted_at,
    }));
    exportToCSV(`TNV_${selectedCourse.title.replace(/\s+/g, '_')}_Examinations`, rows);
  };

  const handleExportCourseCertificates = () => {
    if (!selectedCourse) return;
    const rows = courseCertificates.map((c) => ({
      Certificate_ID: c.certificate_number,
      Student: c.student?.full_name,
      College: c.student?.college_name,
      Course: selectedCourse.title,
      Issue_Date: c.issue_date,
      Status: c.status,
    }));
    exportToCSV(`TNV_${selectedCourse.title.replace(/\s+/g, '_')}_Certificates`, rows);
  };

  // Global Exports
  const handleExportGlobalEnrollments = () => {
    const rows = enrollments.map((e) => ({
      Enrollment_ID: e.id,
      Student_Name: e.student?.full_name,
      Student_Email: e.student?.email,
      College: e.student?.college_name,
      Department: e.student?.department,
      Workshop: e.workshop?.title || e.course?.title,
      Status: e.status,
      Registered_At: e.registered_at || e.enrolled_at,
      Approved_At: e.approved_at || 'N/A',
    }));
    exportToCSV('TNV_All_Student_Enrollments_Report', rows);
  };

  const handleExportGlobalSubmissions = () => {
    const rows = submissions.map((s) => ({
      Submission_ID: s.id,
      Student: s.student?.full_name,
      Email: s.student?.email,
      Assignment: s.assignment?.title,
      Marks_Obtained: s.marks_obtained,
      Status: s.status,
      Submitted_At: s.submitted_at,
      Feedback: s.feedback || 'None',
    }));
    exportToCSV('TNV_All_Assignment_Submissions_Report', rows);
  };

  const handleExportGlobalExams = () => {
    const rows = exams.map((ex) => ({
      Attempt_ID: ex.id,
      Student: ex.student?.full_name,
      Email: ex.student?.email,
      Score: ex.score,
      Total_Marks: ex.total_marks,
      Percentage: ex.percentage,
      Passed: ex.is_passed ? 'YES' : 'NO',
      Submitted_At: ex.submitted_at,
    }));
    exportToCSV('TNV_All_Examination_Performance_Report', rows);
  };

  const handleExportGlobalAttendance = () => {
    const rows = attendance.map((a) => ({
      Attendance_ID: a.id,
      Student: a.student?.full_name,
      Email: a.student?.email,
      Session: a.live_session?.title,
      Date: a.live_session?.scheduled_date,
      Status: a.status,
      Marked_At: a.marked_at,
    }));
    exportToCSV('TNV_All_Live_Attendance_Report', rows);
  };

  const handleExportGlobalCertificates = () => {
    const rows = certificates.map((c) => ({
      Certificate_ID: c.certificate_number,
      Student: c.student?.full_name,
      College: c.student?.college_name,
      Workshop: c.workshop?.title,
      Issue_Date: c.issue_date,
      Status: c.status,
    }));
    exportToCSV('TNV_All_Certificates_Distribution_Report', rows);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-8 h-8 text-[#1b6b3a] dark:text-brand-400" />
            <span>{t('admin.reports.title')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.reports.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleExportGlobalEnrollments}
          leftIcon={<Download className="w-4 h-4" />}
          className="shadow-md"
        >
          {t('admin.reports.downloadReport')}
        </Button>
      </div>

      {/* ========================================================== */}
      {/* BATCH REPORTS & EXPORTS (CSV & EXCEL)                      */}
      {/* ========================================================== */}
      {!selectedCourseId && (
        <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Batch Cohort Reports & Exports (CSV & Excel)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Export per-class attendance, credits, seat & payment summaries, waitlist queues, and schedules.
              </p>
            </div>
            {batches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto md:min-w-[440px]">
                <Select
                  label="Select Batch"
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.status})
                    </option>
                  ))}
                </Select>
                <Select
                  label="Live Class (Attendance Sheet)"
                  value={selectedClassSessionId}
                  onChange={(e) => setSelectedClassSessionId(e.target.value)}
                >
                  <option value="all">All Live Classes</option>
                  {(batchReportData?.live_classes || []).map((lc) => (
                    <option key={lc.live_session_id} value={lc.live_session_id}>
                      {lc.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          {batches.length === 0 ? (
            <p className="text-xs text-slate-500">
              No batches configured yet. Batch reports appear here once a batch course is created.
            </p>
          ) : isLoadingBatchReport || !batchReportData ? (
            <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  {
                    kind: 'attendance_per_class' as BatchReportKind,
                    title: 'Attendance Sheet (Per Class)',
                    desc: `${batchReportData.attendance_rows.length} attendance records across ${batchReportData.live_classes.length} live class(es).`,
                  },
                  {
                    kind: 'credits_per_batch' as BatchReportKind,
                    title: 'Credits Sheet (Per Batch)',
                    desc: `${batchReportData.credit_rows.length} active student credit ledger summaries.`,
                  },
                  {
                    kind: 'seats_and_payments' as BatchReportKind,
                    title: 'Seat & Payment Summary',
                    desc: `${batchReportData.seat_summary.seats_used}/${batchReportData.seat_summary.seats_total} seats • ${batchReportData.payment_rows.length} payment row(s).`,
                  },
                  {
                    kind: 'waitlist' as BatchReportKind,
                    title: 'Waitlist Queue',
                    desc: `${batchReportData.waitlist_rows.length} student(s) currently on waitlist.`,
                  },
                  {
                    kind: 'schedule_export' as BatchReportKind,
                    title: 'Batch Schedule Export',
                    desc: `${batchReportData.schedule_rows.length} scheduled lessons, classes, assignments & exams.`,
                  },
                ]
              ).map((item) => (
                <div
                  key={item.kind}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={isExportingBatchKey === `${item.kind}:csv`}
                      onClick={() => void handleDownloadBatchReport(item.kind, 'csv')}
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                    >
                      CSV
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={isExportingBatchKey === `${item.kind}:xlsx`}
                      onClick={() => void handleDownloadBatchReport(item.kind, 'xlsx')}
                      leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
                    >
                      Excel (.xlsx)
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ========================================================== */}
      {/* VIEW 1: ONE CARD PER COURSE                                */}
      {/* ========================================================== */}
      {!selectedCourseId ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              {t('admin.reports.courseReportsTitle', { count: courses.length })}
            </h2>
            <span className="text-xs text-slate-400">{t('admin.reports.selectCourseHint')}</span>
          </div>

          {isLoading ? (
            <Card className="p-12 text-center text-xs text-slate-500">{t('admin.reports.loading')}</Card>
          ) : courses.length === 0 ? (
            <Card className="p-12 text-center text-xs text-slate-500">{t('admin.reports.empty')}</Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((c) => {
                const cEnrs = enrollments.filter((e) => e.workshop_id === c.id || e.course_id === c.id);
                const cSubs = submissions.filter((s) => s.assignment?.course_id === c.id);
                const cExms = exams.filter((ex) => ex.examination?.course_id === c.id);
                const cCerts = certificates.filter((cert) => cert.workshop_id === c.id || cert.course_id === c.id);

                return (
                  <Card
                    key={c.id}
                    onClick={() => setSelectedCourseId(c.id)}
                    className="p-6 border-slate-200 dark:border-slate-800 hover:border-brand-500 dark:hover:border-brand-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-400 flex items-center justify-center font-bold text-sm shrink-0 border border-brand-100 dark:border-brand-900/50">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <Badge variant="brand">{getLocalizedCategoryLabel(c.category, t)}</Badge>
                      </div>

                      <div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {c.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                          {c.description || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.reports.studentsLabel')}</span>
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                            {t('admin.reports.enrolledCount', { count: cEnrs.length })}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.reports.submissionsLabel')}</span>
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                            {t('admin.reports.deliveredCount', { count: cSubs.length })}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.reports.examAttemptsLabel')}</span>
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                            {t('admin.reports.recordedCount', { count: cExms.length })}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">{t('admin.reports.certificatesLabel')}</span>
                          <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                            {t('admin.reports.issuedCount', { count: cCerts.length })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-400 pt-1">
                        <span>{t('admin.reports.courseAnalytics')}</span>
                        <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          {t('admin.reports.openReports')} <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Institutional Global Exports */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              {t('admin.reports.allCourseExports')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportGlobalEnrollments}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="justify-start text-xs font-semibold"
              >
                {t('admin.reports.allEnrollments', { count: enrollments.length })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportGlobalSubmissions}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="justify-start text-xs font-semibold"
              >
                {t('admin.reports.allSubmissions', { count: submissions.length })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportGlobalExams}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="justify-start text-xs font-semibold"
              >
                {t('admin.reports.allExams', { count: exams.length })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportGlobalAttendance}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="justify-start text-xs font-semibold"
              >
                {t('admin.reports.allAttendance', { count: attendance.length })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportGlobalCertificates}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="justify-start text-xs font-semibold"
              >
                {t('admin.reports.allCertificates', { count: certificates.length })}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================== */
        /* VIEW 2: SELECTED COURSE REPORTS & ANALYTICS                */
        /* ========================================================== */
        <div className="space-y-6">
          {/* Top Bar with Back and Download Course CSV */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                onClick={() => setSelectedCourseId(null)}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-brand-600 transition-colors w-fit"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('admin.reports.backToAll')}
              </button>

              <Button
                variant="primary"
                size="md"
                onClick={handleExportCourseComprehensive}
                leftIcon={<Download className="w-4 h-4" />}
                className="font-bold shadow-md shadow-brand-600/20"
              >
                {t('admin.reports.downloadCsv')}
              </Button>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="brand">{getLocalizedCategoryLabel(selectedCourse?.category, t)}</Badge>
                  <span className="text-xs text-slate-400">
                    {t('admin.reports.instructorPrefix', { name: selectedCourse?.instructor_name || t('role.admin') })}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  {selectedCourse?.title}
                </h2>
                {selectedCourse?.description && (
                  <p className="text-xs text-slate-500 max-w-3xl">{selectedCourse.description}</p>
                )}
              </div>
            </div>
          </div>

          {/* Course Analytics Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.dashboard.enrolledStudents')}</span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {courseEnrollments.length}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">
                {t('admin.reports.verifiedApprovedCount', { count: courseEnrollments.filter((e) => e.status === 'approved').length })}
              </span>
            </Card>

            <Card className="p-5 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.reports.submissionsLabel')}</span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <FileCheck2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {courseSubmissions.length}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">
                {t('admin.reports.gradedByMentorsCount', { count: courseSubmissions.filter((s) => s.status === 'evaluated').length })}
              </span>
            </Card>

            <Card className="p-5 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.reports.examPassRate')}</span>
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                  <GraduationCap className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {courseExams.length > 0
                  ? `${Math.round((courseExams.filter((ex) => ex.is_passed).length / courseExams.length) * 100)}%`
                  : t('common.na')}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">
                {t('admin.reports.attemptsPassedCount', {
                  passed: courseExams.filter((ex) => ex.is_passed).length,
                  total: courseExams.length,
                })}
              </span>
            </Card>

            <Card className="p-5 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.reports.certificatesLabel')}</span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
                {courseCertificates.length}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">{t('admin.reports.officialCredentials')}</span>
            </Card>
          </div>

          {/* Course-Specific Detailed Export Cards */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              {t('admin.reports.exportDatasetsTitle')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-5 border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {t('admin.reports.cardEnrollmentsTitle')}
                    </h4>
                    <Badge variant="brand">{t('admin.reports.recordsCount', { count: courseEnrollments.length })}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('admin.reports.cardEnrollmentsDesc')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCourseEnrollments}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="font-bold"
                >
                  {t('admin.reports.downloadEnrollmentsCsv')}
                </Button>
              </Card>

              <Card className="p-5 border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {t('admin.reports.cardSubmissionsTitle')}
                    </h4>
                    <Badge variant="brand">{t('admin.reports.recordsCount', { count: courseSubmissions.length })}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('admin.reports.cardSubmissionsDesc')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCourseSubmissions}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="font-bold"
                >
                  {t('admin.reports.downloadSubmissionsCsv')}
                </Button>
              </Card>

              <Card className="p-5 border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {t('admin.reports.cardExamsTitle')}
                    </h4>
                    <Badge variant="brand">{t('admin.reports.recordsCount', { count: courseExams.length })}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('admin.reports.cardExamsDesc')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCourseExams}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="font-bold"
                >
                  {t('admin.reports.downloadExamsCsv')}
                </Button>
              </Card>

              <Card className="p-5 border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {t('admin.reports.cardCertsTitle')}
                    </h4>
                    <Badge variant="brand">{t('admin.reports.recordsCount', { count: courseCertificates.length })}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('admin.reports.cardCertsDesc')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCourseCertificates}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="font-bold"
                >
                  {t('admin.reports.downloadCertsCsv')}
                </Button>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
