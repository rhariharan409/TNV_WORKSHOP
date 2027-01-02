import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { syncHeadBrandMetadata } from './hooks/usePageTitle';
import { ToastProvider } from './context/ToastContext';
import { PermissionsProvider } from './context/PermissionsContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { PaidEnrollmentGuard } from './components/common/PaidEnrollmentGuard';
import { HomeGate } from './components/common/HomeGate';
import { ConfigBanner } from './components/common/ConfigBanner';
import {
  GlobalErrorBoundary,
  GlobalErrorToastListener,
} from './components/common/GlobalErrorHandler';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { InstructorLayout } from './layouts/InstructorLayout';

// Public Pages
import { LandingPage } from './pages/LandingPage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { AuthCallback } from './pages/auth/AuthCallback';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { AboutPage } from './pages/AboutPage';
import { PublicAboutPage } from './pages/PublicAboutPage';
import { ContactPage } from './pages/ContactPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';

// Student Pages
import { StudentDashboard } from './pages/student/Dashboard';
import { AvailableCourses } from './pages/student/AvailableCourses';
import { MyCourses } from './pages/student/MyCourses';
import { CourseView } from './pages/student/CourseView';
import { ModuleView } from './pages/student/ModuleView';
import { PaidCourseEnrollPage } from './pages/student/PaidCourseEnrollPage';
import { PaidCoursePayPage } from './pages/student/PaidCoursePayPage';
import { Assignments } from './pages/student/Assignments';
import { AssignmentDetail } from './pages/student/AssignmentDetail';
import { Examinations } from './pages/student/Examinations';
import { ExamTake } from './pages/student/ExamTake';
import { LiveSessions } from './pages/student/LiveSessions';
import { Certificates } from './pages/student/Certificates';
import { Doubts } from './pages/student/Doubts';
import { FeedbackPage } from './pages/student/Feedback';
import { ProfilePage } from './pages/student/Profile';
import { NotificationsPage } from './pages/student/Notifications';
import { BatchCoursesPage } from './pages/student/BatchCoursesPage';
import { BatchDetailPage } from './pages/student/BatchDetailPage';
import { BatchPayPage } from './pages/student/BatchPayPage';
import { MyBatchesPage } from './pages/student/MyBatchesPage';
import { BatchHomePage } from './pages/student/BatchHomePage';
import { BatchCalendarPage } from './pages/student/BatchCalendarPage';
import { BatchAttendancePage } from './pages/student/BatchAttendancePage';
import { BatchCreditsPage } from './pages/student/BatchCreditsPage';
import { BatchCertificatesPage } from './pages/student/BatchCertificatesPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/Dashboard';
import { AdminStudents } from './pages/admin/Students';
import { PaidCourseEnrollmentsPage } from './pages/admin/PaidCourseEnrollments';
import { AdminCourses } from './pages/admin/Courses';
import { AdminCourseCreate } from './pages/admin/CourseCreate';
import { AdminCourseGrades } from './pages/admin/CourseGrades';
import { AdminAssignments } from './pages/admin/Assignments';
import { AdminSubmissions } from './pages/admin/Submissions';
import { AdminExaminations } from './pages/admin/Examinations';
import { AdminLiveSessions } from './pages/admin/LiveSessions';
import { AdminAttendance } from './pages/admin/Attendance';
import { AdminCertificates } from './pages/admin/Certificates';
import { AdminCertificateTemplates } from './pages/admin/CertificateTemplates';
import { AdminFeedback } from './pages/admin/Feedback';
import { AdminInstructors } from './pages/admin/Instructors';
import { AdminAssign } from './pages/admin/Assign';
import { AdminReports } from './pages/admin/Reports';
import { AdminSettingsPage } from './pages/admin/Settings';
import { AdminNotifications } from './pages/admin/Notifications';
import { BatchSchedulerHealthPage } from './pages/admin/BatchSchedulerHealthPage';
import { BatchAdminSectionPage } from './pages/admin/BatchAdminSectionPage';
import { BatchManagementPage } from './pages/admin/BatchManagementPage';
import { BatchApplicantsPage } from './pages/admin/BatchApplicantsPage';
import { BatchSchedulePage } from './pages/admin/BatchSchedulePage';
import { AdminBatchAttendancePage } from './pages/admin/BatchAttendancePage';
import { AdminBatchCreditsPage } from './pages/admin/BatchCreditsPage';
import { AdminBatchCertificatesPage } from './pages/admin/BatchCertificatesPage';

// Instructor Pages
import { InstructorDashboard } from './pages/instructor/Dashboard';
import { InstructorCourses } from './pages/instructor/Courses';
import { InstructorBatchesPage } from './pages/instructor/InstructorBatchesPage';
import { InstructorCourseDetail } from './pages/instructor/CourseDetail';
import { InstructorMaterials } from './pages/instructor/Materials';
import { InstructorAssignments } from './pages/instructor/Assignments';
import { InstructorSubmissions } from './pages/instructor/Submissions';
import { InstructorExaminations } from './pages/instructor/Examinations';
import { InstructorAttendance } from './pages/instructor/Attendance';
import { InstructorStudents } from './pages/instructor/Students';
import { InstructorLiveSessions } from './pages/instructor/LiveSessions';

export function App() {
  const RouteTitleSync: React.FC = () => {
    const { pathname } = useLocation();
    const { t } = useLanguage();

    useEffect(() => {
      const routeTitleMap: Array<[RegExp, string | null]> = [
        [/^\/$/, null],
        [/^\/about/, t('aboutPage.badge')],
        [/^\/login/, t('nav.login')],
        [/^\/register/, t('nav.register')],
        [/^\/verify-certificate/, t('verify.title')],
        [/^\/student\/dashboard/, t('sidebar.student.dashboard')],
        [/^\/student\/available-courses/, t('sidebar.student.availableCourses')],
        [/^\/student\/my-courses/, t('sidebar.student.myCourses')],
        [/^\/student\/assignments/, t('sidebar.student.assignments')],
        [/^\/student\/examinations/, t('sidebar.student.examinations')],
        [/^\/student\/live-sessions/, t('sidebar.student.liveSessions')],
        [/^\/student\/certificates/, t('sidebar.student.certificates')],
        [/^\/student\/doubts/, t('sidebar.student.doubts')],
        [/^\/student\/feedback/, t('sidebar.student.feedback')],
        [/^\/student\/profile/, t('sidebar.student.profile')],
        [/^\/student\/notifications/, t('sidebar.student.notifications')],
        [/^\/student\/batch-courses/, t('sidebar.student.batchCourses')],
        [/^\/student\/my-batches/, t('sidebar.student.myBatches')],
        [/^\/student\/batches\//, t('batch.openBatchHome')],
        [/^\/student\/batch-calendar/, t('sidebar.student.batchCalendar')],
        [/^\/student\/batch-attendance/, t('sidebar.student.batchAttendance')],
        [/^\/student\/batch-credits/, t('sidebar.student.batchCredits')],
        [/^\/student\/batch-certificates/, t('sidebar.student.batchCertificates')],
        [/^\/admin\/batches\/scheduler-health/, t('sidebar.admin.schedulerHealth')],
        [/^\/admin\/batches/, t('sidebar.admin.batchGroup')],
        [/^\/instructor\/batches/, t('sidebar.instructor.myBatches')],
        [/^\/admin\/dashboard/, t('sidebar.admin.dashboard')],
        [/^\/admin\/students/, t('sidebar.admin.students')],
        [/^\/admin\/paid-enrollments/, t('sidebar.admin.paidEnrollments')],
        [/^\/admin\/assign/, t('sidebar.admin.assign')],
        [/^\/admin\/instructors/, t('sidebar.admin.assign')],
        [/^\/admin\/courses\/create/, t('admin.courses.createCourse')],
        [/^\/admin\/courses\/edit/, t('admin.courses.editCourseBtn')],
        [/^\/admin\/courses/, t('sidebar.admin.courses')],
        [/^\/admin\/assignments/, t('sidebar.admin.assignments')],
        [/^\/admin\/submissions/, t('sidebar.admin.submissions')],
        [/^\/admin\/examinations/, t('sidebar.admin.examinations')],
        [/^\/admin\/live-sessions/, t('sidebar.admin.liveSessions')],
        [/^\/admin\/attendance/, t('sidebar.admin.attendance')],
        [/^\/admin\/certificates/, t('sidebar.admin.certificates')],
        [/^\/admin\/certificate-templates/, t('sidebar.admin.certificateTemplates')],
        [/^\/admin\/feedback/, t('sidebar.admin.feedback')],
        [/^\/admin\/notifications/, t('sidebar.admin.notifications')],
        [/^\/admin\/reports/, t('sidebar.admin.reports')],
        [/^\/admin\/settings/, t('sidebar.admin.settings')],
        [/^\/instructor\/dashboard/, t('sidebar.instructor.dashboard')],
        [/^\/instructor\/courses/, t('sidebar.instructor.courses')],
        [/^\/instructor\/materials/, t('sidebar.instructor.materials')],
        [/^\/instructor\/assignments/, t('sidebar.instructor.assignments')],
        [/^\/instructor\/submissions/, t('sidebar.instructor.submissions')],
        [/^\/instructor\/examinations/, t('sidebar.instructor.examinations')],
        [/^\/instructor\/live-sessions/, t('sidebar.instructor.liveSessions')],
        [/^\/instructor\/attendance/, t('sidebar.instructor.attendance')],
        [/^\/instructor\/students/, t('sidebar.instructor.students')],
        [/^\/instructor\/paid-enrollments/, t('sidebar.instructor.paidEnrollments')],
        [/^\/instructor\/notifications/, t('sidebar.instructor.notifications')],
      ];
      const matched = routeTitleMap.find(([regex]) => regex.test(pathname));
      if (matched) {
        syncHeadBrandMetadata(matched[1]);
      } else {
        syncHeadBrandMetadata(null);
      }
    }, [pathname, t]);

    return null;
  };

  return (
    <ThemeProvider>
      <LanguageProvider>
        <GlobalErrorBoundary>
          <AuthProvider>
            <ToastProvider>
              <GlobalErrorToastListener />
              <PermissionsProvider>
                <BrowserRouter>
                  <RouteTitleSync />
                  <Routes>
                    {/* HOME PAGE: Public About page for visitors, role-based dashboard redirect for signed-in users */}
                    <Route path="/" element={<HomeGate />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route path="/complete-registration" element={<Navigate to="/student/dashboard" replace />} />
                    <Route path="/verify-certificate" element={<VerifyCertificatePage />} />
                    <Route path="/verify-certificate/:id" element={<VerifyCertificatePage />} />
                    <Route path="/about" element={<PublicAboutPage />} />
                    <Route path="/contact" element={<Navigate to="/" replace />} />
                    <Route path="/courses" element={<Navigate to="/" replace />} />
                    <Route path="/workshops" element={<Navigate to="/" replace />} />
                    <Route path="/workshops/:id" element={<Navigate to="/" replace />} />

                    {/* DEDICATED 100% FULL-SCREEN STANDALONE LEARNING PORTAL VIEW (No Sidebars / Full Theater View) */}
                    <Route
                      path="/student/courses/:id"
                      element={
                        <ProtectedRoute allowedRoles={['student', 'admin', 'super_admin', 'master_admin']}>
                          <PaidEnrollmentGuard>
                            <CourseView />
                          </PaidEnrollmentGuard>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/student/courses/:id/modules/:moduleId"
                      element={
                        <ProtectedRoute allowedRoles={['student', 'admin', 'super_admin', 'master_admin']}>
                          <PaidEnrollmentGuard>
                            <ModuleView />
                          </PaidEnrollmentGuard>
                        </ProtectedRoute>
                      }
                    />

                    {/* STUDENT PORTAL (Protected, Role: student / admin) */}
                    <Route
                      path="/student"
                      element={
                        <ProtectedRoute allowedRoles={['student', 'admin', 'super_admin', 'master_admin']}>
                          <StudentLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<Navigate to="/student/dashboard" replace />} />
                      <Route path="dashboard" element={<StudentDashboard />} />
                      <Route path="available-courses" element={<AvailableCourses />} />
                      <Route path="courses/:id/enroll" element={<PaidCourseEnrollPage />} />
                      <Route path="courses/:id/pay" element={<PaidCoursePayPage />} />
                      <Route path="my-courses" element={<MyCourses />} />
                      <Route path="assignments" element={<Assignments />} />
                      <Route path="assignments/:id" element={<AssignmentDetail />} />
                      <Route path="examinations" element={<Examinations />} />
                      <Route path="examinations/:id" element={<ExamTake />} />
                      <Route path="live-sessions" element={<LiveSessions />} />
                      <Route path="certificates" element={<Certificates />} />
                      <Route path="doubts" element={<Doubts />} />
                      <Route path="feedback" element={<FeedbackPage />} />
                      <Route path="profile" element={<ProfilePage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="batch-courses" element={<BatchCoursesPage />} />
                      <Route path="batch-courses/:batchId" element={<BatchDetailPage />} />
                      <Route path="batch-courses/:batchId/pay" element={<BatchPayPage />} />
                      <Route path="my-batches" element={<MyBatchesPage />} />
                      <Route path="batches/:batchId" element={<BatchHomePage />} />
                      <Route path="batch-calendar" element={<BatchCalendarPage />} />
                      <Route path="batch-attendance" element={<BatchAttendancePage />} />
                      <Route path="batch-credits" element={<BatchCreditsPage />} />
                      <Route path="batch-certificates" element={<BatchCertificatesPage />} />
                    </Route>

            {/* ADMIN PORTAL (Protected, Role: admin / super_admin / master_admin) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="students" element={<AdminStudents />} />
              <Route
                path="paid-enrollments"
                element={
                  <ProtectedRoute
                    allowedRoles={['admin', 'super_admin', 'master_admin']}
                    requiredPermission="enrollments.view"
                  >
                    <PaidCourseEnrollmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="assign" element={<AdminAssign />} />
              <Route path="instructors" element={<AdminInstructors />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="courses/create" element={<AdminCourseCreate />} />
              <Route path="courses/edit/:courseId" element={<AdminCourseCreate />} />
              <Route path="courses/:courseId/grades" element={<AdminCourseGrades />} />
              <Route path="courses/:id" element={<AdminCourses />} />
              <Route path="assignments" element={<AdminAssignments />} />
              <Route path="submissions" element={<AdminSubmissions />} />
              <Route path="examinations" element={<AdminExaminations />} />
              <Route path="live-sessions" element={<AdminLiveSessions />} />
              <Route path="attendance" element={<AdminAttendance />} />
              <Route path="certificates" element={<AdminCertificates />} />
              <Route path="certificate-templates" element={<AdminCertificateTemplates />} />
              <Route path="feedback" element={<AdminFeedback />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route
                path="batches"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.view">
                    <BatchManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/applicants"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.view">
                    <BatchApplicantsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/schedule"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.view">
                    <BatchSchedulePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/attendance"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.attendance">
                    <AdminBatchAttendancePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/credits"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.credits">
                    <AdminBatchCreditsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/certificates"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.certificates">
                    <AdminBatchCertificatesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="batches/scheduler-health"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'super_admin', 'master_admin']} requiredPermission="batches.scheduler">
                    <BatchSchedulerHealthPage />
                  </ProtectedRoute>
                }
              />
            </Route>

                    {/* INSTRUCTOR PORTAL (Protected, Role: instructor / admin / super_admin / master_admin) */}
                    <Route
                      path="/instructor"
                      element={
                        <ProtectedRoute allowedRoles={['instructor', 'admin', 'super_admin', 'master_admin']}>
                          <InstructorLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<Navigate to="/instructor/dashboard" replace />} />
                      <Route path="dashboard" element={<InstructorDashboard />} />
                      <Route path="courses" element={<InstructorCourses />} />
                      <Route path="courses/:courseId" element={<InstructorCourseDetail />} />
                      <Route path="batches" element={<InstructorBatchesPage />} />
                      <Route path="materials" element={<InstructorMaterials />} />
                      <Route path="assignments" element={<InstructorAssignments />} />
                      <Route path="submissions" element={<InstructorSubmissions />} />
                      <Route path="examinations" element={<InstructorExaminations />} />
                      <Route path="live-sessions" element={<InstructorLiveSessions />} />
                      <Route path="attendance" element={<InstructorAttendance />} />
                      <Route path="students" element={<InstructorStudents />} />
                      <Route
                        path="paid-enrollments"
                        element={
                          <ProtectedRoute
                            allowedRoles={['instructor', 'admin', 'super_admin', 'master_admin']}
                            requiredPermission="enrollments.view"
                          >
                            <PaidCourseEnrollmentsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="notifications" element={<NotificationsPage />} />
                    </Route>

                    {/* Fallback to home */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BrowserRouter>
              </PermissionsProvider>
            </ToastProvider>
          </AuthProvider>
        </GlobalErrorBoundary>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
