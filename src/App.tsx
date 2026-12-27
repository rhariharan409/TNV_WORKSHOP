import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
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

// Instructor Pages
import { InstructorDashboard } from './pages/instructor/Dashboard';
import { InstructorCourses } from './pages/instructor/Courses';
import { InstructorCourseDetail } from './pages/instructor/CourseDetail';
import { InstructorMaterials } from './pages/instructor/Materials';
import { InstructorAssignments } from './pages/instructor/Assignments';
import { InstructorSubmissions } from './pages/instructor/Submissions';
import { InstructorExaminations } from './pages/instructor/Examinations';
import { InstructorAttendance } from './pages/instructor/Attendance';
import { InstructorStudents } from './pages/instructor/Students';
import { InstructorLiveSessions } from './pages/instructor/LiveSessions';

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <GlobalErrorBoundary>
        <AuthProvider>
          <ToastProvider>
            <GlobalErrorToastListener />
            <PermissionsProvider>
              <BrowserRouter>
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
