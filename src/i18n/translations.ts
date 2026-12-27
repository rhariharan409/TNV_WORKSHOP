import type { SupportedLanguage } from '../lib/localization';

export interface AppTranslationDictionary {
  // Language names & common UI
  'common.language': string;
  'common.selectLanguage': string;
  'common.contentLanguage': string;
  'common.back': string;
  'common.next': string;
  'common.save': string;
  'common.saveDraft': string;
  'common.saveAndPublish': string;
  'common.cancel': string;
  'common.close': string;
  'common.delete': string;
  'common.edit': string;
  'common.preview': string;
  'common.submit': string;
  'common.loading': string;
  'common.search': string;
  'common.all': string;
  'common.free': string;
  'common.paid': string;
  'common.viewAll': string;
  'common.continue': string;
  'common.switchToLight': string;
  'common.switchToDark': string;
  'common.signOut': string;
  'common.openMenu': string;
  'common.closeMenu': string;
  'common.goToPortal': string;
  'common.mainNavigation': string;
  'common.openPortal': string;

  // Public Navbar
  'nav.brandName': string;
  'nav.brandSub': string;
  'nav.about': string;
  'nav.courses': string;
  'nav.howItWorks': string;
  'nav.verifyCertificate': string;
  'nav.faq': string;
  'nav.login': string;
  'nav.register': string;

  // Landing Page Hero & Stats
  'landing.heroSub': string;
  'landing.heroTitle': string;
  'landing.heroDesc': string;
  'landing.startLearning': string;
  'landing.exploreCourses': string;
  'landing.statVolunteers': string;
  'landing.statYouth': string;
  'landing.statTuition': string;
  'landing.statTrained': string;
  'landing.statSource': string;

  // Landing Course Catalog & Book
  'landing.catalogBadge': string;
  'landing.availableCourses': string;
  'landing.catalogSubtitle': string;
  'landing.viewAllCourses': string;
  'book.exploreCourses': string;
  'book.tagline': string;
  'book.intro': string;
  'book.contents': string;
  'book.contentsContinued': string;
  'book.contentsHelp': string;
  'book.courseTag': string;
  'book.insideTag': string;
  'book.whatYouGain': string;
  'book.whatsInside': string;
  'book.instructor': string;
  'book.studentsEnrolled': string;
  'book.sessions': string;
  'book.session': string;
  'book.certificateOnCompletion': string;
  'book.enroll': string;
  'book.openDashboard': string;
  'book.comingSoon': string;
  'book.moreCourses': string;
  'book.moreCoursesDesc': string;
  'book.viewAllLink': string;
  'book.prevPage': string;
  'book.nextPage': string;
  'book.whoIsFor': string;

  // Landing About
  'about.kicker': string;
  'about.translation': string;
  'about.kuralCitation': string;
  'about.bodyPrefix': string;
  'about.trustName': string;
  'about.bodySuffix': string;
  'about.pillar1Title': string;
  'about.pillar1Desc': string;
  'about.pillar2Title': string;
  'about.pillar2Desc': string;
  'about.pillar3Title': string;
  'about.pillar3Desc': string;

  // Landing How It Works, FAQ, Closing
  'how.kicker': string;
  'how.title': string;
  'how.subtitle': string;
  'how.step1Title': string;
  'how.step1Desc': string;
  'how.step2Title': string;
  'how.step2Desc': string;
  'how.step3Title': string;
  'how.step3Desc': string;
  'how.step4Title': string;
  'how.step4Desc': string;
  'how.sampleBadge': string;
  'how.sampleTitle': string;
  'how.sampleSubtitle': string;
  'how.sampleStudent': string;
  'how.sampleCourse': string;
  'how.verifyBoxTitle': string;
  'how.verifyPlaceholder': string;
  'how.verifyButton': string;
  'faq.kicker': string;
  'faq.title': string;
  'faq.q1': string;
  'faq.a1': string;
  'faq.q2': string;
  'faq.a2': string;
  'faq.q3': string;
  'faq.a3': string;
  'faq.q4': string;
  'faq.a4': string;
  'closing.title': string;
  'closing.subtitle': string;
  'closing.helpPrefix': string;
  'closing.helpOr': string;

  // Footer
  'footer.academy': string;
  'footer.tagline': string;
  'footer.programsHeading': string;
  'footer.catalogLink': string;
  'footer.howItWorksLink': string;
  'footer.enrollmentLink': string;
  'footer.partnershipsLink': string;
  'footer.verificationHeading': string;
  'footer.verifyLink': string;
  'footer.studentPortalLink': string;
  'footer.adminPortalLink': string;
  'footer.hubPortalLink': string;
  'footer.contactHeading': string;
  'footer.rightsReserved': string;

  // Auth Pages
  'auth.welcomeBack': string;
  'auth.signInSubtitle': string;
  'auth.joinTitle': string;
  'auth.joinSubtitle': string;
  'auth.alreadySignedIn': string;
  'auth.signInHeading': string;
  'auth.emailLabel': string;
  'auth.passwordLabel': string;
  'auth.signInButton': string;
  'auth.continueWithGoogle': string;
  'auth.connectingGoogle': string;
  'auth.switchAccount': string;
  'auth.newToPortal': string;
  'auth.createStudentAccount': string;
  'auth.studentRegistration': string;
  'auth.alreadyRegistered': string;
  'auth.verifiedGoogleRequired': string;
  'auth.verifiedGoogleDesc': string;

  // Portals & Sidebars & Header
  'portal.adminConsole': string;
  'portal.studentPortal': string;
  'portal.instructorConsole': string;
  'portal.switchToStudent': string;
  'portal.switchToInstructor': string;
  'portal.openAdminConsole': string;
  'portal.studentView': string;
  'portal.instructorView': string;
  'portal.admin': string;
  'header.searchAdmin': string;
  'header.searchInstructor': string;
  'header.searchStudent': string;
  'header.notifications': string;
  'header.noNotifications': string;
  'header.markAllRead': string;
  'header.viewAllNotifications': string;
  'header.myProfile': string;

  // Sidebar items
  'sidebar.admin.dashboard': string;
  'sidebar.admin.courses': string;
  'sidebar.admin.assign': string;
  'sidebar.admin.students': string;
  'sidebar.admin.paidEnrollments': string;
  'sidebar.admin.assignments': string;
  'sidebar.admin.submissions': string;
  'sidebar.admin.examinations': string;
  'sidebar.admin.liveSessions': string;
  'sidebar.admin.attendance': string;
  'sidebar.admin.certificates': string;
  'sidebar.admin.certificateTemplates': string;
  'sidebar.admin.feedback': string;
  'sidebar.admin.notifications': string;
  'sidebar.admin.reports': string;
  'sidebar.admin.settings': string;

  'sidebar.student.dashboard': string;
  'sidebar.student.availableCourses': string;
  'sidebar.student.myCourses': string;
  'sidebar.student.assignments': string;
  'sidebar.student.examinations': string;
  'sidebar.student.liveSessions': string;
  'sidebar.student.certificates': string;
  'sidebar.student.doubts': string;
  'sidebar.student.feedback': string;
  'sidebar.student.profile': string;
  'sidebar.student.notifications': string;

  'sidebar.instructor.dashboard': string;
  'sidebar.instructor.courses': string;
  'sidebar.instructor.students': string;
  'sidebar.instructor.paidEnrollments': string;
  'sidebar.instructor.assignments': string;
  'sidebar.instructor.submissions': string;
  'sidebar.instructor.examinations': string;
  'sidebar.instructor.liveSessions': string;
  'sidebar.instructor.attendance': string;
  'sidebar.instructor.materials': string;
  'sidebar.instructor.notifications': string;

  // Student Screens
  'student.dashboard.title': string;
  'student.dashboard.enrolledCourses': string;
  'student.dashboard.completedCourses': string;
  'student.dashboard.certificatesEarned': string;
  'student.dashboard.exploreCatalog': string;
  'student.courses.availableTitle': string;
  'student.courses.availableSubtitle': string;
  'student.courses.myTitle': string;
  'student.courses.mySubtitle': string;
  'student.courses.noCourses': string;
  'student.courses.browseCourses': string;
  'student.courses.enrollNow': string;
  'student.courses.continueLearning': string;
  'student.courses.verificationPending': string;
  'student.courses.viewSyllabus': string;
  'student.courses.modules': string;
  'student.courses.lessons': string;
  'student.courseView.lectures': string;
  'student.courseView.aboutCourse': string;
  'student.courseView.myGrade': string;
  'student.courseView.announcements': string;
  'student.courseView.bookmarks': string;
  'student.courseView.qa': string;
  'student.courseView.backToCourses': string;
  'student.courseView.markComplete': string;
  'student.courseView.completed': string;
  'student.courseView.submitQuiz': string;
  'student.courseView.finalExam': string;
  'student.exams.title': string;
  'student.exams.subtitle': string;
  'student.exams.startExam': string;
  'student.exams.resumeExam': string;
  'student.exams.submitExam': string;
  'student.exams.previous': string;
  'student.exams.nextQuestion': string;
  'student.exams.flagReview': string;
  'student.exams.timeRemaining': string;
  'student.exams.questionOf': string;
  'student.certificates.title': string;
  'student.certificates.subtitle': string;
  'student.certificates.downloadPdf': string;
  'student.certificates.print': string;
  'student.certificates.verifyPublicly': string;
  'verify.badge': string;
  'verify.title': string;
  'verify.subtitle': string;
  'verify.placeholder': string;
  'verify.button': string;

  // Admin Authoring & Course / Exam Builder
  'admin.authoring.bannerTitle': string;
  'admin.authoring.bannerDesc': string;
  'admin.authoring.editingIn': string;
  'admin.authoring.fallbackHint': string;
  'admin.authoring.translationsSaved': string;
  'admin.courses.title': string;
  'admin.courses.subtitle': string;
  'admin.courses.createCourse': string;
  'admin.courseCreate.createTitle': string;
  'admin.courseCreate.editTitle': string;
  'admin.courseCreate.step1': string;
  'admin.courseCreate.step2': string;
  'admin.courseCreate.step3': string;
  'admin.courseCreate.step4': string;
  'admin.courseCreate.step5': string;
  'admin.courseCreate.courseTitleLabel': string;
  'admin.courseCreate.courseDescLabel': string;
  'admin.courseCreate.instructorLabel': string;
  'admin.courseCreate.placeLabel': string;
  'admin.courseCreate.moduleTitleLabel': string;
  'admin.courseCreate.sessionTitleLabel': string;
  'admin.courseCreate.examTitleLabel': string;
  'admin.courseCreate.questionPromptLabel': string;
  'admin.courseCreate.addQuestion': string;
  'admin.courseCreate.updateQuestion': string;
  'admin.exams.title': string;
  'admin.exams.subtitle': string;
  'admin.exams.createExam': string;
  'admin.exams.manageQuestions': string;
  'admin.exams.questionBank': string;
  'admin.exams.addQuestionTab': string;
  'admin.exams.csvImportTab': string;
  'admin.exams.optionA': string;
  'admin.exams.optionB': string;
  'admin.exams.optionC': string;
  'admin.exams.optionD': string;
  'admin.exams.saveQuestion': string;

  // Roles & Status Display Labels
  'role.master_admin': string;
  'role.super_admin': string;
  'role.admin': string;
  'role.admin_assistant': string;
  'role.instructor': string;
  'role.student': string;
  'role.enrolledStudent': string;
  'role.courseInstructor': string;
  'role.academyAdministrator': string;

  'status.approved': string;
  'status.verified': string;
  'status.evaluated': string;
  'status.present': string;
  'status.resolved': string;
  'status.replied': string;
  'status.awaiting_proof': string;
  'status.pending_review': string;
  'status.payment_pending': string;
  'status.payment_verification_pending': string;
  'status.pending': string;
  'status.under_review': string;
  'status.in_progress': string;
  'status.open': string;
  'status.late': string;
  'status.rejected': string;
  'status.suspended': string;
  'status.absent': string;
  'status.timed_out': string;
  'status.expired': string;
  'status.registered': string;
  'status.submitted': string;
  'status.excused': string;
  'status.active': string;
  'status.completed': string;
  'status.not_started': string;
  'status.draft': string;
  'status.published': string;
  'status.eligible': string;
  'status.pendingCompleteModules': string;
  'status.pendingPassExam': string;

  // Extended Common, Header, Sidebar & Controls
  'common.light': string;
  'common.dark': string;
  'common.logOut': string;
  'common.closeDialog': string;
  'common.done': string;
  'common.learning': string;
  'common.na': string;
  'header.notifCourse': string;
  'header.notifLiveSession': string;
  'header.notifMaterial': string;
  'header.notifAssignment': string;
  'header.notifAcademic': string;
  'header.notifAnnouncement': string;
  'header.justNow': string;
  'header.minutesAgo': string;
  'header.hoursAgo': string;
  'header.daysAgo': string;
  'header.adminDashboard': string;
  'header.coursesModules': string;
  'header.scheduleLiveSession': string;
  'header.submissionsGrading': string;
  'header.viewStudentPerspective': string;
  'header.instructorDashboard': string;
  'header.myAssignedCourses': string;
  'header.learningMaterials': string;
  'header.examinations': string;

  // Master Admin / Admin Dashboard
  'admin.dashboard.greeting': string;
  'admin.dashboard.welcome': string;
  'admin.dashboard.activeAdminBadge': string;
  'admin.dashboard.overviewBadge': string;
  'admin.dashboard.createCourse': string;
  'admin.dashboard.enrolledStudentsBtn': string;
  'admin.dashboard.publishedCourses': string;
  'admin.dashboard.totalCurriculaSingular': string;
  'admin.dashboard.totalCurriculaPlural': string;
  'admin.dashboard.enrolledStudents': string;
  'admin.dashboard.activeEnrollmentsSingular': string;
  'admin.dashboard.activeEnrollmentsPlural': string;
  'admin.dashboard.pendingEvaluations': string;
  'admin.dashboard.awaitingGradeSingular': string;
  'admin.dashboard.awaitingGradePlural': string;
  'admin.dashboard.certificatesIssued': string;
  'admin.dashboard.trackCompletionsSingular': string;
  'admin.dashboard.trackCompletionsPlural': string;
  'admin.dashboard.courseOverviewBadge': string;
  'admin.dashboard.courseOverviewTitle': string;
  'admin.dashboard.courseOverviewSubtitle': string;
  'admin.dashboard.noCoursesEmpty': string;
  'admin.dashboard.createCourseCta': string;
  'admin.dashboard.loadingActivity': string;
  'admin.dashboard.telemetryEnrolled': string;
  'admin.dashboard.telemetrySubmitted': string;
  'admin.dashboard.telemetryAttempts': string;
  'admin.dashboard.telemetryCompleted': string;
  'admin.dashboard.studentsEnrolledHeading': string;
  'admin.dashboard.colStudent': string;
  'admin.dashboard.colProgress': string;
  'admin.dashboard.colAssignments': string;
  'admin.dashboard.colExams': string;
  'admin.dashboard.colEligibility': string;
  'admin.dashboard.colEnrolledOn': string;
  'admin.dashboard.noEnrolledStudents': string;
  'admin.dashboard.submittedCount': string;
  'admin.dashboard.passedBenchmark': string;
  'admin.dashboard.needsRetake': string;
  'admin.dashboard.pendingAttempt': string;
  'admin.dashboard.noExamTrack': string;
  'admin.dashboard.reviewIssueCert': string;

  // Instructor Dashboard
  'instructor.dashboard.greeting': string;
  'instructor.dashboard.facultyLabel': string;
  'instructor.dashboard.consoleBadge': string;
  'instructor.dashboard.assignedBadge': string;
  'instructor.dashboard.gradeSubmissionsBtn': string;
  'instructor.dashboard.uploadMaterialsBtn': string;
  'instructor.dashboard.totalCoursesCreatedSingular': string;
  'instructor.dashboard.totalCoursesCreatedPlural': string;
  'instructor.dashboard.noPendingSubmissions': string;
  'instructor.dashboard.certificatesExams': string;
  'instructor.dashboard.examAttemptsCompletedSingular': string;
  'instructor.dashboard.examAttemptsCompletedPlural': string;
  'instructor.dashboard.courseOverviewSubtitle': string;
  'instructor.dashboard.noAssignedTitle': string;
  'instructor.dashboard.noAssignedDesc': string;
  'instructor.dashboard.myAssignedCoursesTitle': string;
  'instructor.dashboard.noAssignedEmptyTitle': string;
  'instructor.dashboard.noAssignedEmptyDesc': string;
  'instructor.dashboard.pendingRequestSingular': string;
  'instructor.dashboard.pendingRequestPlural': string;
  'instructor.dashboard.requestAssignmentBtn': string;
  'instructor.dashboard.cardStudents': string;
  'instructor.dashboard.cardPendingSubs': string;
  'instructor.dashboard.manageCourseTabs': string;
  'instructor.dashboard.quickAssignmentsTitle': string;
  'instructor.dashboard.quickAssignmentsDesc': string;
  'instructor.dashboard.quickExamsTitle': string;
  'instructor.dashboard.quickExamsDesc': string;
  'instructor.dashboard.quickAttendanceTitle': string;
  'instructor.dashboard.quickAttendanceDesc': string;
  'instructor.dashboard.requestModalTitle': string;
  'instructor.dashboard.requestModalDesc': string;
  'instructor.dashboard.selectCourseLabel': string;
  'instructor.dashboard.loadingCourses': string;
  'instructor.dashboard.messageAdminLabel': string;
  'instructor.dashboard.messageAdminPlaceholder': string;
  'instructor.dashboard.submitting': string;
  'instructor.dashboard.submitRequest': string;

  // Student Dashboard, Profile, Doubts & Notifications
  'student.dashboard.greeting': string;
  'student.dashboard.welcome': string;
  'student.dashboard.batchLabel': string;
  'student.dashboard.joinCommunity': string;
  'student.dashboard.milestonesTitle': string;
  'student.dashboard.activeProgressBadge': string;
  'student.dashboard.milestoneEnrolled': string;
  'student.dashboard.milestoneAttendance': string;
  'student.dashboard.milestoneAssignments': string;
  'student.dashboard.milestoneExam': string;
  'student.dashboard.milestoneCert': string;
  'student.dashboard.statusActiveCount': string;
  'student.dashboard.statusAttendedCount': string;
  'student.dashboard.statusAllCompleted': string;
  'student.dashboard.statusPendingCount': string;
  'student.dashboard.statusNotRequired': string;
  'student.dashboard.statusPassed': string;
  'student.dashboard.statusRemainingCount': string;
  'student.dashboard.statusIssuedVerified': string;
  'student.dashboard.statusInProgress': string;
  'student.dashboard.cardProgressSummary': string;
  'student.dashboard.overallProgress': string;
  'student.dashboard.sessionsCompletedCount': string;
  'student.dashboard.pendingTasks': string;
  'student.dashboard.upcomingExamSingular': string;
  'student.dashboard.upcomingExamPlural': string;
  'student.dashboard.certificatesCard': string;
  'student.dashboard.viewCredentialsLink': string;
  'student.dashboard.completeSessionsUnlock': string;
  'student.dashboard.activeCoursesHeading': string;
  'student.dashboard.viewAllEnrolled': string;
  'student.dashboard.resubmitPayment': string;
  'student.dashboard.continueCourse': string;
  'student.dashboard.courseProgress': string;
  'student.dashboard.sessionsLabel': string;
  'student.dashboard.certificateStatus': string;
  'student.dashboard.certificateIssued': string;
  'student.dashboard.publishedCatalogTitle': string;
  'student.dashboard.publishedCatalogDesc': string;
  'student.dashboard.viewFullDirectory': string;
  'student.dashboard.publishedTrackBadge': string;
  'student.dashboard.noPublishedCourses': string;
  'student.dashboard.upcomingLiveTitle': string;
  'student.dashboard.viewSchedule': string;
  'student.dashboard.noUpcomingLive': string;
  'student.dashboard.liveNow': string;
  'student.dashboard.ended': string;
  'student.dashboard.upcoming': string;
  'student.dashboard.joinLiveClass': string;
  'student.dashboard.sessionEnded': string;
  'student.dashboard.opensAt': string;
  'student.dashboard.technicalExamHeading': string;
  'student.dashboard.alreadySubmitted': string;
  'student.dashboard.durationMins': string;
  'student.dashboard.passingMarks': string;
  'student.dashboard.viewCertificate': string;
  'student.dashboard.noAttemptsLeft': string;
  'student.dashboard.resumeExam': string;
  'student.dashboard.retakeExamLeft': string;
  'student.dashboard.lockedSessionsDone': string;
  'student.dashboard.startExam': string;
  'student.dashboard.noScheduledExams': string;
  'student.dashboard.topLearners': string;
  'student.dashboard.viewFullLeaderboard': string;
  'student.dashboard.noLeaderboardYet': string;
  'student.dashboard.youTag': string;
  'student.dashboard.yourOverallRank': string;
  'student.dashboard.recentAnnouncements': string;
  'student.dashboard.noAnnouncementsYet': string;

  'student.profile.badge': string;
  'student.profile.title': string;
  'student.profile.subtitle': string;
  'student.profile.savedMsg': string;
  'student.profile.fullNameLabel': string;
  'student.profile.phoneLabel': string;
  'student.profile.collegeLabel': string;
  'student.profile.deptLabel': string;
  'student.profile.yearLabel': string;
  'student.profile.leaderboardLabel': string;
  'student.profile.leaderboardDesc': string;
  'student.profile.saveBtn': string;

  'student.doubts.badge': string;
  'student.doubts.title': string;
  'student.doubts.subtitle': string;
  'student.doubts.whatsappTitle': string;
  'student.doubts.whatsappDesc': string;
  'student.doubts.joinWhatsappBtn': string;
  'student.doubts.whatsappFooter': string;
  'student.doubts.emailTitle': string;
  'student.doubts.emailDesc': string;
  'student.doubts.helplineTitle': string;
  'student.doubts.helplineDesc': string;

  'notifications.studentTitle': string;
  'notifications.adminTitle': string;
  'notifications.studentSubtitle': string;
  'notifications.adminSubtitle': string;
  'notifications.unreadCount': string;
  'notifications.markAllRead': string;
  'notifications.emptyStudent': string;
  'notifications.emptyAdmin': string;
  'notifications.openLink': string;
  'notifications.goToLink': string;
  'notifications.markRead': string;
  'notifications.detailsTitle': string;
  'notifications.typeSuffix': string;

  // Public Verify & Forgot Password
  'verify.officialVerified': string;
  'verify.validActive': string;
  'verify.recipientName': string;
  'verify.credentialStatus': string;
  'verify.courseProgramTitle': string;
  'verify.overallScoreGrade': string;
  'verify.issueDate': string;
  'verify.signatory': string;
  'verify.downloadOfficialPdf': string;
  'verify.invalidTitle': string;
  'verify.invalidDesc': string;

  'auth.forgot.title': string;
  'auth.forgot.subtitle': string;
  'auth.forgot.invalidEmail': string;
  'auth.forgot.sentDesc': string;
  'auth.forgot.backSignIn': string;
  'auth.forgot.emailLabel': string;
  'auth.forgot.sendBtn': string;
  'auth.forgot.returnLogin': string;

  // Additional Common & Status Labels
  'common.course': string;
  'common.student': string;
  'common.flexible': string;
  'common.clear': string;
  'common.actions': string;
  'common.noFile': string;
  'common.dismiss': string;
  'common.view': string;
  'status.passed': string;
  'status.failed': string;
  'status.closed': string;
  'status.fulfilled': string;

  // Admin: Students & Bulk Add
  'admin.students.title': string;
  'admin.students.subtitle': string;
  'admin.students.enrolledCount': string;
  'admin.students.bulkAddBtn': string;
  'admin.students.searchPlaceholder': string;
  'admin.students.allCourses': string;
  'admin.students.allStatuses': string;
  'admin.students.statusActive': string;
  'admin.students.statusCompleted': string;
  'admin.students.statusPending': string;
  'admin.students.colStudent': string;
  'admin.students.colCollegeContact': string;
  'admin.students.colCourses': string;
  'admin.students.colTracks': string;
  'admin.students.colEnrolledDate': string;
  'admin.students.colActions': string;
  'admin.students.loading': string;
  'admin.students.empty': string;
  'admin.students.noPhone': string;
  'admin.students.courseSingular': string;
  'admin.students.coursePlural': string;
  'admin.students.inspectProgress': string;
  'admin.students.modalTitle': string;
  'admin.students.modalDesc': string;
  'admin.students.emailLabel': string;
  'admin.students.phoneLabel': string;
  'admin.students.collegeLabel': string;
  'admin.students.tracksLabel': string;
  'admin.students.breakdownTitle': string;
  'admin.students.enrolledOnLabel': string;
  'admin.students.progressLabel': string;
  'admin.students.badgeCompleted': string;
  'admin.students.badgeInProgress': string;

  'admin.bulkStudents.title': string;
  'admin.bulkStudents.desc': string;
  'admin.bulkStudents.uploadAnother': string;
  'admin.bulkStudents.createBtn': string;
  'admin.bulkStudents.step1Title': string;
  'admin.bulkStudents.step1Desc': string;
  'admin.bulkStudents.downloadCsv': string;
  'admin.bulkStudents.downloadExcel': string;
  'admin.bulkStudents.selectedFile': string;
  'admin.bulkStudents.supportedFormats': string;
  'admin.bulkStudents.validating': string;
  'admin.bulkStudents.chooseDifferent': string;
  'admin.bulkStudents.uploadFile': string;
  'admin.bulkStudents.totalParsed': string;
  'admin.bulkStudents.validReady': string;
  'admin.bulkStudents.invalidExists': string;
  'admin.bulkStudents.step2Title': string;
  'admin.bulkStudents.tabAll': string;
  'admin.bulkStudents.tabReady': string;
  'admin.bulkStudents.tabIssues': string;
  'admin.bulkStudents.colRow': string;
  'admin.bulkStudents.colFullName': string;
  'admin.bulkStudents.colEmail': string;
  'admin.bulkStudents.colCollegeDept': string;
  'admin.bulkStudents.colValidation': string;
  'admin.bulkStudents.missing': string;
  'admin.bulkStudents.ready': string;
  'admin.bulkStudents.studentsAdded': string;
  'admin.bulkStudents.failedSkipped': string;
  'admin.bulkStudents.downloadFailedCsv': string;
  'admin.bulkStudents.addedAccounts': string;
  'admin.bulkStudents.failedRowsTitle': string;

  // Admin: Paid Course Enrollments
  'admin.paid.title': string;
  'admin.paid.subtitleCanApprove': string;
  'admin.paid.subtitleViewOnly': string;
  'admin.paid.exportCsv': string;
  'admin.paid.tabPending': string;
  'admin.paid.tabApproved': string;
  'admin.paid.tabRejected': string;
  'admin.paid.searchPlaceholder': string;
  'admin.paid.allCourses': string;
  'admin.paid.colStudent': string;
  'admin.paid.colContact': string;
  'admin.paid.colCourse': string;
  'admin.paid.colExpected': string;
  'admin.paid.colRefUtr': string;
  'admin.paid.colSubmitted': string;
  'admin.paid.colScreenshot': string;
  'admin.paid.colStatus': string;
  'admin.paid.colApprovedInfo': string;
  'admin.paid.colActions': string;
  'admin.paid.loading': string;
  'admin.paid.empty': string;
  'admin.paid.noPhone': string;
  'admin.paid.awaitingReview': string;
  'admin.paid.verifiedAdmin': string;
  'admin.paid.verifyApproveBtn': string;
  'admin.paid.rejectBtn': string;
  'admin.paid.proofModalTitle': string;
  'admin.paid.approveModalTitle': string;
  'admin.paid.approveModalDesc': string;
  'admin.paid.bankWarning': string;
  'admin.paid.expectedAmountLabel': string;
  'admin.paid.refCodeLabel': string;
  'admin.paid.utrLabel': string;
  'admin.paid.receivedAmountLabel': string;
  'admin.paid.notesLabel': string;
  'admin.paid.notesPlaceholder': string;
  'admin.paid.rejectCorrectionBtn': string;
  'admin.paid.confirmCheckbox': string;
  'admin.paid.approveUnlockBtn': string;
  'admin.paid.rejectModalTitle': string;
  'admin.paid.rejectModalDesc': string;
  'admin.paid.rejectReasonLabel': string;
  'admin.paid.rejectReasonPlaceholder': string;
  'admin.paid.confirmRejectBtn': string;

  // Admin: Settings & RBAC
  'admin.settings.badge': string;
  'admin.settings.title': string;
  'admin.settings.subtitle': string;
  'admin.settings.savedMsg': string;
  'admin.settings.invalidEmail': string;
  'admin.settings.whatsappTitle': string;
  'admin.settings.whatsappDesc': string;
  'admin.settings.whatsappLabel': string;
  'admin.settings.whatsappHelper': string;
  'admin.settings.paymentTitle': string;
  'admin.settings.paymentDesc': string;
  'admin.settings.upiLabel': string;
  'admin.settings.accountNameLabel': string;
  'admin.settings.bankNameLabel': string;
  'admin.settings.accountNoLabel': string;
  'admin.settings.ifscLabel': string;
  'admin.settings.qrUrlLabel': string;
  'admin.settings.certTitle': string;
  'admin.settings.certDesc': string;
  'admin.settings.signatoryNameLabel': string;
  'admin.settings.signatoryTitleLabel': string;
  'admin.settings.helplineTitle': string;
  'admin.settings.helplineDesc': string;
  'admin.settings.supportEmailLabel': string;
  'admin.settings.supportPhoneLabel': string;
  'admin.settings.saveBtn': string;

  'admin.rbac.title': string;
  'admin.rbac.subtitle': string;
  'admin.rbac.loading': string;
  'admin.rbac.synced': string;
  'admin.rbac.default': string;
  'admin.rbac.yourRole': string;
  'admin.rbac.refresh': string;
  'admin.rbac.chain': string;
  'admin.rbac.yourSession': string;
  'admin.rbac.direct': string;
  'admin.rbac.effective': string;
  'admin.rbac.hideInherited': string;
  'admin.rbac.showInherited': string;
  'admin.rbac.canManage': string;
  'admin.rbac.yourPermissions': string;

  // Admin: Feedback & Notes Requests
  'admin.feedback.title': string;
  'admin.feedback.subtitle': string;
  'admin.feedback.tabComplaints': string;
  'admin.feedback.tabNotes': string;
  'admin.feedback.newCount': string;
  'admin.feedback.colStudent': string;
  'admin.feedback.colCategory': string;
  'admin.feedback.colSubjectDetails': string;
  'admin.feedback.colDate': string;
  'admin.feedback.colStatus': string;
  'admin.feedback.colAction': string;
  'admin.feedback.colCourseSession': string;
  'admin.feedback.colRequestNote': string;
  'admin.feedback.colActions': string;
  'admin.feedback.emptyComplaints': string;
  'admin.feedback.emptyNotes': string;
  'admin.feedback.attachment': string;
  'admin.feedback.replyResolve': string;
  'admin.feedback.notesSent': string;
  'admin.feedback.fulfillReply': string;
  'admin.feedback.replyLabel': string;
  'admin.feedback.respondModalTitle': string;
  'admin.feedback.respondModalDesc': string;
  'admin.feedback.attachedFiles': string;
  'admin.feedback.ticketStatusLabel': string;
  'admin.feedback.responseLabel': string;
  'admin.feedback.responsePlaceholder': string;
  'admin.feedback.saveDeliverBtn': string;
  'admin.feedback.statusReplied': string;
  'admin.feedback.statusResolved': string;
  'admin.feedback.statusInProgress': string;
  'admin.feedback.statusClosed': string;
  'admin.feedback.statusOpen': string;
  'admin.feedback.notesModalTitle': string;
  'admin.feedback.notesModalDesc': string;
  'admin.feedback.sessionLabel': string;
  'admin.feedback.studentRequestLabel': string;
  'admin.feedback.notesReplyLabel': string;
  'admin.feedback.notesReplyPlaceholder': string;
  'admin.feedback.sendNotesBtn': string;

  // Admin: Reports & Analytics
  'admin.reports.title': string;
  'admin.reports.subtitle': string;
  'admin.reports.downloadReport': string;
  'admin.reports.courseReportsTitle': string;
  'admin.reports.selectCourseHint': string;
  'admin.reports.loading': string;
  'admin.reports.empty': string;
  'admin.reports.studentsLabel': string;
  'admin.reports.enrolledCount': string;
  'admin.reports.submissionsLabel': string;
  'admin.reports.deliveredCount': string;
  'admin.reports.examAttemptsLabel': string;
  'admin.reports.recordedCount': string;
  'admin.reports.certificatesLabel': string;
  'admin.reports.issuedCount': string;
  'admin.reports.courseAnalytics': string;
  'admin.reports.openReports': string;
  'admin.reports.allCourseExports': string;
  'admin.reports.allEnrollments': string;
  'admin.reports.allSubmissions': string;
  'admin.reports.allExams': string;
  'admin.reports.allAttendance': string;
  'admin.reports.allCertificates': string;
  'admin.reports.backToAll': string;
  'admin.reports.downloadCsv': string;
  'admin.reports.instructorPrefix': string;
  'admin.reports.verifiedApprovedCount': string;
  'admin.reports.gradedByMentorsCount': string;
  'admin.reports.examPassRate': string;
  'admin.reports.attemptsPassedCount': string;
  'admin.reports.officialCredentials': string;
  'admin.reports.exportDatasetsTitle': string;
  'admin.reports.recordsCount': string;
  'admin.reports.cardEnrollmentsTitle': string;
  'admin.reports.cardEnrollmentsDesc': string;
  'admin.reports.downloadEnrollmentsCsv': string;
  'admin.reports.cardSubmissionsTitle': string;
  'admin.reports.cardSubmissionsDesc': string;
  'admin.reports.downloadSubmissionsCsv': string;
  'admin.reports.cardExamsTitle': string;
  'admin.reports.cardExamsDesc': string;
  'admin.reports.downloadExamsCsv': string;
  'admin.reports.cardCertsTitle': string;
  'admin.reports.cardCertsDesc': string;
  'admin.reports.downloadCertsCsv': string;

  // Admin: Courses & Grades
  'admin.courses.tabMain': string;
  'admin.courses.tabPublished': string;
  'admin.courses.noDraftTitle': string;
  'admin.courses.noDraftPublishedDesc': string;
  'admin.courses.noDraftEmptyDesc': string;
  'admin.courses.createNowBtn': string;
  'admin.courses.viewPublishedBtn': string;
  'admin.courses.noPublishedTitle': string;
  'admin.courses.noPublishedDesc': string;
  'admin.courses.goToMainBtn': string;
  'admin.courses.paidBadge': string;
  'admin.courses.freeBadge': string;
  'admin.courses.curriculumLabel': string;
  'admin.courses.modulesSessionsCount': string;
  'admin.courses.enrolledStudentsLabel': string;
  'admin.courses.activeStudentsCount': string;
  'admin.courses.createdOnLabel': string;
  'admin.courses.editCourseBtn': string;
  'admin.courses.gradesBtn': string;
  'admin.courses.leaderboardBtn': string;
  'admin.courses.unpublishBtn': string;
  'admin.courses.publishBtn': string;

  'admin.grades.backToCourses': string;
  'admin.grades.courseNotAssigned': string;
  'admin.grades.courseNotAssignedDesc': string;
  'admin.grades.returnMyCourses': string;
  'admin.grades.loadingCourse': string;
  'admin.grades.gradesTabSubtitle': string;
  'admin.grades.panelTitle': string;
  'admin.grades.panelSubtitle': string;
  'admin.grades.gradingSettingsBtn': string;
  'admin.grades.kpiEnrolledStudents': string;
  'admin.grades.finalizedCount': string;
  'admin.grades.kpiAverageScore': string;
  'admin.grades.weightedScore': string;
  'admin.grades.kpiPassingRate': string;
  'admin.grades.meetingPassMark': string;
  'admin.grades.kpiConfiguredWeights': string;
  'admin.grades.weightsSummary': string;
  'admin.grades.passMarkLabel': string;
  'admin.grades.searchStudentPlaceholder': string;
  'admin.grades.allStatuses': string;
  'admin.grades.statusPassedOnly': string;
  'admin.grades.statusFailedOnly': string;
  'admin.grades.statusProvisional': string;
  'admin.grades.statusFinalized': string;
  'admin.grades.allGradeLetters': string;
  'admin.grades.gradeOption': string;
  'admin.grades.calculating': string;
  'admin.grades.noMatchingTitle': string;
  'admin.grades.noMatchingDesc': string;
  'admin.grades.colExam': string;
  'admin.grades.colQuizzes': string;
  'admin.grades.colAttendance': string;
  'admin.grades.colFinalScore': string;
  'admin.grades.colGrade': string;
  'admin.grades.notAttempted': string;
  'admin.grades.notCounted': string;
  'admin.grades.attendFinalExam': string;
  'admin.grades.finalExamPending': string;
  'admin.grades.provisional': string;
  'admin.grades.modalTitle': string;
  'admin.grades.modalDesc': string;
  'admin.grades.componentWeightsTitle': string;
  'admin.grades.totalPercentLabel': string;
  'admin.grades.examsPct': string;
  'admin.grades.assignmentsPct': string;
  'admin.grades.quizzesPct': string;
  'admin.grades.attendancePct': string;
  'admin.grades.gradeBandsTitle': string;
  'admin.grades.resetDefaultsBtn': string;
  'admin.grades.saveSettingsBtn': string;

  // Admin: Role & Course Assignment + Instructors
  'admin.assign.title': string;
  'admin.assign.subtitle': string;
  'admin.assign.tabInstructors': string;
  'admin.assign.tabAdmins': string;
  'admin.assign.tabSuperAdmins': string;
  'admin.assign.adminsNote': string;
  'admin.assign.assignNewAdminBtn': string;
  'admin.assign.activeAdmins': string;
  'admin.assign.courseScopedAdmins': string;
  'admin.assign.courseAssignments': string;
  'admin.assign.activeCourseAdminLinks': string;
  'admin.assign.eligibleUsers': string;
  'admin.assign.studentsInstructorsAvailable': string;
  'admin.assign.searchAdminsPlaceholder': string;
  'admin.assign.loadingAdmins': string;
  'admin.assign.noAdminsTitle': string;
  'admin.assign.noAdminsDesc': string;
  'admin.assign.noCoursesAssignedYet': string;
  'admin.assign.manageCoursesCount': string;
  'admin.assign.revokeRoleBtn': string;
  'admin.assign.masterOnlyTitle': string;
  'admin.assign.masterOnlyDesc': string;
  'admin.assign.assignSuperAdminBtn': string;
  'admin.assign.activeSuperAdmins': string;
  'admin.assign.fullAccessStaff': string;
  'admin.assign.eligibleSaDesc': string;
  'admin.assign.searchSaPlaceholder': string;
  'admin.assign.loadingSa': string;
  'admin.assign.noSaTitle': string;
  'admin.assign.noSaDesc': string;
  'admin.assign.modalAssignAdminTitle': string;
  'admin.assign.step1SelectUser': string;
  'admin.assign.searchNameEmailPlaceholder': string;
  'admin.assign.noEligibleUsers': string;
  'admin.assign.step2AssignCourses': string;
  'admin.assign.confirmAssignAdminBtn': string;
  'admin.assign.assigning': string;
  'admin.assign.modalManageAdminTitle': string;
  'admin.assign.modalManageAdminDesc': string;
  'admin.assign.saveCourseAssignmentsBtn': string;
  'admin.assign.saving': string;
  'admin.assign.modalAssignSaTitle': string;
  'admin.assign.modalAssignSaDesc': string;
  'admin.assign.confirmSaBtn': string;
  'admin.assign.modalRevokeTitle': string;
  'admin.assign.confirmRevokeQ': string;
  'admin.assign.confirmRevokeDesc': string;
  'admin.assign.confirmRevokeBtn': string;
  'admin.assign.revoking': string;

  'admin.instructors.embeddedDesc': string;
  'admin.instructors.restrictedDesc': string;
  'admin.instructors.promoteBtn': string;
  'admin.instructors.title': string;
  'admin.instructors.subtitle': string;
  'admin.instructors.kpiActiveInstructors': string;
  'admin.instructors.kpiAuthorizedFaculty': string;
  'admin.instructors.kpiAssignedCourses': string;
  'admin.instructors.kpiWithFaculty': string;
  'admin.instructors.kpiEligibleStudents': string;
  'admin.instructors.kpiAvailablePromote': string;
  'admin.instructors.tabActiveFaculty': string;
  'admin.instructors.tabRequests': string;
  'admin.instructors.searchPlaceholder': string;
  'admin.instructors.emptySearch': string;
  'admin.instructors.emptyList': string;
  'admin.instructors.emptyDesc': string;
  'admin.instructors.assignedCoursesCount': string;
  'admin.instructors.noCoursesYet': string;
  'admin.instructors.assignCoursesBtn': string;
  'admin.instructors.requestsHeading': string;
  'admin.instructors.requestsDesc': string;
  'admin.instructors.totalRequests': string;
  'admin.instructors.noRequestsTitle': string;
  'admin.instructors.noRequestsDesc': string;
  'admin.instructors.courseRequested': string;
  'admin.instructors.anyAvailableCourse': string;
  'admin.instructors.requestedOn': string;
  'admin.instructors.reviewedOn': string;
  'admin.instructors.approveBtn': string;
  'admin.instructors.rejectBtn': string;
  'admin.instructors.processing': string;
  'admin.instructors.approvedAssigned': string;
  'admin.instructors.modalPromoteTitle': string;
  'admin.instructors.modalPromoteDesc': string;
  'admin.instructors.step1SelectStudent': string;
  'admin.instructors.searchStudentsPlaceholder': string;
  'admin.instructors.noEligibleStudents': string;
  'admin.instructors.step2AssignOptional': string;
  'admin.instructors.noCoursesAvailable': string;
  'admin.instructors.promoteConfirmBtn': string;
  'admin.instructors.promoting': string;
  'admin.instructors.modalAssignTitle': string;
  'admin.instructors.modalAssignDesc': string;
  'admin.instructors.noCoursesCreated': string;
  'admin.instructors.saveAssignmentsBtn': string;
  'admin.instructors.modalRevokeTitle': string;
  'admin.instructors.modalRevokeQ': string;
  'admin.instructors.modalRevokeDesc': string;

  // Shared Staff: Assignments, Exams, Live Sessions & Attendance
  'staff.assignments.title': string;
  'staff.assignments.subtitle': string;
  'staff.assignments.reviewAllSubs': string;
  'staff.assignments.newAssignmentBtn': string;
  'staff.assignments.selectCourseCount': string;
  'staff.assignments.selectCourseHint': string;
  'staff.assignments.noCoursesEmpty': string;
  'staff.assignments.assignmentsLabel': string;
  'staff.assignments.pendingReviewCount': string;
  'staff.assignments.allEvaluated': string;
  'staff.assignments.viewAssignments': string;
  'staff.assignments.backAllCourses': string;
  'staff.assignments.courseAuditBtn': string;
  'staff.assignments.addToCourseBtn': string;
  'staff.assignments.courseAssignmentsHeading': string;
  'staff.assignments.emptyCourseAssignments': string;
  'staff.assignments.maxMarksBadge': string;
  'staff.assignments.duePrefix': string;
  'staff.assignments.submissionsLogged': string;
  'staff.assignments.subsUnderCourseHeading': string;
  'staff.assignments.emptyCourseSubs': string;
  'staff.assignments.colAssignment': string;
  'staff.assignments.colSolution': string;
  'staff.assignments.colStatusScore': string;
  'staff.assignments.reEvaluate': string;
  'staff.assignments.gradeSubmission': string;
  'staff.assignments.gradeModalTitle': string;
  'staff.assignments.studentSubmissionLabel': string;
  'staff.assignments.noContent': string;
  'staff.assignments.marksLabel': string;
  'staff.assignments.feedbackLabel': string;
  'staff.assignments.feedbackPlaceholder': string;
  'staff.assignments.savePostGradeBtn': string;
  'staff.assignments.createModalTitle': string;
  'staff.assignments.createModalDesc': string;
  'staff.assignments.associatedCourseLabel': string;
  'staff.assignments.titleLabel': string;
  'staff.assignments.titlePlaceholder': string;
  'staff.assignments.descLabel': string;
  'staff.assignments.maxMarksLabel': string;
  'staff.assignments.passingMarksLabel': string;
  'staff.assignments.dueDateLabel': string;
  'staff.assignments.publishAssignmentBtn': string;

  'staff.exams.title': string;
  'staff.exams.subtitle': string;
  'staff.exams.createExamBtn': string;
  'staff.exams.noCoursesEmpty': string;
  'staff.exams.categoryPrefix': string;
  'staff.exams.noPublishedExam': string;
  'staff.exams.publishedActive': string;
  'staff.exams.noExamsForCourse': string;
  'staff.exams.createForCourseBtn': string;
  'staff.exams.durationMins': string;
  'staff.exams.passRule': string;
  'staff.exams.maxAttempts': string;
  'staff.exams.windowLabel': string;
  'staff.exams.immediate': string;
  'staff.exams.noDeadline': string;
  'staff.exams.attemptsSummary': string;
  'staff.exams.manageQuestionsBtn': string;
  'staff.exams.resultsBtn': string;
  'staff.exams.unpublishBtn': string;
  'staff.exams.publishBtn': string;
  'staff.exams.editBtn': string;
  'staff.exams.addQuestionsFirst': string;

  'staff.live.title': string;
  'staff.live.subtitle': string;
  'staff.live.scheduleBtn': string;
  'staff.live.retryBtn': string;
  'staff.live.emptyTitle': string;
  'staff.live.emptyDesc': string;
  'staff.live.testLinkBtn': string;
  'staff.live.fixLinkBtn': string;
  'staff.live.endSessionBtn': string;
  'staff.live.attendanceBtn': string;
  'staff.live.modalCreateTitle': string;
  'staff.live.modalEditTitle': string;
  'staff.live.modalDesc': string;
  'staff.live.noCoursesWarning': string;
  'staff.live.publishedActiveTag': string;
  'staff.live.notifyHint': string;
  'staff.live.sessionTitleLabel': string;
  'staff.live.sessionTitlePlaceholder': string;
  'staff.live.agendaLabel': string;
  'staff.live.agendaPlaceholder': string;
  'staff.live.scheduledDateLabel': string;
  'staff.live.platformLabel': string;
  'staff.live.startTimeLabel': string;
  'staff.live.endTimeLabel': string;
  'staff.live.meetingLinkLabel': string;
  'staff.live.scheduleMasterclassBtn': string;

  'staff.attendance.title': string;
  'staff.attendance.subtitle': string;
  'staff.attendance.downloadCsvBtn': string;
  'staff.attendance.saveSheetBtn': string;
  'staff.attendance.savedMsg': string;
  'staff.attendance.filterCourse': string;
  'staff.attendance.filterSession': string;
  'staff.attendance.allSessionsInCourse': string;
  'staff.attendance.activeRosterSession': string;
  'staff.attendance.noneSelected': string;
  'staff.attendance.presentOfTotal': string;
  'staff.attendance.colName': string;
  'staff.attendance.colEmail': string;
  'staff.attendance.colCollege': string;
  'staff.attendance.colStatus': string;
  'staff.attendance.colQuickMark': string;
  'staff.attendance.noStudents': string;
  'staff.attendance.selectSessionPrompt': string;

  // Admin: Certificate Templates
  'admin.certTemplates.title': string;
  'admin.certTemplates.subtitle': string;
  'admin.certTemplates.uploadBtn': string;
  'admin.certTemplates.replaceBtn': string;
  'admin.certTemplates.formatRulePrefix': string;
  'admin.certTemplates.formatRuleFormat': string;
  'admin.certTemplates.formatRuleRatio': string;
  'admin.certTemplates.formatRuleMid': string;
  'admin.certTemplates.formatRuleSize': string;
  'admin.certTemplates.formatRuleSuffix': string;
  'admin.certTemplates.uploadedHeading': string;
  'admin.certTemplates.searchPlaceholder': string;
  'admin.certTemplates.loading': string;
  'admin.certTemplates.empty': string;
  'admin.certTemplates.noMatch': string;
  'admin.certTemplates.nameLabel': string;
  'admin.certTemplates.namePlaceholder': string;
  'admin.certTemplates.baseLayoutNote': string;
  'admin.certTemplates.saveNameBtn': string;
  'admin.certTemplates.samplePreviewTitle': string;
  'admin.certTemplates.pdfRenderBadge': string;
  'admin.certTemplates.testLongSample': string;
  'admin.certTemplates.renderingPreview': string;
  'admin.certTemplates.previewReplaceTitle': string;
  'admin.certTemplates.previewUploadTitle': string;
  'admin.certTemplates.previewModalDesc': string;
  'admin.certTemplates.confirmSaveBtn': string;
  'admin.certTemplates.deleteModalTitle': string;
  'admin.certTemplates.deleteModalDesc': string;
  'admin.certTemplates.deleteTemplateBtn': string;
  'admin.certTemplates.checkingLinked': string;
  'admin.certTemplates.deleteConfirmQ': string;
  'admin.certTemplates.linkedCoursesWarn': string;
  'admin.certTemplates.issuedCertsWarn': string;

  // Admin: Certificates Issuance & Dispatch
  'admin.certs.title': string;
  'admin.certs.subtitle': string;
  'admin.certs.filterAll': string;
  'admin.certs.filterWorkshops': string;
  'admin.certs.filterCourse': string;
  'admin.certs.issuedBadge': string;
  'admin.certs.thresholdTitle': string;
  'admin.certs.thresholdDesc': string;
  'admin.certs.minPctLabel': string;
  'admin.certs.saveRuleBtn': string;
  'admin.certs.savedLabel': string;
  'admin.certs.bulkGenEmailTitle': string;
  'admin.certs.bulkEmailTitle': string;
  'admin.certs.bulkGenTitle': string;
  'admin.certs.succeededBadge': string;
  'admin.certs.failedBadge': string;
  'admin.certs.templateUsedBatch': string;
  'admin.certs.batchIdLabel': string;
  'admin.certs.retryFailedBtn': string;
  'admin.certs.noEmailTag': string;
  'admin.certs.certPrefix': string;
  'admin.certs.emailPrefix': string;
  'admin.certs.statusSuccess': string;
  'admin.certs.statusFailed': string;
  'admin.certs.activeIssuedHeading': string;
  'admin.certs.bulkEmailSelectedBtn': string;
  'admin.certs.totalCount': string;
  'admin.certs.colCertId': string;
  'admin.certs.colStudent': string;
  'admin.certs.colProgram': string;
  'admin.certs.colScore': string;
  'admin.certs.colIssueDate': string;
  'admin.certs.colStatusType': string;
  'admin.certs.emptyIssued': string;
  'admin.certs.publicVerifyUrl': string;
  'admin.certs.courseTag': string;
  'admin.certs.workshopTag': string;
  'admin.certs.activeIssuedBadge': string;
  'admin.certs.revokedBadge': string;
  'admin.certs.forceIssuedBadge': string;
  'admin.certs.downloadPdfBtn': string;
  'admin.certs.sendResendBtn': string;
  'admin.certs.revokeBtn': string;
  'admin.certs.progressDispatchTitle': string;
  'admin.certs.progressDispatchDesc': string;
  'admin.certs.defaultTemplateOption': string;
  'admin.certs.templateOption': string;
  'admin.certs.clearSelectionBtn': string;
  'admin.certs.selectAllEligibleBtn': string;
  'admin.certs.generateOnlyBtn': string;
  'admin.certs.generateEmailBtn': string;
  'admin.certs.batchTplNotice': string;
  'admin.certs.simulateFailDev': string;
  'admin.certs.noEnrolled': string;
  'admin.certs.courseProgressLine': string;
  'admin.certs.examPassedBadge': string;
  'admin.certs.examFailedBadge': string;
  'admin.certs.examPendingBadge': string;
  'admin.certs.noExamTrackBadge': string;
  'admin.certs.reviewBtn': string;
  'admin.certs.certActiveBadge': string;
  'admin.certs.approveIssueBtn': string;
  'admin.certs.forceIssueBtn': string;
  'admin.certs.needsMinPct': string;
  'admin.certs.reviewModalTitle': string;
  'admin.certs.reviewModalDesc': string;
  'admin.certs.curriculumHeading': string;
  'admin.certs.progressPct': string;
  'admin.certs.completedSessionsLabel': string;
  'admin.certs.curriculumStatusLabel': string;
  'admin.certs.allSessionsCompleted': string;
  'admin.certs.inProgressStatus': string;
  'admin.certs.finalExamHeading': string;
  'admin.certs.examPassed': string;
  'admin.certs.examFailed': string;
  'admin.certs.notAttempted': string;
  'admin.certs.noExamRequired': string;
  'admin.certs.examTitleLabel': string;
  'admin.certs.passingBenchmarkLabel': string;
  'admin.certs.marksScoredLabel': string;
  'admin.certs.studentScoreLabel': string;
  'admin.certs.submittedOnLine': string;
  'admin.certs.standardTrackDesc': string;
  'admin.certs.readyToIssueSuffix': string;
  'admin.certs.eligibleSummaryDesc': string;
  'admin.certs.requiresExamDesc': string;
  'admin.certs.requiresModulesDesc': string;
  'admin.certs.forceModalTitle': string;
  'admin.certs.forceModalDesc': string;
  'admin.certs.manualNoticeTitle': string;
  'admin.certs.manualNoticeIntro': string;
  'admin.certs.forceBulletScore': string;
  'admin.certs.forceBulletThreshold': string;
  'admin.certs.forceBulletAudit': string;
  'admin.certs.forceBulletRevoke': string;
  'admin.certs.forceConfirmQ': string;
  'admin.certs.confirmForceIssueBtn': string;
  'admin.certs.emailAlertsTitle': string;
  'admin.certs.emailAlertsHint': string;
  'admin.certs.deliveryPending': string;
  'admin.certs.retrySendBtn': string;
  'admin.certs.serverSendTitle': string;
  'admin.certs.serverSendDesc': string;
  'admin.certs.recipientEmailLabel': string;
  'admin.certs.serverSendHint': string;
  'admin.certs.sendCertPdfBtn': string;
  'admin.certs.revokeModalTitle': string;
  'admin.certs.revokeModalDesc': string;
  'admin.certs.revokeConfirmQ': string;
  'admin.certs.revocationReasonLabel': string;
  'admin.certs.confirmRevokeBtn': string;
  'admin.certs.previewModalTitle': string;
  'admin.certs.previewLiveTab': string;
  'admin.certs.previewPdfTab': string;
  'admin.certs.pdfOutputError': string;
  'admin.certs.generatingPdf': string;

  // Admin: Submissions & Activity Dossiers
  'admin.submissions.title': string;
  'admin.submissions.subtitle': string;
  'admin.submissions.tabAudit': string;
  'admin.submissions.tabSubmissions': string;
  'admin.submissions.filterCourseCount': string;
  'admin.submissions.resetAllCourses': string;
  'admin.submissions.overviewTag': string;
  'admin.submissions.allCourses': string;
  'admin.submissions.submissionsCount': string;
  'admin.submissions.asgnsSubsCount': string;
  'admin.submissions.searchPlaceholder': string;
  'admin.submissions.only100Label': string;
  'admin.submissions.colCandidate': string;
  'admin.submissions.colCourseEnrolled': string;
  'admin.submissions.colDeliverables': string;
  'admin.submissions.colAssessments': string;
  'admin.submissions.colProgressStatus': string;
  'admin.submissions.colCertification': string;
  'admin.submissions.colCompletionReport': string;
  'admin.submissions.loadingAudits': string;
  'admin.submissions.empty100Audits': string;
  'admin.submissions.emptySearchAudits': string;
  'admin.submissions.instructorPrefix': string;
  'admin.submissions.noAssignment': string;
  'admin.submissions.submissionsInline': string;
  'admin.submissions.passedOfTotal': string;
  'admin.submissions.noQuizzes': string;
  'admin.submissions.avgPrefix': string;
  'admin.submissions.pctCompleted': string;
  'admin.submissions.readyForApproval': string;
  'admin.submissions.reviewBtn': string;
  'admin.submissions.colAssignmentTitle': string;
  'admin.submissions.colSubmittedSolution': string;
  'admin.submissions.colDate': string;
  'admin.submissions.colStatusScore': string;
  'admin.submissions.emptySubs': string;
  'admin.submissions.attachmentProvided': string;
  'admin.submissions.reEvaluate': string;
  'admin.submissions.gradeSubmission': string;
  'admin.submissions.auditModalTitle': string;
  'admin.submissions.auditModalDesc': string;
  'admin.submissions.curriculum100Done': string;
  'admin.submissions.progressPct': string;
  'admin.submissions.printReportBtn': string;
  'admin.submissions.downloadPdfBtn': string;
  'admin.submissions.dossierOrgTitle': string;
  'admin.submissions.dossierReportSubtitle': string;
  'admin.submissions.dossierSummaryTag': string;
  'admin.submissions.part1Heading': string;
  'admin.submissions.studentFullName': string;
  'admin.submissions.emailAddress': string;
  'admin.submissions.collegeInstitution': string;
  'admin.submissions.deptYear': string;
  'admin.submissions.enrolledCourse': string;
  'admin.submissions.instructorLabel': string;
  'admin.submissions.part2Heading': string;
  'admin.submissions.assignmentsCompleted': string;
  'admin.submissions.doneCount': string;
  'admin.submissions.practicalSubmitted': string;
  'admin.submissions.assessmentsCompleted': string;
  'admin.submissions.passedCount': string;
  'admin.submissions.milestonesVerified': string;
  'admin.submissions.overallProgress': string;
  'admin.submissions.complete100': string;
  'admin.submissions.fullCurriculumMet': string;
  'admin.submissions.part3Heading': string;
  'admin.submissions.colModule': string;
  'admin.submissions.colRepoLink': string;
  'admin.submissions.noAssignmentsRecorded': string;
  'admin.submissions.repoLinkRecorded': string;
  'admin.submissions.completedBadge': string;
  'admin.submissions.reviewedLabel': string;
  'admin.submissions.part4Heading': string;
  'admin.submissions.colAssessmentTitle': string;
  'admin.submissions.colPassBenchmark': string;
  'admin.submissions.colPctObtained': string;
  'admin.submissions.colVerificationStatus': string;
  'admin.submissions.noQuizzesRecorded': string;
  'admin.submissions.minPassSuffix': string;
  'admin.submissions.passedUpper': string;
  'admin.submissions.needsRetakeUpper': string;
  'admin.submissions.part5Heading': string;
  'admin.submissions.part5Subheading': string;
  'admin.submissions.certifiedBadge': string;
  'admin.submissions.part5Body': string;
  'admin.submissions.officialCertIssued': string;
  'admin.submissions.certNoLabel': string;
  'admin.submissions.issueDateLabel': string;
  'admin.submissions.downloadPdfReportBtn': string;
  'admin.submissions.pendingFinalAuth': string;
  'admin.submissions.pendingFinalAuthDesc': string;
  'admin.submissions.provideCertBtn': string;
  'admin.submissions.reviewedBy': string;
  'admin.submissions.digitalSig': string;
  'admin.submissions.authenticatedBy': string;
  'admin.submissions.gradeModalTitle': string;
  'admin.submissions.gradeModalDesc': string;
  'admin.submissions.studentLabel': string;
  'admin.submissions.assignmentLabel': string;
  'admin.submissions.submittedContentLabel': string;
  'admin.submissions.marksMax100Label': string;
  'admin.submissions.mentorFeedbackLabel': string;
  'admin.submissions.mentorFeedbackPlaceholder': string;
  'admin.submissions.publishMarksBtn': string;
}

const en: AppTranslationDictionary = {
  'common.language': 'Language',
  'common.selectLanguage': 'Select language',
  'common.contentLanguage': 'Content Language',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.save': 'Save',
  'common.saveDraft': 'Save as Draft',
  'common.saveAndPublish': 'Save & Publish',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.preview': 'Preview',
  'common.submit': 'Submit',
  'common.loading': 'Loading...',
  'common.search': 'Search',
  'common.all': 'All',
  'common.free': 'Free',
  'common.paid': 'Paid',
  'common.viewAll': 'View All',
  'common.continue': 'Continue',
  'common.switchToLight': 'Switch to light mode',
  'common.switchToDark': 'Switch to dark mode',
  'common.signOut': 'Sign Out',
  'common.openMenu': 'Open Menu',
  'common.closeMenu': 'Close menu',
  'common.goToPortal': 'Go to Portal',
  'common.mainNavigation': 'Main Navigation',
  'common.openPortal': 'Open Portal',

  'nav.brandName': 'Tamil Nadu Volunteers',
  'nav.brandSub': 'தமிழ்நாடு தன்னார்வலர்கள்',
  'nav.about': 'About',
  'nav.courses': 'Courses',
  'nav.howItWorks': 'How it works',
  'nav.verifyCertificate': 'Verify Certificate',
  'nav.faq': 'FAQ',
  'nav.login': 'Log in',
  'nav.register': 'Register',

  'landing.heroSub': "Let's learn together, serve together",
  'landing.heroTitle': 'Learn with purpose. Serve with pride.',
  'landing.heroDesc':
    'Learn practical skills from expert instructors, earn verified certificates, and grow into a leader your community can count on.',
  'landing.startLearning': 'Start Learning',
  'landing.exploreCourses': 'Explore Courses',
  'landing.statVolunteers': 'Volunteers & NGO network',
  'landing.statYouth': 'Youth in leadership workshops',
  'landing.statTuition': 'Free tuition centres',
  'landing.statTrained': 'Students trained across 38 districts',
  'landing.statSource': 'Figures sourced from tamilnaduvolunteers.org.',

  'landing.catalogBadge': 'Course Catalog',
  'landing.availableCourses': 'Available Courses',
  'landing.catalogSubtitle': 'Structured modules, recorded lessons, and practical assessments.',
  'landing.viewAllCourses': 'View All Courses',
  'book.exploreCourses': 'EXPLORE COURSES',
  'book.tagline': 'Learn. Serve. Lead.',
  'book.intro':
    'Pick a course from the index to inspect its curriculum, modules, and learning outcomes.',
  'book.contents': 'Contents',
  'book.contentsContinued': 'Contents (continued)',
  'book.contentsHelp': 'Click any course title to open its overview and syllabus.',
  'book.courseTag': 'COURSE',
  'book.insideTag': "WHAT'S INSIDE",
  'book.whatYouGain': 'WHAT YOU WILL GAIN',
  'book.whatsInside': "What's inside",
  'book.instructor': 'INSTRUCTOR',
  'book.studentsEnrolled': 'students enrolled',
  'book.sessions': 'sessions',
  'book.session': 'session',
  'book.certificateOnCompletion': 'Certificate on completion',
  'book.enroll': 'Enroll',
  'book.openDashboard': 'Open dashboard',
  'book.comingSoon': 'Courses are coming soon',
  'book.moreCourses': 'More courses',
  'book.moreCoursesDesc':
    'Explore the complete course catalog, filter by category, and enroll directly inside the portal.',
  'book.viewAllLink': 'View all courses',
  'book.prevPage': 'Previous page',
  'book.nextPage': 'Next page',
  'book.whoIsFor': 'Who is this for: Students looking for structured learning in this track.',

  'about.kicker': 'ABOUT TNV WORKSHOP',
  'about.translation': 'Learn well what is worth learning, then live by it.',
  'about.kuralCitation': 'THIRUKKURAL 391',
  'about.bodyPrefix': 'TNV Workshop is run by ',
  'about.trustName': 'Tamilnadu Volunteers Trust',
  'about.bodySuffix':
    '. College students across Tamil Nadu learn through short modules, reviewed assignments and live sessions, and finish with a certificate anyone can verify online.',
  'about.pillar1Title': 'Practical projects',
  'about.pillar1Desc':
    'Build working web and software projects step by step, not just read slides.',
  'about.pillar2Title': 'Verified certificates',
  'about.pillar2Desc':
    'Issued after you finish all modules, and pass the exam if the course has one.',
  'about.pillar3Title': 'Live sessions',
  'about.pillar3Desc':
    'Ask the instructor your questions and learn with students from other colleges.',

  'how.kicker': 'HOW IT WORKS',
  'how.title': 'From sign-up to certificate',
  'how.subtitle': 'Four steps. Learn at your own pace and finish in any order.',
  'how.step1Title': 'Register and enroll',
  'how.step1Desc': 'Sign up with your college details and pick a course.',
  'how.step2Title': 'Learn at your own pace',
  'how.step2Desc': 'Recorded lessons and notes, plus live sessions with the instructor.',
  'how.step3Title': 'Practice and get reviewed',
  'how.step3Desc': 'Submit assignments for review. Take the exam if your course has one.',
  'how.step4Title': 'Get your certificate',
  'how.step4Desc': 'Complete all modules and receive a certificate anyone can verify online.',
  'how.sampleBadge': 'SAMPLE',
  'how.sampleTitle': 'Certificate of Completion',
  'how.sampleSubtitle': 'TNV Workshop Academy',
  'how.sampleStudent': 'Student Name',
  'how.sampleCourse': 'Course Title',
  'how.verifyBoxTitle': 'Verify a certificate',
  'how.verifyPlaceholder': 'Enter certificate ID (e.g. TNV-2026-C123456)',
  'how.verifyButton': 'Verify',
  'faq.kicker': 'COMMON QUESTIONS',
  'faq.title': 'Frequently asked questions',
  'faq.q1': 'How does payment verification work?',
  'faq.a1':
    'After selecting a paid course, pay via UPI and submit your payment proof. Our team verifies the transaction and unlocks your course access.',
  'faq.q2': 'Are the video lectures pre-recorded or live?',
  'faq.a2':
    'TNV Workshop uses a hybrid model. Core lessons are pre-recorded so you can learn anytime, paired with scheduled live sessions with instructors for Q&A.',
  'faq.q3': 'What are the criteria for receiving the certificate?',
  'faq.a3':
    'Students must complete all required course modules (100%) and pass the course examination if the course includes one.',
  'faq.q4': 'Can I access the workshop materials after completion?',
  'faq.a4':
    'Yes, enrolled students keep access to course notes, slides, and reference files inside their portal.',
  'closing.title': 'Ready to start?',
  'closing.subtitle': 'Register, choose a course and begin with any module.',
  'closing.helpPrefix': 'Need help? Call',
  'closing.helpOr': 'or write to',

  'footer.academy': 'Workshop Academy',
  'footer.tagline':
    'An educational initiative of Tamilnadu Volunteers Trust, offering practical technical courses and verified certificates for students across Tamil Nadu.',
  'footer.programsHeading': 'Academic Programs',
  'footer.catalogLink': 'Technical Courses Catalog',
  'footer.howItWorksLink': 'How It Works',
  'footer.enrollmentLink': 'Student Cohort Enrollment',
  'footer.partnershipsLink': 'College Partnerships & MoUs',
  'footer.verificationHeading': 'Credentials & Verification',
  'footer.verifyLink': 'Public Certificate Verification',
  'footer.studentPortalLink': 'Student LMS Portal',
  'footer.adminPortalLink': 'Administrator Console',
  'footer.hubPortalLink': 'TNV Volunteer Hub Portal',
  'footer.contactHeading': 'Trust & Contact',
  'footer.rightsReserved': 'All rights reserved.',

  'auth.welcomeBack': 'Welcome back!',
  'auth.signInSubtitle': 'Sign in to access your courses, assignments, and certificates.',
  'auth.joinTitle': 'Join TNV Workshop!',
  'auth.joinSubtitle':
    'Sign up with your Google account to access courses, assignments, and certificates.',
  'auth.alreadySignedIn': "You're Already Signed In",
  'auth.signInHeading': 'Sign In to TNV Workshop',
  'auth.emailLabel': 'Email Address',
  'auth.passwordLabel': 'Password',
  'auth.signInButton': 'Sign In to Portal',
  'auth.continueWithGoogle': 'Continue with Google',
  'auth.connectingGoogle': 'Connecting to Google...',
  'auth.switchAccount': 'Switch Account',
  'auth.newToPortal': 'New student?',
  'auth.createStudentAccount': 'Create a student account',
  'auth.studentRegistration': 'Student Registration',
  'auth.alreadyRegistered': 'Already registered?',
  'auth.verifiedGoogleRequired': 'Verified Google Sign-In Required',
  'auth.verifiedGoogleDesc':
    'Sign in securely with your verified Google account to immediately access your learning modules, assignments, and certificates.',

  'portal.adminConsole': 'Admin Console',
  'portal.studentPortal': 'Student Portal',
  'portal.instructorConsole': 'Instructor Console',
  'portal.switchToStudent': 'Switch to Student View',
  'portal.switchToInstructor': 'Switch to Instructor View',
  'portal.openAdminConsole': 'Open Admin Console',
  'portal.studentView': 'Student View',
  'portal.instructorView': 'Instructor View',
  'portal.admin': 'Admin',
  'header.searchAdmin': 'Search students, courses, submissions...',
  'header.searchInstructor': 'Search assigned courses, materials, students...',
  'header.searchStudent': 'Search my modules, sessions, notes...',
  'header.notifications': 'Notifications',
  'header.noNotifications': 'No notifications right now',
  'header.markAllRead': 'Mark all as read',
  'header.viewAllNotifications': 'View All Notifications',
  'header.myProfile': 'My Profile',

  'sidebar.admin.dashboard': 'Dashboard & Analytics',
  'sidebar.admin.courses': 'Courses',
  'sidebar.admin.assign': 'Assign',
  'sidebar.admin.students': 'Student Management',
  'sidebar.admin.paidEnrollments': 'Paid Course Enrollments',
  'sidebar.admin.assignments': 'Assignment Manager',
  'sidebar.admin.submissions': 'Submissions & Grading',
  'sidebar.admin.examinations': 'Examination Center',
  'sidebar.admin.liveSessions': 'Live Sessions',
  'sidebar.admin.attendance': 'Attendance Records',
  'sidebar.admin.certificates': 'Certificates Center',
  'sidebar.admin.certificateTemplates': 'Certificate Templates',
  'sidebar.admin.feedback': 'Student Feedback',
  'sidebar.admin.notifications': 'Notifications',
  'sidebar.admin.reports': 'Reports & Export',
  'sidebar.admin.settings': 'Platform Settings',

  'sidebar.student.dashboard': 'Dashboard',
  'sidebar.student.availableCourses': 'Available Courses',
  'sidebar.student.myCourses': 'My Courses',
  'sidebar.student.assignments': 'Assignments',
  'sidebar.student.examinations': 'Examinations',
  'sidebar.student.liveSessions': 'Live Sessions',
  'sidebar.student.certificates': 'Certificates',
  'sidebar.student.doubts': 'Doubts & Community',
  'sidebar.student.feedback': 'Feedback & Issues',
  'sidebar.student.profile': 'My Profile',
  'sidebar.student.notifications': 'Notifications',

  'sidebar.instructor.dashboard': 'Dashboard & Overview',
  'sidebar.instructor.courses': 'Assigned Courses',
  'sidebar.instructor.students': 'Student Management',
  'sidebar.instructor.paidEnrollments': 'Paid Course Enrollments',
  'sidebar.instructor.assignments': 'Assignment Manager',
  'sidebar.instructor.submissions': 'Submissions & Grading',
  'sidebar.instructor.examinations': 'Examination Center',
  'sidebar.instructor.liveSessions': 'Live Sessions',
  'sidebar.instructor.attendance': 'Attendance Records',
  'sidebar.instructor.materials': 'Learning Materials',
  'sidebar.instructor.notifications': 'Notifications',

  'student.dashboard.title': 'Student Dashboard',
  'student.dashboard.enrolledCourses': 'Enrolled Courses',
  'student.dashboard.completedCourses': 'Completed Courses',
  'student.dashboard.certificatesEarned': 'Certificates Earned',
  'student.dashboard.exploreCatalog': 'Explore Catalog',
  'student.courses.availableTitle': 'Available Courses Directory',
  'student.courses.availableSubtitle':
    'Browse published technical courses, inspect syllabus details, and enroll to start learning.',
  'student.courses.myTitle': 'My Enrolled Courses & Tracks',
  'student.courses.mySubtitle':
    'Track individual progress across your enrolled technical courses. Each curriculum progress is calculated independently.',
  'student.courses.noCourses': 'No Enrolled Courses Yet',
  'student.courses.browseCourses': 'Browse Available Courses',
  'student.courses.enrollNow': 'Enroll Now',
  'student.courses.continueLearning': 'Continue Learning',
  'student.courses.verificationPending': 'Verification Pending',
  'student.courses.viewSyllabus': 'View Syllabus',
  'student.courses.modules': 'Modules',
  'student.courses.lessons': 'Lessons',
  'student.courseView.lectures': 'Lectures',
  'student.courseView.aboutCourse': 'About Course',
  'student.courseView.myGrade': 'My Grade',
  'student.courseView.announcements': 'Announcements',
  'student.courseView.bookmarks': 'Bookmarks',
  'student.courseView.qa': 'Q&A',
  'student.courseView.backToCourses': 'Back to My Courses',
  'student.courseView.markComplete': 'Mark as Completed',
  'student.courseView.completed': 'Completed',
  'student.courseView.submitQuiz': 'Submit Quiz',
  'student.courseView.finalExam': 'Final Exam',
  'student.exams.title': 'Examinations & Assessments',
  'student.exams.subtitle': 'Attempt scheduled final exams once you are ready.',
  'student.exams.startExam': 'Start Examination',
  'student.exams.resumeExam': 'Resume Examination',
  'student.exams.submitExam': 'Submit Examination',
  'student.exams.previous': 'Previous',
  'student.exams.nextQuestion': 'Next Question',
  'student.exams.flagReview': 'Flag for Review',
  'student.exams.timeRemaining': 'Time Remaining',
  'student.exams.questionOf': 'Question',
  'student.certificates.title': 'My Certificates',
  'student.certificates.subtitle':
    'Download your issued course certificates or copy your verification link to share.',
  'student.certificates.downloadPdf': 'Download PDF',
  'student.certificates.print': 'Print',
  'student.certificates.verifyPublicly': 'Verify Publicly',
  'verify.badge': 'Certificate Verification',
  'verify.title': 'Verify TNV Workshop Certificate',
  'verify.subtitle': 'Enter the certificate ID printed on the document to check its validity.',
  'verify.placeholder': 'Enter certificate ID (e.g. TNV-2026-C123456)',
  'verify.button': 'Verify',

  'admin.authoring.bannerTitle': 'Content Authoring Language',
  'admin.authoring.bannerDesc':
    'Enter course details, modules, sessions, and questions in the selected language. Students browsing in that language automatically see this version (falling back to English if blank).',
  'admin.authoring.editingIn': 'Currently authoring in',
  'admin.authoring.fallbackHint': 'Leave blank to use the default English text.',
  'admin.authoring.translationsSaved': 'Saved languages',
  'admin.courses.title': 'Courses & Curriculum Management',
  'admin.courses.subtitle': 'Create, edit, publish, and manage technical courses.',
  'admin.courses.createCourse': 'Create New Course',
  'admin.courseCreate.createTitle': 'Create New Course',
  'admin.courseCreate.editTitle': 'Edit Course & Curriculum',
  'admin.courseCreate.step1': '1. Basic Details',
  'admin.courseCreate.step2': '2. Content & Sessions',
  'admin.courseCreate.step3': '3. Examination',
  'admin.courseCreate.step4': '4. Certificates',
  'admin.courseCreate.step5': '5. Review & Publish',
  'admin.courseCreate.courseTitleLabel': 'Course Title *',
  'admin.courseCreate.courseDescLabel': 'Course Description *',
  'admin.courseCreate.instructorLabel': 'Instructor Name',
  'admin.courseCreate.placeLabel': 'Place (optional, printed on certificate)',
  'admin.courseCreate.moduleTitleLabel': 'Module Title',
  'admin.courseCreate.sessionTitleLabel': 'Session Title',
  'admin.courseCreate.examTitleLabel': 'Examination Title',
  'admin.courseCreate.questionPromptLabel': 'Question Prompt',
  'admin.courseCreate.addQuestion': 'Add Question',
  'admin.courseCreate.updateQuestion': 'Update Question',
  'admin.exams.title': 'Examination Center',
  'admin.exams.subtitle': 'Configure examinations, timings, and multilingual question banks.',
  'admin.exams.createExam': 'Create Examination',
  'admin.exams.manageQuestions': 'Manage Questions',
  'admin.exams.questionBank': 'Question Bank',
  'admin.exams.addQuestionTab': 'Add / Edit Question',
  'admin.exams.csvImportTab': 'Batch CSV / Excel',
  'admin.exams.optionA': 'Option A',
  'admin.exams.optionB': 'Option B',
  'admin.exams.optionC': 'Option C',
  'admin.exams.optionD': 'Option D',
  'admin.exams.saveQuestion': 'Save Question',

  'role.master_admin': 'Master Admin',
  'role.super_admin': 'Super Admin',
  'role.admin': 'Admin',
  'role.admin_assistant': 'Admin Assistant',
  'role.instructor': 'Instructor',
  'role.student': 'Student',
  'role.enrolledStudent': 'Enrolled Student',
  'role.courseInstructor': 'Course Instructor',
  'role.academyAdministrator': 'Academy Administrator',

  'status.approved': 'Approved',
  'status.verified': 'Verified',
  'status.evaluated': 'Evaluated',
  'status.present': 'Present',
  'status.resolved': 'Resolved',
  'status.replied': 'Replied',
  'status.awaiting_proof': 'Awaiting payment',
  'status.pending_review': 'Under review',
  'status.payment_pending': 'Payment pending',
  'status.payment_verification_pending': 'Verification pending',
  'status.pending': 'Pending',
  'status.under_review': 'Under review',
  'status.in_progress': 'In progress',
  'status.open': 'Open',
  'status.late': 'Late',
  'status.rejected': 'Rejected',
  'status.suspended': 'Suspended',
  'status.absent': 'Absent',
  'status.timed_out': 'Timed out',
  'status.expired': 'Expired',
  'status.registered': 'Registered',
  'status.submitted': 'Submitted',
  'status.excused': 'Excused',
  'status.active': 'Active',
  'status.completed': 'Completed',
  'status.not_started': 'Not Started',
  'status.draft': 'Draft',
  'status.published': 'Published',
  'status.eligible': 'Eligible',
  'status.pendingCompleteModules': 'Pending: complete all modules',
  'status.pendingPassExam': 'Pending: pass the examination',

  'common.light': 'Light',
  'common.dark': 'Dark',
  'common.logOut': 'Log out',
  'common.closeDialog': 'Close dialog',
  'common.done': 'Done',
  'common.learning': 'Learning',
  'common.na': 'N/A',
  'header.notifCourse': 'New Course',
  'header.notifLiveSession': 'Live Session',
  'header.notifMaterial': 'Study Material',
  'header.notifAssignment': 'Assignment',
  'header.notifAcademic': 'Academic',
  'header.notifAnnouncement': 'Announcement',
  'header.justNow': 'Just now',
  'header.minutesAgo': '{count}m ago',
  'header.hoursAgo': '{count}h ago',
  'header.daysAgo': '{count}d ago',
  'header.adminDashboard': 'Admin Dashboard',
  'header.coursesModules': 'Courses & Modules',
  'header.scheduleLiveSession': 'Schedule Live Session',
  'header.submissionsGrading': 'Submissions & Grading',
  'header.viewStudentPerspective': 'View Student Perspective',
  'header.instructorDashboard': 'Instructor Dashboard',
  'header.myAssignedCourses': 'My Assigned Courses',
  'header.learningMaterials': 'Learning Materials',
  'header.examinations': 'Examinations',

  'admin.dashboard.greeting': 'Welcome, Master Administrator!',
  'admin.dashboard.welcome': 'Welcome, {name}!',
  'admin.dashboard.activeAdminBadge': 'Active Administrator',
  'admin.dashboard.overviewBadge': 'Admin Overview',
  'admin.dashboard.createCourse': 'Create Course',
  'admin.dashboard.enrolledStudentsBtn': 'Enrolled Students',
  'admin.dashboard.publishedCourses': 'Published Courses',
  'admin.dashboard.totalCurriculaSingular': '{count} Total Curriculum Created',
  'admin.dashboard.totalCurriculaPlural': '{count} Total Curricula Created',
  'admin.dashboard.enrolledStudents': 'Enrolled Students',
  'admin.dashboard.activeEnrollmentsSingular': '{count} Active Track Enrollment',
  'admin.dashboard.activeEnrollmentsPlural': '{count} Active Track Enrollments',
  'admin.dashboard.pendingEvaluations': 'Pending Evaluations',
  'admin.dashboard.awaitingGradeSingular': '{count} Submission awaiting grade →',
  'admin.dashboard.awaitingGradePlural': '{count} Submissions awaiting grade →',
  'admin.dashboard.certificatesIssued': 'Certificates Issued',
  'admin.dashboard.trackCompletionsSingular': '{count} Track Completion',
  'admin.dashboard.trackCompletionsPlural': '{count} Track Completions',
  'admin.dashboard.courseOverviewBadge': 'Course Overview',
  'admin.dashboard.courseOverviewTitle': 'Course Progress & Student Activity',
  'admin.dashboard.courseOverviewSubtitle': 'Select any course to inspect enrolled students, progress, assignments, and exam scores.',
  'admin.dashboard.noCoursesEmpty': 'You have not created any courses yet. Create a course to view student activity.',
  'admin.dashboard.createCourseCta': 'Create Course',
  'admin.dashboard.loadingActivity': 'Loading course activity metrics...',
  'admin.dashboard.telemetryEnrolled': 'Enrolled Students:',
  'admin.dashboard.telemetrySubmitted': 'Assignments Submitted:',
  'admin.dashboard.telemetryAttempts': 'Exam Attempts:',
  'admin.dashboard.telemetryCompleted': 'Completed Students:',
  'admin.dashboard.studentsEnrolledHeading': 'Students Enrolled in {course} ({count})',
  'admin.dashboard.colStudent': 'Student',
  'admin.dashboard.colProgress': 'Progress',
  'admin.dashboard.colAssignments': 'Assignments',
  'admin.dashboard.colExams': 'Exams',
  'admin.dashboard.colEligibility': 'Certificate Eligibility',
  'admin.dashboard.colEnrolledOn': 'Enrolled On',
  'admin.dashboard.noEnrolledStudents': 'No students enrolled in this course yet.',
  'admin.dashboard.submittedCount': '{count} Submitted',
  'admin.dashboard.passedBenchmark': 'Passed Benchmark',
  'admin.dashboard.needsRetake': 'Needs Retake',
  'admin.dashboard.pendingAttempt': 'Pending Attempt',
  'admin.dashboard.noExamTrack': 'No Exam Track',
  'admin.dashboard.reviewIssueCert': 'Review & Issue Credential →',

  'instructor.dashboard.greeting': 'வணக்கம், {name}!',
  'instructor.dashboard.facultyLabel': 'Faculty & Course Instructor',
  'instructor.dashboard.consoleBadge': 'Instructor Console',
  'instructor.dashboard.assignedBadge': 'Assigned Courses',
  'instructor.dashboard.gradeSubmissionsBtn': 'Grade Submissions',
  'instructor.dashboard.uploadMaterialsBtn': 'Upload Materials',
  'instructor.dashboard.totalCoursesCreatedSingular': '{count} Total Curriculum Created',
  'instructor.dashboard.totalCoursesCreatedPlural': '{count} Total Curricula Created',
  'instructor.dashboard.noPendingSubmissions': 'No submissions awaiting grade',
  'instructor.dashboard.certificatesExams': 'Certificates / Exams',
  'instructor.dashboard.examAttemptsCompletedSingular': '{count} Exam Attempt Completed',
  'instructor.dashboard.examAttemptsCompletedPlural': '{count} Exam Attempts Completed',
  'instructor.dashboard.courseOverviewSubtitle': 'Inspect students enrolled in your assigned courses, their progress, assignments, and exam scores.',
  'instructor.dashboard.noAssignedTitle': 'No courses assigned to your faculty profile yet.',
  'instructor.dashboard.noAssignedDesc': 'The academy administrator assigns courses from the Instructor Management console.',
  'instructor.dashboard.myAssignedCoursesTitle': 'My Assigned Courses',
  'instructor.dashboard.noAssignedEmptyTitle': 'No Courses Assigned Yet',
  'instructor.dashboard.noAssignedEmptyDesc': 'You do not have any courses assigned to your faculty profile. You can request assignment to one of our published academy courses.',
  'instructor.dashboard.pendingRequestSingular': 'You have {count} course assignment request pending review',
  'instructor.dashboard.pendingRequestPlural': 'You have {count} course assignment requests pending review',
  'instructor.dashboard.requestAssignmentBtn': 'Request Course Assignment',
  'instructor.dashboard.cardStudents': 'Students',
  'instructor.dashboard.cardPendingSubs': 'Pending Submissions',
  'instructor.dashboard.manageCourseTabs': 'Manage Course & Tabs',
  'instructor.dashboard.quickAssignmentsTitle': 'Assignments & Grading',
  'instructor.dashboard.quickAssignmentsDesc': 'Review code and project submissions',
  'instructor.dashboard.quickExamsTitle': 'Examinations',
  'instructor.dashboard.quickExamsDesc': 'Create and manage course exams',
  'instructor.dashboard.quickAttendanceTitle': 'Attendance Records',
  'instructor.dashboard.quickAttendanceDesc': 'Mark and track session presence',
  'instructor.dashboard.requestModalTitle': 'Request Course Assignment',
  'instructor.dashboard.requestModalDesc': 'Select a published course curriculum and submit an assignment request to academy administrators.',
  'instructor.dashboard.selectCourseLabel': 'Select Published Course',
  'instructor.dashboard.loadingCourses': 'Loading published courses...',
  'instructor.dashboard.messageAdminLabel': 'Message to Academy Admin (Optional)',
  'instructor.dashboard.messageAdminPlaceholder': 'Explain your domain experience, teaching availability, or reasons for requesting this track...',
  'instructor.dashboard.submitting': 'Submitting...',
  'instructor.dashboard.submitRequest': 'Submit Request',

  'student.dashboard.greeting': 'வணக்கம், {name}!',
  'student.dashboard.welcome': 'Welcome, {name}!',
  'student.dashboard.batchLabel': '{start}–{end} Batch',
  'student.dashboard.joinCommunity': 'Join Community',
  'student.dashboard.milestonesTitle': 'Your Academic Milestone Progress',
  'student.dashboard.activeProgressBadge': 'Active Progress',
  'student.dashboard.milestoneEnrolled': 'Enrolled Courses',
  'student.dashboard.milestoneAttendance': 'Live Attendance',
  'student.dashboard.milestoneAssignments': 'Assignments',
  'student.dashboard.milestoneExam': 'Technical Exam',
  'student.dashboard.milestoneCert': 'Verified Certificate',
  'student.dashboard.statusActiveCount': '{count} Active',
  'student.dashboard.statusAttendedCount': '{count} Attended',
  'student.dashboard.statusAllCompleted': 'All Completed',
  'student.dashboard.statusPendingCount': '{count} Pending',
  'student.dashboard.statusNotRequired': 'Not Required',
  'student.dashboard.statusPassed': 'Passed',
  'student.dashboard.statusRemainingCount': '{count} Remaining',
  'student.dashboard.statusIssuedVerified': 'Issued & Verified',
  'student.dashboard.statusInProgress': 'In Progress',
  'student.dashboard.cardProgressSummary': '{inProgress} in progress • {completed} completed',
  'student.dashboard.overallProgress': 'Overall Progress',
  'student.dashboard.sessionsCompletedCount': '{count} sessions completed',
  'student.dashboard.pendingTasks': 'Pending Tasks',
  'student.dashboard.upcomingExamSingular': '{count} upcoming exam',
  'student.dashboard.upcomingExamPlural': '{count} upcoming exams',
  'student.dashboard.certificatesCard': 'Certificates',
  'student.dashboard.viewCredentialsLink': 'View Credentials →',
  'student.dashboard.completeSessionsUnlock': 'Complete all sessions to unlock',
  'student.dashboard.activeCoursesHeading': 'Active Courses',
  'student.dashboard.viewAllEnrolled': 'View All Enrolled Courses ({count})',
  'student.dashboard.resubmitPayment': 'Resubmit Payment',
  'student.dashboard.continueCourse': 'Continue Course',
  'student.dashboard.courseProgress': 'Course Progress',
  'student.dashboard.sessionsLabel': 'Sessions',
  'student.dashboard.certificateStatus': 'Certificate Status',
  'student.dashboard.certificateIssued': 'Certificate Issued',
  'student.dashboard.publishedCatalogTitle': 'Published Technical Courses ({count})',
  'student.dashboard.publishedCatalogDesc': 'You are not enrolled in any courses yet. Explore our published courses and begin your learning path:',
  'student.dashboard.viewFullDirectory': 'View Full Directory',
  'student.dashboard.publishedTrackBadge': 'Published Track',
  'student.dashboard.noPublishedCourses': 'No published courses available at this moment.',
  'student.dashboard.upcomingLiveTitle': 'Upcoming Live Sessions',
  'student.dashboard.viewSchedule': 'View Schedule',
  'student.dashboard.noUpcomingLive': 'No upcoming live sessions scheduled.',
  'student.dashboard.liveNow': 'LIVE NOW',
  'student.dashboard.ended': 'Ended',
  'student.dashboard.upcoming': 'Upcoming',
  'student.dashboard.joinLiveClass': 'Join Live Class',
  'student.dashboard.sessionEnded': 'Session Ended',
  'student.dashboard.opensAt': 'Opens at {time}',
  'student.dashboard.technicalExamHeading': 'Technical Examination',
  'student.dashboard.alreadySubmitted': 'Already Submitted',
  'student.dashboard.durationMins': 'Duration: {mins} Mins',
  'student.dashboard.passingMarks': 'Passing: {passing} / {total}',
  'student.dashboard.viewCertificate': 'View Certificate',
  'student.dashboard.noAttemptsLeft': 'Already Submitted (No attempts left)',
  'student.dashboard.resumeExam': 'Resume Exam',
  'student.dashboard.retakeExamLeft': 'Retake Exam ({count} left)',
  'student.dashboard.lockedSessionsDone': 'Locked ({percent}% sessions done)',
  'student.dashboard.startExam': 'Start Exam',
  'student.dashboard.noScheduledExams': 'No scheduled exams at this time.',
  'student.dashboard.topLearners': 'Top Learners',
  'student.dashboard.viewFullLeaderboard': 'View full leaderboard',
  'student.dashboard.noLeaderboardYet': 'Complete courses and assessments to appear on the Top Learners board.',
  'student.dashboard.youTag': '(You)',
  'student.dashboard.yourOverallRank': 'Your overall rank',
  'student.dashboard.recentAnnouncements': 'Recent Announcements',
  'student.dashboard.noAnnouncementsYet': 'No announcements yet.',

  'student.profile.badge': 'Academic Record',
  'student.profile.title': 'Student Profile & Credentials',
  'student.profile.subtitle': 'Your official academic details are used for certificate generation and college attendance validation.',
  'student.profile.savedMsg': 'Profile details saved successfully.',
  'student.profile.fullNameLabel': 'Full Name (Printed on Certificate)',
  'student.profile.phoneLabel': 'Phone Number (WhatsApp Channel)',
  'student.profile.collegeLabel': 'College / Institute Name',
  'student.profile.deptLabel': 'Department / Degree',
  'student.profile.yearLabel': 'Year of Study',
  'student.profile.leaderboardLabel': 'Show me on leaderboard',
  'student.profile.leaderboardDesc': 'Other students will see your first name and last initial only.',
  'student.profile.saveBtn': 'Save Profile Information',

  'student.doubts.badge': 'Peer & Mentor Support',
  'student.doubts.title': 'Workshop Doubts & Community',
  'student.doubts.subtitle': 'Connect with classmates, mentors, and instructors on WhatsApp for help with coursework.',
  'student.doubts.whatsappTitle': 'Official Batch WhatsApp Community',
  'student.doubts.whatsappDesc': 'Live peer channels, session reminders, code snippets, and direct access to instructor.',
  'student.doubts.joinWhatsappBtn': 'Join WhatsApp Group',
  'student.doubts.whatsappFooter': 'Configured and monitored by TNV Workshop academic coordination desk.',
  'student.doubts.emailTitle': 'Email Query Support',
  'student.doubts.emailDesc': 'For code reviews, assignment clarification, or evaluation feedback inquiries.',
  'student.doubts.helplineTitle': 'Academic Helpline',
  'student.doubts.helplineDesc': 'Available Monday to Saturday from 9:00 AM to 7:00 PM for enrollment and portal issues.',

  'notifications.studentTitle': 'Notification Center',
  'notifications.adminTitle': 'Admin Notifications',
  'notifications.studentSubtitle': 'Stay updated on enrollment approvals, assignment reviews, exams, and live session alerts.',
  'notifications.adminSubtitle': 'System activity, student enrollment alerts, assignment submissions, and platform notices.',
  'notifications.unreadCount': '{count} unread',
  'notifications.markAllRead': 'Mark All as Read',
  'notifications.emptyStudent': 'No notifications to display.',
  'notifications.emptyAdmin': 'No notifications in your admin inbox.',
  'notifications.openLink': 'Open',
  'notifications.goToLink': 'Go to link',
  'notifications.markRead': 'Mark as read',
  'notifications.detailsTitle': 'Notification Details',
  'notifications.typeSuffix': '{type} notification',

  'verify.officialVerified': 'Official Credential Verified',
  'verify.validActive': 'Valid & Active',
  'verify.recipientName': 'Recipient Name:',
  'verify.credentialStatus': 'Credential Status:',
  'verify.courseProgramTitle': 'Course / Program Title:',
  'verify.overallScoreGrade': 'Overall Score & Grade:',
  'verify.issueDate': 'Issue Date:',
  'verify.signatory': 'Signatory:',
  'verify.downloadOfficialPdf': 'Download Official PDF Certificate',
  'verify.invalidTitle': 'Invalid or Unrecognized Certificate',
  'verify.invalidDesc': 'No active certificate matching "{id}" was found in our records. Please check the certificate ID or contact contact@tamilnaduvolunteers.org.',

  'auth.forgot.title': 'Password Recovery',
  'auth.forgot.subtitle': 'Enter your registered student email to receive recovery instructions.',
  'auth.forgot.invalidEmail': 'Please provide a valid email address.',
  'auth.forgot.sentDesc': 'A password reset link has been dispatched to {email}. Please check your inbox.',
  'auth.forgot.backSignIn': 'Back to Sign In',
  'auth.forgot.emailLabel': 'Registered Email *',
  'auth.forgot.sendBtn': 'Send Password Reset Link',
  'auth.forgot.returnLogin': 'Return to Login',

  'common.course': 'Course',
  'common.student': 'Student',
  'common.flexible': 'Flexible',
  'common.clear': 'Clear',
  'common.actions': 'Actions',
  'common.noFile': 'No file',
  'common.dismiss': 'Dismiss',
  'common.view': 'View',
  'status.passed': 'Passed',
  'status.failed': 'Failed',
  'status.closed': 'Closed',
  'status.fulfilled': 'Fulfilled',

  'admin.students.title': 'Student Management',
  'admin.students.subtitle': 'Displaying students enrolled in your courses ({name}). Multi-course enrollments are grouped per student.',
  'admin.students.enrolledCount': 'Enrolled Students: {count}',
  'admin.students.bulkAddBtn': 'Bulk Add Students',
  'admin.students.searchPlaceholder': 'Search by student name, email, college...',
  'admin.students.allCourses': 'All My Courses',
  'admin.students.allStatuses': 'All Enrollment Statuses',
  'admin.students.statusActive': 'Actively Learning',
  'admin.students.statusCompleted': 'Curriculum Completed',
  'admin.students.statusPending': 'Pending Approval',
  'admin.students.colStudent': 'Student',
  'admin.students.colCollegeContact': 'College & Contact',
  'admin.students.colCourses': 'Enrolled Course(s)',
  'admin.students.colTracks': 'Tracks',
  'admin.students.colEnrolledDate': 'Enrolled Date',
  'admin.students.colActions': 'Actions',
  'admin.students.loading': 'Loading student directory...',
  'admin.students.empty': 'No students found matching your filters for your courses.',
  'admin.students.noPhone': 'No phone recorded',
  'admin.students.courseSingular': 'Course',
  'admin.students.coursePlural': 'Courses',
  'admin.students.inspectProgress': 'Inspect Progress',
  'admin.students.modalTitle': 'Student Profile: {name}',
  'admin.students.modalDesc': 'Comprehensive course progress, assignments, and curriculum status',
  'admin.students.emailLabel': 'Email:',
  'admin.students.phoneLabel': 'Phone:',
  'admin.students.collegeLabel': 'College:',
  'admin.students.tracksLabel': 'Enrolled Tracks:',
  'admin.students.breakdownTitle': 'Enrolled Courses & Academic Progression',
  'admin.students.enrolledOnLabel': 'Enrolled on: {date}',
  'admin.students.progressLabel': 'Course Session Progress:',
  'admin.students.badgeCompleted': 'COMPLETED',
  'admin.students.badgeInProgress': 'IN PROGRESS',

  'admin.bulkStudents.title': 'Bulk Add Students',
  'admin.bulkStudents.desc': 'Upload a CSV or Excel (.xlsx) roster to provision new student accounts safely on the server without overwriting existing users.',
  'admin.bulkStudents.uploadAnother': 'Upload Another File',
  'admin.bulkStudents.createBtn': 'Create {count} Student Account(s)',
  'admin.bulkStudents.step1Title': '1. Download Template & Upload Student List',
  'admin.bulkStudents.step1Desc': 'Required columns: Full Name, Email. Optional: Phone, College Name, Department, Year of Study. Existing accounts are never overwritten.',
  'admin.bulkStudents.downloadCsv': 'Download CSV Template',
  'admin.bulkStudents.downloadExcel': 'Download Excel Template',
  'admin.bulkStudents.selectedFile': 'Selected file: {name}',
  'admin.bulkStudents.supportedFormats': 'Supports .csv and .xlsx files (max 5 MB, up to 500 rows).',
  'admin.bulkStudents.validating': 'Validating File...',
  'admin.bulkStudents.chooseDifferent': 'Choose Different File',
  'admin.bulkStudents.uploadFile': 'Upload CSV / Excel',
  'admin.bulkStudents.totalParsed': 'Total Parsed Rows',
  'admin.bulkStudents.validReady': 'Valid & Ready to Create',
  'admin.bulkStudents.invalidExists': 'Invalid / Already Exists',
  'admin.bulkStudents.step2Title': '2. Preview & Pre-Validation Results',
  'admin.bulkStudents.tabAll': 'All ({count})',
  'admin.bulkStudents.tabReady': 'Ready ({count})',
  'admin.bulkStudents.tabIssues': 'Issues ({count})',
  'admin.bulkStudents.colRow': 'Row',
  'admin.bulkStudents.colFullName': 'Full Name',
  'admin.bulkStudents.colEmail': 'Email',
  'admin.bulkStudents.colCollegeDept': 'College / Dept',
  'admin.bulkStudents.colValidation': 'Validation',
  'admin.bulkStudents.missing': 'Missing',
  'admin.bulkStudents.ready': 'Ready',
  'admin.bulkStudents.studentsAdded': 'Students Added',
  'admin.bulkStudents.failedSkipped': 'Failed / Skipped Rows',
  'admin.bulkStudents.downloadFailedCsv': 'Download Failed Rows CSV',
  'admin.bulkStudents.addedAccounts': 'Added Accounts ({count})',
  'admin.bulkStudents.failedRowsTitle': 'Failed / Skipped Rows ({count})',

  'admin.paid.title': 'Paid Course Enrollments',
  'admin.paid.subtitleCanApprove': 'Verify reference codes & received amounts in your bank statement before approving student access.',
  'admin.paid.subtitleViewOnly': 'View paid course enrollment submissions and verification status for your assigned courses.',
  'admin.paid.exportCsv': 'Export CSV',
  'admin.paid.tabPending': 'Pending Approval',
  'admin.paid.tabApproved': 'Approved',
  'admin.paid.tabRejected': 'Rejected',
  'admin.paid.searchPlaceholder': 'Search student name, email, ref code, or UTR...',
  'admin.paid.allCourses': 'All Courses',
  'admin.paid.colStudent': 'Student',
  'admin.paid.colContact': 'Contact',
  'admin.paid.colCourse': 'Course',
  'admin.paid.colExpected': 'Expected',
  'admin.paid.colRefUtr': 'Ref Code / UTR',
  'admin.paid.colSubmitted': 'Submitted',
  'admin.paid.colScreenshot': 'Screenshot',
  'admin.paid.colStatus': 'Status',
  'admin.paid.colApprovedInfo': 'Approved By / Info',
  'admin.paid.colActions': 'Actions',
  'admin.paid.loading': 'Loading paid course enrollments...',
  'admin.paid.empty': 'No {tab} paid course enrollments match the selected filters.',
  'admin.paid.noPhone': 'No phone',
  'admin.paid.awaitingReview': 'Awaiting review',
  'admin.paid.verifiedAdmin': 'Verified Admin',
  'admin.paid.verifyApproveBtn': 'Verify & Approve',
  'admin.paid.rejectBtn': 'Reject',
  'admin.paid.proofModalTitle': 'Payment Proof — {name}',
  'admin.paid.approveModalTitle': 'Verify Bank Receipt & Approve Enrollment',
  'admin.paid.approveModalDesc': 'Verify in the bank statement, not just the screenshot.',
  'admin.paid.bankWarning': 'Verify in the bank statement, not just the screenshot.',
  'admin.paid.expectedAmountLabel': 'Expected Amount:',
  'admin.paid.refCodeLabel': 'Reference Code:',
  'admin.paid.utrLabel': 'UTR:',
  'admin.paid.receivedAmountLabel': 'Enter the amount you see in the bank statement for this reference *',
  'admin.paid.notesLabel': 'Verification Notes (Optional, max 500 chars)',
  'admin.paid.notesPlaceholder': 'e.g. Verified in HDFC statement batch #14',
  'admin.paid.rejectCorrectionBtn': 'Reject / Request correction',
  'admin.paid.confirmCheckbox': 'I confirm ₹{amount} was received in the bank account.',
  'admin.paid.approveUnlockBtn': 'Approve & Unlock Course',
  'admin.paid.rejectModalTitle': 'Reject / Request Payment Correction',
  'admin.paid.rejectModalDesc': 'Provide a clear reason so the student can resubmit valid payment proof.',
  'admin.paid.rejectReasonLabel': 'Rejection Reason *',
  'admin.paid.rejectReasonPlaceholder': 'e.g. Amount mismatched / UTR not found in bank statement...',
  'admin.paid.confirmRejectBtn': 'Confirm Rejection',

  'admin.settings.badge': 'Settings',
  'admin.settings.title': 'Platform & Workshop Settings',
  'admin.settings.subtitle': 'Update the WhatsApp community link, UPI payment details, and default certificate signatory.',
  'admin.settings.savedMsg': 'Settings saved. Changes take effect immediately.',
  'admin.settings.invalidEmail': 'Please provide a valid support email address.',
  'admin.settings.whatsappTitle': 'Doubt Clarification & WhatsApp Community',
  'admin.settings.whatsappDesc': 'Update the official WhatsApp group link accessible to all registered and approved students.',
  'admin.settings.whatsappLabel': 'WhatsApp Community Group Link *',
  'admin.settings.whatsappHelper': "Students click 'Join WhatsApp Group' on their dashboard to access this link directly.",
  'admin.settings.paymentTitle': 'Payment Verification Information',
  'admin.settings.paymentDesc': 'Configure the manual payment receiver information displayed to students with pending verification.',
  'admin.settings.upiLabel': 'Official Receiver UPI ID *',
  'admin.settings.accountNameLabel': 'Account Holder Name *',
  'admin.settings.bankNameLabel': 'Bank & Branch Name',
  'admin.settings.accountNoLabel': 'Bank Account Number',
  'admin.settings.ifscLabel': 'IFSC Code',
  'admin.settings.qrUrlLabel': 'Optional Static QR Code Image URL',
  'admin.settings.certTitle': 'Certificate Credentials & Signatory',
  'admin.settings.certDesc': 'Printed on downloadable PDF certificates generated for graduating students.',
  'admin.settings.signatoryNameLabel': 'Primary Signatory Name *',
  'admin.settings.signatoryTitleLabel': 'Primary Signatory Title *',
  'admin.settings.helplineTitle': 'Helpline Contacts',
  'admin.settings.helplineDesc': 'Displayed in landing page footer and student support channels.',
  'admin.settings.supportEmailLabel': 'Support Email *',
  'admin.settings.supportPhoneLabel': 'Academic Helpline Phone *',
  'admin.settings.saveBtn': 'Save Changes',

  'admin.rbac.title': 'Role-Based Access Control (RBAC) Hierarchy',
  'admin.rbac.subtitle': 'Role Hierarchy: Master Admin > Super Admin > Admin > Admin Assistant > Instructor > Student',
  'admin.rbac.loading': 'Loading...',
  'admin.rbac.synced': 'Synced',
  'admin.rbac.default': 'Default',
  'admin.rbac.yourRole': 'Your Role: {role}',
  'admin.rbac.refresh': 'Refresh',
  'admin.rbac.chain': 'Chain:',
  'admin.rbac.yourSession': 'Your Session',
  'admin.rbac.direct': 'Direct:',
  'admin.rbac.effective': 'Effective:',
  'admin.rbac.hideInherited': 'Hide {count} inherited permissions',
  'admin.rbac.showInherited': 'Show +{count} inherited permissions from lower levels',
  'admin.rbac.canManage': 'Can assign/revoke:',
  'admin.rbac.yourPermissions': 'Your Permissions ({count}):',

  'admin.feedback.title': 'Student Feedback, Complaints & Notes Requests',
  'admin.feedback.subtitle': 'Review student issue tickets, manage session notes requests, and deliver official administrative responses.',
  'admin.feedback.tabComplaints': 'Complaints & Support Tickets',
  'admin.feedback.tabNotes': 'Session Notes Requests',
  'admin.feedback.newCount': '{count} new',
  'admin.feedback.colStudent': 'Student',
  'admin.feedback.colCategory': 'Category',
  'admin.feedback.colSubjectDetails': 'Subject & Details',
  'admin.feedback.colDate': 'Date',
  'admin.feedback.colStatus': 'Status',
  'admin.feedback.colAction': 'Administrative Action',
  'admin.feedback.colCourseSession': 'Course & Live Session',
  'admin.feedback.colRequestNote': 'Request Note / Message',
  'admin.feedback.colActions': 'Actions',
  'admin.feedback.emptyComplaints': 'No student feedback or support tickets submitted yet.',
  'admin.feedback.emptyNotes': 'No session notes requested by students yet.',
  'admin.feedback.attachment': 'Attachment {index}',
  'admin.feedback.replyResolve': 'Reply / Resolve',
  'admin.feedback.notesSent': 'Notes Sent',
  'admin.feedback.fulfillReply': 'Fulfill & Reply',
  'admin.feedback.replyLabel': 'Reply:',
  'admin.feedback.respondModalTitle': 'Respond to Student Ticket',
  'admin.feedback.respondModalDesc': 'Provide feedback and deliver administrative resolution reply',
  'admin.feedback.attachedFiles': 'Attached Files:',
  'admin.feedback.ticketStatusLabel': 'Ticket Status *',
  'admin.feedback.responseLabel': 'Official Administrative Response *',
  'admin.feedback.responsePlaceholder': 'Detail resolution steps, instructions, or answers for the student...',
  'admin.feedback.saveDeliverBtn': 'Save & Deliver Response',
  'admin.feedback.statusReplied': 'Replied (Response Delivered)',
  'admin.feedback.statusResolved': 'Resolved (Issue Solved)',
  'admin.feedback.statusInProgress': 'In Progress',
  'admin.feedback.statusClosed': 'Closed',
  'admin.feedback.statusOpen': 'Open',
  'admin.feedback.notesModalTitle': 'Fulfill Session Notes Request',
  'admin.feedback.notesModalDesc': 'Provide Google Drive links, lecture slides, or written notes to the student',
  'admin.feedback.sessionLabel': 'Session:',
  'admin.feedback.studentRequestLabel': "Student's Request:",
  'admin.feedback.notesReplyLabel': 'Notes Resources / Admin Reply *',
  'admin.feedback.notesReplyPlaceholder': 'Include Google Drive links to slides, code repository links, or session notes summary...',
  'admin.feedback.sendNotesBtn': 'Send Notes to Student',

  'admin.reports.title': 'Reports & Analytics',
  'admin.reports.subtitle': 'Select any course to view student completion data and download CSV reports.',
  'admin.reports.downloadReport': 'Download Report',
  'admin.reports.courseReportsTitle': 'Course Reports ({count})',
  'admin.reports.selectCourseHint': 'Select a course to inspect its reports and analytics',
  'admin.reports.loading': 'Loading courses and metrics...',
  'admin.reports.empty': 'No courses available.',
  'admin.reports.studentsLabel': 'Students',
  'admin.reports.enrolledCount': '{count} Enrolled',
  'admin.reports.submissionsLabel': 'Submissions',
  'admin.reports.deliveredCount': '{count} Delivered',
  'admin.reports.examAttemptsLabel': 'Exam Attempts',
  'admin.reports.recordedCount': '{count} Recorded',
  'admin.reports.certificatesLabel': 'Certificates',
  'admin.reports.issuedCount': '{count} Issued',
  'admin.reports.courseAnalytics': 'Course Analytics',
  'admin.reports.openReports': 'Open Reports',
  'admin.reports.allCourseExports': 'All-Course Institutional Data Exports',
  'admin.reports.allEnrollments': 'All Enrollments ({count})',
  'admin.reports.allSubmissions': 'All Submissions ({count})',
  'admin.reports.allExams': 'All Exams ({count})',
  'admin.reports.allAttendance': 'All Attendance ({count})',
  'admin.reports.allCertificates': 'All Certificates ({count})',
  'admin.reports.backToAll': 'Back to All Courses',
  'admin.reports.downloadCsv': 'Download Report (CSV)',
  'admin.reports.instructorPrefix': 'Instructor: {name}',
  'admin.reports.verifiedApprovedCount': '{count} verified & approved',
  'admin.reports.gradedByMentorsCount': '{count} graded by mentors',
  'admin.reports.examPassRate': 'Exam Pass Rate',
  'admin.reports.attemptsPassedCount': '{passed} / {total} attempts passed',
  'admin.reports.officialCredentials': 'Official credentials registered',
  'admin.reports.exportDatasetsTitle': 'Export Individual Course Datasets (CSV)',
  'admin.reports.recordsCount': '{count} Records',
  'admin.reports.cardEnrollmentsTitle': 'Course Student Enrollments',
  'admin.reports.cardEnrollmentsDesc': 'Student roster, college name, department, year of study, contact phone, and approval statuses.',
  'admin.reports.downloadEnrollmentsCsv': 'Download Enrollments CSV',
  'admin.reports.cardSubmissionsTitle': 'Course Assignment Submissions',
  'admin.reports.cardSubmissionsDesc': 'Student solutions, repository links, submission timestamps, mentor scores, and evaluation notes.',
  'admin.reports.downloadSubmissionsCsv': 'Download Submissions CSV',
  'admin.reports.cardExamsTitle': 'Course Examination Performance',
  'admin.reports.cardExamsDesc': 'Student MCQ exam attempts, scores out of total, percentage, pass/fail status, and timestamp.',
  'admin.reports.downloadExamsCsv': 'Download Exams CSV',
  'admin.reports.cardCertsTitle': 'Course Certificates Distribution',
  'admin.reports.cardCertsDesc': 'Official issued certificates, certificate numbers, recipients, issue dates, and validation status.',
  'admin.reports.downloadCertsCsv': 'Download Certificates CSV',

  'admin.courses.tabMain': 'Main Course Section',
  'admin.courses.tabPublished': 'Published Courses',
  'admin.courses.noDraftTitle': 'No Draft Courses in Main Section',
  'admin.courses.noDraftPublishedDesc': 'You have {count} published course(s) live in the Published Courses section. Click below to create a new draft course.',
  'admin.courses.noDraftEmptyDesc': 'You have not created any courses yet. Click below to start building your own custom course.',
  'admin.courses.createNowBtn': 'Create Course Now',
  'admin.courses.viewPublishedBtn': 'View Published Courses ({count})',
  'admin.courses.noPublishedTitle': 'No Published Courses Yet',
  'admin.courses.noPublishedDesc': 'Once you publish a course from the Main Course section, it will automatically move here and become visible to students.',
  'admin.courses.goToMainBtn': 'Go to Main Course Section',
  'admin.courses.paidBadge': 'PAID • ₹{price}',
  'admin.courses.freeBadge': 'FREE',
  'admin.courses.curriculumLabel': 'Curriculum:',
  'admin.courses.modulesSessionsCount': '{modules} Modules • {sessions} Sessions',
  'admin.courses.enrolledStudentsLabel': 'Enrolled Students:',
  'admin.courses.activeStudentsCount': '{count} Active Students',
  'admin.courses.createdOnLabel': 'Created On:',
  'admin.courses.editCourseBtn': 'Edit Course',
  'admin.courses.gradesBtn': 'Grades',
  'admin.courses.leaderboardBtn': 'Leaderboard',
  'admin.courses.unpublishBtn': 'Unpublish Course',
  'admin.courses.publishBtn': 'Publish Course',

  'admin.grades.backToCourses': 'Back to Courses',
  'admin.grades.courseNotAssigned': 'Course Not Assigned',
  'admin.grades.courseNotAssignedDesc': 'You can only view grades for courses assigned to you.',
  'admin.grades.returnMyCourses': 'Return to My Courses',
  'admin.grades.loadingCourse': 'Loading Course...',
  'admin.grades.gradesTabSubtitle': 'Grades Tab • Student Performance & Grading Settings',
  'admin.grades.panelTitle': 'Student Grades & Weighting',
  'admin.grades.panelSubtitle': 'Missing components (e.g. courses without quizzes or recorded attendance) automatically redistribute weight. Results stay provisional until course completion.',
  'admin.grades.gradingSettingsBtn': 'Grading Settings',
  'admin.grades.kpiEnrolledStudents': 'Enrolled Students',
  'admin.grades.finalizedCount': '{count} finalized',
  'admin.grades.kpiAverageScore': 'Average Score',
  'admin.grades.weightedScore': 'Weighted overall score',
  'admin.grades.kpiPassingRate': 'Passing Rate',
  'admin.grades.meetingPassMark': '{count} meeting {passMark}% pass mark',
  'admin.grades.kpiConfiguredWeights': 'Configured Weights',
  'admin.grades.weightsSummary': 'Exam {exams}% • Assign {assignments}% • Quiz {quizzes}% • Att {attendance}%',
  'admin.grades.passMarkLabel': 'Pass mark: {passMark}%',
  'admin.grades.searchStudentPlaceholder': 'Search student name or email...',
  'admin.grades.allStatuses': 'All Statuses',
  'admin.grades.statusPassedOnly': 'Passed Only',
  'admin.grades.statusFailedOnly': 'Below Pass Mark / F',
  'admin.grades.statusProvisional': 'Provisional (In Progress)',
  'admin.grades.statusFinalized': 'Finalized (Course Completed)',
  'admin.grades.allGradeLetters': 'All Grade Letters',
  'admin.grades.gradeOption': 'Grade {letter}',
  'admin.grades.calculating': 'Calculating student grades...',
  'admin.grades.noMatchingTitle': 'No matching student grade records',
  'admin.grades.noMatchingDesc': 'Enrolled students appear here automatically once enrolled in this course.',
  'admin.grades.colExam': 'Exam',
  'admin.grades.colQuizzes': 'Quizzes',
  'admin.grades.colAttendance': 'Attendance',
  'admin.grades.colFinalScore': 'Final Score',
  'admin.grades.colGrade': 'Grade',
  'admin.grades.notAttempted': 'Not attempted',
  'admin.grades.notCounted': 'Not counted',
  'admin.grades.attendFinalExam': 'Attend Final Exam',
  'admin.grades.finalExamPending': 'Final Exam Pending',
  'admin.grades.provisional': 'Provisional',
  'admin.grades.modalTitle': 'Grading Settings',
  'admin.grades.modalDesc': 'Configure component weights (must total 100%), pass mark, and grade letter thresholds.',
  'admin.grades.componentWeightsTitle': 'Component Weights (%)',
  'admin.grades.totalPercentLabel': 'Total: {total}% / 100%',
  'admin.grades.examsPct': 'Exams (%)',
  'admin.grades.assignmentsPct': 'Assignments (%)',
  'admin.grades.quizzesPct': 'Quizzes (%)',
  'admin.grades.attendancePct': 'Attendance (%)',
  'admin.grades.gradeBandsTitle': 'Grade Bands (Minimum Score %)',
  'admin.grades.resetDefaultsBtn': 'Reset Defaults',
  'admin.grades.saveSettingsBtn': 'Save Settings',

  'admin.assign.title': 'Role & Course Assignment',
  'admin.assign.subtitle': 'Assign staff roles and course permissions according to your access hierarchy.',
  'admin.assign.tabInstructors': 'Instructors',
  'admin.assign.tabAdmins': 'Admins',
  'admin.assign.tabSuperAdmins': 'Super Admins',
  'admin.assign.adminsNote': 'Admins manage only the courses assigned to them.',
  'admin.assign.assignNewAdminBtn': 'Assign New Admin',
  'admin.assign.activeAdmins': 'Active Admins',
  'admin.assign.courseScopedAdmins': 'Course-Scoped Administrators',
  'admin.assign.courseAssignments': 'Course Assignments',
  'admin.assign.activeCourseAdminLinks': 'Active course-admin links',
  'admin.assign.eligibleUsers': 'Eligible Users',
  'admin.assign.studentsInstructorsAvailable': 'Students & Instructors available',
  'admin.assign.searchAdminsPlaceholder': 'Search admins by name, email, department...',
  'admin.assign.loadingAdmins': 'Loading admin assignments...',
  'admin.assign.noAdminsTitle': 'No Admins Found',
  'admin.assign.noAdminsDesc': 'Use "Assign New Admin" to promote a user and assign courses to them.',
  'admin.assign.noCoursesAssignedYet': 'No courses assigned yet',
  'admin.assign.manageCoursesCount': 'Manage Courses ({count})',
  'admin.assign.revokeRoleBtn': 'Revoke Role',
  'admin.assign.masterOnlyTitle': 'Master Admin Controls Only',
  'admin.assign.masterOnlyDesc': 'Super Admins have full platform access across all courses. Master Admin access cannot be changed from this page.',
  'admin.assign.assignSuperAdminBtn': 'Assign Super Admin',
  'admin.assign.activeSuperAdmins': 'Active Super Admins',
  'admin.assign.fullAccessStaff': 'Full Access Staff',
  'admin.assign.eligibleSaDesc': 'Admins, Instructors & Students',
  'admin.assign.searchSaPlaceholder': 'Search super admins by name or email...',
  'admin.assign.loadingSa': 'Loading super admins...',
  'admin.assign.noSaTitle': 'No Super Admins Assigned',
  'admin.assign.noSaDesc': 'Use "Assign Super Admin" to promote a user below Master Admin.',
  'admin.assign.modalAssignAdminTitle': 'Assign New Admin & Courses',
  'admin.assign.step1SelectUser': '1. Select User (Students & Instructors)',
  'admin.assign.searchNameEmailPlaceholder': 'Search by name or email...',
  'admin.assign.noEligibleUsers': 'No eligible users found.',
  'admin.assign.step2AssignCourses': '2. Assign Courses ({count} selected)',
  'admin.assign.confirmAssignAdminBtn': 'Confirm Assign Admin',
  'admin.assign.assigning': 'Assigning...',
  'admin.assign.modalManageAdminTitle': 'Manage Courses — {name}',
  'admin.assign.modalManageAdminDesc': 'Select which courses this Admin is allowed to manage and view across the Admin Console.',
  'admin.assign.saveCourseAssignmentsBtn': 'Save Course Assignments',
  'admin.assign.saving': 'Saving...',
  'admin.assign.modalAssignSaTitle': 'Assign Super Admin',
  'admin.assign.modalAssignSaDesc': 'Select a user below Master Admin (Student, Instructor, or Admin) to grant Super Admin privileges across all courses.',
  'admin.assign.confirmSaBtn': 'Confirm Super Admin',
  'admin.assign.modalRevokeTitle': 'Revoke {role} Privileges',
  'admin.assign.confirmRevokeQ': 'Are you sure you want to revoke {role} access?',
  'admin.assign.confirmRevokeDesc': '{name} will be reverted to a Student role and all of their assigned courses will be removed.',
  'admin.assign.confirmRevokeBtn': 'Confirm Revoke Role',
  'admin.assign.revoking': 'Revoking...',

  'admin.instructors.embeddedDesc': 'Assign instructors to your assigned courses, manage faculty privileges, or review course requests.',
  'admin.instructors.restrictedDesc': 'Promote members to instructors, configure course curriculum assignments, and review faculty requests.',
  'admin.instructors.promoteBtn': 'Promote User to Instructor',
  'admin.instructors.title': 'Instructor & Faculty Management',
  'admin.instructors.subtitle': 'Promote academy members to instructors, configure course curriculum assignments, and manage access privileges.',
  'admin.instructors.kpiActiveInstructors': 'Active Instructors',
  'admin.instructors.kpiAuthorizedFaculty': 'Authorized Faculty Members',
  'admin.instructors.kpiAssignedCourses': 'Assigned Courses',
  'admin.instructors.kpiWithFaculty': 'Curricula with assigned faculty',
  'admin.instructors.kpiEligibleStudents': 'Eligible Students',
  'admin.instructors.kpiAvailablePromote': 'Available to promote as instructor',
  'admin.instructors.tabActiveFaculty': 'Active Faculty ({count})',
  'admin.instructors.tabRequests': 'Course Assignment Requests',
  'admin.instructors.searchPlaceholder': 'Search instructors by name, email, department...',
  'admin.instructors.emptySearch': 'No instructors match your search.',
  'admin.instructors.emptyList': 'No instructors appointed yet.',
  'admin.instructors.emptyDesc': 'Click "Promote User to Instructor" above to select an enrolled member and assign them course responsibility.',
  'admin.instructors.assignedCoursesCount': 'Assigned Courses ({count})',
  'admin.instructors.noCoursesYet': 'No courses assigned yet. Click "Assign Courses" to give access.',
  'admin.instructors.assignCoursesBtn': 'Assign Courses',
  'admin.instructors.requestsHeading': 'Pending & Past Course Assignment Requests',
  'admin.instructors.requestsDesc': 'Instructors requesting teaching assignments for curriculum courses.',
  'admin.instructors.totalRequests': 'Total requests:',
  'admin.instructors.noRequestsTitle': 'No course assignment requests yet.',
  'admin.instructors.noRequestsDesc': 'When faculty members request assignments from their dashboard, they will appear here for administrative approval.',
  'admin.instructors.courseRequested': 'Course requested:',
  'admin.instructors.anyAvailableCourse': 'Any Available Curriculum Course',
  'admin.instructors.requestedOn': 'Requested {date}',
  'admin.instructors.reviewedOn': 'Reviewed {date}',
  'admin.instructors.approveBtn': 'Approve',
  'admin.instructors.rejectBtn': 'Reject',
  'admin.instructors.processing': 'Processing...',
  'admin.instructors.approvedAssigned': 'Approved & Assigned',
  'admin.instructors.modalPromoteTitle': 'Promote Member to Instructor Role',
  'admin.instructors.modalPromoteDesc': 'Select an existing registered student or member to promote to an Instructor. Once appointed, they gain access to the dedicated Instructor Portal for their assigned courses.',
  'admin.instructors.step1SelectStudent': '1. Select Student Member',
  'admin.instructors.searchStudentsPlaceholder': 'Search eligible students by name or email...',
  'admin.instructors.noEligibleStudents': 'No eligible students found.',
  'admin.instructors.step2AssignOptional': '2. Assign Courses (Optional, can also configure later)',
  'admin.instructors.noCoursesAvailable': 'No courses available.',
  'admin.instructors.promoteConfirmBtn': 'Promote to Instructor',
  'admin.instructors.promoting': 'Promoting...',
  'admin.instructors.modalAssignTitle': 'Assign Courses: {name}',
  'admin.instructors.modalAssignDesc': 'Select which courses this instructor has authority to teach, upload materials for, and evaluate submissions & exams.',
  'admin.instructors.noCoursesCreated': 'No courses created yet.',
  'admin.instructors.saveAssignmentsBtn': 'Save Assignments',
  'admin.instructors.modalRevokeTitle': 'Revoke Instructor Privileges',
  'admin.instructors.modalRevokeQ': 'Are you sure you want to revoke instructor status?',
  'admin.instructors.modalRevokeDesc': '{name} will be reverted to a Student role. All of their course assignments will be removed.',

  'staff.assignments.title': 'Assignment Manager',
  'staff.assignments.subtitle': 'Browse assignments by course, configure grading rubrics, and review student code submissions.',
  'staff.assignments.reviewAllSubs': 'Review All Submissions',
  'staff.assignments.newAssignmentBtn': 'New Assignment',
  'staff.assignments.selectCourseCount': 'Select a Course ({count})',
  'staff.assignments.selectCourseHint': 'Click a course card to view its assignments and submissions',
  'staff.assignments.noCoursesEmpty': 'No courses created yet. Please create a course first.',
  'staff.assignments.assignmentsLabel': 'Assignments',
  'staff.assignments.pendingReviewCount': '● {count} Pending Review',
  'staff.assignments.allEvaluated': 'All evaluated',
  'staff.assignments.viewAssignments': 'View Assignments',
  'staff.assignments.backAllCourses': 'Back to All Courses',
  'staff.assignments.courseAuditBtn': 'Course Audit & Certification',
  'staff.assignments.addToCourseBtn': 'Add Assignment to Course',
  'staff.assignments.courseAssignmentsHeading': 'Assignments for this Course ({count})',
  'staff.assignments.emptyCourseAssignments': 'No assignments have been created for this course yet. Click "Add Assignment to Course" above to create one.',
  'staff.assignments.maxMarksBadge': 'Max Marks: {max} (Pass: {pass})',
  'staff.assignments.duePrefix': '• Due: {date}',
  'staff.assignments.submissionsLogged': '• {count} Submissions logged',
  'staff.assignments.subsUnderCourseHeading': 'Submissions under this Course ({count})',
  'staff.assignments.emptyCourseSubs': 'No student submissions received for this course yet.',
  'staff.assignments.colAssignment': 'Assignment',
  'staff.assignments.colSolution': 'Submitted Solution',
  'staff.assignments.colStatusScore': 'Status & Score',
  'staff.assignments.reEvaluate': 'Re-Evaluate',
  'staff.assignments.gradeSubmission': 'Grade Submission',
  'staff.assignments.gradeModalTitle': 'Grade Assignment Submission',
  'staff.assignments.studentSubmissionLabel': 'Student Submission:',
  'staff.assignments.noContent': 'No content provided',
  'staff.assignments.marksLabel': 'Marks Obtained (out of 100) *',
  'staff.assignments.feedbackLabel': 'Mentor Feedback & Review Notes',
  'staff.assignments.feedbackPlaceholder': 'Write constructive evaluation notes for the student...',
  'staff.assignments.savePostGradeBtn': 'Save & Post Grade',
  'staff.assignments.createModalTitle': 'Create New Technical Assignment',
  'staff.assignments.createModalDesc': 'Publish instructions, deadlines and scoring rubrics',
  'staff.assignments.associatedCourseLabel': 'Associated Course *',
  'staff.assignments.titleLabel': 'Assignment Title *',
  'staff.assignments.titlePlaceholder': 'e.g. Build a Responsive Portfolio Page',
  'staff.assignments.descLabel': 'Description & Objectives *',
  'staff.assignments.maxMarksLabel': 'Max Marks *',
  'staff.assignments.passingMarksLabel': 'Passing Marks *',
  'staff.assignments.dueDateLabel': 'Due Date *',
  'staff.assignments.publishAssignmentBtn': 'Publish Assignment',

  'staff.exams.title': 'Examination Management',
  'staff.exams.subtitle': 'Create multiple-choice exams (minimum 10 questions), review student attempts, and manage passing rules.',
  'staff.exams.createExamBtn': 'Create Examination',
  'staff.exams.noCoursesEmpty': 'No courses available. Please create a course first before configuring examinations.',
  'staff.exams.categoryPrefix': 'Category: {category}',
  'staff.exams.noPublishedExam': 'No Published Exam',
  'staff.exams.publishedActive': 'Published Exam Active',
  'staff.exams.noExamsForCourse': 'No examinations configured for "{course}" yet.',
  'staff.exams.createForCourseBtn': 'Create Exam for this Course',
  'staff.exams.durationMins': '{mins} Mins',
  'staff.exams.passRule': 'Pass: {pct}% ({pass} / {total} Marks)',
  'staff.exams.maxAttempts': 'Max Attempts: {max}',
  'staff.exams.windowLabel': 'Window:',
  'staff.exams.immediate': 'Immediate',
  'staff.exams.noDeadline': 'No deadline',
  'staff.exams.attemptsSummary': 'Total Attempts Taken: {total} ({passed} Passed)',
  'staff.exams.manageQuestionsBtn': 'Manage Questions',
  'staff.exams.resultsBtn': 'Results ({count})',
  'staff.exams.unpublishBtn': 'Unpublish',
  'staff.exams.publishBtn': 'Publish',
  'staff.exams.editBtn': 'Edit',
  'staff.exams.addQuestionsFirst': 'Add questions first',

  'staff.live.title': 'Live Session Management',
  'staff.live.subtitle': 'Schedule live video conferences, dispatch real-time student notifications, and track attendance.',
  'staff.live.scheduleBtn': 'Schedule Live Session',
  'staff.live.retryBtn': 'Retry',
  'staff.live.emptyTitle': 'No live sessions scheduled yet',
  'staff.live.emptyDesc': 'Click "Schedule Live Session" to pick an active course, set your meeting link, and notify students.',
  'staff.live.testLinkBtn': 'Test Link',
  'staff.live.fixLinkBtn': 'Fix Link',
  'staff.live.endSessionBtn': 'End Session',
  'staff.live.attendanceBtn': 'Attendance',
  'staff.live.modalCreateTitle': 'Schedule Live Session',
  'staff.live.modalEditTitle': 'Edit Live Session',
  'staff.live.modalDesc': 'Set course, date, time and video conference link',
  'staff.live.noCoursesWarning': 'No courses available. Please publish a course in the Courses section first.',
  'staff.live.publishedActiveTag': '(Published & Active)',
  'staff.live.notifyHint': 'All students enrolled in this course will immediately receive an announcement notification.',
  'staff.live.sessionTitleLabel': 'Session Title *',
  'staff.live.sessionTitlePlaceholder': 'e.g. Live Q&A and Full Stack Architecture Workshop',
  'staff.live.agendaLabel': 'Session Agenda / Description',
  'staff.live.agendaPlaceholder': 'Topics covered, reference materials to review before joining...',
  'staff.live.scheduledDateLabel': 'Scheduled Date *',
  'staff.live.platformLabel': 'Meeting Platform *',
  'staff.live.startTimeLabel': 'Start Time *',
  'staff.live.endTimeLabel': 'End Time *',
  'staff.live.meetingLinkLabel': 'Meeting Link URL ({platform}) *',
  'staff.live.scheduleMasterclassBtn': 'Schedule Masterclass',

  'staff.attendance.title': 'Live Attendance Roster',
  'staff.attendance.subtitle': 'Filter attendance by course or session, export attendance CSV spreadsheets, and mark live student presence.',
  'staff.attendance.downloadCsvBtn': 'Download Attendance (CSV)',
  'staff.attendance.saveSheetBtn': 'Save Attendance Sheet',
  'staff.attendance.savedMsg': 'Attendance changes successfully recorded to database!',
  'staff.attendance.filterCourse': 'Filter by Course',
  'staff.attendance.filterSession': 'Filter by Live Session',
  'staff.attendance.allSessionsInCourse': 'All Sessions in Course',
  'staff.attendance.activeRosterSession': 'Active Roster Session',
  'staff.attendance.noneSelected': 'None selected',
  'staff.attendance.presentOfTotal': '{present} / {total} Present',
  'staff.attendance.colName': 'Student Name',
  'staff.attendance.colEmail': 'Email',
  'staff.attendance.colCollege': 'College',
  'staff.attendance.colStatus': 'Current Attendance Status',
  'staff.attendance.colQuickMark': 'Quick Mark Action',
  'staff.attendance.noStudents': 'No registered students found in platform roster.',
  'staff.attendance.selectSessionPrompt': 'Please select a specific live session above to mark and record attendance.',

  'admin.certTemplates.title': 'Certificate Templates',
  'admin.certTemplates.subtitle': 'Upload blank 3:2 PNG or JPG certificate designs. Courses can choose any uploaded template or keep the built-in Default certificate.',
  'admin.certTemplates.uploadBtn': 'Upload Template',
  'admin.certTemplates.replaceBtn': 'Replace File',
  'admin.certTemplates.formatRulePrefix': 'Template format rule:',
  'admin.certTemplates.formatRuleFormat': 'PNG or JPG only',
  'admin.certTemplates.formatRuleRatio': '3:2 aspect ratio',
  'admin.certTemplates.formatRuleMid': '(recommended',
  'admin.certTemplates.formatRuleSize': '1536 × 1024 px',
  'admin.certTemplates.formatRuleSuffix': '±2% tolerance), blank background matching the fixed text positions.',
  'admin.certTemplates.uploadedHeading': 'Uploaded Templates ({count})',
  'admin.certTemplates.searchPlaceholder': 'Search uploaded templates...',
  'admin.certTemplates.loading': 'Loading templates...',
  'admin.certTemplates.empty': 'No uploaded templates yet. Upload a 1536×1024 PNG/JPG certificate above, or leave courses on the Default built-in certificate.',
  'admin.certTemplates.noMatch': 'No templates matched "{query}".',
  'admin.certTemplates.nameLabel': 'Template Name *',
  'admin.certTemplates.namePlaceholder': 'e.g. Cloud Bootcamp 2026 Certificate',
  'admin.certTemplates.baseLayoutNote': 'Upload a blank 1536x1024 template in the standard layout. Name, course, date, grade, place and certificate number are added automatically.',
  'admin.certTemplates.saveNameBtn': 'Save Name',
  'admin.certTemplates.samplePreviewTitle': 'Sample Certificate Preview',
  'admin.certTemplates.pdfRenderBadge': 'PDF Render',
  'admin.certTemplates.testLongSample': 'Test very long name & course',
  'admin.certTemplates.renderingPreview': 'Rendering PDF sample preview...',
  'admin.certTemplates.previewReplaceTitle': 'Preview Replacement Template Before Saving',
  'admin.certTemplates.previewUploadTitle': 'Preview Uploaded Template Before Saving',
  'admin.certTemplates.previewModalDesc': 'Validated {width} × {height} px (3:2 ratio). Review sample placement before saving.',
  'admin.certTemplates.confirmSaveBtn': 'Confirm & Save Template',
  'admin.certTemplates.deleteModalTitle': 'Delete Certificate Template',
  'admin.certTemplates.deleteModalDesc': 'Confirm removal of "{name}"',
  'admin.certTemplates.deleteTemplateBtn': 'Delete Template',
  'admin.certTemplates.checkingLinked': 'Checking linked courses...',
  'admin.certTemplates.deleteConfirmQ': 'Are you sure you want to delete "{name}"?',
  'admin.certTemplates.linkedCoursesWarn': '{count} course(s) currently assign this template and will revert to the Default certificate design once deleted.',
  'admin.certTemplates.issuedCertsWarn': '{count} issued certificate(s) exist for those courses.',

  'admin.certs.title': 'Certificate Issuance & Distribution',
  'admin.certs.subtitle': 'Review student completion, issue course certificates, and send certificate emails.',
  'admin.certs.filterAll': 'All Scoped Credentials',
  'admin.certs.filterWorkshops': 'Workshop Credentials',
  'admin.certs.filterCourse': 'Course: {title}',
  'admin.certs.issuedBadge': 'Issued: {count}',
  'admin.certs.thresholdTitle': 'Force Issue Eligibility Rule for Selected Course',
  'admin.certs.thresholdDesc': 'Set the minimum required completion or passing mark % to enable Force Issue for students who have not reached 100% completion. (Default: 50%)',
  'admin.certs.minPctLabel': 'Min %:',
  'admin.certs.saveRuleBtn': 'Save Rule',
  'admin.certs.savedLabel': 'Saved',
  'admin.certs.bulkGenEmailTitle': 'Bulk Certificate Generation & Email Summary',
  'admin.certs.bulkEmailTitle': 'Bulk Certificate Email Summary',
  'admin.certs.bulkGenTitle': 'Bulk Certificate Generation Summary',
  'admin.certs.succeededBadge': '{count} Succeeded',
  'admin.certs.failedBadge': '{count} Failed',
  'admin.certs.templateUsedBatch': 'Template used for batch:',
  'admin.certs.batchIdLabel': 'Batch ID:',
  'admin.certs.retryFailedBtn': 'Retry Failed Only ({count})',
  'admin.certs.noEmailTag': '(no email)',
  'admin.certs.certPrefix': 'Cert:',
  'admin.certs.emailPrefix': 'Email:',
  'admin.certs.statusSuccess': 'Success',
  'admin.certs.statusFailed': 'Failed',
  'admin.certs.activeIssuedHeading': 'Active Issued Credentials',
  'admin.certs.bulkEmailSelectedBtn': 'Bulk Email Selected ({count})',
  'admin.certs.totalCount': 'Total: {count}',
  'admin.certs.colCertId': 'Certificate ID',
  'admin.certs.colStudent': 'Student',
  'admin.certs.colProgram': 'Program / Course',
  'admin.certs.colScore': 'Overall Score',
  'admin.certs.colIssueDate': 'Issue Date',
  'admin.certs.colStatusType': 'Status & Type',
  'admin.certs.emptyIssued': 'No certificates issued for this selection.',
  'admin.certs.publicVerifyUrl': 'Public Verify URL',
  'admin.certs.courseTag': 'Course',
  'admin.certs.workshopTag': 'Workshop',
  'admin.certs.activeIssuedBadge': 'Active & Issued',
  'admin.certs.revokedBadge': 'Revoked',
  'admin.certs.forceIssuedBadge': 'Force Issued',
  'admin.certs.downloadPdfBtn': 'Download PDF',
  'admin.certs.sendResendBtn': 'Send / Resend Email',
  'admin.certs.revokeBtn': 'Revoke',
  'admin.certs.progressDispatchTitle': 'Enrolled Students Course Progress & Bulk Certificate Dispatch',
  'admin.certs.progressDispatchDesc': 'Select eligible students, pick one template for the batch, and issue or email PDF certificates.',
  'admin.certs.defaultTemplateOption': 'Default Academy Template',
  'admin.certs.templateOption': 'Template: {name} ({layout})',
  'admin.certs.clearSelectionBtn': 'Clear Selection',
  'admin.certs.selectAllEligibleBtn': 'Select All Eligible ({count})',
  'admin.certs.generateOnlyBtn': 'Generate Only ({count})',
  'admin.certs.generateEmailBtn': 'Generate & Email ({count})',
  'admin.certs.batchTplNotice': "Each student uses their course's assigned certificate template; the selected template applies only when a course has none.",
  'admin.certs.simulateFailDev': 'Simulate email failure (Dev only)',
  'admin.certs.noEnrolled': 'No students enrolled in the selected courses.',
  'admin.certs.courseProgressLine': 'Course: {title} • Progress: {progress}% ({completed}/{total} sessions)',
  'admin.certs.examPassedBadge': 'Final Exam: Passed {score}/{total} ({pct}%)',
  'admin.certs.examFailedBadge': 'Final Exam: Failed ({score}/{total} — {pct}%)',
  'admin.certs.examPendingBadge': 'Final Exam: Pending Attempt',
  'admin.certs.noExamTrackBadge': 'No Final Exam (Standard Curriculum Track)',
  'admin.certs.reviewBtn': 'Review',
  'admin.certs.certActiveBadge': 'Certificate Active',
  'admin.certs.approveIssueBtn': 'Approve & Issue Certificate',
  'admin.certs.forceIssueBtn': 'Force Issue Certificate',
  'admin.certs.needsMinPct': 'Needs {threshold}% min (currently {progress}%)',
  'admin.certs.reviewModalTitle': 'Student Completion & Certificate Review',
  'admin.certs.reviewModalDesc': 'Review course completion and examination results before issuing a certificate',
  'admin.certs.curriculumHeading': 'Course Curriculum Modules & Sessions',
  'admin.certs.progressPct': '{progress}% Progress',
  'admin.certs.completedSessionsLabel': 'Completed Sessions',
  'admin.certs.curriculumStatusLabel': 'Curriculum Status',
  'admin.certs.allSessionsCompleted': 'All Sessions Completed',
  'admin.certs.inProgressStatus': 'In Progress',
  'admin.certs.finalExamHeading': 'Final Exam Performance',
  'admin.certs.examPassed': 'Exam Passed',
  'admin.certs.examFailed': 'Exam Failed',
  'admin.certs.notAttempted': 'Not Attempted',
  'admin.certs.noExamRequired': 'No Exam Required',
  'admin.certs.examTitleLabel': 'Exam Title',
  'admin.certs.passingBenchmarkLabel': 'Passing Benchmark',
  'admin.certs.marksScoredLabel': 'Marks Scored',
  'admin.certs.studentScoreLabel': 'Student Score %',
  'admin.certs.submittedOnLine': 'Submitted on: {date} • Tab switches recorded: {switches}',
  'admin.certs.standardTrackDesc': 'This course operates under the Standard Curriculum Track with no final examination requirement. Certificate eligibility is verified once all course lectures and modules reach 100% completion.',
  'admin.certs.readyToIssueSuffix': '— Ready to Issue',
  'admin.certs.eligibleSummaryDesc': 'Student has completed 100% of required modules{examNote}. You can approve and issue the certificate.',
  'admin.certs.requiresExamDesc': 'Student must complete all required modules and pass the final examination.',
  'admin.certs.requiresModulesDesc': 'Student must complete all required modules to become eligible.',
  'admin.certs.forceModalTitle': 'Issue Certificate (Admin Override)',
  'admin.certs.forceModalDesc': 'Manually issue a course certificate to this student',
  'admin.certs.manualNoticeTitle': 'Manual Issuance Notice',
  'admin.certs.manualNoticeIntro': 'You are about to manually issue a certificate to {studentName} for {courseTitle}.',
  'admin.certs.forceBulletScore': 'Recorded Completion Score: {score}%',
  'admin.certs.forceBulletThreshold': 'Minimum Policy Threshold: {threshold}%',
  'admin.certs.forceBulletAudit': 'This action will be recorded in the admin audit log as manually issued.',
  'admin.certs.forceBulletRevoke': 'Issued certificates can be revoked later if needed.',
  'admin.certs.forceConfirmQ': 'Do you confirm issuing this certificate with real score {score}%?',
  'admin.certs.confirmForceIssueBtn': 'Confirm Force Issue',
  'admin.certs.emailAlertsTitle': 'Certificate Email Delivery Alerts (Failed / Active Claims)',
  'admin.certs.emailAlertsHint': 'Review errors (such as unsupported non-Latin/Tamil characters or missing template images) and click Retry.',
  'admin.certs.deliveryPending': 'Delivery pending / did not complete.',
  'admin.certs.retrySendBtn': 'Retry Send',
  'admin.certs.serverSendTitle': 'Send Certificate Email (Server PDF + Gmail)',
  'admin.certs.serverSendDesc': 'Generates PDF on the server for {studentName} ({certNumber})',
  'admin.certs.recipientEmailLabel': 'Recipient Email Address *',
  'admin.certs.serverSendHint': "Uses the course's assigned certificate template (Default or uploaded 3:2 template) directly via the Edge Function.",
  'admin.certs.sendCertPdfBtn': 'Send Certificate PDF',
  'admin.certs.revokeModalTitle': 'Revoke Certificate',
  'admin.certs.revokeModalDesc': 'Permanently revoke public validity of this issued credential',
  'admin.certs.revokeConfirmQ': 'Are you sure you want to revoke certificate {certNumber} belonging to {studentName}?',
  'admin.certs.revocationReasonLabel': 'Revocation Audit Reason *',
  'admin.certs.confirmRevokeBtn': 'Confirm Revocation',
  'admin.certs.previewModalTitle': 'Certificate Preview — {studentName}',
  'admin.certs.previewLiveTab': 'Live Design Preview',
  'admin.certs.previewPdfTab': 'PDF Output Preview',
  'admin.certs.pdfOutputError': 'PDF Output Error',
  'admin.certs.generatingPdf': 'Generating PDF preview...',

  'admin.submissions.title': 'Submissions, Activity & Certification',
  'admin.submissions.subtitle': 'Audit 100% completed student activity, verify assignment repos & quiz scores, and issue official certificates.',
  'admin.submissions.tabAudit': '100% Course Completion Audits',
  'admin.submissions.tabSubmissions': 'Individual Assignments',
  'admin.submissions.filterCourseCount': 'Filter Submissions by Course ({count})',
  'admin.submissions.resetAllCourses': 'Reset to All Courses',
  'admin.submissions.overviewTag': 'Overview',
  'admin.submissions.allCourses': 'All Courses',
  'admin.submissions.submissionsCount': '{count} Submissions',
  'admin.submissions.asgnsSubsCount': '{asgns} asgns • {subs} subs',
  'admin.submissions.searchPlaceholder': 'Search student, email, or course...',
  'admin.submissions.only100Label': 'Show 100% Completed Only',
  'admin.submissions.colCandidate': 'Student Candidate',
  'admin.submissions.colCourseEnrolled': 'Course Enrolled',
  'admin.submissions.colDeliverables': 'Assignment Deliverables',
  'admin.submissions.colAssessments': 'Assessments Passed',
  'admin.submissions.colProgressStatus': 'Progress Status',
  'admin.submissions.colCertification': 'Certification',
  'admin.submissions.colCompletionReport': 'Completion Report',
  'admin.submissions.loadingAudits': 'Loading student completion audits...',
  'admin.submissions.empty100Audits': 'No 100% completed course records found. Uncheck "Show 100% Completed Only" to inspect all enrolled students.',
  'admin.submissions.emptySearchAudits': 'No enrolled student records found matching search.',
  'admin.submissions.instructorPrefix': 'Instructor: {name}',
  'admin.submissions.noAssignment': 'No assignment',
  'admin.submissions.submissionsInline': '{count} submission(s)',
  'admin.submissions.passedOfTotal': '{passed} / {total} Passed',
  'admin.submissions.noQuizzes': 'No quizzes',
  'admin.submissions.avgPrefix': 'Avg:',
  'admin.submissions.pctCompleted': '{pct}% Completed',
  'admin.submissions.readyForApproval': 'Ready for Approval',
  'admin.submissions.reviewBtn': 'Review',
  'admin.submissions.colAssignmentTitle': 'Assignment Title',
  'admin.submissions.colSubmittedSolution': 'Submitted Solution',
  'admin.submissions.colDate': 'Date',
  'admin.submissions.colStatusScore': 'Status & Score',
  'admin.submissions.emptySubs': 'No individual assignment submissions recorded yet.',
  'admin.submissions.attachmentProvided': 'Attachment provided',
  'admin.submissions.reEvaluate': 'Re-Evaluate',
  'admin.submissions.gradeSubmission': 'Grade Submission',
  'admin.submissions.auditModalTitle': 'Student Activity & Certificate Review',
  'admin.submissions.auditModalDesc': 'Course completion report, submitted assignments, and certificate approval',
  'admin.submissions.curriculum100Done': '100% Curriculum Completed',
  'admin.submissions.progressPct': '{pct}% Progress',
  'admin.submissions.printReportBtn': 'Print Report',
  'admin.submissions.downloadPdfBtn': 'Download PDF',
  'admin.submissions.dossierOrgTitle': 'TAMIL NADU VOLUNTEERS ACADEMY',
  'admin.submissions.dossierReportSubtitle': 'Student Course Completion & Activity Report',
  'admin.submissions.dossierSummaryTag': 'TNV Workshop Completion Summary',
  'admin.submissions.part1Heading': 'Part 1: Student Demographics & Enrolled Course Information',
  'admin.submissions.studentFullName': 'Student Full Name',
  'admin.submissions.emailAddress': 'Email Address',
  'admin.submissions.collegeInstitution': 'College / Institution',
  'admin.submissions.deptYear': 'Department & Year',
  'admin.submissions.enrolledCourse': 'Enrolled Course',
  'admin.submissions.instructorLabel': 'Instructor',
  'admin.submissions.part2Heading': 'Part 2: Course Progress Summary',
  'admin.submissions.assignmentsCompleted': 'Assignments Completed',
  'admin.submissions.doneCount': '{count} Done',
  'admin.submissions.practicalSubmitted': '100% Practical Track Submitted',
  'admin.submissions.assessmentsCompleted': 'Assessments Completed',
  'admin.submissions.passedCount': '{passed} / {total} Passed',
  'admin.submissions.milestonesVerified': 'All Milestone Quizzes Verified',
  'admin.submissions.overallProgress': 'Overall Progress',
  'admin.submissions.complete100': '100% Complete',
  'admin.submissions.fullCurriculumMet': 'Full Curriculum Requirements Met',
  'admin.submissions.part3Heading': 'Part 3: Practical Assignment Deliverables & Repository Links',
  'admin.submissions.colModule': 'Curriculum Module',
  'admin.submissions.colRepoLink': 'GitHub Repository / Solution Link',
  'admin.submissions.noAssignmentsRecorded': 'No assignments recorded for this course.',
  'admin.submissions.repoLinkRecorded': 'Repository link recorded',
  'admin.submissions.completedBadge': 'Completed',
  'admin.submissions.reviewedLabel': 'Reviewed',
  'admin.submissions.part4Heading': 'Part 4: Module Assessment Performance & Percentage Record',
  'admin.submissions.colAssessmentTitle': 'Assessment Title',
  'admin.submissions.colPassBenchmark': 'Pass Benchmark',
  'admin.submissions.colPctObtained': 'Percentage Obtained',
  'admin.submissions.colVerificationStatus': 'Verification Status',
  'admin.submissions.noQuizzesRecorded': 'No assessment quizzes recorded for this course.',
  'admin.submissions.minPassSuffix': '{pct}% Min Pass',
  'admin.submissions.passedUpper': 'PASSED',
  'admin.submissions.needsRetakeUpper': 'NEEDS RETAKE',
  'admin.submissions.part5Heading': 'Part 5: Certificate Approval',
  'admin.submissions.part5Subheading': 'Final review and certificate issuance',
  'admin.submissions.certifiedBadge': 'CERTIFIED: {certNumber}',
  'admin.submissions.part5Body': "After analyzing the student's practical assignment deliverables, submitted repository codebases, and module milestone assessment percentages, the administrator verifies that all academic completion standards have been satisfied with excellence.",
  'admin.submissions.officialCertIssued': 'Official Certificate Issued & Verified',
  'admin.submissions.certNoLabel': 'Certificate No:',
  'admin.submissions.issueDateLabel': 'Issue Date:',
  'admin.submissions.downloadPdfReportBtn': 'Download PDF Report',
  'admin.submissions.pendingFinalAuth': 'Certification Pending Final Authorization',
  'admin.submissions.pendingFinalAuthDesc': "The student has achieved 100% course completion. Click 'Provide Certificate' to issue the official credential.",
  'admin.submissions.provideCertBtn': 'Provide Certificate',
  'admin.submissions.reviewedBy': 'Reviewed By',
  'admin.submissions.digitalSig': 'Digital Verification Signature: Validated',
  'admin.submissions.authenticatedBy': 'Status: Authenticated by TNV Academy',
  'admin.submissions.gradeModalTitle': 'Grade Assignment Submission',
  'admin.submissions.gradeModalDesc': 'Review student solution, assign score and provide feedback',
  'admin.submissions.studentLabel': 'Student:',
  'admin.submissions.assignmentLabel': 'Assignment:',
  'admin.submissions.submittedContentLabel': 'Submitted Content / Repo:',
  'admin.submissions.marksMax100Label': 'Marks Obtained (Max: 100) *',
  'admin.submissions.mentorFeedbackLabel': 'Mentor Written Feedback *',
  'admin.submissions.mentorFeedbackPlaceholder': 'Give actionable feedback on code structure, test coverage, and design...',
  'admin.submissions.publishMarksBtn': 'Publish Marks & Feedback',
};

const ta: AppTranslationDictionary = {
  'common.language': 'மொழி',
  'common.selectLanguage': 'மொழியைத் தேர்ந்தெடுக்கவும்',
  'common.contentLanguage': 'உள்ளடக்க மொழி',
  'common.back': 'பின்செல்',
  'common.next': 'அடுத்து',
  'common.save': 'சேமி',
  'common.saveDraft': 'வரைவாக சேமி',
  'common.saveAndPublish': 'சேமித்து வெளியிடு',
  'common.cancel': 'ரத்து செய்',
  'common.close': 'மூடு',
  'common.delete': 'நீக்கு',
  'common.edit': 'திருத்து',
  'common.preview': 'முன்னோட்டம்',
  'common.submit': 'சமர்ப்பி',
  'common.loading': 'ஏற்றப்படுகிறது...',
  'common.search': 'தேடு',
  'common.all': 'அனைத்தும்',
  'common.free': 'இலவசம்',
  'common.paid': 'கட்டணப் பயிற்சி',
  'common.viewAll': 'அனைத்தையும் காண்க',
  'common.continue': 'தொடர்க',
  'common.switchToLight': 'வெளிச்ச பயன்முறைக்கு மாறு',
  'common.switchToDark': 'இருள் பயன்முறைக்கு மாறு',
  'common.signOut': 'வெளியேறு',
  'common.openMenu': 'பட்டியலைத் திற',
  'common.closeMenu': 'பட்டியலை மூடு',
  'common.goToPortal': 'முகப்பிற்குச் செல்',
  'common.mainNavigation': 'முதன்மை வழிசெலுத்தல்',
  'common.openPortal': 'தளத்தைத் திற',

  'nav.brandName': 'தமிழ்நாடு தன்னார்வலர்கள்',
  'nav.brandSub': 'Tamil Nadu Volunteers',
  'nav.about': 'எங்களைப் பற்றி',
  'nav.courses': 'பயிற்சிகள்',
  'nav.howItWorks': 'செயல்முறை',
  'nav.verifyCertificate': 'சான்றிதழ் சரிபார்ப்பு',
  'nav.faq': 'கேள்விகள்',
  'nav.login': 'உள்நுழைக',
  'nav.register': 'பதிவு செய்க',

  'landing.heroSub': 'இணைந்து கற்போம், இணைந்து சேவை செய்வோம்',
  'landing.heroTitle': 'நோக்கத்துடன் கற்கவும். பெருமையுடன் சேவை செய்யவும்.',
  'landing.heroDesc':
    'வல்லுநர்களிடம் நடைமுறைத் திறன்களைக் கற்று, அங்கீகரிக்கப்பட்ட சான்றிதழ்களைப் பெற்று, சமூகத்திற்குப் பயன்படும் தலைவராக வளருங்கள்.',
  'landing.startLearning': 'கற்றலைத் தொடங்கு',
  'landing.exploreCourses': 'பயிற்சிகளைப் பார்க்க',
  'landing.statVolunteers': 'தன்னார்வலர்கள் & தொண்டு நிறுவன வலையமைப்பு',
  'landing.statYouth': 'தலைமைப் பண்புப் பட்டறைகளில் இளைஞர்கள்',
  'landing.statTuition': 'இலவசப் பயிற்சி மையங்கள்',
  'landing.statTrained': '38 மாவட்டங்களில் பயிற்சி பெற்ற மாணவர்கள்',
  'landing.statSource': 'தகவல் ஆதாரம்: tamilnaduvolunteers.org.',

  'landing.catalogBadge': 'பயிற்சிப் பட்டியல்',
  'landing.availableCourses': 'கிடைக்கும் பயிற்சிகள்',
  'landing.catalogSubtitle': 'திட்டமிட்ட பாடப்பிரிவுகள், பதிவு செய்யப்பட்ட வகுப்புகள் மற்றும் மதிப்பீடுகள்.',
  'landing.viewAllCourses': 'அனைத்துப் பயிற்சிகளையும் காண்க',
  'book.exploreCourses': 'பயிற்சிகளை ஆராயுங்கள்',
  'book.tagline': 'கற்க. சேவை செய். வழிநடத்து.',
  'book.intro':
    'பாடத்திட்டம், தொகுதிகள் மற்றும் கற்றல் பலன்களைப் பார்க்க பட்டியலிலிருந்து ஒரு பயிற்சியைத் தேர்ந்தெடுக்கவும்.',
  'book.contents': 'உள்ளடக்கம்',
  'book.contentsContinued': 'உள்ளடக்கம் (தொடர்ச்சி)',
  'book.contentsHelp': 'பாட விவரங்களைப் பார்க்க எந்தவொரு பயிற்சியின் தலைப்பையும் கிளிக் செய்யவும்.',
  'book.courseTag': 'பயிற்சி',
  'book.insideTag': 'பாட உள்ளடக்கம்',
  'book.whatYouGain': 'நீங்கள் பெறும் திறன்கள்',
  'book.whatsInside': 'உள்ளே என்ன உள்ளது',
  'book.instructor': 'பயிற்றுநர்',
  'book.studentsEnrolled': 'மாணவர்கள் இணைந்துள்ளனர்',
  'book.sessions': 'வகுப்புகள்',
  'book.session': 'வகுப்பு',
  'book.certificateOnCompletion': 'நிறைவு செய்தவுடன் சான்றிதழ்',
  'book.enroll': 'சேருங்கள்',
  'book.openDashboard': 'முகப்புப் பலகையைத் திற',
  'book.comingSoon': 'பயிற்சிகள் விரைவில் வருகின்றன',
  'book.moreCourses': 'மேலும் பயிற்சிகள்',
  'book.moreCoursesDesc':
    'முழுப் பயிற்சிப் பட்டியலைப் பார்த்து, பிரிவு வாரியாகத் தேடி நேரடியாகப் பதிவு செய்யுங்கள்.',
  'book.viewAllLink': 'அனைத்துப் பயிற்சிகளையும் காண்க',
  'book.prevPage': 'முந்தைய பக்கம்',
  'book.nextPage': 'அடுத்த பக்கம்',
  'book.whoIsFor': 'யாருக்கானது: இந்தத் துறையில் முறையான பயிற்சி பெற விரும்பும் மாணவர்களுக்கு.',

  'about.kicker': 'TNV பயிலரங்கைப் பற்றி',
  'about.translation': 'கற்கத் தகுந்தவற்றைக் குற்றமறக் கற்று, அதன்படி நடக்கவும்.',
  'about.kuralCitation': 'திருக்குறள் 391',
  'about.bodyPrefix': 'TNV பயிலரங்கு ',
  'about.trustName': 'தமிழ்நாடு தன்னார்வலர்கள் அறக்கட்டளை',
  'about.bodySuffix':
    ' மூலம் நடத்தப்படுகிறது. தமிழ்நாட்டின் கல்லூரி மாணவர்கள் குறுகிய பாடப்பிரிவுகள், மதிப்பாய்வு செய்யப்பட்ட பயிற்சிகள் மற்றும் நேரலை வகுப்புகள் மூலம் கற்று, இணையத்தில் சரிபார்க்கக்கூடிய சான்றிதழைப் பெறுகின்றனர்.',
  'about.pillar1Title': 'நடைமுறைத் திட்டங்கள்',
  'about.pillar1Desc':
    'வகுப்புக் குறிப்புகளைப் படிப்பதோடு நில்லாமல், நேரடியாக வலை மற்றும் மென்பொருள் திட்டங்களை உருவாக்குங்கள்.',
  'about.pillar2Title': 'சரிபார்க்கப்பட்ட சான்றிதழ்கள்',
  'about.pillar2Desc':
    'அனைத்துப் பாடங்களையும் முடித்து, தேர்வு இருந்தால் அதிலும் தேர்ச்சி பெற்ற பிறகு வழங்கப்படும்.',
  'about.pillar3Title': 'நேரலை வகுப்புகள்',
  'about.pillar3Desc':
    'பயிற்றுநரிடம் உங்கள் சந்தேகங்களைக் கேட்டு, பிற கல்லூரி மாணவர்களுடன் இணைந்து கற்கலாம்.',

  'how.kicker': 'செயல்முறை',
  'how.title': 'பதிவு முதல் சான்றிதழ் வரை',
  'how.subtitle': 'நான்கு எளிய படிகள். உங்கள் நேரத்திற்கேற்ப எந்த வரிசையிலும் கற்கலாம்.',
  'how.step1Title': 'பதிவு செய்து சேருங்கள்',
  'how.step1Desc': 'உங்கள் கல்லூரி விவரங்களுடன் பதிவு செய்து ஒரு பயிற்சியைத் தேர்ந்தெடுக்கவும்.',
  'how.step2Title': 'உங்கள் வேகத்தில் கற்கவும்',
  'how.step2Desc': 'பதிவு செய்யப்பட்ட பாடங்கள், குறிப்புகள் மற்றும் பயிற்றுநருடன் நேரலை அமர்வுகள்.',
  'how.step3Title': 'பயிற்சி & மதிப்பீடு',
  'how.step3Desc': 'பயிற்சிகளைச் சமர்ப்பிக்கவும். தேர்வு இருந்தால் அதில் கலந்து கொள்ளவும்.',
  'how.step4Title': 'சான்றிதழைப் பெறுங்கள்',
  'how.step4Desc': 'அனைத்துப் பகுதிகளையும் முடித்ததும் இணையத்தில் சரிபார்க்கக்கூடிய சான்றிதழைப் பெறுங்கள்.',
  'how.sampleBadge': 'மாதிரி',
  'how.sampleTitle': 'நிறைவுச் சான்றிதழ்',
  'how.sampleSubtitle': 'TNV பயிலரங்க அகாடமி',
  'how.sampleStudent': 'மாணவர் பெயர்',
  'how.sampleCourse': 'பயிற்சியின் தலைப்பு',
  'how.verifyBoxTitle': 'சான்றிதழைச் சரிபார்க்கவும்',
  'how.verifyPlaceholder': 'சான்றிதழ் எண் (எ.கா: TNV-2026-C123456)',
  'how.verifyButton': 'சரிபார்',
  'faq.kicker': 'பொதுவான கேள்விகள்',
  'faq.title': 'அடிக்கடி கேட்கப்படும் கேள்விகள்',
  'faq.q1': 'கட்டணச் சரிபார்ப்பு எவ்வாறு செயல்படுகிறது?',
  'faq.a1':
    'கட்டணப் பயிற்சியைத் தேர்ந்தெடுத்த பிறகு UPI வழியாகக் கட்டணம் செலுத்தி ஆதாரத்தைச் சமர்ப்பிக்கவும். எங்கள் குழு சரிபார்த்து அணுகலைத் திறக்கும்.',
  'faq.q2': 'வகுப்புகள் பதிவு செய்யப்பட்டவையா அல்லது நேரலையா?',
  'faq.a2':
    'இரண்டும் கலந்த முறையில் வழங்கப்படுகிறது. முக்கியப் பாடங்கள் பதிவு செய்யப்பட்டவையாகவும், சந்தேக நிவர்த்தி நேரலை அமர்வுகளாகவும் நடைபெறும்.',
  'faq.q3': 'சான்றிதழ் பெறுவதற்கான நிபந்தனைகள் என்ன?',
  'faq.a3':
    'அனைத்துப் பாடத் தொகுதிகளையும் (100%) முடித்து, பயிற்சியில் தேர்வு இருந்தால் அதிலும் தேர்ச்சி பெற வேண்டும்.',
  'faq.q4': 'பயிற்சி முடிந்த பிறகும் பாடக் குறிப்புகளைப் பார்க்க முடியுமா?',
  'faq.a4':
    'ஆம், சேர்ந்த மாணவர்கள் தங்கள் போர்ட்டலில் குறிப்புகள் மற்றும் கோப்புகளை எப்போதும் அணுகலாம்.',
  'closing.title': 'தொடங்கத் தயாரா?',
  'closing.subtitle': 'பதிவு செய்து, பயிற்சியைத் தேர்ந்தெடுத்து எந்தப் பாடத்திலிருந்தும் தொடங்குங்கள்.',
  'closing.helpPrefix': 'உதவி தேவையா? அழைக்கவும்',
  'closing.helpOr': 'அல்லது மின்னஞ்சல் அனுப்பவும்',

  'footer.academy': 'பயிலரங்க அகாடமி',
  'footer.tagline':
    'தமிழ்நாடு தன்னார்வலர்கள் அறக்கட்டளையின் கல்வி முயற்சி — மாணவர்களுக்கு நடைமுறைத் தொழில்நுட்பப் பயிற்சியும் சான்றிதழ்களும் வழங்குகிறது.',
  'footer.programsHeading': 'கல்வித் திட்டங்கள்',
  'footer.catalogLink': 'தொழில்நுட்பப் பயிற்சிகள் பட்டியல்',
  'footer.howItWorksLink': 'செயல்முறை',
  'footer.enrollmentLink': 'மாணவர் சேர்க்கை',
  'footer.partnershipsLink': 'கல்லூரி கூட்டாண்மைகள்',
  'footer.verificationHeading': 'சான்றிதழ் & சரிபார்ப்பு',
  'footer.verifyLink': 'பொதுச் சான்றிதழ் சரிபார்ப்பு',
  'footer.studentPortalLink': 'மாணவர் போர்ட்டல்',
  'footer.adminPortalLink': 'நிர்வாகப் பலகை',
  'footer.hubPortalLink': 'TNV தன்னார்வலர் மையம்',
  'footer.contactHeading': 'தொடர்பு விவரங்கள்',
  'footer.rightsReserved': 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',

  'auth.welcomeBack': 'மீண்டும் வருக!',
  'auth.signInSubtitle': 'உங்கள் பயிற்சிகள், ஒப்படைப்புகள் மற்றும் சான்றிதழ்களை அணுக உள்நுழையுங்கள்.',
  'auth.joinTitle': 'TNV பயிலரங்கில் இணையுங்கள்!',
  'auth.joinSubtitle': 'பயிற்சிகள் மற்றும் சான்றிதழ்களை அணுக உங்கள் கூகுள் கணக்கால் பதிவு செய்யுங்கள்.',
  'auth.alreadySignedIn': 'நீங்கள் ஏற்கனவே உள்நுழைந்துள்ளீர்கள்',
  'auth.signInHeading': 'TNV பயிலரங்கில் உள்நுழைக',
  'auth.emailLabel': 'மின்னஞ்சல் முகவரி',
  'auth.passwordLabel': 'கடவுச்சொல்',
  'auth.signInButton': 'உள்நுழைக',
  'auth.continueWithGoogle': 'Google மூலம் தொடரவும்',
  'auth.connectingGoogle': 'Google உடன் இணைக்கப்படுகிறது...',
  'auth.switchAccount': 'கணக்கை மாற்று',
  'auth.newToPortal': 'புதிய மாணவரா?',
  'auth.createStudentAccount': 'மாணவர் கணக்கை உருவாக்குங்கள்',
  'auth.studentRegistration': 'மாணவர் பதிவு',
  'auth.alreadyRegistered': 'ஏற்கனவே பதிவு செய்துவிட்டீர்களா?',
  'auth.verifiedGoogleRequired': 'சரிபார்க்கப்பட்ட Google உள்நுழைவு தேவை',
  'auth.verifiedGoogleDesc':
    'பாடங்கள், பயிற்சிகள் மற்றும் சான்றிதழ்களை உடனடியாக அணுக உங்கள் Google கணக்கால் உள்நுழையுங்கள்.',

  'portal.adminConsole': 'நிர்வாகப் பலகை',
  'portal.studentPortal': 'மாணவர் போர்ட்டல்',
  'portal.instructorConsole': 'பயிற்றுநர் பலகை',
  'portal.switchToStudent': 'மாணவர் பார்வைக்கு மாறு',
  'portal.switchToInstructor': 'பயிற்றுநர் பார்வைக்கு மாறு',
  'portal.openAdminConsole': 'நிர்வாகப் பலகையைத் திற',
  'portal.studentView': 'மாணவர் பார்வை',
  'portal.instructorView': 'பயிற்றுநர் பார்வை',
  'portal.admin': 'நிர்வாகம்',
  'header.searchAdmin': 'மாணவர்கள், பயிற்சிகள், சமர்ப்பிப்புகளைத் தேடு...',
  'header.searchInstructor': 'பயிற்சிகள், பாடங்கள், மாணவர்களைத் தேடு...',
  'header.searchStudent': 'என் பாடங்கள், வகுப்புகள், குறிப்புகளைத் தேடு...',
  'header.notifications': 'அறிவிப்புகள்',
  'header.noNotifications': 'இப்போது அறிவிப்புகள் எதுவும் இல்லை',
  'header.markAllRead': 'அனைத்தையும் படித்ததாகக் குறி',
  'header.viewAllNotifications': 'அனைத்து அறிவிப்புகளையும் காண்க',
  'header.myProfile': 'என் சுயவிவரம்',

  'sidebar.admin.dashboard': 'முகப்பு & பகுப்பாய்வு',
  'sidebar.admin.courses': 'பயிற்சிகள்',
  'sidebar.admin.assign': 'ஒதுக்கீடு',
  'sidebar.admin.students': 'மாணவர் மேலாண்மை',
  'sidebar.admin.paidEnrollments': 'கட்டணச் சேர்க்கைகள்',
  'sidebar.admin.assignments': 'ஒப்படைப்பு மேலாளர்',
  'sidebar.admin.submissions': 'சமர்ப்பிப்புகள் & மதிப்பீடு',
  'sidebar.admin.examinations': 'தேர்வு மையம்',
  'sidebar.admin.liveSessions': 'நேரலை வகுப்புகள்',
  'sidebar.admin.attendance': 'வருகைப் பதிவுகள்',
  'sidebar.admin.certificates': 'சான்றிதழ் மையம்',
  'sidebar.admin.certificateTemplates': 'சான்றிதழ் வார்ப்புருக்கள்',
  'sidebar.admin.feedback': 'மாணவர் கருத்துகள்',
  'sidebar.admin.notifications': 'அறிவிப்புகள்',
  'sidebar.admin.reports': 'அறிக்கைகள் & ஏற்றுமதி',
  'sidebar.admin.settings': 'தள அமைப்புகள்',

  'sidebar.student.dashboard': 'முகப்பு',
  'sidebar.student.availableCourses': 'கிடைக்கும் பயிற்சிகள்',
  'sidebar.student.myCourses': 'என் பயிற்சிகள்',
  'sidebar.student.assignments': 'ஒப்படைப்புகள்',
  'sidebar.student.examinations': 'தேர்வுகள்',
  'sidebar.student.liveSessions': 'நேரலை வகுப்புகள்',
  'sidebar.student.certificates': 'சான்றிதழ்கள்',
  'sidebar.student.doubts': 'சந்தேகங்கள் & சமூகம்',
  'sidebar.student.feedback': 'கருத்து & புகார்கள்',
  'sidebar.student.profile': 'என் சுயவிவரம்',
  'sidebar.student.notifications': 'அறிவிப்புகள்',

  'sidebar.instructor.dashboard': 'முகப்பு & கண்ணோட்டம்',
  'sidebar.instructor.courses': 'ஒதுக்கப்பட்ட பயிற்சிகள்',
  'sidebar.instructor.students': 'மாணவர் மேலாண்மை',
  'sidebar.instructor.paidEnrollments': 'கட்டணச் சேர்க்கைகள்',
  'sidebar.instructor.assignments': 'ஒப்படைப்பு மேலாளர்',
  'sidebar.instructor.submissions': 'சமர்ப்பிப்புகள் & மதிப்பீடு',
  'sidebar.instructor.examinations': 'தேர்வு மையம்',
  'sidebar.instructor.liveSessions': 'நேரலை வகுப்புகள்',
  'sidebar.instructor.attendance': 'வருகைப் பதிவுகள்',
  'sidebar.instructor.materials': 'கற்றல் வளங்கள்',
  'sidebar.instructor.notifications': 'அறிவிப்புகள்',

  'student.dashboard.title': 'மாணவர் முகப்பு',
  'student.dashboard.enrolledCourses': 'சேர்ந்த பயிற்சிகள்',
  'student.dashboard.completedCourses': 'முடித்த பயிற்சிகள்',
  'student.dashboard.certificatesEarned': 'பெற்ற சான்றிதழ்கள்',
  'student.dashboard.exploreCatalog': 'பயிற்சிகளைப் பார்',
  'student.courses.availableTitle': 'கிடைக்கும் பயிற்சிகள் பட்டியல்',
  'student.courses.availableSubtitle':
    'வெளியிடப்பட்ட தொழில்நுட்பப் பயிற்சிகளைப் பார்த்து, பாடத்திட்டத்தை அறிந்து சேருங்கள்.',
  'student.courses.myTitle': 'என் பயிற்சிகள் & பாடங்கள்',
  'student.courses.mySubtitle': 'நீங்கள் சேர்ந்த பயிற்சிகளின் முன்னேற்றத்தைத் தனித்தனியாகப் பார்க்கவும்.',
  'student.courses.noCourses': 'இன்னும் எந்தப் பயிற்சியிலும் சேரவில்லை',
  'student.courses.browseCourses': 'பயிற்சிகளைப் பார்க்க',
  'student.courses.enrollNow': 'இப்போதே சேருங்கள்',
  'student.courses.continueLearning': 'கற்றலைத் தொடர்க',
  'student.courses.verificationPending': 'சரிபார்ப்பு நிலுவையில் உள்ளது',
  'student.courses.viewSyllabus': 'பாடத்திட்டத்தைப் பார்',
  'student.courses.modules': 'தொகுதிகள்',
  'student.courses.lessons': 'பாடங்கள்',
  'student.courseView.lectures': 'வகுப்புகள்',
  'student.courseView.aboutCourse': 'பயிற்சி பற்றி',
  'student.courseView.myGrade': 'என் மதிப்பெண்',
  'student.courseView.announcements': 'அறிவிப்புகள்',
  'student.courseView.bookmarks': 'புக்மார்க்குகள்',
  'student.courseView.qa': 'கேள்வி பதில்',
  'student.courseView.backToCourses': 'என் பயிற்சிகளுக்குத் திரும்பு',
  'student.courseView.markComplete': 'முடிந்ததாகக் குறி',
  'student.courseView.completed': 'முடிந்தது',
  'student.courseView.submitQuiz': 'வினாடி வினாவைச் சமர்ப்பி',
  'student.courseView.finalExam': 'இறுதித் தேர்வு',
  'student.exams.title': 'தேர்வுகள் & மதிப்பீடுகள்',
  'student.exams.subtitle': 'தயாரானதும் இறுதித் தேர்வில் பங்கேற்கவும்.',
  'student.exams.startExam': 'தேர்வைத் தொடங்கு',
  'student.exams.resumeExam': 'தேர்வைத் தொடர்',
  'student.exams.submitExam': 'தேர்வைச் சமர்ப்பி',
  'student.exams.previous': 'முந்தைய',
  'student.exams.nextQuestion': 'அடுத்த கேள்வி',
  'student.exams.flagReview': 'மறுபரிசீலனைக்குக் குறி',
  'student.exams.timeRemaining': 'மீதமுள்ள நேரம்',
  'student.exams.questionOf': 'கேள்வி',
  'student.certificates.title': 'என் சான்றிதழ்கள்',
  'student.certificates.subtitle': 'வழங்கப்பட்ட சான்றிதழ்களைப் பதிவிறக்கம் செய்து பகிருங்கள்.',
  'student.certificates.downloadPdf': 'PDF பதிவிறக்கம்',
  'student.certificates.print': 'அச்சிடு',
  'student.certificates.verifyPublicly': 'பொது சரிபார்ப்பு',
  'verify.badge': 'சான்றிதழ் சரிபார்ப்பு',
  'verify.title': 'TNV பயிலரங்கு சான்றிதழைச் சரிபார்க்கவும்',
  'verify.subtitle': 'சான்றிதழில் உள்ள எண் கொண்டு அதன் உண்மைத்தன்மையைச் சரிபார்க்கவும்.',
  'verify.placeholder': 'சான்றிதழ் எண் (எ.கா: TNV-2026-C123456)',
  'verify.button': 'சரிபார்',

  'admin.authoring.bannerTitle': 'உள்ளடக்க உருவாக்க மொழி',
  'admin.authoring.bannerDesc':
    'பயிற்சி விவரங்கள், தொகுதிகள், வகுப்புகள் மற்றும் கேள்விகளைத் தேர்ந்தெடுத்த மொழியில் உள்ளிடவும். அந்த மொழியில் பார்க்கும் மாணவர்களுக்கு இது தானாகத் தெரியும்.',
  'admin.authoring.editingIn': 'தற்போது உள்ளிடும் மொழி',
  'admin.authoring.fallbackHint': 'காலியாக விட்டால் ஆங்கில உரை பயன்படுத்தப்படும்.',
  'admin.authoring.translationsSaved': 'சேமிக்கப்பட்ட மொழிகள்',
  'admin.courses.title': 'பயிற்சிகள் & பாடத்திட்ட மேலாண்மை',
  'admin.courses.subtitle': 'தொழில்நுட்பப் பயிற்சிகளை உருவாக்கி, திருத்தி வெளியிடுங்கள்.',
  'admin.courses.createCourse': 'புதிய பயிற்சி உருவாக்கு',
  'admin.courseCreate.createTitle': 'புதிய பயிற்சி உருவாக்கு',
  'admin.courseCreate.editTitle': 'பயிற்சி & பாடத்திட்டத்தைத் திருத்து',
  'admin.courseCreate.step1': '1. அடிப்படை விவரங்கள்',
  'admin.courseCreate.step2': '2. பாடங்கள் & தொகுதிகள்',
  'admin.courseCreate.step3': '3. தேர்வு',
  'admin.courseCreate.step4': '4. சான்றிதழ்கள்',
  'admin.courseCreate.step5': '5. மதிப்பாய்வு & வெளியிடு',
  'admin.courseCreate.courseTitleLabel': 'பயிற்சியின் தலைப்பு *',
  'admin.courseCreate.courseDescLabel': 'பயிற்சியின் விளக்கம் *',
  'admin.courseCreate.instructorLabel': 'பயிற்றுநர் பெயர்',
  'admin.courseCreate.placeLabel': 'இடம் (விருப்பத்தேர்வு, சான்றிதழில் அச்சிடப்படும்)',
  'admin.courseCreate.moduleTitleLabel': 'தொகுதி தலைப்பு',
  'admin.courseCreate.sessionTitleLabel': 'வகுப்புத் தலைப்பு',
  'admin.courseCreate.examTitleLabel': 'தேர்வுத் தலைப்பு',
  'admin.courseCreate.questionPromptLabel': 'கேள்வி உரை',
  'admin.courseCreate.addQuestion': 'கேள்வியைச் சேர்',
  'admin.courseCreate.updateQuestion': 'கேள்வியைப் புதுப்பி',
  'admin.exams.title': 'தேர்வு மையம்',
  'admin.exams.subtitle': 'தேர்வுகள், நேரங்கள் மற்றும் பல மொழி கேள்வி வங்கிகளை நிர்வகிக்கவும்.',
  'admin.exams.createExam': 'தேர்வை உருவாக்கு',
  'admin.exams.manageQuestions': 'கேள்விகளை நிர்வகி',
  'admin.exams.questionBank': 'கேள்வி வங்கி',
  'admin.exams.addQuestionTab': 'கேள்வி சேர் / திருத்து',
  'admin.exams.csvImportTab': 'CSV / Excel பதிவேற்றம்',
  'admin.exams.optionA': 'விருப்பம் A',
  'admin.exams.optionB': 'விருப்பம் B',
  'admin.exams.optionC': 'விருப்பம் C',
  'admin.exams.optionD': 'விருப்பம் D',
  'admin.exams.saveQuestion': 'கேள்வியைச் சேமி',

  'role.master_admin': 'முதன்மை நிர்வாகி',
  'role.super_admin': 'சிறப்பு நிர்வாகி',
  'role.admin': 'நிர்வாகி',
  'role.admin_assistant': 'நிர்வாக உதவியாளர்',
  'role.instructor': 'பயிற்றுநர்',
  'role.student': 'மாணவர்',
  'role.enrolledStudent': 'சேர்ந்த மாணவர்',
  'role.courseInstructor': 'பாடப் பயிற்றுநர்',
  'role.academyAdministrator': 'அகாடமி நிர்வாகி',

  'status.approved': 'அங்கீகரிக்கப்பட்டது',
  'status.verified': 'சரிபார்க்கப்பட்டது',
  'status.evaluated': 'மதிப்பிடப்பட்டது',
  'status.present': 'வருகை',
  'status.resolved': 'தீர்க்கப்பட்டது',
  'status.replied': 'பதிலளிக்கப்பட்டது',
  'status.awaiting_proof': 'கட்டணம் நிலுவையில்',
  'status.pending_review': 'மதிப்பாய்வில் உள்ளது',
  'status.payment_pending': 'கட்டணம் நிலுவையில்',
  'status.payment_verification_pending': 'சரிபார்ப்பு நிலுவையில்',
  'status.pending': 'நிலுவையில்',
  'status.under_review': 'மதிப்பாய்வில்',
  'status.in_progress': 'நடைபெறுகிறது',
  'status.open': 'திறந்த நிலை',
  'status.late': 'தாமதம்',
  'status.rejected': 'நிராகரிக்கப்பட்டது',
  'status.suspended': 'இடைநீக்கம்',
  'status.absent': 'வராமை',
  'status.timed_out': 'நேரம் முடிந்தது',
  'status.expired': 'காலாவதியானது',
  'status.registered': 'பதிவு செய்யப்பட்டது',
  'status.submitted': 'சமர்ப்பிக்கப்பட்டது',
  'status.excused': 'விடுப்பு அனுமதி',
  'status.active': 'செயலில்',
  'status.completed': 'முடிந்தது',
  'status.not_started': 'தொடங்கவில்லை',
  'status.draft': 'வரைவு',
  'status.published': 'வெளியிடப்பட்டது',
  'status.eligible': 'தகுதியானவர்',
  'status.pendingCompleteModules': 'நிலுவை: அனைத்து தொகுதிகளையும் முடிக்கவும்',
  'status.pendingPassExam': 'நிலுவை: தேர்வில் தேர்ச்சி பெறவும்',

  'common.light': 'ஒளி',
  'common.dark': 'இருள்',
  'common.logOut': 'வெளியேறு',
  'common.closeDialog': 'உரையாடலை மூடு',
  'common.done': 'முடிந்தது',
  'common.learning': 'கற்றல்',
  'common.na': 'கிடையாது',
  'header.notifCourse': 'புதிய பாடநெறி',
  'header.notifLiveSession': 'நேரலை வகுப்பு',
  'header.notifMaterial': 'படிப்புப் பொருள்',
  'header.notifAssignment': 'பயிற்சிப் பணி',
  'header.notifAcademic': 'கல்வி',
  'header.notifAnnouncement': 'அறிவிப்பு',
  'header.justNow': 'இப்போது',
  'header.minutesAgo': '{count} நிமி முன்',
  'header.hoursAgo': '{count} மணி முன்',
  'header.daysAgo': '{count} நா முன்',
  'header.adminDashboard': 'நிர்வாக முகப்பு',
  'header.coursesModules': 'பாடநெறிகள் & தொகுதிகள்',
  'header.scheduleLiveSession': 'நேரலை வகுப்பை திட்டமிடு',
  'header.submissionsGrading': 'சமர்ப்பிப்புகள் & மதிப்பீடு',
  'header.viewStudentPerspective': 'மாணவர் பார்வையில் காண்க',
  'header.instructorDashboard': 'பயிற்றுநர் முகப்பு',
  'header.myAssignedCourses': 'என் ஒதுக்கப்பட்ட பாடநெறிகள்',
  'header.learningMaterials': 'கற்றல் பொருட்கள்',
  'header.examinations': 'தேர்வுகள்',

  'admin.dashboard.greeting': 'வணக்கம், முதன்மை நிர்வாகி!',
  'admin.dashboard.welcome': 'வரவேற்கிறோம், {name}!',
  'admin.dashboard.activeAdminBadge': 'செயலில் உள்ள நிர்வாகி',
  'admin.dashboard.overviewBadge': 'நிர்வாக மேலோட்டம்',
  'admin.dashboard.createCourse': 'பாடநெறி உருவாக்கு',
  'admin.dashboard.enrolledStudentsBtn': 'சேர்ந்த மாணவர்கள்',
  'admin.dashboard.publishedCourses': 'வெளியிடப்பட்ட பாடநெறிகள்',
  'admin.dashboard.totalCurriculaSingular': 'மொத்தம் {count} பாடத்திட்டம் உருவாக்கப்பட்டது',
  'admin.dashboard.totalCurriculaPlural': 'மொத்தம் {count} பாடத்திட்டங்கள் உருவாக்கப்பட்டன',
  'admin.dashboard.enrolledStudents': 'சேர்ந்த மாணவர்கள்',
  'admin.dashboard.activeEnrollmentsSingular': '{count} செயலில் உள்ள பாடச் சேர்க்கை',
  'admin.dashboard.activeEnrollmentsPlural': '{count} செயலில் உள்ள பாடச் சேர்க்கைகள்',
  'admin.dashboard.pendingEvaluations': 'நிலுவையிலுள்ள மதிப்பீடுகள்',
  'admin.dashboard.awaitingGradeSingular': 'மதிப்பீட்டிற்காக {count} சமர்ப்பிப்பு காத்திருக்கிறது →',
  'admin.dashboard.awaitingGradePlural': 'மதிப்பீட்டிற்காக {count} சமர்ப்பிப்புகள் காத்திருக்கின்றன →',
  'admin.dashboard.certificatesIssued': 'வழங்கப்பட்ட சான்றிதழ்கள்',
  'admin.dashboard.trackCompletionsSingular': '{count} பாடநெறி நிறைவு',
  'admin.dashboard.trackCompletionsPlural': '{count} பாடநெறி நிறைவுகள்',
  'admin.dashboard.courseOverviewBadge': 'பாடநெறி மேலோட்டம்',
  'admin.dashboard.courseOverviewTitle': 'பாடநெறி முன்னேற்றம் & மாணவர் செயல்பாடு',
  'admin.dashboard.courseOverviewSubtitle': 'சேர்ந்த மாணவர்கள், முன்னேற்றம், பயிற்சிகள் மற்றும் தேர்வு மதிப்பெண்களைப் பார்க்க பாடநெறியைத் தேர்ந்தெடுக்கவும்.',
  'admin.dashboard.noCoursesEmpty': 'நீங்கள் இன்னும் எந்தப் பாடநெறியையும் உருவாக்கவில்லை. மாணவர் செயல்பாட்டைக் காண ஒரு பாடநெறியை உருவாக்கவும்.',
  'admin.dashboard.createCourseCta': 'பாடநெறி உருவாக்கு',
  'admin.dashboard.loadingActivity': 'பாடநெறி செயல்பாட்டுத் தரவு ஏற்றப்படுகிறது...',
  'admin.dashboard.telemetryEnrolled': 'சேர்ந்த மாணவர்கள்:',
  'admin.dashboard.telemetrySubmitted': 'சமர்ப்பித்த பயிற்சிகள்:',
  'admin.dashboard.telemetryAttempts': 'தேர்வு முயற்சிகள்:',
  'admin.dashboard.telemetryCompleted': 'முடித்த மாணவர்கள்:',
  'admin.dashboard.studentsEnrolledHeading': '{course} பாடத்தில் சேர்ந்த மாணவர்கள் ({count})',
  'admin.dashboard.colStudent': 'மாணவர்',
  'admin.dashboard.colProgress': 'முன்னேற்றம்',
  'admin.dashboard.colAssignments': 'பயிற்சிகள்',
  'admin.dashboard.colExams': 'தேர்வுகள்',
  'admin.dashboard.colEligibility': 'சான்றிதழ் தகுதி',
  'admin.dashboard.colEnrolledOn': 'சேர்ந்த தேதி',
  'admin.dashboard.noEnrolledStudents': 'இந்தப் பாடநெறியில் இன்னும் எந்த மாணவரும் சேரவில்லை.',
  'admin.dashboard.submittedCount': '{count} சமர்ப்பிக்கப்பட்டது',
  'admin.dashboard.passedBenchmark': 'தேர்ச்சி பெற்றார்',
  'admin.dashboard.needsRetake': 'மறுதேர்வு தேவை',
  'admin.dashboard.pendingAttempt': 'முயற்சி நிலுவையில்',
  'admin.dashboard.noExamTrack': 'தேர்வு இல்லை',
  'admin.dashboard.reviewIssueCert': 'சரிபார்த்து சான்றிதழ் வழங்கு →',

  'instructor.dashboard.greeting': 'வணக்கம், {name}!',
  'instructor.dashboard.facultyLabel': 'ஆசிரியர் & பாடப் பயிற்றுநர்',
  'instructor.dashboard.consoleBadge': 'பயிற்றுநர் பணியகம்',
  'instructor.dashboard.assignedBadge': 'ஒதுக்கப்பட்ட பாடநெறிகள்',
  'instructor.dashboard.gradeSubmissionsBtn': 'சமர்ப்பிப்புகளை மதிப்பிடு',
  'instructor.dashboard.uploadMaterialsBtn': 'பொருட்களைப் பதிவேற்று',
  'instructor.dashboard.totalCoursesCreatedSingular': 'மொத்தம் {count} பாடத்திட்டம் உருவாக்கப்பட்டது',
  'instructor.dashboard.totalCoursesCreatedPlural': 'மொத்தம் {count} பாடத்திட்டங்கள் உருவாக்கப்பட்டன',
  'instructor.dashboard.noPendingSubmissions': 'மதிப்பீட்டிற்காக சமர்ப்பிப்புகள் எதுவும் இல்லை',
  'instructor.dashboard.certificatesExams': 'சான்றிதழ்கள் / தேர்வுகள்',
  'instructor.dashboard.examAttemptsCompletedSingular': '{count} தேர்வு முயற்சி முடிந்தது',
  'instructor.dashboard.examAttemptsCompletedPlural': '{count} தேர்வு முயற்சிகள் முடிந்தன',
  'instructor.dashboard.courseOverviewSubtitle': 'உங்களுக்கு ஒதுக்கப்பட்ட பாடநெறிகளில் சேர்ந்த மாணவர்கள், முன்னேற்றம், பயிற்சிகள் மற்றும் தேர்வு மதிப்பெண்களைப் பார்க்கவும்.',
  'instructor.dashboard.noAssignedTitle': 'உங்கள் ஆசிரியர் சுயவிவரத்திற்கு இன்னும் பாடநெறிகள் எதுவும் ஒதுக்கப்படவில்லை.',
  'instructor.dashboard.noAssignedDesc': 'பயிற்றுநர் மேலாண்மைப் பகுதியிலிருந்து அகாடமி நிர்வாகி பாடநெறிகளை ஒதுக்குவார்.',
  'instructor.dashboard.myAssignedCoursesTitle': 'என் ஒதுக்கப்பட்ட பாடநெறிகள்',
  'instructor.dashboard.noAssignedEmptyTitle': 'இன்னும் பாடநெறிகள் ஒதுக்கப்படவில்லை',
  'instructor.dashboard.noAssignedEmptyDesc': 'உங்கள் சுயவிவரத்திற்கு பாடநெறிகள் எதுவும் ஒதுக்கப்படவில்லை. வெளியிடப்பட்ட பாடநெறிகளுக்கு ஒதுக்கீடு கோரலாம்.',
  'instructor.dashboard.pendingRequestSingular': 'மதிப்பாய்வில் {count} பாடநெறி ஒதுக்கீடு கோரிக்கை உள்ளது',
  'instructor.dashboard.pendingRequestPlural': 'மதிப்பாய்வில் {count} பாடநெறி ஒதுக்கீடு கோரிக்கைகள் உள்ளன',
  'instructor.dashboard.requestAssignmentBtn': 'பாடநெறி ஒதுக்கீடு கோரு',
  'instructor.dashboard.cardStudents': 'மாணவர்கள்',
  'instructor.dashboard.cardPendingSubs': 'நிலுவையிலுள்ள சமர்ப்பிப்புகள்',
  'instructor.dashboard.manageCourseTabs': 'பாடநெறி & பிரிவுகளை நிர்வகி',
  'instructor.dashboard.quickAssignmentsTitle': 'பயிற்சிகள் & மதிப்பீடு',
  'instructor.dashboard.quickAssignmentsDesc': 'நிரல் மற்றும் திட்ட சமர்ப்பிப்புகளை மதிப்பாய்வு செய்க',
  'instructor.dashboard.quickExamsTitle': 'தேர்வுகள்',
  'instructor.dashboard.quickExamsDesc': 'பாடநெறி தேர்வுகளை உருவாக்கி நிர்வகிக்கவும்',
  'instructor.dashboard.quickAttendanceTitle': 'வருகைப் பதிவுகள்',
  'instructor.dashboard.quickAttendanceDesc': 'வகுப்பு வருகையைக் குறித்து கண்காணிக்கவும்',
  'instructor.dashboard.requestModalTitle': 'பாடநெறி ஒதுக்கீடு கோரு',
  'instructor.dashboard.requestModalDesc': 'வெளியிடப்பட்ட பாடநெறியைத் தேர்ந்தெடுத்து நிர்வாகிகளுக்கு ஒதுக்கீடு கோரிக்கை அனுப்பவும்.',
  'instructor.dashboard.selectCourseLabel': 'வெளியிடப்பட்ட பாடநெறியைத் தேர்ந்தெடுக்கவும்',
  'instructor.dashboard.loadingCourses': 'வெளியிடப்பட்ட பாடநெறிகள் ஏற்றப்படுகின்றன...',
  'instructor.dashboard.messageAdminLabel': 'நிர்வாகிக்குச் செய்தி (விருப்பம்)',
  'instructor.dashboard.messageAdminPlaceholder': 'உங்கள் அனுபவம், கற்பித்தல் நேரம் அல்லது இந்த பாடநெறியைக் கோருவதற்கான காரணத்தை விளக்கவும்...',
  'instructor.dashboard.submitting': 'சமர்ப்பிக்கப்படுகிறது...',
  'instructor.dashboard.submitRequest': 'கோரிக்கையைச் சமர்ப்பி',

  'student.dashboard.greeting': 'வணக்கம், {name}!',
  'student.dashboard.welcome': 'வரவேற்கிறோம், {name}!',
  'student.dashboard.batchLabel': '{start}–{end} தொகுதி',
  'student.dashboard.joinCommunity': 'சமூகத்தில் சேரவும்',
  'student.dashboard.milestonesTitle': 'உங்கள் கல்வி மைல்கல் முன்னேற்றம்',
  'student.dashboard.activeProgressBadge': 'செயலில் உள்ள முன்னேற்றம்',
  'student.dashboard.milestoneEnrolled': 'சேர்ந்த பாடநெறிகள்',
  'student.dashboard.milestoneAttendance': 'நேரலை வருகை',
  'student.dashboard.milestoneAssignments': 'பயிற்சிப் பணிகள்',
  'student.dashboard.milestoneExam': 'தொழில்நுட்பத் தேர்வு',
  'student.dashboard.milestoneCert': 'சரிபார்க்கப்பட்ட சான்றிதழ்',
  'student.dashboard.statusActiveCount': '{count} செயலில்',
  'student.dashboard.statusAttendedCount': '{count} கலந்துகொண்டவை',
  'student.dashboard.statusAllCompleted': 'அனைத்தும் முடிந்தன',
  'student.dashboard.statusPendingCount': '{count} நிலுவையில்',
  'student.dashboard.statusNotRequired': 'தேவையில்லை',
  'student.dashboard.statusPassed': 'தேர்ச்சி',
  'student.dashboard.statusRemainingCount': '{count} மீதம்',
  'student.dashboard.statusIssuedVerified': 'வழங்கப்பட்டது & சரிபார்க்கப்பட்டது',
  'student.dashboard.statusInProgress': 'நடைபெறுகிறது',
  'student.dashboard.cardProgressSummary': '{inProgress} நடப்பில் • {completed} முடிந்தன',
  'student.dashboard.overallProgress': 'ஒட்டுமொத்த முன்னேற்றம்',
  'student.dashboard.sessionsCompletedCount': '{count} அமர்வுகள் முடிந்தன',
  'student.dashboard.pendingTasks': 'நிலுவையிலுள்ள பணிகள்',
  'student.dashboard.upcomingExamSingular': '{count} வரவிருக்கும் தேர்வு',
  'student.dashboard.upcomingExamPlural': '{count} வரவிருக்கும் தேர்வுகள்',
  'student.dashboard.certificatesCard': 'சான்றிதழ்கள்',
  'student.dashboard.viewCredentialsLink': 'சான்றிதழ்களைக் காண்க →',
  'student.dashboard.completeSessionsUnlock': 'திறக்க அனைத்து அமர்வுகளையும் முடிக்கவும்',
  'student.dashboard.activeCoursesHeading': 'செயலில் உள்ள பாடநெறிகள்',
  'student.dashboard.viewAllEnrolled': 'சேர்ந்த அனைத்தையும் காண்க ({count})',
  'student.dashboard.resubmitPayment': 'கட்டணத்தை மீண்டும் சமர்ப்பி',
  'student.dashboard.continueCourse': 'பாடத்தைத் தொடர்',
  'student.dashboard.courseProgress': 'பாடநெறி முன்னேற்றம்',
  'student.dashboard.sessionsLabel': 'அமர்வுகள்',
  'student.dashboard.certificateStatus': 'சான்றிதழ் நிலை',
  'student.dashboard.certificateIssued': 'சான்றிதழ் வழங்கப்பட்டது',
  'student.dashboard.publishedCatalogTitle': 'வெளியிடப்பட்ட தொழில்நுட்பப் பாடநெறிகள் ({count})',
  'student.dashboard.publishedCatalogDesc': 'நீங்கள் இன்னும் எந்தப் பாடநெறியிலும் சேரவில்லை. வெளியிடப்பட்ட பாடநெறிகளைப் பார்த்து கற்றலைத் தொடங்குங்கள்:',
  'student.dashboard.viewFullDirectory': 'முழு பட்டியலைக் காண்க',
  'student.dashboard.publishedTrackBadge': 'வெளியிடப்பட்ட பாடநெறி',
  'student.dashboard.noPublishedCourses': 'தற்போது வெளியிடப்பட்ட பாடநெறிகள் எதுவும் இல்லை.',
  'student.dashboard.upcomingLiveTitle': 'வரவிருக்கும் நேரலை வகுப்புகள்',
  'student.dashboard.viewSchedule': 'அட்டவணையைக் காண்க',
  'student.dashboard.noUpcomingLive': 'வரவிருக்கும் நேரலை வகுப்புகள் எதுவும் இல்லை.',
  'student.dashboard.liveNow': 'இப்போது நேரலை',
  'student.dashboard.ended': 'முடிந்தது',
  'student.dashboard.upcoming': 'வரவிருக்கிறது',
  'student.dashboard.joinLiveClass': 'நேரலை வகுப்பில் சேர்',
  'student.dashboard.sessionEnded': 'வகுப்பு முடிந்தது',
  'student.dashboard.opensAt': '{time} மணிக்குத் திறக்கும்',
  'student.dashboard.technicalExamHeading': 'தொழில்நுட்பத் தேர்வு',
  'student.dashboard.alreadySubmitted': 'ஏற்கனவே சமர்ப்பிக்கப்பட்டது',
  'student.dashboard.durationMins': 'நேரம்: {mins} நிமிடம்',
  'student.dashboard.passingMarks': 'தேர்ச்சி: {passing} / {total}',
  'student.dashboard.viewCertificate': 'சான்றிதழைக் காண்க',
  'student.dashboard.noAttemptsLeft': 'ஏற்கனவே சமர்ப்பிக்கப்பட்டது (முயற்சிகள் இல்லை)',
  'student.dashboard.resumeExam': 'தேர்வைத் தொடர்',
  'student.dashboard.retakeExamLeft': 'மீண்டும் எழுது ({count} மீதம்)',
  'student.dashboard.lockedSessionsDone': 'பூட்டப்பட்டது ({percent}% முடிந்தது)',
  'student.dashboard.startExam': 'தேர்வைத் தொடங்கு',
  'student.dashboard.noScheduledExams': 'தற்போது தேர்வுகள் எதுவும் இல்லை.',
  'student.dashboard.topLearners': 'முன்னணி மாணவர்கள்',
  'student.dashboard.viewFullLeaderboard': 'முழு தரவரிசை காண்க',
  'student.dashboard.noLeaderboardYet': 'தரவரிசையில் இடம்பிடிக்க பாடநெறிகள் மற்றும் தேர்வுகளை முடிக்கவும்.',
  'student.dashboard.youTag': '(நீங்கள்)',
  'student.dashboard.yourOverallRank': 'உங்கள் மொத்தத் தரவரிசை',
  'student.dashboard.recentAnnouncements': 'சமீபத்திய அறிவிப்புகள்',
  'student.dashboard.noAnnouncementsYet': 'அறிவிப்புகள் எதுவும் இல்லை.',

  'student.profile.badge': 'கல்விப் பதிவு',
  'student.profile.title': 'மாணவர் சுயவிவரம் & சான்றுகள்',
  'student.profile.subtitle': 'சான்றிதழ் உருவாக்கம் மற்றும் கல்லூரி வருகை சரிபார்ப்புக்கு உங்கள் கல்வி விவரங்கள் பயன்படுத்தப்படுகின்றன.',
  'student.profile.savedMsg': 'சுயவிவர விவரங்கள் வெற்றிகரமாகச் சேமிக்கப்பட்டன.',
  'student.profile.fullNameLabel': 'முழுப் பெயர் (சான்றிதழில் அச்சிடப்படும்)',
  'student.profile.phoneLabel': 'தொலைபேசி எண் (WhatsApp)',
  'student.profile.collegeLabel': 'கல்லூரி / நிறுவனத்தின் பெயர்',
  'student.profile.deptLabel': 'துறை / பட்டம்',
  'student.profile.yearLabel': 'படிக்கும் ஆண்டு',
  'student.profile.leaderboardLabel': 'தரவரிசையில் என்னைக் காட்டு',
  'student.profile.leaderboardDesc': 'மற்ற மாணவர்கள் உங்கள் முதல் பெயர் மற்றும் கடைசி எழுத்தை மட்டுமே காண்பார்கள்.',
  'student.profile.saveBtn': 'சுயவிவரத் தகவலைச் சேமி',

  'student.doubts.badge': 'சக மாணவர் & வழிகாட்டி உதவி',
  'student.doubts.title': 'பயிற்சி சந்தேகங்கள் & சமூகம்',
  'student.doubts.subtitle': 'பாடநெறி உதவிகளுக்கு சக மாணவர்கள், வழிகாட்டிகள் மற்றும் பயிற்றுநர்களுடன் WhatsApp-இல் இணையுங்கள்.',
  'student.doubts.whatsappTitle': 'அதிகாரப்பூர்வ தொகுதி WhatsApp சமூகம்',
  'student.doubts.whatsappDesc': 'நேரலை தகவல்கள், வகுப்பு நினைவூட்டல்கள், குறிப்புகள் மற்றும் பயிற்றுநர் உதவி.',
  'student.doubts.joinWhatsappBtn': 'WhatsApp குழுவில் சேர்',
  'student.doubts.whatsappFooter': 'TNV Workshop கல்வி ஒருங்கிணைப்பு குழுவால் நிர்வகிக்கப்படுகிறது.',
  'student.doubts.emailTitle': 'மின்னஞ்சல் உதவி',
  'student.doubts.emailDesc': 'பயிற்சி மதிப்பாய்வு அல்லது மதிப்பீட்டு சந்தேகங்களுக்கு தொடர்பு கொள்ளவும்.',
  'student.doubts.helplineTitle': 'கல்வி உதவி மையம்',
  'student.doubts.helplineDesc': 'திங்கள் முதல் சனி வரை காலை 9:00 முதல் மாலை 7:00 வரை செயல்படும்.',

  'notifications.studentTitle': 'அறிவிப்பு மையம்',
  'notifications.adminTitle': 'நிர்வாக அறிவிப்புகள்',
  'notifications.studentSubtitle': 'பாடச் சேர்க்கை, பயிற்சி மதிப்பாய்வுகள், தேர்வுகள் மற்றும் நேரலை அறிவிப்புகளைப் பெறுங்கள்.',
  'notifications.adminSubtitle': 'மாணவர் சேர்க்கை, சமர்ப்பிப்புகள் மற்றும் கணினி அறிவிப்புகள்.',
  'notifications.unreadCount': '{count} படிக்காதவை',
  'notifications.markAllRead': 'அனைத்தையும் படித்ததாகக் குறி',
  'notifications.emptyStudent': 'காண்பிக்க அறிவிப்புகள் எதுவும் இல்லை.',
  'notifications.emptyAdmin': 'உங்கள் நிர்வாக இன்பாக்ஸில் அறிவிப்புகள் எதுவும் இல்லை.',
  'notifications.openLink': 'திற',
  'notifications.goToLink': 'இணைப்பிற்குச் செல்',
  'notifications.markRead': 'படித்ததாகக் குறி',
  'notifications.detailsTitle': 'அறிவிப்பு விவரங்கள்',
  'notifications.typeSuffix': '{type} அறிவிப்பு',

  'verify.officialVerified': 'அதிகாரப்பூர்வ சான்றிதழ் சரிபார்க்கப்பட்டது',
  'verify.validActive': 'செல்லுபடியாகும் & செயலில்',
  'verify.recipientName': 'பெறுநர் பெயர்:',
  'verify.credentialStatus': 'சான்றிதழ் நிலை:',
  'verify.courseProgramTitle': 'பாடநெறி / திட்டத் தலைப்பு:',
  'verify.overallScoreGrade': 'மொத்த மதிப்பெண் & தரம்:',
  'verify.issueDate': 'வழங்கிய தேதி:',
  'verify.signatory': 'கையொப்பமிட்டவர்:',
  'verify.downloadOfficialPdf': 'அதிகாரப்பூர்வ PDF சான்றிதழைப் பதிவிறக்கு',
  'verify.invalidTitle': 'தவறான அல்லது அடையாளம் காணப்படாத சான்றிதழ்',
  'verify.invalidDesc': '"{id}" உடன் பொருந்தும் சான்றிதழ் எதுவும் எங்கள் பதிவில் இல்லை. சான்றிதழ் ID-ஐச் சரிபார்க்கவும் அல்லது contact@tamilnaduvolunteers.org ஐத் தொடர்பு கொள்ளவும்.',

  'auth.forgot.title': 'கடவுச்சொல் மீட்பு',
  'auth.forgot.subtitle': 'கடவுச்சொல் மீட்பு வழிமுறைகளைப் பெற உங்கள் பதிவு செய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும்.',
  'auth.forgot.invalidEmail': 'செல்லுபடியாகும் மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
  'auth.forgot.sentDesc': 'கடவுச்சொல் மீட்டமைப்பு இணைப்பு {email} முகவரிக்கு அனுப்பப்பட்டது. உங்கள் இன்பாக்ஸைச் சரிபார்க்கவும்.',
  'auth.forgot.backSignIn': 'உள்நுழைவுக்குத் திரும்பு',
  'auth.forgot.emailLabel': 'பதிவு செய்யப்பட்ட மின்னஞ்சல் *',
  'auth.forgot.sendBtn': 'கடவுச்சொல் மீட்டமைப்பு இணைப்பை அனுப்பு',
  'auth.forgot.returnLogin': 'உள்நுழைவுப் பக்கத்திற்குத் திரும்பு',

  'common.course': 'பாடநெறி',
  'common.student': 'மாணவர்',
  'common.flexible': 'நெகிழ்வான',
  'common.clear': 'அழி',
  'common.actions': 'செயல்கள்',
  'common.noFile': 'கோப்பு இல்லை',
  'common.dismiss': 'நிராகரி',
  'common.view': 'காண்க',
  'status.passed': 'தேர்ச்சி',
  'status.failed': 'தோல்வி',
  'status.closed': 'மூடப்பட்டது',
  'status.fulfilled': 'நிறைவேற்றப்பட்டது',

  'admin.students.title': 'மாணவர் மேலாண்மை',
  'admin.students.subtitle': 'உங்கள் பாடநெறிகளில் சேர்ந்துள்ள மாணவர்கள் ({name}). பல பாடநெறி பதிவுகள் மாணவர் வாரியாக தொகுக்கப்பட்டுள்ளன.',
  'admin.students.enrolledCount': 'சேர்ந்த மாணவர்கள்: {count}',
  'admin.students.bulkAddBtn': 'மாணவர்களை மொத்தமாக சேர்க்கவும்',
  'admin.students.searchPlaceholder': 'மாணவர் பெயர், மின்னஞ்சல், கல்லூரி மூலம் தேடு...',
  'admin.students.allCourses': 'எனது அனைத்து பாடநெறிகள்',
  'admin.students.allStatuses': 'அனைத்து பதிவு நிலைகள்',
  'admin.students.statusActive': 'செயலில் கற்கிறார்',
  'admin.students.statusCompleted': 'பாடத்திட்டம் முடிந்தது',
  'admin.students.statusPending': 'ஒப்புதல் நிலுவையில்',
  'admin.students.colStudent': 'மாணவர்',
  'admin.students.colCollegeContact': 'கல்லூரி & தொடர்பு',
  'admin.students.colCourses': 'சேர்ந்த பாடநெறி(கள்)',
  'admin.students.colTracks': 'தடங்கள்',
  'admin.students.colEnrolledDate': 'சேர்ந்த தேதி',
  'admin.students.colActions': 'செயல்கள்',
  'admin.students.loading': 'மாணவர் பட்டியல் ஏற்றப்படுகிறது...',
  'admin.students.empty': 'உங்கள் வடிப்பான்களுக்கு பொருந்தும் மாணவர்கள் இல்லை.',
  'admin.students.noPhone': 'தொலைபேசி எண் இல்லை',
  'admin.students.courseSingular': 'பாடநெறி',
  'admin.students.coursePlural': 'பாடநெறிகள்',
  'admin.students.inspectProgress': 'முன்னேற்றத்தைக் காண்க',
  'admin.students.modalTitle': 'மாணவர் சுயவிவரம்: {name}',
  'admin.students.modalDesc': 'முழு பாடநெறி முன்னேற்றம், பயிற்சிகள் மற்றும் பாடத்திட்ட நிலை',
  'admin.students.emailLabel': 'மின்னஞ்சல்:',
  'admin.students.phoneLabel': 'தொலைபேசி:',
  'admin.students.collegeLabel': 'கல்லூரி:',
  'admin.students.tracksLabel': 'சேர்ந்த பாடநெறிகள்:',
  'admin.students.breakdownTitle': 'சேர்ந்த பாடநெறிகள் & கல்வி முன்னேற்றம்',
  'admin.students.enrolledOnLabel': 'சேர்ந்த தேதி: {date}',
  'admin.students.progressLabel': 'பாடநெறி அமர்வு முன்னேற்றம்:',
  'admin.students.badgeCompleted': 'முடிந்தது',
  'admin.students.badgeInProgress': 'நடைபெறுகிறது',

  'admin.bulkStudents.title': 'மாணவர்களை மொத்தமாக சேர்க்கவும்',
  'admin.bulkStudents.desc': 'ஏற்கனவே உள்ள பயனர்களை மாற்றாமல் புதிய மாணவர் கணக்குகளைச் சேர்க்க CSV அல்லது Excel (.xlsx) கோப்பைப் பதிவேற்றவும்.',
  'admin.bulkStudents.uploadAnother': 'மற்றொரு கோப்பைப் பதிவேற்றவும்',
  'admin.bulkStudents.createBtn': '{count} மாணவர் கணக்கு(களை) உருவாக்கு',
  'admin.bulkStudents.step1Title': '1. மாதிரியைப் பதிவிறக்கி மாணவர் பட்டியலைப் பதிவேற்றவும்',
  'admin.bulkStudents.step1Desc': 'கட்டாய நெடுவரிசைகள்: Full Name, Email. விருப்பமானவை: Phone, College Name, Department, Year of Study. ஏற்கனவே உள்ள கணக்குகள் மாற்றப்படாது.',
  'admin.bulkStudents.downloadCsv': 'CSV மாதிரியைப் பதிவிறக்கு',
  'admin.bulkStudents.downloadExcel': 'Excel மாதிரியைப் பதிவிறக்கு',
  'admin.bulkStudents.selectedFile': 'தேர்ந்தெடுக்கப்பட்ட கோப்பு: {name}',
  'admin.bulkStudents.supportedFormats': '.csv மற்றும் .xlsx கோப்புகள் ஆதரிக்கப்படுகின்றன (அதிகபட்சம் 5 MB, 500 வரிசைகள்).',
  'admin.bulkStudents.validating': 'கோப்பு சரிபார்க்கப்படுகிறது...',
  'admin.bulkStudents.chooseDifferent': 'வேறு கோப்பைத் தேர்ந்தெடு',
  'admin.bulkStudents.uploadFile': 'CSV / Excel பதிவேற்று',
  'admin.bulkStudents.totalParsed': 'மொத்த வரிசைகள்',
  'admin.bulkStudents.validReady': 'சரியானவை & உருவாக்கத் தயார்',
  'admin.bulkStudents.invalidExists': 'தவறானவை / ஏற்கனவே உள்ளவை',
  'admin.bulkStudents.step2Title': '2. முன்னோட்டம் & சரிபார்ப்பு முடிவுகள்',
  'admin.bulkStudents.tabAll': 'அனைத்தும் ({count})',
  'admin.bulkStudents.tabReady': 'தயார் ({count})',
  'admin.bulkStudents.tabIssues': 'சிக்கல்கள் ({count})',
  'admin.bulkStudents.colRow': 'வரிசை',
  'admin.bulkStudents.colFullName': 'முழுப் பெயர்',
  'admin.bulkStudents.colEmail': 'மின்னஞ்சல்',
  'admin.bulkStudents.colCollegeDept': 'கல்லூரி / துறை',
  'admin.bulkStudents.colValidation': 'சரிபார்ப்பு',
  'admin.bulkStudents.missing': 'இல்லை',
  'admin.bulkStudents.ready': 'தயார்',
  'admin.bulkStudents.studentsAdded': 'சேர்க்கப்பட்ட மாணவர்கள்',
  'admin.bulkStudents.failedSkipped': 'தோல்வியுற்ற / தவிர்க்கப்பட்ட வரிசைகள்',
  'admin.bulkStudents.downloadFailedCsv': 'தோல்வியுற்ற வரிசைகள் CSV பதிவிறக்கு',
  'admin.bulkStudents.addedAccounts': 'சேர்க்கப்பட்ட கணக்குகள் ({count})',
  'admin.bulkStudents.failedRowsTitle': 'தோல்வியுற்ற / தவிர்க்கப்பட்ட வரிசைகள் ({count})',

  'admin.paid.title': 'கட்டணப் பாடநெறி பதிவுகள்',
  'admin.paid.subtitleCanApprove': 'மாணவர் அணுகலை அங்கீகரிக்கும் முன் உங்கள் வங்கி அறிக்கையில் குறிப்பு எண்கள் மற்றும் பெறப்பட்ட தொகையைச் சரிபார்க்கவும்.',
  'admin.paid.subtitleViewOnly': 'உங்களுக்கு ஒதுக்கப்பட்ட பாடநெறிகளின் கட்டணப் பதிவுகளையும் சரிபார்ப்பு நிலையையும் காண்க.',
  'admin.paid.exportCsv': 'CSV ஏற்றுமதி',
  'admin.paid.tabPending': 'ஒப்புதல் நிலுவையில்',
  'admin.paid.tabApproved': 'அங்கீகரிக்கப்பட்டது',
  'admin.paid.tabRejected': 'நிராகரிக்கப்பட்டது',
  'admin.paid.searchPlaceholder': 'மாணவர் பெயர், மின்னஞ்சல், குறிப்பு எண் அல்லது UTR தேடு...',
  'admin.paid.allCourses': 'அனைத்து பாடநெறிகள்',
  'admin.paid.colStudent': 'மாணவர்',
  'admin.paid.colContact': 'தொடர்பு',
  'admin.paid.colCourse': 'பாடநெறி',
  'admin.paid.colExpected': 'எதிர்பார்க்கப்படும் தொகை',
  'admin.paid.colRefUtr': 'குறிப்பு எண் / UTR',
  'admin.paid.colSubmitted': 'சமர்ப்பித்த தேதி',
  'admin.paid.colScreenshot': 'திரைப்படம்',
  'admin.paid.colStatus': 'நிலை',
  'admin.paid.colApprovedInfo': 'அங்கீகரித்தவர் / தகவல்',
  'admin.paid.colActions': 'செயல்கள்',
  'admin.paid.loading': 'கட்டணப் பாடநெறி பதிவுகள் ஏற்றப்படுகின்றன...',
  'admin.paid.empty': 'தேர்ந்தெடுக்கப்பட்ட வடிப்பான்களுக்குப் பொருந்தும் பதிவுகள் எதுவுமில்லை.',
  'admin.paid.noPhone': 'தொலைபேசி இல்லை',
  'admin.paid.awaitingReview': 'மதிப்பாய்வு நிலுவையில்',
  'admin.paid.verifiedAdmin': 'சரிபார்த்த நிர்வாகி',
  'admin.paid.verifyApproveBtn': 'சரிபார்த்து அங்கீகரி',
  'admin.paid.rejectBtn': 'நிராகரி',
  'admin.paid.proofModalTitle': 'கட்டண ஆதாரம் — {name}',
  'admin.paid.approveModalTitle': 'வங்கி ரசீதைச் சரிபார்த்து பதிவை அங்கீகரி',
  'admin.paid.approveModalDesc': 'திரைப்படத்தை மட்டுமல்ல, வங்கி அறிக்கையில் சரிபார்க்கவும்.',
  'admin.paid.bankWarning': 'திரைப்படத்தை மட்டுமல்ல, வங்கி அறிக்கையில் சரிபார்க்கவும்.',
  'admin.paid.expectedAmountLabel': 'எதிர்பார்க்கப்படும் தொகை:',
  'admin.paid.refCodeLabel': 'குறிப்பு எண்:',
  'admin.paid.utrLabel': 'UTR:',
  'admin.paid.receivedAmountLabel': 'இந்தக் குறிப்பிற்கு வங்கி அறிக்கையில் நீங்கள் காணும் தொகையை உள்ளிடவும் *',
  'admin.paid.notesLabel': 'சரிபார்ப்பு குறிப்புகள் (விருப்பமானது, அதிகபட்சம் 500 எழுத்துக்கள்)',
  'admin.paid.notesPlaceholder': 'எ.கா. HDFC அறிக்கை தொகுப்பில் சரிபார்க்கப்பட்டது',
  'admin.paid.rejectCorrectionBtn': 'நிராகரி / திருத்தம் கோரு',
  'admin.paid.confirmCheckbox': 'வங்கிக் கணக்கில் ₹{amount} பெறப்பட்டதை நான் உறுதிப்படுத்துகிறேன்.',
  'admin.paid.approveUnlockBtn': 'அங்கீகரித்து பாடநெறியைத் திறக்கவும்',
  'admin.paid.rejectModalTitle': 'நிராகரி / கட்டணத் திருத்தம் கோரு',
  'admin.paid.rejectModalDesc': 'மாணவர் சரியான கட்டண ஆதாரத்தை மீண்டும் சமர்ப்பிக்கத் தெளிவான காரணத்தை அளிக்கவும்.',
  'admin.paid.rejectReasonLabel': 'நிராகரிப்பு காரணம் *',
  'admin.paid.rejectReasonPlaceholder': 'எ.கா. தொகை பொருந்தவில்லை / வங்கி அறிக்கையில் UTR இல்லை...',
  'admin.paid.confirmRejectBtn': 'நிராகரிப்பை உறுதிப்படுத்து',

  'admin.settings.badge': 'அமைப்புகள்',
  'admin.settings.title': 'தளம் & பயிலரங்கு அமைப்புகள்',
  'admin.settings.subtitle': 'WhatsApp சமூக இணைப்பு, UPI கட்டண விவரங்கள் மற்றும் சான்றிதழ் கையொப்பமிடுபவரைப் புதுப்பிக்கவும்.',
  'admin.settings.savedMsg': 'அமைப்புகள் சேமிக்கப்பட்டன. மாற்றங்கள் உடனடியாக அமலுக்கு வரும்.',
  'admin.settings.invalidEmail': 'செல்லுபடியாகும் ஆதரவு மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
  'admin.settings.whatsappTitle': 'சந்தேக நிவர்த்தி & WhatsApp சமூகம்',
  'admin.settings.whatsappDesc': 'பதிவு செய்த மற்றும் அங்கீகரிக்கப்பட்ட அனைத்து மாணவர்களுக்கும் அணுகக்கூடிய அதிகாரப்பூர்வ WhatsApp குழு இணைப்பைப் புதுப்பிக்கவும்.',
  'admin.settings.whatsappLabel': 'WhatsApp சமூகக் குழு இணைப்பு *',
  'admin.settings.whatsappHelper': "மாணவர்கள் இந்த இணைப்பை நேரடியாக அணுக தங்கள் டாஷ்போர்டில் 'குழுவில் இணையுங்கள்' என்பதைக் கிளிக் செய்கிறார்கள்.",
  'admin.settings.paymentTitle': 'கட்டண சரிபார்ப்பு தகவல்',
  'admin.settings.paymentDesc': 'நிலுவையில் உள்ள சரிபார்ப்புடன் கூடிய மாணவர்களுக்குக் காட்டப்படும் கட்டணப் பெறுநர் தகவலை உள்ளமைக்கவும்.',
  'admin.settings.upiLabel': 'அதிகாரப்பூர்வ பெறுநர் UPI ID *',
  'admin.settings.accountNameLabel': 'கணக்கு வைத்திருப்பவரின் பெயர் *',
  'admin.settings.bankNameLabel': 'வங்கி & கிளையின் பெயர்',
  'admin.settings.accountNoLabel': 'வங்கிக் கணக்கு எண்',
  'admin.settings.ifscLabel': 'IFSC குறியீடு',
  'admin.settings.qrUrlLabel': 'விருப்பமான நிலையான QR குறியீடு பட URL',
  'admin.settings.certTitle': 'சான்றிதழ் சான்றுகள் & கையொப்பமிடுபவர்',
  'admin.settings.certDesc': 'பட்டம் பெறும் மாணவர்களுக்கு உருவாக்கப்படும் PDF சான்றிதழ்களில் அச்சிடப்படும்.',
  'admin.settings.signatoryNameLabel': 'முதன்மை கையொப்பமிடுபவர் பெயர் *',
  'admin.settings.signatoryTitleLabel': 'முதன்மை கையொப்பமிடுபவர் பதவி *',
  'admin.settings.helplineTitle': 'உதவி மையத் தொடர்புகள்',
  'admin.settings.helplineDesc': 'முகப்புப் பக்க அடிக்குறிப்பு மற்றும் மாணவர் ஆதரவு சேனல்களில் காட்டப்படும்.',
  'admin.settings.supportEmailLabel': 'ஆதரவு மின்னஞ்சல் *',
  'admin.settings.supportPhoneLabel': 'கல்வி உதவி மையத் தொலைபேசி *',
  'admin.settings.saveBtn': 'மாற்றங்களைச் சேமி',

  'admin.rbac.title': 'பங்கு அடிப்படையிலான அணுகல் கட்டுப்பாடு (RBAC) படிநிலை',
  'admin.rbac.subtitle': 'பங்கு படிநிலை: முதன்மை நிர்வாகி > சூப்பர் நிர்வாகி > நிர்வாகி > நிர்வாக உதவியாளர் > பயிற்றுநர் > மாணவர்',
  'admin.rbac.loading': 'ஏற்றுகிறது...',
  'admin.rbac.synced': 'ஒத்திசைக்கப்பட்டது',
  'admin.rbac.default': 'இயல்புநிலை',
  'admin.rbac.yourRole': 'உங்கள் பங்கு: {role}',
  'admin.rbac.refresh': 'புதுப்பி',
  'admin.rbac.chain': 'சங்கிலி:',
  'admin.rbac.yourSession': 'உங்கள் அமர்வு',
  'admin.rbac.direct': 'நேரடி:',
  'admin.rbac.effective': 'நடைமுறை:',
  'admin.rbac.hideInherited': '{count} மரபுரிமை அனுமதிகளை மறை',
  'admin.rbac.showInherited': 'கீழ் நிலைகளில் இருந்து +{count} மரபுரிமை அனுமதிகளைக் காட்டு',
  'admin.rbac.canManage': 'ஒதுக்க/நீக்க முடிந்தவை:',
  'admin.rbac.yourPermissions': 'உங்கள் அனுமதிகள் ({count}):',

  'admin.feedback.title': 'மாணவர் கருத்துக்கள், புகார்கள் & குறிப்பு கோரிக்கைகள்',
  'admin.feedback.subtitle': 'மாணவர் சிக்கல் டிக்கெட்டுகள், அமர்வு குறிப்பு கோரிக்கைகளை மதிப்பாய்வு செய்து அதிகாரப்பூர்வ பதில்களை வழங்கவும்.',
  'admin.feedback.tabComplaints': 'புகார்கள் & ஆதரவு டிக்கெட்டுகள்',
  'admin.feedback.tabNotes': 'அமர்வு குறிப்பு கோரிக்கைகள்',
  'admin.feedback.newCount': '{count} புதியது',
  'admin.feedback.colStudent': 'மாணவர்',
  'admin.feedback.colCategory': 'வகை',
  'admin.feedback.colSubjectDetails': 'பொருள் & விவரங்கள்',
  'admin.feedback.colDate': 'தேதி',
  'admin.feedback.colStatus': 'நிலை',
  'admin.feedback.colAction': 'நிர்வாக நடவடிக்கை',
  'admin.feedback.colCourseSession': 'பாடநெறி & நேரலை அமர்வு',
  'admin.feedback.colRequestNote': 'கோரிக்கைக் குறிப்பு / செய்தி',
  'admin.feedback.colActions': 'செயல்கள்',
  'admin.feedback.emptyComplaints': 'இதுவரை மாணவர் கருத்துக்கள் அல்லது ஆதரவு டிக்கெட்டுகள் எதுவும் சமர்ப்பிக்கப்படவில்லை.',
  'admin.feedback.emptyNotes': 'இதுவரை மாணவர்களால் அமர்வு குறிப்புகள் எதுவும் கோரப்படவில்லை.',
  'admin.feedback.attachment': 'இணைப்பு {index}',
  'admin.feedback.replyResolve': 'பதிலளி / தீர்க்கவும்',
  'admin.feedback.notesSent': 'குறிப்புகள் அனுப்பப்பட்டன',
  'admin.feedback.fulfillReply': 'நிறைவேற்றி பதிலளி',
  'admin.feedback.replyLabel': 'பதில்:',
  'admin.feedback.respondModalTitle': 'மாணவர் டிக்கெட்டுக்குப் பதிலளிக்கவும்',
  'admin.feedback.respondModalDesc': 'கருத்தை வழங்கி அதிகாரப்பூர்வ தீர்வு பதிலை அனுப்பவும்',
  'admin.feedback.attachedFiles': 'இணைக்கப்பட்ட கோப்புகள்:',
  'admin.feedback.ticketStatusLabel': 'டிக்கெட் நிலை *',
  'admin.feedback.responseLabel': 'அதிகாரப்பூர்வ நிர்வாகப் பதில் *',
  'admin.feedback.responsePlaceholder': 'மாணவருக்கான தீர்வு படிகள், வழிமுறைகள் அல்லது பதில்களை விவரிக்கவும்...',
  'admin.feedback.saveDeliverBtn': 'சேமித்து பதிலை அனுப்பு',
  'admin.feedback.statusReplied': 'பதிலளிக்கப்பட்டது',
  'admin.feedback.statusResolved': 'தீர்க்கப்பட்டது',
  'admin.feedback.statusInProgress': 'நடைபெறுகிறது',
  'admin.feedback.statusClosed': 'மூடப்பட்டது',
  'admin.feedback.statusOpen': 'திறந்த நிலை',
  'admin.feedback.notesModalTitle': 'அமர்வு குறிப்பு கோரிக்கையை நிறைவேற்றவும்',
  'admin.feedback.notesModalDesc': 'மாணவருக்கு Google Drive இணைப்புகள், விளக்கக்காட்சிகள் அல்லது எழுதப்பட்ட குறிப்புகளை வழங்கவும்',
  'admin.feedback.sessionLabel': 'அமர்வு:',
  'admin.feedback.studentRequestLabel': 'மாணவரின் கோரிக்கை:',
  'admin.feedback.notesReplyLabel': 'குறிப்பு வளங்கள் / நிர்வாகப் பதில் *',
  'admin.feedback.notesReplyPlaceholder': 'ஸ்லைடுகள், குறியீடு அல்லது அமர்வு குறிப்புகள் சுருக்கத்திற்கான இணைப்புகளைச் சேர்க்கவும்...',
  'admin.feedback.sendNotesBtn': 'மாணவருக்குக் குறிப்புகளை அனுப்பு',

  'admin.reports.title': 'அறிக்கைகள் & பகுப்பாய்வு',
  'admin.reports.subtitle': 'மாணவர் நிறைவுத் தரவைக் காணவும் CSV அறிக்கைகளைப் பதிவிறக்கவும் எந்தப் பாடநெறியையும் தேர்ந்தெடுக்கவும்.',
  'admin.reports.downloadReport': 'அறிக்கையைப் பதிவிறக்கு',
  'admin.reports.courseReportsTitle': 'பாடநெறி அறிக்கைகள் ({count})',
  'admin.reports.selectCourseHint': 'அதன் அறிக்கைகள் மற்றும் பகுப்பாய்வுகளைக் காண பாடநெறியைத் தேர்ந்தெடுக்கவும்',
  'admin.reports.loading': 'பாடநெறிகள் மற்றும் அளவீடுகள் ஏற்றப்படுகின்றன...',
  'admin.reports.empty': 'பாடநெறிகள் எதுவும் இல்லை.',
  'admin.reports.studentsLabel': 'மாணவர்கள்',
  'admin.reports.enrolledCount': '{count} சேர்ந்தனர்',
  'admin.reports.submissionsLabel': 'சமர்ப்பிப்புகள்',
  'admin.reports.deliveredCount': '{count} வழங்கப்பட்டது',
  'admin.reports.examAttemptsLabel': 'தேர்வு முயற்சிகள்',
  'admin.reports.recordedCount': '{count} பதிவு',
  'admin.reports.certificatesLabel': 'சான்றிதழ்கள்',
  'admin.reports.issuedCount': '{count} வழங்கப்பட்டது',
  'admin.reports.courseAnalytics': 'பாடநெறி பகுப்பாய்வு',
  'admin.reports.openReports': 'அறிக்கைகளைத் திற',
  'admin.reports.allCourseExports': 'அனைத்து பாடநெறி நிறுவனத் தரவு ஏற்றுமதிகள்',
  'admin.reports.allEnrollments': 'அனைத்து பதிவுகள் ({count})',
  'admin.reports.allSubmissions': 'அனைத்து சமர்ப்பிப்புகள் ({count})',
  'admin.reports.allExams': 'அனைத்து தேர்வுகள் ({count})',
  'admin.reports.allAttendance': 'அனைத்து வருகைப்பதிவு ({count})',
  'admin.reports.allCertificates': 'அனைத்து சான்றிதழ்கள் ({count})',
  'admin.reports.backToAll': 'அனைத்து பாடநெறிகளுக்குத் திரும்பு',
  'admin.reports.downloadCsv': 'அறிக்கை பதிவிறக்கு (CSV)',
  'admin.reports.instructorPrefix': 'பயிற்றுநர்: {name}',
  'admin.reports.verifiedApprovedCount': '{count} சரிபார்க்கப்பட்டு அங்கீகரிக்கப்பட்டது',
  'admin.reports.gradedByMentorsCount': '{count} வழிகாட்டிகளால் மதிப்பிடப்பட்டது',
  'admin.reports.examPassRate': 'தேர்வு தேர்ச்சி விகிதம்',
  'admin.reports.attemptsPassedCount': '{passed} / {total} முயற்சிகள் தேர்ச்சி',
  'admin.reports.officialCredentials': 'அதிகாரப்பூர்வ சான்றுகள் பதிவு செய்யப்பட்டன',
  'admin.reports.exportDatasetsTitle': 'தனிப்பட்ட பாடநெறித் தரவுகளை ஏற்றுமதி செய் (CSV)',
  'admin.reports.recordsCount': '{count} பதிவுகள்',
  'admin.reports.cardEnrollmentsTitle': 'பாடநெறி மாணவர் பதிவுகள்',
  'admin.reports.cardEnrollmentsDesc': 'மாணவர் பட்டியல், கல்லூரிப் பெயர், துறை, படிக்கும் ஆண்டு, தொலைபேசி மற்றும் ஒப்புதல் நிலைகள்.',
  'admin.reports.downloadEnrollmentsCsv': 'பதிவுகள் CSV பதிவிறக்கு',
  'admin.reports.cardSubmissionsTitle': 'பாடநெறி பயிற்சி சமர்ப்பிப்புகள்',
  'admin.reports.cardSubmissionsDesc': 'மாணவர் தீர்வுகள், குறியீடு இணைப்புகள், சமர்ப்பிப்பு நேரம், மதிப்பெண்கள் மற்றும் மதிப்பீட்டுக் குறிப்புகள்.',
  'admin.reports.downloadSubmissionsCsv': 'சமர்ப்பிப்புகள் CSV பதிவிறக்கு',
  'admin.reports.cardExamsTitle': 'பாடநெறித் தேர்வுச் செயல்திறன்',
  'admin.reports.cardExamsDesc': 'மாணவர் தேர்வு முயற்சிகள், மதிப்பெண்கள், சதவீதம், தேர்ச்சி நிலை மற்றும் நேரம்.',
  'admin.reports.downloadExamsCsv': 'தேர்வுகள் CSV பதிவிறக்கு',
  'admin.reports.cardCertsTitle': 'பாடநெறிச் சான்றிதழ் விநியோகம்',
  'admin.reports.cardCertsDesc': 'வழங்கப்பட்ட அதிகாரப்பூர்வ சான்றிதழ்கள், எண்கள், பெறுநர்கள், தேதிகள் மற்றும் சரிபார்ப்பு நிலை.',
  'admin.reports.downloadCertsCsv': 'சான்றிதழ்கள் CSV பதிவிறக்கு',

  'admin.courses.tabMain': 'முதன்மை பாடநெறி பிரிவு',
  'admin.courses.tabPublished': 'வெளியிடப்பட்ட பாடநெறிகள்',
  'admin.courses.noDraftTitle': 'முதன்மை பிரிவில் வரைவு பாடநெறிகள் இல்லை',
  'admin.courses.noDraftPublishedDesc': 'வெளியிடப்பட்ட பாடநெறிகள் பிரிவில் {count} பாடநெறி(கள்) உள்ளன. புதிய வரைவு பாடநெறியை உருவாக்க கீழே கிளிக் செய்யவும்.',
  'admin.courses.noDraftEmptyDesc': 'நீங்கள் இன்னும் எந்தப் பாடநெறியையும் உருவாக்கவில்லை. உங்கள் தனிப்பயன் பாடநெறியை உருவாக்க கீழே கிளிக் செய்யவும்.',
  'admin.courses.createNowBtn': 'இப்போது பாடநெறி உருவாக்கு',
  'admin.courses.viewPublishedBtn': 'வெளியிடப்பட்ட பாடநெறிகளைக் காண்க ({count})',
  'admin.courses.noPublishedTitle': 'இன்னும் வெளியிடப்பட்ட பாடநெறிகள் இல்லை',
  'admin.courses.noPublishedDesc': 'முதன்மை பிரிவில் இருந்து பாடநெறியை வெளியிட்டவுடன், அது தானாகவே இங்கு நகர்ந்து மாணவர்களுக்குத் தெரியும்.',
  'admin.courses.goToMainBtn': 'முதன்மை பாடநெறி பிரிவுக்குச் செல்',
  'admin.courses.paidBadge': 'கட்டணம் • ₹{price}',
  'admin.courses.freeBadge': 'இலவசம்',
  'admin.courses.curriculumLabel': 'பாடத்திட்டம்:',
  'admin.courses.modulesSessionsCount': '{modules} தொகுதிகள் • {sessions} அமர்வுகள்',
  'admin.courses.enrolledStudentsLabel': 'சேர்ந்த மாணவர்கள்:',
  'admin.courses.activeStudentsCount': '{count} செயல் மாணவர்கள்',
  'admin.courses.createdOnLabel': 'உருவாக்கிய தேதி:',
  'admin.courses.editCourseBtn': 'பாடநெறியைத் திருத்து',
  'admin.courses.gradesBtn': 'மதிப்பெண்கள்',
  'admin.courses.leaderboardBtn': 'தரவரிசைப் பலகை',
  'admin.courses.unpublishBtn': 'வெளியீட்டை நிறுத்து',
  'admin.courses.publishBtn': 'பாடநெறியை வெளியிடு',

  'admin.grades.backToCourses': 'பாடநெறிகளுக்குத் திரும்பு',
  'admin.grades.courseNotAssigned': 'பாடநெறி ஒதுக்கப்படவில்லை',
  'admin.grades.courseNotAssignedDesc': 'உங்களுக்கு ஒதுக்கப்பட்ட பாடநெறிகளுக்கான மதிப்பெண்களை மட்டுமே நீங்கள் பார்க்க முடியும்.',
  'admin.grades.returnMyCourses': 'எனது பாடநெறிகளுக்குத் திரும்பு',
  'admin.grades.loadingCourse': 'பாடநெறி ஏற்றப்படுகிறது...',
  'admin.grades.gradesTabSubtitle': 'மதிப்பெண்கள் தாவல் • மாணவர் செயல்திறன் & மதிப்பீட்டு அமைப்புகள்',
  'admin.grades.panelTitle': 'மாணவர் மதிப்பெண்கள் & எடையீடு',
  'admin.grades.panelSubtitle': 'விடுபட்ட கூறுகள் தானாகவே எடையை மறுபகிர்வு செய்யும். பாடநெறி முடியும் வரை முடிவுகள் தற்காலிகமானவை.',
  'admin.grades.gradingSettingsBtn': 'மதிப்பீட்டு அமைப்புகள்',
  'admin.grades.kpiEnrolledStudents': 'சேர்ந்த மாணவர்கள்',
  'admin.grades.finalizedCount': '{count} இறுதி செய்யப்பட்டது',
  'admin.grades.kpiAverageScore': 'சராசரி மதிப்பெண்',
  'admin.grades.weightedScore': 'எடையிடப்பட்ட மொத்த மதிப்பெண்',
  'admin.grades.kpiPassingRate': 'தேர்ச்சி விகிதம்',
  'admin.grades.meetingPassMark': '{passMark}% தேர்ச்சி மதிப்பெண்ணை {count} பேர் அடைந்தனர்',
  'admin.grades.kpiConfiguredWeights': 'அமைக்கப்பட்ட எடைகள்',
  'admin.grades.weightsSummary': 'தேர்வு {exams}% • பயிற்சி {assignments}% • வினாடி வினா {quizzes}% • வருகை {attendance}%',
  'admin.grades.passMarkLabel': 'தேர்ச்சி மதிப்பெண்: {passMark}%',
  'admin.grades.searchStudentPlaceholder': 'மாணவர் பெயர் அல்லது மின்னஞ்சல் மூலம் தேடு...',
  'admin.grades.allStatuses': 'அனைத்து நிலைகள்',
  'admin.grades.statusPassedOnly': 'தேர்ச்சி பெற்றவர்கள் மட்டும்',
  'admin.grades.statusFailedOnly': 'தேர்ச்சிக்குக் கீழ் / F',
  'admin.grades.statusProvisional': 'தற்காலிகம் (நடைபெறுகிறது)',
  'admin.grades.statusFinalized': 'இறுதியானது (பாடநெறி முடிந்தது)',
  'admin.grades.allGradeLetters': 'அனைத்து தர எழுத்துக்கள்',
  'admin.grades.gradeOption': 'தரம் {letter}',
  'admin.grades.calculating': 'மாணவர் மதிப்பெண்கள் கணக்கிடப்படுகின்றன...',
  'admin.grades.noMatchingTitle': 'பொருந்தும் மாணவர் மதிப்பெண் பதிவுகள் இல்லை',
  'admin.grades.noMatchingDesc': 'இந்தப் பாடநெறியில் மாணவர்கள் சேர்ந்தவுடன் தானாகவே இங்கு தோன்றுவார்கள்.',
  'admin.grades.colExam': 'தேர்வு',
  'admin.grades.colQuizzes': 'வினாடி வினா',
  'admin.grades.colAttendance': 'வருகை',
  'admin.grades.colFinalScore': 'இறுதி மதிப்பெண்',
  'admin.grades.colGrade': 'தரம்',
  'admin.grades.notAttempted': 'முயற்சிக்கவில்லை',
  'admin.grades.notCounted': 'கணக்கிடப்படவில்லை',
  'admin.grades.attendFinalExam': 'இறுதித் தேர்வை எழுதவும்',
  'admin.grades.finalExamPending': 'இறுதித் தேர்வு நிலுவையில்',
  'admin.grades.provisional': 'தற்காலிகம்',
  'admin.grades.modalTitle': 'மதிப்பீட்டு அமைப்புகள்',
  'admin.grades.modalDesc': 'கூறு எடைகள் (மொத்தம் 100% இருக்க வேண்டும்), தேர்ச்சி மதிப்பெண் மற்றும் தர வரம்புகளை உள்ளமைக்கவும்.',
  'admin.grades.componentWeightsTitle': 'கூறு எடைகள் (%)',
  'admin.grades.totalPercentLabel': 'மொத்தம்: {total}% / 100%',
  'admin.grades.examsPct': 'தேர்வுகள் (%)',
  'admin.grades.assignmentsPct': 'பயிற்சிகள் (%)',
  'admin.grades.quizzesPct': 'வினாடி வினா (%)',
  'admin.grades.attendancePct': 'வருகைப்பதிவு (%)',
  'admin.grades.gradeBandsTitle': 'தர வரம்புகள் (குறைந்தபட்ச மதிப்பெண் %)',
  'admin.grades.resetDefaultsBtn': 'இயல்புநிலைக்கு மீட்டமை',
  'admin.grades.saveSettingsBtn': 'அமைப்புகளைச் சேமி',

  'admin.assign.title': 'பங்கு & பாடநெறி ஒதுக்கீடு',
  'admin.assign.subtitle': 'உங்கள் அணுகல் படிநிலைக்கு ஏற்ப ஊழியர் பதவிகள் மற்றும் பாடநெறி அனுமதிகளை ஒதுக்கவும்.',
  'admin.assign.tabInstructors': 'பயிற்றுநர்கள்',
  'admin.assign.tabAdmins': 'நிர்வாகிகள்',
  'admin.assign.tabSuperAdmins': 'சூப்பர் நிர்வாகிகள்',
  'admin.assign.adminsNote': 'நிர்வாகிகள் தங்களுக்கு ஒதுக்கப்பட்ட பாடநெறிகளை மட்டுமே நிர்வகிக்கின்றனர்.',
  'admin.assign.assignNewAdminBtn': 'புதிய நிர்வாகியை நியமிக்கவும்',
  'admin.assign.activeAdmins': 'செயலில் உள்ள நிர்வாகிகள்',
  'admin.assign.courseScopedAdmins': 'பாடநெறி-வரையறுக்கப்பட்ட நிர்வாகிகள்',
  'admin.assign.courseAssignments': 'பாடநெறி ஒதுக்கீடுகள்',
  'admin.assign.activeCourseAdminLinks': 'செயலில் உள்ள பாடநெறி-நிர்வாகி இணைப்புகள்',
  'admin.assign.eligibleUsers': 'தகுதியான பயனர்கள்',
  'admin.assign.studentsInstructorsAvailable': 'மாணவர்கள் & பயிற்றுநர்கள் உள்ளனர்',
  'admin.assign.searchAdminsPlaceholder': 'பெயர், மின்னஞ்சல், துறை மூலம் தேடு...',
  'admin.assign.loadingAdmins': 'நிர்வாகி ஒதுக்கீடுகள் ஏற்றப்படுகின்றன...',
  'admin.assign.noAdminsTitle': 'நிர்வாகிகள் யாரும் இல்லை',
  'admin.assign.noAdminsDesc': 'ஒரு பயனரை உயர்த்தி பாடநெறிகளை ஒதுக்க "புதிய நிர்வாகியை நியமிக்கவும்" என்பதைப் பயன்படுத்தவும்.',
  'admin.assign.noCoursesAssignedYet': 'இன்னும் பாடநெறிகள் ஒதுக்கப்படவில்லை',
  'admin.assign.manageCoursesCount': 'பாடநெறிகளை நிர்வகி ({count})',
  'admin.assign.revokeRoleBtn': 'பதவியை ரத்து செய்',
  'admin.assign.masterOnlyTitle': 'முதன்மை நிர்வாகி கட்டுப்பாடுகள் மட்டும்',
  'admin.assign.masterOnlyDesc': 'சூப்பர் நிர்வாகிகளுக்கு அனைத்து பாடநெறிகளிலும் முழு அணுகல் உள்ளது. முதன்மை நிர்வாகி அணுகலை இங்கிருந்து மாற்ற முடியாது.',
  'admin.assign.assignSuperAdminBtn': 'சூப்பர் நிர்வாகியை நியமி',
  'admin.assign.activeSuperAdmins': 'செயலில் உள்ள சூப்பர் நிர்வாகிகள்',
  'admin.assign.fullAccessStaff': 'முழு அணுகல் ஊழியர்கள்',
  'admin.assign.eligibleSaDesc': 'நிர்வாகிகள், பயிற்றுநர்கள் & மாணவர்கள்',
  'admin.assign.searchSaPlaceholder': 'பெயர் அல்லது மின்னஞ்சல் மூலம் தேடு...',
  'admin.assign.loadingSa': 'சூப்பர் நிர்வாகிகள் ஏற்றப்படுகிறார்கள்...',
  'admin.assign.noSaTitle': 'சூப்பர் நிர்வாகிகள் நியமிக்கப்படவில்லை',
  'admin.assign.noSaDesc': 'ஒரு பயனரை உயர்த்த "சூப்பர் நிர்வாகியை நியமி" என்பதைப் பயன்படுத்தவும்.',
  'admin.assign.modalAssignAdminTitle': 'புதிய நிர்வாகி & பாடநெறிகளை நியமி',
  'admin.assign.step1SelectUser': '1. பயனரைத் தேர்ந்தெடு (மாணவர்கள் & பயிற்றுநர்கள்)',
  'admin.assign.searchNameEmailPlaceholder': 'பெயர் அல்லது மின்னஞ்சல் மூலம் தேடு...',
  'admin.assign.noEligibleUsers': 'தகுதியான பயனர்கள் இல்லை.',
  'admin.assign.step2AssignCourses': '2. பாடநெறிகளை ஒதுக்கு ({count} தேர்ந்தெடுக்கப்பட்டது)',
  'admin.assign.confirmAssignAdminBtn': 'நிர்வாகி நியமனத்தை உறுதிப்படுத்து',
  'admin.assign.assigning': 'நியமிக்கப்படுகிறது...',
  'admin.assign.modalManageAdminTitle': 'பாடநெறிகளை நிர்வகி — {name}',
  'admin.assign.modalManageAdminDesc': 'இந்த நிர்வாகி நிர்வகிக்க மற்றும் பார்க்க அனுமதிக்கப்பட்ட பாடநெறிகளைத் தேர்ந்தெடுக்கவும்.',
  'admin.assign.saveCourseAssignmentsBtn': 'பாடநெறி ஒதுக்கீடுகளைச் சேமி',
  'admin.assign.saving': 'சேமிக்கப்படுகிறது...',
  'admin.assign.modalAssignSaTitle': 'சூப்பர் நிர்வாகியை நியமி',
  'admin.assign.modalAssignSaDesc': 'அனைத்து பாடநெறிகளுக்கும் சூப்பர் நிர்வாகி சலுகைகளை வழங்க ஒரு பயனரைத் தேர்ந்தெடுக்கவும்.',
  'admin.assign.confirmSaBtn': 'சூப்பர் நிர்வாகியை உறுதிப்படுத்து',
  'admin.assign.modalRevokeTitle': '{role} சலுகைகளை ரத்து செய்',
  'admin.assign.confirmRevokeQ': '{role} அணுகலை நிச்சயமாக ரத்து செய்ய விரும்புகிறீர்களா?',
  'admin.assign.confirmRevokeDesc': '{name} மாணவர் பங்கிற்குத் திரும்புவார் மற்றும் ஒதுக்கப்பட்ட அனைத்து பாடநெறிகளும் நீக்கப்படும்.',
  'admin.assign.confirmRevokeBtn': 'பதவி ரத்தை உறுதிப்படுத்து',
  'admin.assign.revoking': 'ரத்து செய்யப்படுகிறது...',

  'admin.instructors.embeddedDesc': 'உங்களுக்கு ஒதுக்கப்பட்ட பாடநெறிகளுக்குப் பயிற்றுநர்களை நியமிக்கவும் அல்லது கோரிக்கைகளை மதிப்பாய்வு செய்யவும்.',
  'admin.instructors.restrictedDesc': 'உறுப்பினர்களைப் பயிற்றுநர்களாக உயர்த்தி பாடத்திட்ட ஒதுக்கீடுகளை அமைக்கவும்.',
  'admin.instructors.promoteBtn': 'பயனரைப் பயிற்றுநராக உயர்த்து',
  'admin.instructors.title': 'பயிற்றுநர் & ஆசிரியர் மேலாண்மை',
  'admin.instructors.subtitle': 'உறுப்பினர்களைப் பயிற்றுநர்களாக உயர்த்தி பாடநெறி ஒதுக்கீடுகள் மற்றும் அணுகலை நிர்வகிக்கவும்.',
  'admin.instructors.kpiActiveInstructors': 'செயலில் உள்ள பயிற்றுநர்கள்',
  'admin.instructors.kpiAuthorizedFaculty': 'அங்கீகரிக்கப்பட்ட ஆசிரியர்கள்',
  'admin.instructors.kpiAssignedCourses': 'ஒதுக்கப்பட்ட பாடநெறிகள்',
  'admin.instructors.kpiWithFaculty': 'பயிற்றுநர் ஒதுக்கப்பட்ட பாடத்திட்டங்கள்',
  'admin.instructors.kpiEligibleStudents': 'தகுதியான மாணவர்கள்',
  'admin.instructors.kpiAvailablePromote': 'பயிற்றுநராக உயர்த்தக் கிடைக்கும் நபர்கள்',
  'admin.instructors.tabActiveFaculty': 'செயல் ஆசிரியர்கள் ({count})',
  'admin.instructors.tabRequests': 'பாடநெறி ஒதுக்கீட்டு கோரிக்கைகள்',
  'admin.instructors.searchPlaceholder': 'பெயர், மின்னஞ்சல், துறை மூலம் தேடு...',
  'admin.instructors.emptySearch': 'உங்கள் தேடலுக்குப் பொருந்தும் பயிற்றுநர்கள் இல்லை.',
  'admin.instructors.emptyList': 'பயிற்றுநர்கள் யாரும் நியமிக்கப்படவில்லை.',
  'admin.instructors.emptyDesc': 'ஒரு மாணவரைப் பயிற்றுநராகத் தேர்ந்தெடுத்து பாடநெறிப் பொறுப்பை வழங்க மேலே கிளிக் செய்யவும்.',
  'admin.instructors.assignedCoursesCount': 'ஒதுக்கப்பட்ட பாடநெறிகள் ({count})',
  'admin.instructors.noCoursesYet': 'இன்னும் பாடநெறிகள் ஒதுக்கப்படவில்லை. அணுகல் வழங்க "பாடநெறிகளை ஒதுக்கு" என்பதைக் கிளிக் செய்யவும்.',
  'admin.instructors.assignCoursesBtn': 'பாடநெறிகளை ஒதுக்கு',
  'admin.instructors.requestsHeading': 'நிலுவையில் & கடந்த பாடநெறி ஒதுக்கீட்டு கோரிக்கைகள்',
  'admin.instructors.requestsDesc': 'பாடநெறிகளைக் கற்பிக்க ஒதுக்கீடு கோரும் பயிற்றுநர்கள்.',
  'admin.instructors.totalRequests': 'மொத்த கோரிக்கைகள்:',
  'admin.instructors.noRequestsTitle': 'இன்னும் பாடநெறி ஒதுக்கீட்டு கோரிக்கைகள் இல்லை.',
  'admin.instructors.noRequestsDesc': 'பயிற்றுநர்கள் தங்கள் டாஷ்போர்டிலிருந்து ஒதுக்கீடு கோரும்போது அவை இங்கு தோன்றும்.',
  'admin.instructors.courseRequested': 'கோரப்பட்ட பாடநெறி:',
  'admin.instructors.anyAvailableCourse': 'கிடைக்கக்கூடிய எந்தப் பாடநெறியும்',
  'admin.instructors.requestedOn': 'கோரிய தேதி {date}',
  'admin.instructors.reviewedOn': 'மதிப்பாய்வு செய்த தேதி {date}',
  'admin.instructors.approveBtn': 'அங்கீகரி',
  'admin.instructors.rejectBtn': 'நிராகரி',
  'admin.instructors.processing': 'செயலாக்கப்படுகிறது...',
  'admin.instructors.approvedAssigned': 'அங்கீகரிக்கப்பட்டு ஒதுக்கப்பட்டது',
  'admin.instructors.modalPromoteTitle': 'உறுப்பினரைப் பயிற்றுநராக உயர்த்தவும்',
  'admin.instructors.modalPromoteDesc': 'பயிற்றுநராக உயர்த்த பதிவு செய்த மாணவரைத் தேர்ந்தெடுக்கவும். நியமிக்கப்பட்டவுடன் அவர்கள் ஒதுக்கப்பட்ட பாடநெறிகளுக்கான பயிற்றுநர் போர்ட்டலைப் பெறுவார்கள்.',
  'admin.instructors.step1SelectStudent': '1. மாணவர் உறுப்பினரைத் தேர்ந்தெடு',
  'admin.instructors.searchStudentsPlaceholder': 'பெயர் அல்லது மின்னஞ்சல் மூலம் தேடு...',
  'admin.instructors.noEligibleStudents': 'தகுதியான மாணவர்கள் இல்லை.',
  'admin.instructors.step2AssignOptional': '2. பாடநெறிகளை ஒதுக்கு (விருப்பமானது)',
  'admin.instructors.noCoursesAvailable': 'பாடநெறிகள் எதுவும் இல்லை.',
  'admin.instructors.promoteConfirmBtn': 'பயிற்றுநராக உயர்த்து',
  'admin.instructors.promoting': 'உயர்த்தப்படுகிறது...',
  'admin.instructors.modalAssignTitle': 'பாடநெறிகளை ஒதுக்கு: {name}',
  'admin.instructors.modalAssignDesc': 'இந்தப் பயிற்றுநர் கற்பிக்க, பாடங்களைப் பதிவேற்ற மற்றும் மதிப்பீடு செய்ய அதிகாரம் உள்ள பாடநெறிகளைத் தேர்ந்தெடுக்கவும்.',
  'admin.instructors.noCoursesCreated': 'இன்னும் பாடநெறிகள் உருவாக்கப்படவில்லை.',
  'admin.instructors.saveAssignmentsBtn': 'ஒதுக்கீடுகளைச் சேமி',
  'admin.instructors.modalRevokeTitle': 'பயிற்றுநர் சலுகைகளை ரத்து செய்',
  'admin.instructors.modalRevokeQ': 'பயிற்றுநர் நிலையை நிச்சயமாக ரத்து செய்ய விரும்புகிறீர்களா?',
  'admin.instructors.modalRevokeDesc': '{name} மாணவர் பங்கிற்குத் திரும்புவார். அவர்களின் அனைத்து பாடநெறி ஒதுக்கீடுகளும் நீக்கப்படும்.',

  'staff.assignments.title': 'பயிற்சி மேலாளர்',
  'staff.assignments.subtitle': 'பாடநெறி வாரியாகப் பயிற்சிகளைப் பார்க்கவும், மதிப்பீட்டு விதிகளை அமைக்கவும் மற்றும் மாணவர் சமர்ப்பிப்புகளை மதிப்பாய்வு செய்யவும்.',
  'staff.assignments.reviewAllSubs': 'அனைத்து சமர்ப்பிப்புகளையும் மதிப்பாய்வு செய்',
  'staff.assignments.newAssignmentBtn': 'புதிய பயிற்சி',
  'staff.assignments.selectCourseCount': 'பாடநெறியைத் தேர்ந்தெடு ({count})',
  'staff.assignments.selectCourseHint': 'பயிற்சிகள் மற்றும் சமர்ப்பிப்புகளைக் காண பாடநெறி அட்டையைக் கிளிக் செய்யவும்',
  'staff.assignments.noCoursesEmpty': 'இன்னும் பாடநெறிகள் உருவாக்கப்படவில்லை.',
  'staff.assignments.assignmentsLabel': 'பயிற்சிகள்',
  'staff.assignments.pendingReviewCount': '● {count} மதிப்பாய்வு நிலுவையில்',
  'staff.assignments.allEvaluated': 'அனைத்தும் மதிப்பீடு செய்யப்பட்டது',
  'staff.assignments.viewAssignments': 'பயிற்சிகளைக் காண்க',
  'staff.assignments.backAllCourses': 'அனைத்து பாடநெறிகளுக்குத் திரும்பு',
  'staff.assignments.courseAuditBtn': 'பாடநெறி தணிக்கை & சான்றிதழ்',
  'staff.assignments.addToCourseBtn': 'பாடநெறியில் பயிற்சி சேர்',
  'staff.assignments.courseAssignmentsHeading': 'இந்தப் பாடநெறியின் பயிற்சிகள் ({count})',
  'staff.assignments.emptyCourseAssignments': 'இந்தப் பாடநெறிக்கு இன்னும் பயிற்சிகள் உருவாக்கப்படவில்லை.',
  'staff.assignments.maxMarksBadge': 'அதிகபட்ச மதிப்பெண்: {max} (தேர்ச்சி: {pass})',
  'staff.assignments.duePrefix': '• இறுதி தேதி: {date}',
  'staff.assignments.submissionsLogged': '• {count} சமர்ப்பிப்புகள்',
  'staff.assignments.subsUnderCourseHeading': 'இந்தப் பாடநெறியின் சமர்ப்பிப்புகள் ({count})',
  'staff.assignments.emptyCourseSubs': 'இந்தப் பாடநெறிக்கு இன்னும் மாணவர் சமர்ப்பிப்புகள் எதுவும் வரவில்லை.',
  'staff.assignments.colAssignment': 'பயிற்சி',
  'staff.assignments.colSolution': 'சமர்ப்பித்த தீர்வு',
  'staff.assignments.colStatusScore': 'நிலை & மதிப்பெண்',
  'staff.assignments.reEvaluate': 'மறு மதிப்பீடு செய்',
  'staff.assignments.gradeSubmission': 'மதிப்பிடு',
  'staff.assignments.gradeModalTitle': 'பயிற்சி சமர்ப்பிப்பை மதிப்பிடவும்',
  'staff.assignments.studentSubmissionLabel': 'மாணவர் சமர்ப்பிப்பு:',
  'staff.assignments.noContent': 'உள்ளடக்கம் இல்லை',
  'staff.assignments.marksLabel': 'பெற்ற மதிப்பெண்கள் (100க்கு) *',
  'staff.assignments.feedbackLabel': 'வழிகாட்டி கருத்து & மதிப்பாய்வு குறிப்புகள்',
  'staff.assignments.feedbackPlaceholder': 'மாணவருக்கு ஆக்கப்பூர்வமான மதிப்பீட்டுக் குறிப்புகளை எழுதுங்கள்...',
  'staff.assignments.savePostGradeBtn': 'சேமித்து மதிப்பெண்ணை வெளியிடு',
  'staff.assignments.createModalTitle': 'புதிய தொழில்நுட்பப் பயிற்சி உருவாக்கு',
  'staff.assignments.createModalDesc': 'வழிமுறைகள், காலக்கெடு மற்றும் மதிப்பெண் விதிகளை வெளியிடுங்கள்',
  'staff.assignments.associatedCourseLabel': 'தொடர்புடைய பாடநெறி *',
  'staff.assignments.titleLabel': 'பயிற்சி தலைப்பு *',
  'staff.assignments.titlePlaceholder': 'எ.கா. பதிலளிக்கக்கூடிய போர்ட்ஃபோலியோ பக்கம் உருவாக்குக',
  'staff.assignments.descLabel': 'விளக்கம் & நோக்கங்கள் *',
  'staff.assignments.maxMarksLabel': 'அதிகபட்ச மதிப்பெண் *',
  'staff.assignments.passingMarksLabel': 'தேர்ச்சி மதிப்பெண் *',
  'staff.assignments.dueDateLabel': 'இறுதி தேதி *',
  'staff.assignments.publishAssignmentBtn': 'பயிற்சியை வெளியிடு',

  'staff.exams.title': 'தேர்வு மேலாண்மை',
  'staff.exams.subtitle': 'பல-தேர்வுத் தேர்வுகளை உருவாக்கவும், மாணவர் முயற்சிகளை மதிப்பாய்வு செய்யவும் மற்றும் தேர்ச்சி விதிகளை நிர்வகிக்கவும்.',
  'staff.exams.createExamBtn': 'தேர்வு உருவாக்கு',
  'staff.exams.noCoursesEmpty': 'பாடநெறிகள் எதுவும் இல்லை. தேர்வுகளை அமைக்க முதலில் பாடநெறியை உருவாக்கவும்.',
  'staff.exams.categoryPrefix': 'வகை: {category}',
  'staff.exams.noPublishedExam': 'வெளியிடப்பட்ட தேர்வு இல்லை',
  'staff.exams.publishedActive': 'வெளியிடப்பட்ட தேர்வு செயலில்',
  'staff.exams.noExamsForCourse': '"{course}" க்கு இன்னும் தேர்வுகள் அமைக்கப்படவில்லை.',
  'staff.exams.createForCourseBtn': 'இந்தப் பாடநெறிக்குத் தேர்வு உருவாக்கு',
  'staff.exams.durationMins': '{mins} நிமிடங்கள்',
  'staff.exams.passRule': 'தேர்ச்சி: {pct}% ({pass} / {total} மதிப்பெண்)',
  'staff.exams.maxAttempts': 'அதிகபட்ச முயற்சிகள்: {max}',
  'staff.exams.windowLabel': 'காலம்:',
  'staff.exams.immediate': 'உடனடி',
  'staff.exams.noDeadline': 'காலக்கெடு இல்லை',
  'staff.exams.attemptsSummary': 'மொத்த முயற்சிகள்: {total} ({passed} தேர்ச்சி)',
  'staff.exams.manageQuestionsBtn': 'கேள்விகளை நிர்வகி',
  'staff.exams.resultsBtn': 'முடிவுகள் ({count})',
  'staff.exams.unpublishBtn': 'வெளியீட்டை நிறுத்து',
  'staff.exams.publishBtn': 'வெளியிடு',
  'staff.exams.editBtn': 'திருத்து',
  'staff.exams.addQuestionsFirst': 'முதலில் கேள்விகளைச் சேர்க்கவும்',

  'staff.live.title': 'நேரலை அமர்வு மேலாண்மை',
  'staff.live.subtitle': 'நேரலை வீடியோ வகுப்புகளைத் திட்டமிடுங்கள், மாணவர்களுக்கு அறிவிப்புகளை அனுப்புங்கள் மற்றும் வருகையைக் கண்காணியுங்கள்.',
  'staff.live.scheduleBtn': 'நேரலை அமர்வைத் திட்டமிடு',
  'staff.live.retryBtn': 'மீண்டும் முயற்சி',
  'staff.live.emptyTitle': 'இன்னும் நேரலை அமர்வுகள் எதுவும் திட்டமிடப்படவில்லை',
  'staff.live.emptyDesc': 'செயலில் உள்ள பாடநெறியைத் தேர்ந்தெடுத்து, சந்திப்பு இணைப்பை அமைத்து மாணவர்களுக்குத் தெரிவிக்க மேலே கிளிக் செய்யவும்.',
  'staff.live.testLinkBtn': 'இணைப்பைச் சோதி',
  'staff.live.fixLinkBtn': 'இணைப்பைச் சரிசெய்',
  'staff.live.endSessionBtn': 'அமர்வை முடி',
  'staff.live.attendanceBtn': 'வருகைப்பதிவு',
  'staff.live.modalCreateTitle': 'நேரலை அமர்வைத் திட்டமிடு',
  'staff.live.modalEditTitle': 'நேரலை அமர்வைத் திருத்து',
  'staff.live.modalDesc': 'பாடநெறி, தேதி, நேரம் மற்றும் வீடியோ சந்திப்பு இணைப்பை அமைக்கவும்',
  'staff.live.noCoursesWarning': 'பாடநெறிகள் எதுவும் இல்லை. முதலில் பாடநெறியை வெளியிடவும்.',
  'staff.live.publishedActiveTag': '(வெளியிடப்பட்டது & செயலில்)',
  'staff.live.notifyHint': 'இந்தப் பாடநெறியில் சேர்ந்த அனைத்து மாணவர்களும் உடனடியாக அறிவிப்பைப் பெறுவார்கள்.',
  'staff.live.sessionTitleLabel': 'அமர்வு தலைப்பு *',
  'staff.live.sessionTitlePlaceholder': 'எ.கா. நேரலை கேள்வி-பதில் & Full Stack பயிலரங்கு',
  'staff.live.agendaLabel': 'அமர்வு நிகழ்ச்சி நிரல் / விளக்கம்',
  'staff.live.agendaPlaceholder': 'விவாதிக்கப்படும் தலைப்புகள், முன்னதாகப் படிக்க வேண்டிய குறிப்புகள்...',
  'staff.live.scheduledDateLabel': 'திட்டமிடப்பட்ட தேதி *',
  'staff.live.platformLabel': 'சந்திப்பு தளம் *',
  'staff.live.startTimeLabel': 'தொடக்க நேரம் *',
  'staff.live.endTimeLabel': 'முடிவு நேரம் *',
  'staff.live.meetingLinkLabel': 'சந்திப்பு இணைப்பு URL ({platform}) *',
  'staff.live.scheduleMasterclassBtn': 'அமர்வைத் திட்டமிடு',

  'staff.attendance.title': 'நேரலை வருகைப் பட்டியல்',
  'staff.attendance.subtitle': 'பாடநெறி அல்லது அமர்வு மூலம் வருகையை வடிகட்டவும், CSV ஏற்றுமதி செய்யவும் மற்றும் மாணவர் வருகையைக் குறிக்கவும்.',
  'staff.attendance.downloadCsvBtn': 'வருகையைப் பதிவிறக்கு (CSV)',
  'staff.attendance.saveSheetBtn': 'வருகைப் பட்டியலைச் சேமி',
  'staff.attendance.savedMsg': 'வருகை மாற்றங்கள் தரவுத்தளத்தில் வெற்றிகரமாகப் பதிவு செய்யப்பட்டன!',
  'staff.attendance.filterCourse': 'பாடநெறி மூலம் வடிகட்டு',
  'staff.attendance.filterSession': 'நேரலை அமர்வு மூலம் வடிகட்டு',
  'staff.attendance.allSessionsInCourse': 'பாடநெறியின் அனைத்து அமர்வுகள்',
  'staff.attendance.activeRosterSession': 'செயலில் உள்ள அமர்வு',
  'staff.attendance.noneSelected': 'ஏதும் தேர்ந்தெடுக்கப்படவில்லை',
  'staff.attendance.presentOfTotal': '{present} / {total} வருகை',
  'staff.attendance.colName': 'மாணவர் பெயர்',
  'staff.attendance.colEmail': 'மின்னஞ்சல்',
  'staff.attendance.colCollege': 'கல்லூரி',
  'staff.attendance.colStatus': 'தற்போதைய வருகை நிலை',
  'staff.attendance.colQuickMark': 'விரைவு குறிப்பு',
  'staff.attendance.noStudents': 'பதிவு செய்யப்பட்ட மாணவர்கள் யாரும் இல்லை.',
  'staff.attendance.selectSessionPrompt': 'வருகையைக் குறிக்க மேலே ஒரு குறிப்பிட்ட நேரலை அமர்வைத் தேர்ந்தெடுக்கவும்.',

  'admin.certTemplates.title': 'சான்றிதழ் வார்ப்புருக்கள்',
  'admin.certTemplates.subtitle': 'வெற்று 3:2 PNG அல்லது JPG சான்றிதழ் வடிவமைப்புகளைப் பதிவேற்றவும். பாடநெறிகள் பதிவேற்றிய வார்ப்புருவைத் தேர்ந்தெடுக்கலாம் அல்லது இயல்புநிலை சான்றிதழை வைத்திருக்கலாம்.',
  'admin.certTemplates.uploadBtn': 'வார்ப்புரு பதிவேற்று',
  'admin.certTemplates.replaceBtn': 'கோப்பை மாற்று',
  'admin.certTemplates.formatRulePrefix': 'வார்ப்புரு வடிவ விதி:',
  'admin.certTemplates.formatRuleFormat': 'PNG அல்லது JPG மட்டும்',
  'admin.certTemplates.formatRuleRatio': '3:2 விகிதம்',
  'admin.certTemplates.formatRuleMid': '(பரிந்துரைக்கப்படுவது',
  'admin.certTemplates.formatRuleSize': '1536 × 1024 px',
  'admin.certTemplates.formatRuleSuffix': '±2% சகிப்புத்தன்மை), நிலையான உரை இடங்களுக்குப் பொருந்தும் வெற்று பின்னணி.',
  'admin.certTemplates.uploadedHeading': 'பதிவேற்றிய வார்ப்புருக்கள் ({count})',
  'admin.certTemplates.searchPlaceholder': 'பதிவேற்றிய வார்ப்புருக்களைத் தேடுங்கள்...',
  'admin.certTemplates.loading': 'வார்ப்புருக்கள் ஏற்றப்படுகின்றன...',
  'admin.certTemplates.empty': 'இதுவரை வார்ப்புருக்கள் எதுவும் பதிவேற்றப்படவில்லை. மேலே 1536×1024 PNG/JPG சான்றிதழைப் பதிவேற்றவும் அல்லது இயல்புநிலை சான்றிதழில் விடவும்.',
  'admin.certTemplates.noMatch': '"{query}" உடன் பொருந்தும் வார்ப்புருக்கள் இல்லை.',
  'admin.certTemplates.nameLabel': 'வார்ப்புரு பெயர் *',
  'admin.certTemplates.namePlaceholder': 'எ.கா. Cloud Bootcamp 2026 சான்றிதழ்',
  'admin.certTemplates.baseLayoutNote': 'நிலையான அமைப்பில் வெற்று 1536x1024 வார்ப்புருவைப் பதிவேற்றவும். பெயர், பாடநெறி, தேதி, தரம், இடம் மற்றும் சான்றிதழ் எண் தானாகச் சேர்க்கப்படும்.',
  'admin.certTemplates.saveNameBtn': 'பெயரைச் சேமி',
  'admin.certTemplates.samplePreviewTitle': 'மாதிரி சான்றிதழ் முன்னோட்டம்',
  'admin.certTemplates.pdfRenderBadge': 'PDF காட்சி',
  'admin.certTemplates.testLongSample': 'மிக நீண்ட பெயர் மற்றும் பாடநெறியைச் சோதி',
  'admin.certTemplates.renderingPreview': 'PDF மாதிரி முன்னோட்டம் தயாராகிறது...',
  'admin.certTemplates.previewReplaceTitle': 'சேமிப்பதற்கு முன் மாற்று வார்ப்புருவை முன்னோட்டமிடுங்கள்',
  'admin.certTemplates.previewUploadTitle': 'சேமிப்பதற்கு முன் பதிவேற்றிய வார்ப்புருவை முன்னோட்டமிடுங்கள்',
  'admin.certTemplates.previewModalDesc': '{width} × {height} px (3:2 விகிதம்) சரிபார்க்கப்பட்டது. சேமிக்கும் முன் மாதிரி இடத்தைச் சரிபார்க்கவும்.',
  'admin.certTemplates.confirmSaveBtn': 'உறுதிசெய்து வார்ப்புருவைச் சேமி',
  'admin.certTemplates.deleteModalTitle': 'சான்றிதழ் வார்ப்புருவை நீக்கு',
  'admin.certTemplates.deleteModalDesc': '"{name}" நீக்கத்தை உறுதிப்படுத்தவும்',
  'admin.certTemplates.deleteTemplateBtn': 'வார்ப்புருவை நீக்கு',
  'admin.certTemplates.checkingLinked': 'இணைக்கப்பட்ட பாடநெறிகள் சரிபார்க்கப்படுகின்றன...',
  'admin.certTemplates.deleteConfirmQ': '"{name}" ஐ நீக்க விரும்புகிறீர்களா?',
  'admin.certTemplates.linkedCoursesWarn': 'தற்போது {count} பாடநெறி(கள்) இந்த வார்ப்புருவைப் பயன்படுத்துகின்றன; நீக்கப்பட்டதும் அவை இயல்புநிலை வடிவமைப்பிற்கு மாறும்.',
  'admin.certTemplates.issuedCertsWarn': 'அந்தப் பாடநெறிகளுக்கு {count} வழங்கப்பட்ட சான்றிதழ்(கள்) உள்ளன.',

  'admin.certs.title': 'சான்றிதழ் வழங்குதல் மற்றும் விநியோகம்',
  'admin.certs.subtitle': 'மாணவர் நிறைவை மதிப்பாய்வு செய்து பாடநெறி சான்றிதழ்களை வழங்கவும் மற்றும் மின்னஞ்சல் அனுப்பவும்.',
  'admin.certs.filterAll': 'அனைத்து சான்றிதழ்களும்',
  'admin.certs.filterWorkshops': 'பட்டறை சான்றிதழ்கள்',
  'admin.certs.filterCourse': 'பாடநெறி: {title}',
  'admin.certs.issuedBadge': 'வழங்கப்பட்டது: {count}',
  'admin.certs.thresholdTitle': 'தேர்ந்தெடுக்கப்பட்ட பாடநெறிக்கான கட்டாய வெளியீட்டுத் தகுதி விதி',
  'admin.certs.thresholdDesc': '100% நிறைவு செய்யாத மாணவர்களுக்குக் கட்டாய சான்றிதழ் வழங்க குறைந்தபட்ச நிறைவு அல்லது தேர்ச்சி மதிப்பெண் % ஐ அமைக்கவும். (இயல்புநிலை: 50%)',
  'admin.certs.minPctLabel': 'குறைந்தபட்ச %:',
  'admin.certs.saveRuleBtn': 'விதியைச் சேமி',
  'admin.certs.savedLabel': 'சேமிக்கப்பட்டது',
  'admin.certs.bulkGenEmailTitle': 'மொத்த சான்றிதழ் உருவாக்கம் & மின்னஞ்சல் சுருக்கம்',
  'admin.certs.bulkEmailTitle': 'மொத்த சான்றிதழ் மின்னஞ்சல் சுருக்கம்',
  'admin.certs.bulkGenTitle': 'மொத்த சான்றிதழ் உருவாக்கச் சுருக்கம்',
  'admin.certs.succeededBadge': '{count} வெற்றி',
  'admin.certs.failedBadge': '{count} தோல்வி',
  'admin.certs.templateUsedBatch': 'தொகுப்பிற்குப் பயன்படுத்திய வார்ப்புரு:',
  'admin.certs.batchIdLabel': 'தொகுப்பு ஐடி:',
  'admin.certs.retryFailedBtn': 'தோல்வியுற்றவற்றை மட்டும் மீண்டும் முயற்சி ({count})',
  'admin.certs.noEmailTag': '(மின்னஞ்சல் இல்லை)',
  'admin.certs.certPrefix': 'சான்றிதழ்:',
  'admin.certs.emailPrefix': 'மின்னஞ்சல்:',
  'admin.certs.statusSuccess': 'வெற்றி',
  'admin.certs.statusFailed': 'தோல்வி',
  'admin.certs.activeIssuedHeading': 'செயலில் உள்ள வழங்கப்பட்ட சான்றிதழ்கள்',
  'admin.certs.bulkEmailSelectedBtn': 'தேர்ந்தெடுத்தவற்றுக்கு மின்னஞ்சல் அனுப்பு ({count})',
  'admin.certs.totalCount': 'மொத்தம்: {count}',
  'admin.certs.colCertId': 'சான்றிதழ் ஐடி',
  'admin.certs.colStudent': 'மாணவர்',
  'admin.certs.colProgram': 'நிகழ்ச்சி / பாடநெறி',
  'admin.certs.colScore': 'மொத்த மதிப்பெண்',
  'admin.certs.colIssueDate': 'வழங்கிய தேதி',
  'admin.certs.colStatusType': 'நிலை & வகை',
  'admin.certs.emptyIssued': 'இந்தத் தேர்விற்கு வழங்கப்பட்ட சான்றிதழ்கள் இல்லை.',
  'admin.certs.publicVerifyUrl': 'பொது சரிபார்ப்பு இணைப்பு',
  'admin.certs.courseTag': 'பாடநெறி',
  'admin.certs.workshopTag': 'பட்டறை',
  'admin.certs.activeIssuedBadge': 'செயலில் & வழங்கப்பட்டது',
  'admin.certs.revokedBadge': 'ரத்து செய்யப்பட்டது',
  'admin.certs.forceIssuedBadge': 'கட்டாயமாக வழங்கப்பட்டது',
  'admin.certs.downloadPdfBtn': 'PDF பதிவிறக்கு',
  'admin.certs.sendResendBtn': 'மின்னஞ்சல் அனுப்பு / மீண்டும் அனுப்பு',
  'admin.certs.revokeBtn': 'ரத்து செய்',
  'admin.certs.progressDispatchTitle': 'சேர்ந்த மாணவர்கள் பாடநெறி முன்னேற்றம் & மொத்த சான்றிதழ் அனுப்புதல்',
  'admin.certs.progressDispatchDesc': 'தகுதியான மாணவர்களைத் தேர்ந்தெடுத்து, ஒரு வார்ப்புருவைத் தேர்ந்து PDF சான்றிதழ்களை வழங்கவும் அல்லது மின்னஞ்சல் அனுப்பவும்.',
  'admin.certs.defaultTemplateOption': 'இயல்புநிலை அகாடமி வார்ப்புரு',
  'admin.certs.templateOption': 'வார்ப்புரு: {name} ({layout})',
  'admin.certs.clearSelectionBtn': 'தேர்வை அழி',
  'admin.certs.selectAllEligibleBtn': 'தகுதியான அனைவரையும் தேர்ந்தெடு ({count})',
  'admin.certs.generateOnlyBtn': 'உருவாக்க மட்டும் ({count})',
  'admin.certs.generateEmailBtn': 'உருவாக்கி மின்னஞ்சல் அனுப்பு ({count})',
  'admin.certs.batchTplNotice': 'ஒவ்வொரு மாணவரும் தங்கள் பாடநெறிக்கு ஒதுக்கப்பட்ட சான்றிதழ் வார்ப்புருவைப் பெறுவார்கள்; பாடநெறியில் இல்லாதபோது மட்டும் தேர்ந்தெடுத்த வார்ப்புரு பயன்படும்.',
  'admin.certs.simulateFailDev': 'மின்னஞ்சல் தோல்வியைச் சோதிக்கவும் (Dev மட்டும்)',
  'admin.certs.noEnrolled': 'தேர்ந்தெடுக்கப்பட்ட பாடநெறிகளில் மாணவர்கள் யாரும் சேரவில்லை.',
  'admin.certs.courseProgressLine': 'பாடநெறி: {title} • முன்னேற்றம்: {progress}% ({completed}/{total} அமர்வுகள்)',
  'admin.certs.examPassedBadge': 'இறுதித் தேர்வு: தேர்ச்சி {score}/{total} ({pct}%)',
  'admin.certs.examFailedBadge': 'இறுதித் தேர்வு: தோல்வி ({score}/{total} — {pct}%)',
  'admin.certs.examPendingBadge': 'இறுதித் தேர்வு: நிலுவையில் உள்ளது',
  'admin.certs.noExamTrackBadge': 'இறுதித் தேர்வு இல்லை (நிலையான பாடத்திட்டம்)',
  'admin.certs.reviewBtn': 'மதிப்பாய்வு',
  'admin.certs.certActiveBadge': 'சான்றிதழ் செயலில் உள்ளது',
  'admin.certs.approveIssueBtn': 'அனுமதித்து சான்றிதழ் வழங்கு',
  'admin.certs.forceIssueBtn': 'கட்டாய சான்றிதழ் வழங்கு',
  'admin.certs.needsMinPct': 'குறைந்தது {threshold}% தேவை (தற்போது {progress}%)',
  'admin.certs.reviewModalTitle': 'மாணவர் நிறைவு & சான்றிதழ் மதிப்பாய்வு',
  'admin.certs.reviewModalDesc': 'சான்றிதழ் வழங்கும் முன் பாடநெறி நிறைவு மற்றும் தேர்வு முடிவுகளை மதிப்பாய்வு செய்யுங்கள்',
  'admin.certs.curriculumHeading': 'பாடத்திட்ட தொகுதிகள் & அமர்வுகள்',
  'admin.certs.progressPct': '{progress}% முன்னேற்றம்',
  'admin.certs.completedSessionsLabel': 'முடித்த அமர்வுகள்',
  'admin.certs.curriculumStatusLabel': 'பாடத்திட்ட நிலை',
  'admin.certs.allSessionsCompleted': 'அனைத்து அமர்வுகளும் முடிந்தன',
  'admin.certs.inProgressStatus': 'நடைபெறுகிறது',
  'admin.certs.finalExamHeading': 'இறுதித் தேர்வு செயல்திறன்',
  'admin.certs.examPassed': 'தேர்வில் தேர்ச்சி',
  'admin.certs.examFailed': 'தேர்வில் தோல்வி',
  'admin.certs.notAttempted': 'முயற்சிக்கவில்லை',
  'admin.certs.noExamRequired': 'தேர்வு தேவையில்லை',
  'admin.certs.examTitleLabel': 'தேர்வு தலைப்பு',
  'admin.certs.passingBenchmarkLabel': 'தேர்ச்சி அளவுகோல்',
  'admin.certs.marksScoredLabel': 'பெற்ற மதிப்பெண்கள்',
  'admin.certs.studentScoreLabel': 'மாணவர் மதிப்பெண் %',
  'admin.certs.submittedOnLine': 'சமர்ப்பித்த தேதி: {date} • தாவல் மாற்றங்கள்: {switches}',
  'admin.certs.standardTrackDesc': 'இந்தப் பாடநெறி இறுதித் தேர்வு இல்லாத நிலையான பாடத்திட்டத்தில் இயங்குகிறது. அனைத்து பாடங்களும் 100% முடிந்ததும் சான்றிதழ் தகுதி உறுதிசெய்யப்படும்.',
  'admin.certs.readyToIssueSuffix': '— வழங்கத் தயார்',
  'admin.certs.eligibleSummaryDesc': 'மாணவர் தேவையான 100% தொகுதிகளையும் முடித்துள்ளார்{examNote}. சான்றிதழை அனுமதித்து வழங்கலாம்.',
  'admin.certs.requiresExamDesc': 'மாணவர் அனைத்துத் தொகுதிகளையும் முடித்து இறுதித் தேர்வில் தேர்ச்சி பெற வேண்டும்.',
  'admin.certs.requiresModulesDesc': 'தகுதி பெற மாணவர் தேவையான அனைத்துத் தொகுதிகளையும் முடிக்க வேண்டும்.',
  'admin.certs.forceModalTitle': 'சான்றிதழ் வழங்கு (நிர்வாக அனுமதி)',
  'admin.certs.forceModalDesc': 'இந்த மாணவருக்கு கைமுறையாக சான்றிதழ் வழங்கவும்',
  'admin.certs.manualNoticeTitle': 'கைமுறை வெளியீட்டு அறிவிப்பு',
  'admin.certs.manualNoticeIntro': '{courseTitle} பாடநெறிக்காக {studentName} க்கு கைமுறையாக சான்றிதழ் வழங்க உள்ளீர்கள்.',
  'admin.certs.forceBulletScore': 'பதிவு செய்யப்பட்ட நிறைவு மதிப்பெண்: {score}%',
  'admin.certs.forceBulletThreshold': 'குறைந்தபட்ச கொள்கை வரம்பு: {threshold}%',
  'admin.certs.forceBulletAudit': 'இந்தச் செயல் நிர்வாக தணிக்கைப் பதிவேட்டில் கைமுறை வெளியீடாகப் பதிவு செய்யப்படும்.',
  'admin.certs.forceBulletRevoke': 'தேவைப்பட்டால் வழங்கப்பட்ட சான்றிதழ்களைப் பின்னர் ரத்து செய்யலாம்.',
  'admin.certs.forceConfirmQ': 'உண்மையான மதிப்பெண் {score}% உடன் இந்தச் சான்றிதழை வழங்க உறுதிப்படுத்துகிறீர்களா?',
  'admin.certs.confirmForceIssueBtn': 'கட்டாய வெளியீட்டை உறுதிப்படுத்து',
  'admin.certs.emailAlertsTitle': 'சான்றிதழ் மின்னஞ்சல் விநியோக எச்சரிக்கைகள் (தோல்வி / செயல்பாட்டில் உள்ளவை)',
  'admin.certs.emailAlertsHint': 'பிழைகளைச் சரிபார்த்து மீண்டும் முயற்சி என்பதைக் கிளிக் செய்யவும்.',
  'admin.certs.deliveryPending': 'விநியோகம் நிலுவையில் உள்ளது / நிறைவடையவில்லை.',
  'admin.certs.retrySendBtn': 'மீண்டும் அனுப்பு',
  'admin.certs.serverSendTitle': 'சான்றிதழ் மின்னஞ்சல் அனுப்பு (Server PDF + Gmail)',
  'admin.certs.serverSendDesc': '{studentName} ({certNumber}) க்காக சர்வரில் PDF உருவாக்குகிறது',
  'admin.certs.recipientEmailLabel': 'பெறுநர் மின்னஞ்சல் முகவரி *',
  'admin.certs.serverSendHint': 'பாடநெறிக்கு ஒதுக்கப்பட்ட சான்றிதழ் வார்ப்புருவை Edge Function வழியாக நேரடியாகப் பயன்படுத்துகிறது.',
  'admin.certs.sendCertPdfBtn': 'சான்றிதழ் PDF அனுப்பு',
  'admin.certs.revokeModalTitle': 'சான்றிதழை ரத்து செய்',
  'admin.certs.revokeModalDesc': 'வழங்கப்பட்ட இந்தச் சான்றிதழின் பொதுச் செல்லுபடியை நிரந்தரமாக ரத்து செய்',
  'admin.certs.revokeConfirmQ': '{studentName} க்குரிய {certNumber} சான்றிதழை ரத்து செய்ய விரும்புகிறீர்களா?',
  'admin.certs.revocationReasonLabel': 'ரத்து செய்வதற்கான காரணம் *',
  'admin.certs.confirmRevokeBtn': 'ரத்து செய்வதை உறுதிப்படுத்து',
  'admin.certs.previewModalTitle': 'சான்றிதழ் முன்னோட்டம் — {studentName}',
  'admin.certs.previewLiveTab': 'நேரலை வடிவமைப்பு முன்னோட்டம்',
  'admin.certs.previewPdfTab': 'PDF வெளியீட்டு முன்னோட்டம்',
  'admin.certs.pdfOutputError': 'PDF வெளியீட்டுப் பிழை',
  'admin.certs.generatingPdf': 'PDF முன்னோட்டம் தயாராகிறது...',

  'admin.submissions.title': 'சமர்ப்பிப்புகள், செயல்பாடு & சான்றிதழ்',
  'admin.submissions.subtitle': '100% முடித்த மாணவர் செயல்பாடுகளைத் தணிக்கை செய்து, ஒப்படைப்புகள் & தேர்வு மதிப்பெண்களைச் சரிபார்த்து சான்றிதழ்களை வழங்கவும்.',
  'admin.submissions.tabAudit': '100% பாடநெறி நிறைவு தணிக்கைகள்',
  'admin.submissions.tabSubmissions': 'தனிப்பட்ட ஒப்படைப்புகள்',
  'admin.submissions.filterCourseCount': 'பாடநெறி வாரியாக சமர்ப்பிப்புகளை வடிகட்டு ({count})',
  'admin.submissions.resetAllCourses': 'அனைத்துப் பாடநெறிகளுக்கும் மீட்டமை',
  'admin.submissions.overviewTag': 'கண்ணோட்டம்',
  'admin.submissions.allCourses': 'அனைத்துப் பாடநெறிகள்',
  'admin.submissions.submissionsCount': '{count} சமர்ப்பிப்புகள்',
  'admin.submissions.asgnsSubsCount': '{asgns} ஒப்படைப்பு • {subs} சமர்ப்பிப்பு',
  'admin.submissions.searchPlaceholder': 'மாணவர், மின்னஞ்சல் அல்லது பாடநெறியைத் தேடுங்கள்...',
  'admin.submissions.only100Label': '100% முடித்தவர்களை மட்டும் காட்டு',
  'admin.submissions.colCandidate': 'மாணவர்',
  'admin.submissions.colCourseEnrolled': 'சேர்ந்த பாடநெறி',
  'admin.submissions.colDeliverables': 'ஒப்படைப்பு சமர்ப்பிப்புகள்',
  'admin.submissions.colAssessments': 'தேர்ச்சி பெற்ற தேர்வுகள்',
  'admin.submissions.colProgressStatus': 'முன்னேற்ற நிலை',
  'admin.submissions.colCertification': 'சான்றிதழ்',
  'admin.submissions.colCompletionReport': 'நிறைவு அறிக்கை',
  'admin.submissions.loadingAudits': 'மாணவர் நிறைவு தணிக்கைகள் ஏற்றப்படுகின்றன...',
  'admin.submissions.empty100Audits': '100% முடித்த பாடநெறி பதிவுகள் இல்லை. அனைவரையும் காண "100% முடித்தவர்களை மட்டும் காட்டு" என்பதைத் தேர்வுநீக்கவும்.',
  'admin.submissions.emptySearchAudits': 'தேடலுடன் பொருந்தும் மாணவர் பதிவுகள் இல்லை.',
  'admin.submissions.instructorPrefix': 'பயிற்றுநர்: {name}',
  'admin.submissions.noAssignment': 'ஒப்படைப்பு இல்லை',
  'admin.submissions.submissionsInline': '{count} சமர்ப்பிப்பு(கள்)',
  'admin.submissions.passedOfTotal': '{passed} / {total} தேர்ச்சி',
  'admin.submissions.noQuizzes': 'வினாடி வினாக்கள் இல்லை',
  'admin.submissions.avgPrefix': 'சராசரி:',
  'admin.submissions.pctCompleted': '{pct}% முடிந்தது',
  'admin.submissions.readyForApproval': 'அனுமதிக்குத் தயார்',
  'admin.submissions.reviewBtn': 'மதிப்பாய்வு',
  'admin.submissions.colAssignmentTitle': 'ஒப்படைப்பு தலைப்பு',
  'admin.submissions.colSubmittedSolution': 'சமர்ப்பிக்கப்பட்ட தீர்வு',
  'admin.submissions.colDate': 'தேதி',
  'admin.submissions.colStatusScore': 'நிலை & மதிப்பெண்',
  'admin.submissions.emptySubs': 'இதுவரை தனிப்பட்ட ஒப்படைப்பு சமர்ப்பிப்புகள் எதுவும் இல்லை.',
  'admin.submissions.attachmentProvided': 'இணைப்பு வழங்கப்பட்டது',
  'admin.submissions.reEvaluate': 'மறு மதிப்பீடு',
  'admin.submissions.gradeSubmission': 'மதிப்பெண் வழங்கு',
  'admin.submissions.auditModalTitle': 'மாணவர் செயல்பாடு & சான்றிதழ் மதிப்பாய்வு',
  'admin.submissions.auditModalDesc': 'பாடநெறி நிறைவு அறிக்கை, சமர்ப்பித்த ஒப்படைப்புகள் மற்றும் சான்றிதழ் அனுமதி',
  'admin.submissions.curriculum100Done': '100% பாடத்திட்டம் முடிந்தது',
  'admin.submissions.progressPct': '{pct}% முன்னேற்றம்',
  'admin.submissions.printReportBtn': 'அறிக்கையை அச்சிடு',
  'admin.submissions.downloadPdfBtn': 'PDF பதிவிறக்கு',
  'admin.submissions.dossierOrgTitle': 'TAMIL NADU VOLUNTEERS ACADEMY',
  'admin.submissions.dossierReportSubtitle': 'மாணவர் பாடநெறி நிறைவு & செயல்பாட்டு அறிக்கை',
  'admin.submissions.dossierSummaryTag': 'TNV Workshop நிறைவு சுருக்கம்',
  'admin.submissions.part1Heading': 'பகுதி 1: மாணவர் விவரங்கள் & சேர்ந்த பாடநெறி தகவல்',
  'admin.submissions.studentFullName': 'மாணவர் முழுப் பெயர்',
  'admin.submissions.emailAddress': 'மின்னஞ்சல் முகவரி',
  'admin.submissions.collegeInstitution': 'கல்லூரி / நிறுவனம்',
  'admin.submissions.deptYear': 'துறை & ஆண்டு',
  'admin.submissions.enrolledCourse': 'சேர்ந்த பாடநெறி',
  'admin.submissions.instructorLabel': 'பயிற்றுநர்',
  'admin.submissions.part2Heading': 'பகுதி 2: பாடநெறி முன்னேற்றச் சுருக்கம்',
  'admin.submissions.assignmentsCompleted': 'முடித்த ஒப்படைப்புகள்',
  'admin.submissions.doneCount': '{count} முடிந்தது',
  'admin.submissions.practicalSubmitted': '100% செய்முறை சமர்ப்பிக்கப்பட்டது',
  'admin.submissions.assessmentsCompleted': 'முடித்த மதிப்பீடுகள்',
  'admin.submissions.passedCount': '{passed} / {total} தேர்ச்சி',
  'admin.submissions.milestonesVerified': 'அனைத்து மைல்கல் தேர்வுகளும் சரிபார்க்கப்பட்டன',
  'admin.submissions.overallProgress': 'மொத்த முன்னேற்றம்',
  'admin.submissions.complete100': '100% நிறைவு',
  'admin.submissions.fullCurriculumMet': 'முழு பாடத்திட்டத் தேவைகளும் பூர்த்தி செய்யப்பட்டது',
  'admin.submissions.part3Heading': 'பகுதி 3: செய்முறை ஒப்படைப்புகள் & களஞ்சிய இணைப்புகள்',
  'admin.submissions.colModule': 'பாடத்திட்ட தொகுதி',
  'admin.submissions.colRepoLink': 'GitHub / தீர்வு இணைப்பு',
  'admin.submissions.noAssignmentsRecorded': 'இந்தப் பாடநெறிக்கு ஒப்படைப்புகள் எதுவும் பதிவு செய்யப்படவில்லை.',
  'admin.submissions.repoLinkRecorded': 'களஞ்சிய இணைப்பு பதிவு செய்யப்பட்டது',
  'admin.submissions.completedBadge': 'முடிந்தது',
  'admin.submissions.reviewedLabel': 'மதிப்பாய்வு செய்யப்பட்டது',
  'admin.submissions.part4Heading': 'பகுதி 4: தொகுதி மதிப்பீட்டு செயல்திறன் & சதவீதப் பதிவு',
  'admin.submissions.colAssessmentTitle': 'மதிப்பீட்டு தலைப்பு',
  'admin.submissions.colPassBenchmark': 'தேர்ச்சி அளவுகோல்',
  'admin.submissions.colPctObtained': 'பெற்ற சதவீதம்',
  'admin.submissions.colVerificationStatus': 'சரிபார்ப்பு நிலை',
  'admin.submissions.noQuizzesRecorded': 'இந்தப் பாடநெறிக்கு மதிப்பீட்டு வினாடி வினாக்கள் எதுவும் பதிவு செய்யப்படவில்லை.',
  'admin.submissions.minPassSuffix': '{pct}% குறைந்தபட்ச தேர்ச்சி',
  'admin.submissions.passedUpper': 'தேர்ச்சி',
  'admin.submissions.needsRetakeUpper': 'மீண்டும் எழுத வேண்டும்',
  'admin.submissions.part5Heading': 'பகுதி 5: சான்றிதழ் அனுமதி',
  'admin.submissions.part5Subheading': 'இறுதி மதிப்பாய்வு மற்றும் சான்றிதழ் வழங்குதல்',
  'admin.submissions.certifiedBadge': 'சான்றளிக்கப்பட்டது: {certNumber}',
  'admin.submissions.part5Body': 'மாணவரின் செய்முறை ஒப்படைப்புகள், சமர்ப்பித்த குறியீடுகள் மற்றும் தொகுதி மதிப்பீட்டு சதவீதங்களை ஆராய்ந்த பிறகு, அனைத்து கல்வி நிறைவு தரநிலைகளும் பூர்த்தி செய்யப்பட்டதாக நிர்வாகி உறுதிப்படுத்துகிறார்.',
  'admin.submissions.officialCertIssued': 'அதிகாரப்பூர்வ சான்றிதழ் வழங்கப்பட்டு சரிபார்க்கப்பட்டது',
  'admin.submissions.certNoLabel': 'சான்றிதழ் எண்:',
  'admin.submissions.issueDateLabel': 'வழங்கிய தேதி:',
  'admin.submissions.downloadPdfReportBtn': 'PDF அறிக்கையைப் பதிவிறக்கு',
  'admin.submissions.pendingFinalAuth': 'இறுதி அனுமதிக்காகச் சான்றிதழ் நிலுவையில் உள்ளது',
  'admin.submissions.pendingFinalAuthDesc': "மாணவர் 100% பாடநெறி நிறைவை அடைந்துள்ளார். அதிகாரப்பூர்வ சான்றிதழை வழங்க 'சான்றிதழ் வழங்கு' என்பதைக் கிளிக் செய்யவும்.",
  'admin.submissions.provideCertBtn': 'சான்றிதழ் வழங்கு',
  'admin.submissions.reviewedBy': 'மதிப்பாய்வு செய்தவர்',
  'admin.submissions.digitalSig': 'டிஜிட்டல் சரிபார்ப்பு கையொப்பம்: செல்லுபடியாகும்',
  'admin.submissions.authenticatedBy': 'நிலை: TNV Academy மூலம் அங்கீகரிக்கப்பட்டது',
  'admin.submissions.gradeModalTitle': 'ஒப்படைப்பு சமர்ப்பிப்பை மதிப்பிடு',
  'admin.submissions.gradeModalDesc': 'மாணவர் தீர்வை மதிப்பாய்வு செய்து மதிப்பெண் மற்றும் கருத்துகளை வழங்கவும்',
  'admin.submissions.studentLabel': 'மாணவர்:',
  'admin.submissions.assignmentLabel': 'ஒப்படைப்பு:',
  'admin.submissions.submittedContentLabel': 'சமர்ப்பித்த உள்ளடக்கம் / இணைப்பு:',
  'admin.submissions.marksMax100Label': 'பெற்ற மதிப்பெண்கள் (அதிகபட்சம்: 100) *',
  'admin.submissions.mentorFeedbackLabel': 'பயிற்றுநர் எழுத்து கருத்து *',
  'admin.submissions.mentorFeedbackPlaceholder': 'குறியீட்டு அமைப்பு, சோதனை மற்றும் வடிவமைப்பு குறித்த பயனுள்ள கருத்துகளை வழங்கவும்...',
  'admin.submissions.publishMarksBtn': 'மதிப்பெண் & கருத்தை வெளியிடு',
};

const te: AppTranslationDictionary = {
  'common.language': 'భాష',
  'common.selectLanguage': 'భాషను ఎంచుకోండి',
  'common.contentLanguage': 'విషయ భాష',
  'common.back': 'వెనుకకు',
  'common.next': 'తరువాత',
  'common.save': 'సేవ్ చేయండి',
  'common.saveDraft': 'డ్రాఫ్ట్‌గా సేవ్ చేయండి',
  'common.saveAndPublish': 'సేవ్ చేసి ప్రచురించండి',
  'common.cancel': 'రద్దు చేయండి',
  'common.close': 'మూసివేయండి',
  'common.delete': 'తొలగించండి',
  'common.edit': 'సవరించండి',
  'common.preview': 'ప్రివ్యూ',
  'common.submit': 'సమర్పించండి',
  'common.loading': 'లోడ్ అవుతోంది...',
  'common.search': 'వెతకండి',
  'common.all': 'అన్నీ',
  'common.free': 'ఉచితం',
  'common.paid': 'చెల్లింపు కోర్సు',
  'common.viewAll': 'అన్నీ చూడండి',
  'common.continue': 'కొనసాగించండి',
  'common.switchToLight': 'లైట్ మోడ్‌కి మారండి',
  'common.switchToDark': 'డార్క్ మోడ్‌కి మారండి',
  'common.signOut': 'సైన్ అవుట్',
  'common.openMenu': 'మెనూ తెరవండి',
  'common.closeMenu': 'మెనూ మూసివేయండి',
  'common.goToPortal': 'పోర్టల్‌కు వెళ్ళండి',
  'common.mainNavigation': 'ప్రధాన నావిగేషన్',
  'common.openPortal': 'పోర్టల్ తెరవండి',

  'nav.brandName': 'తమిళనాడు వాలంటీర్స్',
  'nav.brandSub': 'Tamil Nadu Volunteers',
  'nav.about': 'గురించి',
  'nav.courses': 'కోర్సులు',
  'nav.howItWorks': 'ఎలా పనిచేస్తుంది',
  'nav.verifyCertificate': 'సర్టిఫికేట్ తనిఖీ',
  'nav.faq': 'ప్రశ్నలు',
  'nav.login': 'లాగిన్',
  'nav.register': 'నమోదు చేసుకోండి',

  'landing.heroSub': 'కలిసి నేర్చుకుందాం, కలిసి సేవ చేద్దాం',
  'landing.heroTitle': 'లక్ష్యంతో నేర్చుకోండి. గర్వంతో సేవ చేయండి.',
  'landing.heroDesc':
    'నిపుణులైన బోధకుల వద్ద ప్రాక్టికల్ నైపుణ్యాలను నేర్చుకోండి, ధృవీకరించబడిన సర్టిఫికేట్లు పొందండి మరియు సమాజానికి నాయకుడిగా ఎదగండి.',
  'landing.startLearning': 'నేర్చుకోవడం ప్రారంభించండి',
  'landing.exploreCourses': 'కోర్సులను చూడండి',
  'landing.statVolunteers': 'వాలంటీర్లు & NGO నెట్‌వర్క్',
  'landing.statYouth': 'నాయకత్వ వర్క్‌షాప్‌లలో యువత',
  'landing.statTuition': 'ఉచిత ట్యూషన్ కేంద్రాలు',
  'landing.statTrained': '38 జిల్లాలలో శిక్షణ పొందిన విద్యార్థులు',
  'landing.statSource': 'వివరాలు tamilnaduvolunteers.org నుండి సేకరించబడ్డాయి.',

  'landing.catalogBadge': 'కోర్సుల జాబితా',
  'landing.availableCourses': 'అందుబాటులో ఉన్న కోర్సులు',
  'landing.catalogSubtitle': 'క్రమబద్ధమైన మాడ్యూల్స్, రికార్డ్ చేసిన పాఠాలు మరియు ప్రాక్టికల్ పరీక్షలు.',
  'landing.viewAllCourses': 'అన్ని కోర్సులను చూడండి',
  'book.exploreCourses': 'కోర్సులను చూడండి',
  'book.tagline': 'నేర్చుకోండి. సేవ చేయండి. నాయకత్వం వహించండి.',
  'book.intro': 'పాఠ్యాంశాలు మరియు మాడ్యూల్స్ చూడటానికి జాబితా నుండి ఒక కోర్సును ఎంచుకోండి.',
  'book.contents': 'విషయ సూచిక',
  'book.contentsContinued': 'విషయ సూచిక (కొనసాగింపు)',
  'book.contentsHelp': 'వివరాలు చూడటానికి ఏదైనా కోర్సు శీర్షికపై క్లిక్ చేయండి.',
  'book.courseTag': 'కోర్సు',
  'book.insideTag': 'లోపల ఏముంది',
  'book.whatYouGain': 'మీరు పొందే నైపుణ్యాలు',
  'book.whatsInside': 'కోర్సు వివరాలు',
  'book.instructor': 'బోధకుడు',
  'book.studentsEnrolled': 'మంది విద్యార్థులు చేరారు',
  'book.sessions': 'సెషన్లు',
  'book.session': 'సెషన్',
  'book.certificateOnCompletion': 'పూర్తి చేసిన తర్వాత సర్టిఫికేట్',
  'book.enroll': 'చేరండి',
  'book.openDashboard': 'డ్యాష్‌బోర్డ్ తెరవండి',
  'book.comingSoon': 'కోర్సులు త్వరలో రానున్నాయి',
  'book.moreCourses': 'మరిన్ని కోర్సులు',
  'book.moreCoursesDesc': 'పూర్తి కోర్సుల జాబితాను పోర్టల్‌లో చూసి నేరుగా చేరండి.',
  'book.viewAllLink': 'అన్ని కోర్సులను చూడండి',
  'book.prevPage': 'మునుపటి పేజీ',
  'book.nextPage': 'తరువాతి పేజీ',
  'book.whoIsFor': 'ఎవరి కోసం: ఈ రంగంలో ప్రాక్టికల్ శిక్షణ కోరుకునే విద్యార్థుల కోసం.',

  'about.kicker': 'TNV వర్క్‌షాప్ గురించి',
  'about.translation': 'నేర్చుకోదగిన వాటిని స్పష్టంగా నేర్చుకుని, దానికి అనుగుణంగా జీవించండి.',
  'about.kuralCitation': 'తిరుక్కురల్ 391',
  'about.bodyPrefix': 'TNV వర్క్‌షాప్‌ను ',
  'about.trustName': 'తమిళనాడు వాలంటీర్స్ ట్రస్ట్',
  'about.bodySuffix':
    ' నిర్వహిస్తోంది. కళాశాల విద్యార్థులు చిన్న మాడ్యూల్స్, అసైన్‌మెంట్లు మరియు లైవ్ సెషన్ల ద్వారా నేర్చుకుని ఆన్‌లైన్‌లో తనిఖీ చేయగల సర్టిఫికేట్ పొందుతారు.',
  'about.pillar1Title': 'ప్రాక్టికల్ ప్రాజెక్టులు',
  'about.pillar1Desc': 'కేవలం స్లైడ్‌లు మాత్రమే కాకుండా, దశలవారీగా పనిచేసే సాఫ్ట్‌వేర్ ప్రాజెక్టులను రూపొందించండి.',
  'about.pillar2Title': 'ధృవీకరించబడిన సర్టిఫికేట్లు',
  'about.pillar2Desc': 'అన్ని మాడ్యూల్స్ పూర్తి చేసి పరీక్షలో ఉత్తీర్ణత సాధించిన తర్వాత ఇవ్వబడుతుంది.',
  'about.pillar3Title': 'లైవ్ సెషన్లు',
  'about.pillar3Desc': 'బోధకుడిని మీ సందేహాలు అడిగి ఇతర కళాశాలల విద్యార్థులతో కలిసి నేర్చుకోండి.',

  'how.kicker': 'ఎలా పనిచేస్తుంది',
  'how.title': 'నమోదు నుండి సర్టిఫికేట్ వరకు',
  'how.subtitle': 'నాలుగు సులభమైన దశలు. మీ వేగంతో ఏ క్రమంలోనైనా నేర్చుకోండి.',
  'how.step1Title': 'నమోదు చేసుకుని చేరండి',
  'how.step1Desc': 'మీ కళాశాల వివరాలతో సైన్ అప్ చేసి ఒక కోర్సును ఎంచుకోండి.',
  'how.step2Title': 'మీ వేగంతో నేర్చుకోండి',
  'how.step2Desc': 'రికార్డ్ చేసిన పాఠాలు, నోట్స్ మరియు బోధకుడితో లైవ్ సెషన్లు.',
  'how.step3Title': 'ప్రాక్టీస్ & సమీక్ష',
  'how.step3Desc': 'అసైన్‌మెంట్లు సమర్పించండి. పరీక్ష ఉంటే రాయండి.',
  'how.step4Title': 'సర్టిఫికేట్ పొందండి',
  'how.step4Desc': 'అన్ని మాడ్యూల్స్ పూర్తి చేసి ఆన్‌లైన్ ధృవీకరణ సర్టిఫికేట్ పొందండి.',
  'how.sampleBadge': 'నమూనా',
  'how.sampleTitle': 'పూర్తి చేసిన సర్టిఫికేట్',
  'how.sampleSubtitle': 'TNV వర్క్‌షాప్ అకాడమీ',
  'how.sampleStudent': 'విద్యార్థి పేరు',
  'how.sampleCourse': 'కోర్సు పేరు',
  'how.verifyBoxTitle': 'సర్టిఫికేట్ తనిఖీ చేయండి',
  'how.verifyPlaceholder': 'సర్టిఫికేట్ ID నమోదు చేయండి (ఉదా: TNV-2026-C123456)',
  'how.verifyButton': 'తనిఖీ చేయి',
  'faq.kicker': 'సాధారణ ప్రశ్నలు',
  'faq.title': 'తరచుగా అడిగే ప్రశ్నలు',
  'faq.q1': 'చెల్లింపు ధృవీకరణ ఎలా జరుగుతుంది?',
  'faq.a1':
    'చెల్లింపు కోర్సును ఎంచుకున్న తర్వాత UPI ద్వారా చెల్లించి రసీదు సమర్పించండి. మా బృందం తనిఖీ చేసి కోర్సును అన్‌లాక్ చేస్తుంది.',
  'faq.q2': 'వీడియో పాఠాలు రికార్డ్ చేసినవా లేదా లైవ్‌లో ఉంటాయా?',
  'faq.a2':
    'రెండు విధాలుగా ఉంటాయి. ప్రధాన పాఠాలు ఎప్పుడైనా చూసేలా రికార్డ్ చేయబడి ఉంటాయి, సందేహాల కోసం లైవ్ సెషన్లు ఉంటాయి.',
  'faq.q3': 'సర్టిఫికేట్ పొందడానికి నియమాలు ఏమిటి?',
  'faq.a3': 'అన్ని మాడ్యూల్స్ (100%) పూర్తి చేసి, కోర్సులో పరీక్ష ఉంటే దానిలో ఉత్తీర్ణత సాధించాలి.',
  'faq.q4': 'కోర్సు పూర్తయిన తర్వాత మెటీరియల్స్ చూడవచ్చా?',
  'faq.a4': 'అవును, చేరిన విద్యార్థులు తమ పోర్టల్‌లో నోట్స్ మరియు ఫైళ్లను ఎప్పుడైనా చూడవచ్చు.',
  'closing.title': 'ప్రారంభించడానికి సిద్ధమా?',
  'closing.subtitle': 'నమోదు చేసుకోండి, కోర్సును ఎంచుకుని ఏ మాడ్యూల్ నుండైనా ప్రారంభించండి.',
  'closing.helpPrefix': 'సహాయం కావాలా? కాల్ చేయండి',
  'closing.helpOr': 'లేదా ఇమెయిల్ చేయండి',

  'footer.academy': 'వర్క్‌షాప్ అకాడమీ',
  'footer.tagline':
    'తమిళనాడు వాలంటీర్స్ ట్రస్ట్ విద్యా కార్యక్రమం — విద్యార్థులకు ప్రాక్టికల్ టెక్నికల్ కోర్సులు మరియు సర్టిఫికేట్లు అందిస్తుంది.',
  'footer.programsHeading': 'విద్యా కార్యక్రమాలు',
  'footer.catalogLink': 'టెక్నికల్ కోర్సుల జాబితా',
  'footer.howItWorksLink': 'ఎలా పనిచేస్తుంది',
  'footer.enrollmentLink': 'విద్యార్థుల నమోదు',
  'footer.partnershipsLink': 'కళాశాల భాగస్వామ్యాలు',
  'footer.verificationHeading': 'సర్టిఫికేట్లు & తనిఖీ',
  'footer.verifyLink': 'పబ్లిక్ సర్టిఫికేట్ తనిఖీ',
  'footer.studentPortalLink': 'విద్యార్థి పోర్టల్',
  'footer.adminPortalLink': 'అడ్మిన్ కన్సోల్',
  'footer.hubPortalLink': 'TNV వాలంటీర్ హబ్',
  'footer.contactHeading': 'ట్రస్ట్ & సంప్రదింపు',
  'footer.rightsReserved': 'సర్వ హక్కులు ప్రత్యేకించబడినవి.',

  'auth.welcomeBack': 'తిరిగి స్వాగతం!',
  'auth.signInSubtitle': 'మీ కోర్సులు, అసైన్‌మెంట్లు మరియు సర్టిఫికేట్ల కోసం సైన్ ఇన్ చేయండి.',
  'auth.joinTitle': 'TNV వర్క్‌షాప్‌లో చేరండి!',
  'auth.joinSubtitle': 'కోర్సులు మరియు సర్టిఫికేట్ల కోసం మీ Google ఖాతాతో సైన్ అప్ చేయండి.',
  'auth.alreadySignedIn': 'మీరు ఇప్పటికే సైన్ ఇన్ చేసి ఉన్నారు',
  'auth.signInHeading': 'TNV వర్క్‌షాప్‌లో సైన్ ఇన్ చేయండి',
  'auth.emailLabel': 'ఇమెయిల్ చిరునామా',
  'auth.passwordLabel': 'పాస్‌వర్డ్',
  'auth.signInButton': 'పోర్టల్‌లోకి లాగిన్ అవ్వండి',
  'auth.continueWithGoogle': 'Google తో కొనసాగండి',
  'auth.connectingGoogle': 'Google తో కనెక్ట్ అవుతోంది...',
  'auth.switchAccount': 'ఖాతా మార్చండి',
  'auth.newToPortal': 'కొత్త విద్యార్థియా?',
  'auth.createStudentAccount': 'విద్యార్థి ఖాతా సృష్టించండి',
  'auth.studentRegistration': 'విద్యార్థి నమోదు',
  'auth.alreadyRegistered': 'ఇప్పటికే నమోదు చేసుకున్నారా?',
  'auth.verifiedGoogleRequired': 'ధృవీకరించబడిన Google సైన్-ఇన్ అవసరం',
  'auth.verifiedGoogleDesc':
    'మాడ్యూల్స్, అసైన్‌మెంట్లు మరియు సర్టిఫికేట్లను వెంటనే పొందడానికి మీ Google ఖాతాతో సైన్ ఇన్ చేయండి.',

  'portal.adminConsole': 'అడ్మిన్ కన్సోల్',
  'portal.studentPortal': 'విద్యార్థి పోర్టల్',
  'portal.instructorConsole': 'బోధకుని కన్సోల్',
  'portal.switchToStudent': 'విద్యార్థి వీక్షణకు మారండి',
  'portal.switchToInstructor': 'బోధకుని వీక్షణకు మారండి',
  'portal.openAdminConsole': 'అడ్మిన్ కన్సోల్ తెరవండి',
  'portal.studentView': 'విద్యార్థి వీక్షణ',
  'portal.instructorView': 'బోధకుని వీక్షణ',
  'portal.admin': 'అడ్మిన్',
  'header.searchAdmin': 'విద్యార్థులు, కోర్సులు, సమర్పణలను వెతకండి...',
  'header.searchInstructor': 'కోర్సులు, మెటీరియల్స్, విద్యార్థులను వెతకండి...',
  'header.searchStudent': 'నా మాడ్యూల్స్, సెషన్లు, నోట్స్ వెతకండి...',
  'header.notifications': 'నోటిఫికేషన్లు',
  'header.noNotifications': 'ప్రస్తుతం నోటిఫికేషన్లు లేవు',
  'header.markAllRead': 'అన్నీ చదివినట్లు గుర్తించు',
  'header.viewAllNotifications': 'అన్ని నోటిఫికేషన్లు చూడండి',
  'header.myProfile': 'నా ప్రొఫైల్',

  'sidebar.admin.dashboard': 'డ్యాష్‌బోర్డ్ & విశ్లేషణ',
  'sidebar.admin.courses': 'కోర్సులు',
  'sidebar.admin.assign': 'కేటాయింపు',
  'sidebar.admin.students': 'విద్యార్థుల నిర్వహణ',
  'sidebar.admin.paidEnrollments': 'చెల్లింపు నమోదులు',
  'sidebar.admin.assignments': 'అసైన్‌మెంట్ మేనేజర్',
  'sidebar.admin.submissions': 'సమర్పణలు & గ్రేడింగ్',
  'sidebar.admin.examinations': 'పరీక్షల కేంద్రం',
  'sidebar.admin.liveSessions': 'లైవ్ సెషన్లు',
  'sidebar.admin.attendance': 'హాజరు రికార్డులు',
  'sidebar.admin.certificates': 'సర్టిఫికేట్ల కేంద్రం',
  'sidebar.admin.certificateTemplates': 'సర్టిఫికేట్ టెంప్లేట్లు',
  'sidebar.admin.feedback': 'విద్యార్థుల అభిప్రాయం',
  'sidebar.admin.notifications': 'నోటిఫికేషన్లు',
  'sidebar.admin.reports': 'నివేదికలు & ఎగుమతి',
  'sidebar.admin.settings': 'ప్లాట్‌ఫారమ్ సెట్టింగులు',

  'sidebar.student.dashboard': 'డ్యాష్‌బోర్డ్',
  'sidebar.student.availableCourses': 'అందుబాటులో ఉన్న కోర్సులు',
  'sidebar.student.myCourses': 'నా కోర్సులు',
  'sidebar.student.assignments': 'అసైన్‌మెంట్లు',
  'sidebar.student.examinations': 'పరీక్షలు',
  'sidebar.student.liveSessions': 'లైవ్ సెషన్లు',
  'sidebar.student.certificates': 'సర్టిఫికేట్లు',
  'sidebar.student.doubts': 'సందేహాలు & కమ్యూనిటీ',
  'sidebar.student.feedback': 'అభిప్రాయం & సమస్యలు',
  'sidebar.student.profile': 'నా ప్రొఫైల్',
  'sidebar.student.notifications': 'నోటిఫికేషన్లు',

  'sidebar.instructor.dashboard': 'డ్యాష్‌బోర్డ్ & అవలోకనం',
  'sidebar.instructor.courses': 'కేటాయించిన కోర్సులు',
  'sidebar.instructor.students': 'విద్యార్థుల నిర్వహణ',
  'sidebar.instructor.paidEnrollments': 'చెల్లింపు నమోదులు',
  'sidebar.instructor.assignments': 'అసైన్‌మెంట్ మేనేజర్',
  'sidebar.instructor.submissions': 'సమర్పణలు & గ్రేడింగ్',
  'sidebar.instructor.examinations': 'పరీక్షల కేంద్రం',
  'sidebar.instructor.liveSessions': 'లైవ్ సెషన్లు',
  'sidebar.instructor.attendance': 'హాజరు రికార్డులు',
  'sidebar.instructor.materials': 'లెర్నింగ్ మెటీరియల్స్',
  'sidebar.instructor.notifications': 'నోటిఫికేషన్లు',

  'student.dashboard.title': 'విద్యార్థి డ్యాష్‌బోర్డ్',
  'student.dashboard.enrolledCourses': 'చేరిన కోర్సులు',
  'student.dashboard.completedCourses': 'పూర్తయిన కోర్సులు',
  'student.dashboard.certificatesEarned': 'పొందిన సర్టిఫికేట్లు',
  'student.dashboard.exploreCatalog': 'కోర్సులను చూడండి',
  'student.courses.availableTitle': 'అందుబాటులో ఉన్న కోర్సుల జాబితా',
  'student.courses.availableSubtitle':
    'ప్రచురించబడిన కోర్సులను చూసి సిలబస్ పరిశీలించి నమోదు చేసుకోండి.',
  'student.courses.myTitle': 'నా కోర్సులు',
  'student.courses.mySubtitle': 'మీరు చేరిన ప్రతి కోర్సు పురోగతిని విడివిడిగా చూడండి.',
  'student.courses.noCourses': 'ఇంకా ఏ కోర్సులోనూ చేరలేదు',
  'student.courses.browseCourses': 'కోర్సులను చూడండి',
  'student.courses.enrollNow': 'ఇప్పుడే చేరండి',
  'student.courses.continueLearning': 'నేర్చుకోవడం కొనసాగించండి',
  'student.courses.verificationPending': 'తనిఖీ పెండింగ్‌లో ఉంది',
  'student.courses.viewSyllabus': 'సిలబస్ చూడండి',
  'student.courses.modules': 'మాడ్యూల్స్',
  'student.courses.lessons': 'పాఠాలు',
  'student.courseView.lectures': 'లెక్చర్లు',
  'student.courseView.aboutCourse': 'కోర్సు గురించి',
  'student.courseView.myGrade': 'నా గ్రేడ్',
  'student.courseView.announcements': 'ప్రకటనలు',
  'student.courseView.bookmarks': 'బుక్‌మార్క్‌లు',
  'student.courseView.qa': 'ప్రశ్నలు & జవాబులు',
  'student.courseView.backToCourses': 'నా కోర్సులకు తిరిగి వెళ్ళు',
  'student.courseView.markComplete': 'పూర్తయినట్లు గుర్తించు',
  'student.courseView.completed': 'పూర్తయింది',
  'student.courseView.submitQuiz': 'క్విజ్ సమర్పించండి',
  'student.courseView.finalExam': 'తుది పరీక్ష',
  'student.exams.title': 'పరీక్షలు & మదింపులు',
  'student.exams.subtitle': 'మీరు సిద్ధమైనప్పుడు తుది పరీక్ష రాయండి.',
  'student.exams.startExam': 'పరీక్ష ప్రారంభించండి',
  'student.exams.resumeExam': 'పరీక్ష కొనసాగించండి',
  'student.exams.submitExam': 'పరీక్ష సమర్పించండి',
  'student.exams.previous': 'మునుపటి',
  'student.exams.nextQuestion': 'తరువాతి ప్రశ్న',
  'student.exams.flagReview': 'సమీక్షకు గుర్తించు',
  'student.exams.timeRemaining': 'మిగిలిన సమయం',
  'student.exams.questionOf': 'ప్రశ్న',
  'student.certificates.title': 'నా సర్టిఫికేట్లు',
  'student.certificates.subtitle': 'మీ సర్టిఫికేట్లను డౌన్‌లోడ్ చేసి షేర్ చేయండి.',
  'student.certificates.downloadPdf': 'PDF డౌన్‌లోడ్',
  'student.certificates.print': 'ప్రింట్',
  'student.certificates.verifyPublicly': 'పబ్లిక్ తనిఖీ',
  'verify.badge': 'సర్టిఫికేట్ తనిఖీ',
  'verify.title': 'TNV వర్క్‌షాప్ సర్టిఫికేట్ తనిఖీ చేయండి',
  'verify.subtitle': 'పత్రంపై ఉన్న సర్టిఫికేట్ ID ని నమోదు చేసి దాని ప్రామాణికతను తనిఖీ చేయండి.',
  'verify.placeholder': 'సర్టిఫికేట్ ID (ఉదా: TNV-2026-C123456)',
  'verify.button': 'తనిఖీ చేయి',

  'admin.authoring.bannerTitle': 'కంటెంట్ రూపొందించే భాష',
  'admin.authoring.bannerDesc':
    'కోర్సు వివరాలు, మాడ్యూల్స్, సెషన్లు మరియు ప్రశ్నలను ఎంచుకున్న భాషలో నమోదు చేయండి. అదే భాషలో చూసే విద్యార్థులకు ఈ పాఠ్యం కనిపిస్తుంది.',
  'admin.authoring.editingIn': 'ప్రస్తుతం సవరిస్తున్న భాష',
  'admin.authoring.fallbackHint': 'ఖాళీగా వదిలితే ఇంగ్లీష్ పాఠ్యం కనిపిస్తుంది.',
  'admin.authoring.translationsSaved': 'సేవ్ చేసిన భాషలు',
  'admin.courses.title': 'కోర్సులు & పాఠ్యప్రణాళిక నిర్వహణ',
  'admin.courses.subtitle': 'టెక్నికల్ కోర్సులను రూపొందించండి, సవరించండి మరియు ప్రచురించండి.',
  'admin.courses.createCourse': 'కొత్త కోర్సు సృష్టించండి',
  'admin.courseCreate.createTitle': 'కొత్త కోర్సు సృష్టించండి',
  'admin.courseCreate.editTitle': 'కోర్సు & సిలబస్ సవరించండి',
  'admin.courseCreate.step1': '1. ప్రాథమిక వివరాలు',
  'admin.courseCreate.step2': '2. పాఠాలు & సెషన్లు',
  'admin.courseCreate.step3': '3. పరీక్ష',
  'admin.courseCreate.step4': '4. సర్టిఫికేట్లు',
  'admin.courseCreate.step5': '5. సమీక్ష & ప్రచురణ',
  'admin.courseCreate.courseTitleLabel': 'కోర్సు శీర్షిక *',
  'admin.courseCreate.courseDescLabel': 'కోర్సు వివరణ *',
  'admin.courseCreate.instructorLabel': 'బోధకుని పేరు',
  'admin.courseCreate.placeLabel': 'ప్రదేశం (ఐచ్ఛికం, సర్టిఫికేట్‌పై వస్తుంది)',
  'admin.courseCreate.moduleTitleLabel': 'మాడ్యూల్ శీర్షిక',
  'admin.courseCreate.sessionTitleLabel': 'సెషన్ శీర్షిక',
  'admin.courseCreate.examTitleLabel': 'పరీక్ష శీర్షిక',
  'admin.courseCreate.questionPromptLabel': 'ప్రశ్న పాఠ్యం',
  'admin.courseCreate.addQuestion': 'ప్రశ్నను జోడించండి',
  'admin.courseCreate.updateQuestion': 'ప్రశ్నను నవీకరించండి',
  'admin.exams.title': 'పరీక్షల కేంద్రం',
  'admin.exams.subtitle': 'పరీక్షలు, సమయాలు మరియు బహుభాషా ప్రశ్నల బ్యాంక్‌లను నిర్వహించండి.',
  'admin.exams.createExam': 'పరీక్షను సృష్టించండి',
  'admin.exams.manageQuestions': 'ప్రశ్నలను నిర్వహించండి',
  'admin.exams.questionBank': 'ప్రశ్నల బ్యాంక్',
  'admin.exams.addQuestionTab': 'ప్రశ్న జోడించు / సవరించు',
  'admin.exams.csvImportTab': 'CSV / Excel అప్‌లోడ్',
  'admin.exams.optionA': 'ఎంపిక A',
  'admin.exams.optionB': 'ఎంపిక B',
  'admin.exams.optionC': 'ఎంపిక C',
  'admin.exams.optionD': 'ఎంపిక D',
  'admin.exams.saveQuestion': 'ప్రశ్నను సేవ్ చేయండి',

  'role.master_admin': 'మాస్టర్ అడ్మిన్',
  'role.super_admin': 'సూపర్ అడ్మిన్',
  'role.admin': 'అడ్మిన్',
  'role.admin_assistant': 'అడ్మిన్ అసిస్టెంట్',
  'role.instructor': 'బోధకుడు',
  'role.student': 'విద్యార్థి',
  'role.enrolledStudent': 'నమోదైన విద్యార్థి',
  'role.courseInstructor': 'కోర్సు బోధకుడు',
  'role.academyAdministrator': 'అకాడమీ నిర్వాహకుడు',

  'status.approved': 'ఆమోదించబడింది',
  'status.verified': 'ధృవీకరించబడింది',
  'status.evaluated': 'మూల్యాంకనం చేయబడింది',
  'status.present': 'హాజరు',
  'status.resolved': 'పరిష్కరించబడింది',
  'status.replied': 'సమాధానం ఇవ్వబడింది',
  'status.awaiting_proof': 'చెల్లింపు వేచి ఉంది',
  'status.pending_review': 'సమీక్షలో ఉంది',
  'status.payment_pending': 'చెల్లింపు పెండింగ్',
  'status.payment_verification_pending': 'ధృవీకరణ పెండింగ్',
  'status.pending': 'పెండింగ్',
  'status.under_review': 'సమీక్షలో',
  'status.in_progress': 'కొనసాగుతోంది',
  'status.open': 'తెరిచి ఉంది',
  'status.late': 'ఆలస్యం',
  'status.rejected': 'తిరస్కరించబడింది',
  'status.suspended': 'సస్పెండ్ చేయబడింది',
  'status.absent': 'గైర్హాజరు',
  'status.timed_out': 'సమయం ముగిసింది',
  'status.expired': 'గడువు ముగిసింది',
  'status.registered': 'నమోదైంది',
  'status.submitted': 'సమర్పించబడింది',
  'status.excused': 'సెలవు అనుమతి',
  'status.active': 'చురుకుగా',
  'status.completed': 'పూర్తయింది',
  'status.not_started': 'ప్రారంభించలేదు',
  'status.draft': 'డ్రాఫ్ట్',
  'status.published': 'ప్రచురించబడింది',
  'status.eligible': 'అర్హులు',
  'status.pendingCompleteModules': 'పెండింగ్: అన్ని మాడ్యూళ్లను పూర్తి చేయండి',
  'status.pendingPassExam': 'పెండింగ్: పరీక్షలో ఉత్తీర్ణత సాధించండి',

  'common.light': 'లైట్',
  'common.dark': 'డార్క్',
  'common.logOut': 'లాగ్ అవుట్',
  'common.closeDialog': 'డైలాగ్ మూసివేయండి',
  'common.done': 'పూర్తయింది',
  'common.learning': 'నేర్చుకుంటున్నారు',
  'common.na': 'లభ్యం కాదు',
  'header.notifCourse': 'కొత్త కోర్సు',
  'header.notifLiveSession': 'లైవ్ సెషన్',
  'header.notifMaterial': 'స్టడీ మెటీరియల్',
  'header.notifAssignment': 'అసైన్‌మెంట్',
  'header.notifAcademic': 'అకాడమిక్',
  'header.notifAnnouncement': 'ప్రకటన',
  'header.justNow': 'ఇప్పుడే',
  'header.minutesAgo': '{count}ని క్రితం',
  'header.hoursAgo': '{count}గం క్రితం',
  'header.daysAgo': '{count}రో క్రితం',
  'header.adminDashboard': 'అడ్మిన్ డ్యాష్‌బోర్డ్',
  'header.coursesModules': 'కోర్సులు & మాడ్యూళ్లు',
  'header.scheduleLiveSession': 'లైవ్ సెషన్ షెడ్యూల్ చేయండి',
  'header.submissionsGrading': 'సమర్పణలు & గ్రేడింగ్',
  'header.viewStudentPerspective': 'విద్యార్థి దృష్టిలో చూడండి',
  'header.instructorDashboard': 'బోధకుల డ్యాష్‌బోర్డ్',
  'header.myAssignedCourses': 'నాకు కేటాయించిన కోర్సులు',
  'header.learningMaterials': 'అభ్యసన సామగ్రి',
  'header.examinations': 'పరీక్షలు',

  'admin.dashboard.greeting': 'స్వాగతం, మాస్టర్ అడ్మినిస్ట్రేటర్!',
  'admin.dashboard.welcome': 'స్వాగతం, {name}!',
  'admin.dashboard.activeAdminBadge': 'చురుకైన నిర్వాహకుడు',
  'admin.dashboard.overviewBadge': 'అడ్మిన్ అవలోకనం',
  'admin.dashboard.createCourse': 'కోర్సు సృష్టించండి',
  'admin.dashboard.enrolledStudentsBtn': 'నమోదైన విద్యార్థులు',
  'admin.dashboard.publishedCourses': 'ప్రచురించిన కోర్సులు',
  'admin.dashboard.totalCurriculaSingular': 'మొత్తం {count} పాఠ్యప్రణాళిక సృష్టించబడింది',
  'admin.dashboard.totalCurriculaPlural': 'మొత్తం {count} పాఠ్యప్రణాళికలు సృష్టించబడ్డాయి',
  'admin.dashboard.enrolledStudents': 'నమోదైన విద్యార్థులు',
  'admin.dashboard.activeEnrollmentsSingular': '{count} చురుకైన కోర్సు నమోదు',
  'admin.dashboard.activeEnrollmentsPlural': '{count} చురుకైన కోర్సు నమోదులు',
  'admin.dashboard.pendingEvaluations': 'పెండింగ్ మూల్యాంకనాలు',
  'admin.dashboard.awaitingGradeSingular': 'గ్రేడ్ కోసం {count} సమర్పణ వేచి ఉంది →',
  'admin.dashboard.awaitingGradePlural': 'గ్రేడ్ కోసం {count} సమర్పణలు వేచి ఉన్నాయి →',
  'admin.dashboard.certificatesIssued': 'జారీ చేసిన సర్టిఫికెట్లు',
  'admin.dashboard.trackCompletionsSingular': '{count} కోర్సు పూర్తి',
  'admin.dashboard.trackCompletionsPlural': '{count} కోర్సు పూర్తిలు',
  'admin.dashboard.courseOverviewBadge': 'కోర్సు అవలోకనం',
  'admin.dashboard.courseOverviewTitle': 'కోర్సు పురోగతి & విద్యార్థి కార్యాచరణ',
  'admin.dashboard.courseOverviewSubtitle': 'నమోదైన విద్యార్థులు, పురోగతి, అసైన్‌మెంట్లు మరియు పరీక్ష మార్కులను చూడటానికి కోర్సును ఎంచుకోండి.',
  'admin.dashboard.noCoursesEmpty': 'మీరు ఇంకా ఏ కోర్సులనూ సృష్టించలేదు. విద్యార్థి కార్యాచరణను చూడటానికి కోర్సును సృష్టించండి.',
  'admin.dashboard.createCourseCta': 'కోర్సు సృష్టించండి',
  'admin.dashboard.loadingActivity': 'కోర్సు కార్యాచరణ వివరాలు లోడ్ అవుతున్నాయి...',
  'admin.dashboard.telemetryEnrolled': 'నమోదైన విద్యార్థులు:',
  'admin.dashboard.telemetrySubmitted': 'సమర్పించిన అసైన్‌మెంట్లు:',
  'admin.dashboard.telemetryAttempts': 'పరీక్ష ప్రయత్నాలు:',
  'admin.dashboard.telemetryCompleted': 'పూర్తి చేసిన విద్యార్థులు:',
  'admin.dashboard.studentsEnrolledHeading': '{course} లో నమోదైన విద్యార్థులు ({count})',
  'admin.dashboard.colStudent': 'విద్యార్థి',
  'admin.dashboard.colProgress': 'పురోగతి',
  'admin.dashboard.colAssignments': 'అసైన్‌మెంట్లు',
  'admin.dashboard.colExams': 'పరీక్షలు',
  'admin.dashboard.colEligibility': 'సర్టిఫికెట్ అర్హత',
  'admin.dashboard.colEnrolledOn': 'నమోదైన తేదీ',
  'admin.dashboard.noEnrolledStudents': 'ఈ కోర్సులో ఇంకా విద్యార్థులు నమోదు కాలేదు.',
  'admin.dashboard.submittedCount': '{count} సమర్పించబడ్డాయి',
  'admin.dashboard.passedBenchmark': 'ఉత్తీర్ణత సాధించారు',
  'admin.dashboard.needsRetake': 'మళ్లీ రాయాలి',
  'admin.dashboard.pendingAttempt': 'ప్రయత్నం పెండింగ్‌లో ఉంది',
  'admin.dashboard.noExamTrack': 'పరీక్ష లేదు',
  'admin.dashboard.reviewIssueCert': 'సమీక్షించి సర్టిఫికెట్ జారీ చేయండి →',

  'instructor.dashboard.greeting': 'నమస్కారం, {name}!',
  'instructor.dashboard.facultyLabel': 'అధ్యాపకుడు & కోర్సు బోధకుడు',
  'instructor.dashboard.consoleBadge': 'బోధకుల కన్సోల్',
  'instructor.dashboard.assignedBadge': 'కేటాయించిన కోర్సులు',
  'instructor.dashboard.gradeSubmissionsBtn': 'సమర్పణలకు గ్రేడ్ ఇవ్వండి',
  'instructor.dashboard.uploadMaterialsBtn': 'మెటీరియల్ అప్‌లోడ్ చేయండి',
  'instructor.dashboard.totalCoursesCreatedSingular': 'మొత్తం {count} పాఠ్యప్రణాళిక సృష్టించబడింది',
  'instructor.dashboard.totalCoursesCreatedPlural': 'మొత్తం {count} పాఠ్యప్రణాళికలు సృష్టించబడ్డాయి',
  'instructor.dashboard.noPendingSubmissions': 'గ్రేడ్ కోసం సమర్పణలు లేవు',
  'instructor.dashboard.certificatesExams': 'సర్టిఫికెట్లు / పరీక్షలు',
  'instructor.dashboard.examAttemptsCompletedSingular': '{count} పరీక్ష ప్రయత్నం పూర్తయింది',
  'instructor.dashboard.examAttemptsCompletedPlural': '{count} పరీక్ష ప్రయత్నాలు పూర్తయ్యాయి',
  'instructor.dashboard.courseOverviewSubtitle': 'మీకు కేటాయించిన కోర్సులలో నమోదైన విద్యార్థులు, పురోగతి, అసైన్‌మెంట్లు మరియు పరీక్ష మార్కులను పరిశీలించండి.',
  'instructor.dashboard.noAssignedTitle': 'మీ ప్రొఫైల్‌కు ఇంకా కోర్సులు కేటాయించబడలేదు.',
  'instructor.dashboard.noAssignedDesc': 'అకాడమీ నిర్వాహకులు బోధకుల నిర్వహణ విభాగం నుండి కోర్సులను కేటాయిస్తారు.',
  'instructor.dashboard.myAssignedCoursesTitle': 'నాకు కేటాయించిన కోర్సులు',
  'instructor.dashboard.noAssignedEmptyTitle': 'కోర్సులు ఇంకా కేటాయించబడలేదు',
  'instructor.dashboard.noAssignedEmptyDesc': 'మీ ప్రొఫైల్‌కు కోర్సులు లేవు. ప్రచురించిన కోర్సుల కేటాయింపు కోసం మీరు అభ్యర్థించవచ్చు.',
  'instructor.dashboard.pendingRequestSingular': 'సమీక్షలో {count} కోర్సు కేటాయింపు అభ్యర్థన ఉంది',
  'instructor.dashboard.pendingRequestPlural': 'సమీక్షలో {count} కోర్సు కేటాయింపు అభ్యర్థనలు ఉన్నాయి',
  'instructor.dashboard.requestAssignmentBtn': 'కోర్సు కేటాయింపును అభ్యర్థించండి',
  'instructor.dashboard.cardStudents': 'విద్యార్థులు',
  'instructor.dashboard.cardPendingSubs': 'పెండింగ్ సమర్పణలు',
  'instructor.dashboard.manageCourseTabs': 'కోర్సు & ట్యాబ్‌లను నిర్వహించండి',
  'instructor.dashboard.quickAssignmentsTitle': 'అసైన్‌మెంట్లు & గ్రేడింగ్',
  'instructor.dashboard.quickAssignmentsDesc': 'కోడ్ మరియు ప్రాజెక్ట్ సమర్పణలను సమీక్షించండి',
  'instructor.dashboard.quickExamsTitle': 'పరీక్షలు',
  'instructor.dashboard.quickExamsDesc': 'కోర్సు పరీక్షలను సృష్టించండి మరియు నిర్వహించండి',
  'instructor.dashboard.quickAttendanceTitle': 'హాజరు నమోదులు',
  'instructor.dashboard.quickAttendanceDesc': 'సెషన్ హాజరును గుర్తించి ట్రాక్ చేయండి',
  'instructor.dashboard.requestModalTitle': 'కోర్సు కేటాయింపు అభ్యర్థన',
  'instructor.dashboard.requestModalDesc': 'ప్రచురించిన కోర్సును ఎంచుకుని నిర్వాహకులకు కేటాయింపు అభ్యర్థన పంపండి.',
  'instructor.dashboard.selectCourseLabel': 'ప్రచురించిన కోర్సును ఎంచుకోండి',
  'instructor.dashboard.loadingCourses': 'ప్రచురించిన కోర్సులు లోడ్ అవుతున్నాయి...',
  'instructor.dashboard.messageAdminLabel': 'అకాడమీ అడ్మిన్‌కు సందేశం (ఐచ్ఛికం)',
  'instructor.dashboard.messageAdminPlaceholder': 'మీ అనుభవం, బోధనా సమయం లేదా ఈ కోర్సు అభ్యర్థించడానికి గల కారణాన్ని వివరించండి...',
  'instructor.dashboard.submitting': 'సమర్పిస్తోంది...',
  'instructor.dashboard.submitRequest': 'అభ్యర్థనను సమర్పించండి',

  'student.dashboard.greeting': 'నమస్కారం, {name}!',
  'student.dashboard.welcome': 'స్వాగతం, {name}!',
  'student.dashboard.batchLabel': '{start}–{end} బ్యాచ్',
  'student.dashboard.joinCommunity': 'కమ్యూనిటీలో చేరండి',
  'student.dashboard.milestonesTitle': 'మీ అకాడమిక్ మైలురాయి పురోగతి',
  'student.dashboard.activeProgressBadge': 'చురుకైన పురోగతి',
  'student.dashboard.milestoneEnrolled': 'నమోదైన కోర్సులు',
  'student.dashboard.milestoneAttendance': 'లైవ్ హాజరు',
  'student.dashboard.milestoneAssignments': 'అసైన్‌మెంట్లు',
  'student.dashboard.milestoneExam': 'సాంకేతిక పరీక్ష',
  'student.dashboard.milestoneCert': 'ధృవీకరించిన సర్టిఫికెట్',
  'student.dashboard.statusActiveCount': '{count} చురుకుగా',
  'student.dashboard.statusAttendedCount': '{count} హాజరయ్యారు',
  'student.dashboard.statusAllCompleted': 'అన్నీ పూర్తయ్యాయి',
  'student.dashboard.statusPendingCount': '{count} పెండింగ్',
  'student.dashboard.statusNotRequired': 'అవసరం లేదు',
  'student.dashboard.statusPassed': 'ఉత్తీర్ణత',
  'student.dashboard.statusRemainingCount': '{count} మిగిలి ఉన్నాయి',
  'student.dashboard.statusIssuedVerified': 'జారీ చేయబడింది & ధృవీకరించబడింది',
  'student.dashboard.statusInProgress': 'కొనసాగుతోంది',
  'student.dashboard.cardProgressSummary': '{inProgress} పురోగతిలో • {completed} పూర్తయ్యాయి',
  'student.dashboard.overallProgress': 'మొత్తం పురోగతి',
  'student.dashboard.sessionsCompletedCount': '{count} సెషన్లు పూర్తయ్యాయి',
  'student.dashboard.pendingTasks': 'పెండింగ్ పనులు',
  'student.dashboard.upcomingExamSingular': '{count} రాబోయే పరీక్ష',
  'student.dashboard.upcomingExamPlural': '{count} రాబోయే పరీక్షలు',
  'student.dashboard.certificatesCard': 'సర్టిఫికెట్లు',
  'student.dashboard.viewCredentialsLink': 'సర్టిఫికెట్లు చూడండి →',
  'student.dashboard.completeSessionsUnlock': 'అన్‌లాక్ చేయడానికి అన్ని సెషన్లు పూర్తి చేయండి',
  'student.dashboard.activeCoursesHeading': 'చురుకైన కోర్సులు',
  'student.dashboard.viewAllEnrolled': 'నమోదైన అన్ని కోర్సులు చూడండి ({count})',
  'student.dashboard.resubmitPayment': 'చెల్లింపు మళ్లీ సమర్పించండి',
  'student.dashboard.continueCourse': 'కోర్సును కొనసాగించండి',
  'student.dashboard.courseProgress': 'కోర్సు పురోగతి',
  'student.dashboard.sessionsLabel': 'సెషన్లు',
  'student.dashboard.certificateStatus': 'సర్టిఫికెట్ స్థితి',
  'student.dashboard.certificateIssued': 'సర్టిఫికెట్ జారీ చేయబడింది',
  'student.dashboard.publishedCatalogTitle': 'ప్రచురించిన సాంకేతిక కోర్సులు ({count})',
  'student.dashboard.publishedCatalogDesc': 'మీరు ఇంకా ఏ కోర్సులోనూ నమోదు కాలేదు. మా కోర్సులను పరిశీలించి అభ్యసనం ప్రారంభించండి:',
  'student.dashboard.viewFullDirectory': 'పూర్తి డైరెక్టరీని చూడండి',
  'student.dashboard.publishedTrackBadge': 'ప్రచురించిన కోర్సు',
  'student.dashboard.noPublishedCourses': 'ప్రస్తుతం ప్రచురించిన కోర్సులు అందుబాటులో లేవు.',
  'student.dashboard.upcomingLiveTitle': 'రాబోయే లైవ్ సెషన్లు',
  'student.dashboard.viewSchedule': 'షెడ్యూల్ చూడండి',
  'student.dashboard.noUpcomingLive': 'రాబోయే లైవ్ సెషన్లు ఏవీ షెడ్యూల్ కాలేదు.',
  'student.dashboard.liveNow': 'ఇప్పుడు లైవ్',
  'student.dashboard.ended': 'ముగిసింది',
  'student.dashboard.upcoming': 'రాబోయేది',
  'student.dashboard.joinLiveClass': 'లైవ్ క్లాస్‌లో చేరండి',
  'student.dashboard.sessionEnded': 'సెషన్ ముగిసింది',
  'student.dashboard.opensAt': '{time} కు తెరవబడుతుంది',
  'student.dashboard.technicalExamHeading': 'సాంకేతిక పరీక్ష',
  'student.dashboard.alreadySubmitted': 'ఇప్పటికే సమర్పించబడింది',
  'student.dashboard.durationMins': 'సమయం: {mins} నిమిషాలు',
  'student.dashboard.passingMarks': 'ఉత్తీర్ణత: {passing} / {total}',
  'student.dashboard.viewCertificate': 'సర్టిఫికెట్ చూడండి',
  'student.dashboard.noAttemptsLeft': 'ఇప్పటికే సమర్పించబడింది (ప్రయత్నాలు లేవు)',
  'student.dashboard.resumeExam': 'పరీక్షను కొనసాగించండి',
  'student.dashboard.retakeExamLeft': 'మళ్లీ పరీక్ష రాయండి ({count} మిగిలాయి)',
  'student.dashboard.lockedSessionsDone': 'లాక్ చేయబడింది ({percent}% పూర్తయింది)',
  'student.dashboard.startExam': 'పరీక్ష ప్రారంభించండి',
  'student.dashboard.noScheduledExams': 'ప్రస్తుతం షెడ్యూల్ చేసిన పరీక్షలు లేవు.',
  'student.dashboard.topLearners': 'అగ్ర అభ్యాసకులు',
  'student.dashboard.viewFullLeaderboard': 'పూర్తి లీడర్‌బోర్డ్ చూడండి',
  'student.dashboard.noLeaderboardYet': 'లీడర్‌బోర్డ్‌లో కనిపించడానికి కోర్సులు మరియు పరీక్షలను పూర్తి చేయండి.',
  'student.dashboard.youTag': '(మీరు)',
  'student.dashboard.yourOverallRank': 'మీ మొత్తం ర్యాంక్',
  'student.dashboard.recentAnnouncements': 'ఇటీవలి ప్రకటనలు',
  'student.dashboard.noAnnouncementsYet': 'ఇంకా ప్రకటనలు లేవు.',

  'student.profile.badge': 'అకాడమిక్ రికార్డు',
  'student.profile.title': 'విద్యార్థి ప్రొఫైల్ & వివరాలు',
  'student.profile.subtitle': 'సర్టిఫికెట్ తయారీ మరియు కళాశాల హాజరు ధృవీకరణ కోసం మీ వివరాలు ఉపయోగించబడతాయి.',
  'student.profile.savedMsg': 'ప్రొఫైల్ వివరాలు విజయవంతంగా సేవ్ చేయబడ్డాయి.',
  'student.profile.fullNameLabel': 'పూర్తి పేరు (సర్టిఫికెట్ పై ముద్రించబడుతుంది)',
  'student.profile.phoneLabel': 'ఫోన్ నంబర్ (WhatsApp)',
  'student.profile.collegeLabel': 'కళాశాల / సంస్థ పేరు',
  'student.profile.deptLabel': 'విభాగం / డిగ్రీ',
  'student.profile.yearLabel': 'చదువుతున్న సంవత్సరం',
  'student.profile.leaderboardLabel': 'లీడర్‌బోర్డ్‌లో నన్ను చూపించు',
  'student.profile.leaderboardDesc': 'ఇతర విద్యార్థులు మీ మొదటి పేరు మరియు చివరి అక్షరాన్ని మాత్రమే చూస్తారు.',
  'student.profile.saveBtn': 'ప్రొఫైల్ వివరాలను సేవ్ చేయండి',

  'student.doubts.badge': 'సహవిద్యార్థి & మెంటర్ సహాయం',
  'student.doubts.title': 'వర్క్‌షాప్ సందేహాలు & కమ్యూనిటీ',
  'student.doubts.subtitle': 'కోర్సు సహాయం కోసం తోటి విద్యార్థులు మరియు బోధకులతో WhatsApp ద్వారా కనెక్ట్ అవ్వండి.',
  'student.doubts.whatsappTitle': 'అధికారిక బ్యాచ్ WhatsApp కమ్యూనిటీ',
  'student.doubts.whatsappDesc': 'లైవ్ సమాచారం, సెషన్ రిమైండర్లు, నోట్స్ మరియు బోధకుల సహాయం.',
  'student.doubts.joinWhatsappBtn': 'WhatsApp గ్రూప్‌లో చేరండి',
  'student.doubts.whatsappFooter': 'TNV Workshop అకాడమిక్ కోఆర్డినేషన్ డెస్క్ ద్వారా నిర్వహించబడుతుంది.',
  'student.doubts.emailTitle': 'ఇమెయిల్ సహాయం',
  'student.doubts.emailDesc': 'కోడ్ రివ్యూలు లేదా అసైన్‌మెంట్ సందేహాల కోసం సంప్రదించండి.',
  'student.doubts.helplineTitle': 'అకాడమిక్ హెల్ప్‌లైన్',
  'student.doubts.helplineDesc': 'సోమవారం నుండి శనివారం వరకు ఉదయం 9:00 నుండి సాయంత్రం 7:00 వరకు అందుబాటులో ఉంటుంది.',

  'notifications.studentTitle': 'నోటిఫికేషన్ కేంద్రం',
  'notifications.adminTitle': 'అడ్మిన్ నోటిఫికేషన్లు',
  'notifications.studentSubtitle': 'నమోదు ఆమోదాలు, అసైన్‌మెంట్ సమీక్షలు, పరీక్షలు మరియు లైవ్ సెషన్ అలర్ట్‌లను పొందండి.',
  'notifications.adminSubtitle': 'విద్యార్థి నమోదు అలర్ట్‌లు, సమర్పణలు మరియు సిస్టమ్ నోటీసులు.',
  'notifications.unreadCount': '{count} చదవనివి',
  'notifications.markAllRead': 'అన్నింటినీ చదివినట్లు గుర్తుంచు',
  'notifications.emptyStudent': 'చూపించడానికి నోటిఫికేషన్లు లేవు.',
  'notifications.emptyAdmin': 'మీ అడ్మిన్ ఇన్‌బాక్స్‌లో నోటిఫికేషన్లు లేవు.',
  'notifications.openLink': 'తెరవండి',
  'notifications.goToLink': 'లింక్‌కి వెళ్లండి',
  'notifications.markRead': 'చదివినట్లు గుర్తుంచు',
  'notifications.detailsTitle': 'నోటిఫికేషన్ వివరాలు',
  'notifications.typeSuffix': '{type} నోటిఫికేషన్',

  'verify.officialVerified': 'అధికారిక సర్టిఫికెట్ ధృవీకరించబడింది',
  'verify.validActive': 'చెల్లుబాటు అయ్యే & యాక్టివ్',
  'verify.recipientName': 'గ్రహీత పేరు:',
  'verify.credentialStatus': 'సర్టిఫికెట్ స్థితి:',
  'verify.courseProgramTitle': 'కోర్సు / ప్రోగ్రామ్ శీర్షిక:',
  'verify.overallScoreGrade': 'మొత్తం స్కోరు & గ్రేడ్:',
  'verify.issueDate': 'జారీ చేసిన తేదీ:',
  'verify.signatory': 'సంతకం చేసినవారు:',
  'verify.downloadOfficialPdf': 'అధికారిక PDF సర్టిఫికెట్ డౌన్‌లోడ్ చేయండి',
  'verify.invalidTitle': 'చెల్లని లేదా గుర్తించబడని సర్టిఫికెట్',
  'verify.invalidDesc': '"{id}" తో సరిపోయే సర్టిఫికెట్ మా రికార్డులలో కనుగొనబడలేదు. దయచేసి ID ని తనిఖీ చేయండి లేదా contact@tamilnaduvolunteers.org ను సంప్రదించండి.',

  'auth.forgot.title': 'పాస్‌వర్డ్ పునరుద్ధరణ',
  'auth.forgot.subtitle': 'పునరుద్ధరణ సూచనలను పొందడానికి మీ నమోదైన ఇమెయిల్‌ను నమోదు చేయండి.',
  'auth.forgot.invalidEmail': 'దయచేసి చెల్లుబాటు అయ్యే ఇమెయిల్ చిరునామాను నమోదు చేయండి.',
  'auth.forgot.sentDesc': 'పాస్‌వర్డ్ రీసెట్ లింక్ {email} కు పంపబడింది. దయచేసి మీ ఇన్‌బాక్స్‌ను తనిఖీ చేయండి.',
  'auth.forgot.backSignIn': 'సైన్ ఇన్‌కు తిరిగి వెళ్లండి',
  'auth.forgot.emailLabel': 'నమోదైన ఇమెయిల్ *',
  'auth.forgot.sendBtn': 'పాస్‌వర్డ్ రీసెట్ లింక్ పంపండి',
  'auth.forgot.returnLogin': 'లాగిన్‌కు తిరిగి వెళ్లండి',

  'common.course': 'కోర్సు',
  'common.student': 'విద్యార్థి',
  'common.flexible': 'సరళమైన',
  'common.clear': 'క్లియర్',
  'common.actions': 'చర్యలు',
  'common.noFile': 'ఫైల్ లేదు',
  'common.dismiss': 'మూసివేయి',
  'common.view': 'చూడండి',
  'status.passed': 'ఉత్తీర్ణత',
  'status.failed': 'అనుత్తీర్ణత',
  'status.closed': 'మూసివేయబడింది',
  'status.fulfilled': 'పూర్తయింది',

  'admin.students.title': 'విద్యార్థుల నిర్వహణ',
  'admin.students.subtitle': 'మీ కోర్సులలో నమోదైన విద్యార్థులను ప్రదర్శిస్తోంది ({name}). బహుళ కోర్సు నమోదులు విద్యార్థి వారీగా సమూహం చేయబడ్డాయి.',
  'admin.students.enrolledCount': 'నమోదైన విద్యార్థులు: {count}',
  'admin.students.bulkAddBtn': 'విద్యార్థులను బల్క్‌గా జోడించండి',
  'admin.students.searchPlaceholder': 'విద్యార్థి పేరు, ఇమెయిల్, కళాశాల ద్వారా శోధించండి...',
  'admin.students.allCourses': 'నా అన్ని కోర్సులు',
  'admin.students.allStatuses': 'అన్ని నమోదు స్థితులు',
  'admin.students.statusActive': 'చురుకుగా నేర్చుకుంటున్నారు',
  'admin.students.statusCompleted': 'పాఠ్యాంశం పూర్తయింది',
  'admin.students.statusPending': 'ఆమోదం పెండింగ్‌లో ఉంది',
  'admin.students.colStudent': 'విద్యార్థి',
  'admin.students.colCollegeContact': 'కళాశాల & సంప్రదింపు',
  'admin.students.colCourses': 'నమోదైన కోర్సు(లు)',
  'admin.students.colTracks': 'ట్రాక్‌లు',
  'admin.students.colEnrolledDate': 'నమోదైన తేదీ',
  'admin.students.colActions': 'చర్యలు',
  'admin.students.loading': 'విద్యార్థుల జాబితా లోడ్ అవుతోంది...',
  'admin.students.empty': 'మీ ఫిల్టర్‌లకు సరిపోయే విద్యార్థులు ఎవరూ లేరు.',
  'admin.students.noPhone': 'ఫోన్ నమోదు కాలేదు',
  'admin.students.courseSingular': 'కోర్సు',
  'admin.students.coursePlural': 'కోర్సులు',
  'admin.students.inspectProgress': 'పురోగతిని పరిశీలించండి',
  'admin.students.modalTitle': 'విద్యార్థి ప్రొఫైల్: {name}',
  'admin.students.modalDesc': 'సమగ్ర కోర్సు పురోగతి, అసైన్‌మెంట్‌లు మరియు పాఠ్యాంశ స్థితి',
  'admin.students.emailLabel': 'ఇమెయిల్:',
  'admin.students.phoneLabel': 'ఫోన్:',
  'admin.students.collegeLabel': 'కళాశాల:',
  'admin.students.tracksLabel': 'నమోదైన ట్రాక్‌లు:',
  'admin.students.breakdownTitle': 'నమోదైన కోర్సులు & విద్యా పురోగతి',
  'admin.students.enrolledOnLabel': 'నమోదైన తేదీ: {date}',
  'admin.students.progressLabel': 'కోర్సు సెషన్ పురోగతి:',
  'admin.students.badgeCompleted': 'పూర్తయింది',
  'admin.students.badgeInProgress': 'ప్రగతిలో ఉంది',

  'admin.bulkStudents.title': 'విద్యార్థులను బల్క్‌గా జోడించండి',
  'admin.bulkStudents.desc': 'ఇప్పటికే ఉన్న వినియోగదారులను ఓవర్‌రైట్ చేయకుండా కొత్త విద్యార్థి ఖాతాలను సృష్టించడానికి CSV లేదా Excel (.xlsx) ఫైల్‌ను అప్‌లోడ్ చేయండి.',
  'admin.bulkStudents.uploadAnother': 'మరొక ఫైల్‌ను అప్‌లోడ్ చేయండి',
  'admin.bulkStudents.createBtn': '{count} విద్యార్థి ఖాతా(లను) సృష్టించండి',
  'admin.bulkStudents.step1Title': '1. టెంప్లేట్‌ను డౌన్‌లోడ్ చేసి విద్యార్థుల జాబితాను అప్‌లోడ్ చేయండి',
  'admin.bulkStudents.step1Desc': 'తప్పనిసరి నిలువు వరుసలు: Full Name, Email. ఐచ్ఛికం: Phone, College Name, Department, Year of Study. ప్రస్తుత ఖాతాలు ఎప్పుడూ ఓవర్‌రైట్ చేయబడవు.',
  'admin.bulkStudents.downloadCsv': 'CSV టెంప్లేట్ డౌన్‌లోడ్',
  'admin.bulkStudents.downloadExcel': 'Excel టెంప్లేట్ డౌన్‌లోడ్',
  'admin.bulkStudents.selectedFile': 'ఎంచుకున్న ఫైల్: {name}',
  'admin.bulkStudents.supportedFormats': '.csv మరియు .xlsx ఫైల్‌లకు మద్దతు ఉంది (గరిష్టంగా 5 MB, 500 వరుసలు).',
  'admin.bulkStudents.validating': 'ఫైల్ ధృవీకరించబడుతోంది...',
  'admin.bulkStudents.chooseDifferent': 'వేరే ఫైల్ ఎంచుకోండి',
  'admin.bulkStudents.uploadFile': 'CSV / Excel అప్‌లోడ్',
  'admin.bulkStudents.totalParsed': 'మొత్తం విశ్లేషించిన వరుసలు',
  'admin.bulkStudents.validReady': 'సరైనవి & సృష్టించడానికి సిద్ధం',
  'admin.bulkStudents.invalidExists': 'చెల్లనివి / ఇప్పటికే ఉన్నాయి',
  'admin.bulkStudents.step2Title': '2. ప్రివ్యూ & ముందస్తు ధృవీకరణ ఫలితాలు',
  'admin.bulkStudents.tabAll': 'అన్నీ ({count})',
  'admin.bulkStudents.tabReady': 'సిద్ధం ({count})',
  'admin.bulkStudents.tabIssues': 'సమస్యలు ({count})',
  'admin.bulkStudents.colRow': 'వరుస',
  'admin.bulkStudents.colFullName': 'పూర్తి పేరు',
  'admin.bulkStudents.colEmail': 'ఇమెయిల్',
  'admin.bulkStudents.colCollegeDept': 'కళాశాల / విభాగం',
  'admin.bulkStudents.colValidation': 'ధృవీకరణ',
  'admin.bulkStudents.missing': 'లేదు',
  'admin.bulkStudents.ready': 'సిద్ధం',
  'admin.bulkStudents.studentsAdded': 'జోడించిన విద్యార్థులు',
  'admin.bulkStudents.failedSkipped': 'విఫలమైన / దాటవేసిన వరుసలు',
  'admin.bulkStudents.downloadFailedCsv': 'విఫలమైన వరుసల CSV డౌన్‌లోడ్',
  'admin.bulkStudents.addedAccounts': 'జోడించిన ఖాతాలు ({count})',
  'admin.bulkStudents.failedRowsTitle': 'విఫలమైన / దాటవేసిన వరుసలు ({count})',

  'admin.paid.title': 'చెల్లింపు కోర్సు నమోదులు',
  'admin.paid.subtitleCanApprove': 'విద్యార్థి యాక్సెస్‌ను ఆమోదించే ముందు మీ బ్యాంక్ స్టేట్‌మెంట్‌లో రిఫరెన్స్ కోడ్‌లు & అందుకున్న మొత్తాన్ని ధృవీకరించండి.',
  'admin.paid.subtitleViewOnly': 'మీకు కేటాయించిన కోర్సుల చెల్లింపు నమోదు సమర్పణలు మరియు ధృవీకరణ స్థితిని వీక్షించండి.',
  'admin.paid.exportCsv': 'CSV ఎగుమతి',
  'admin.paid.tabPending': 'ఆమోదం పెండింగ్‌లో',
  'admin.paid.tabApproved': 'ఆమోదించబడింది',
  'admin.paid.tabRejected': 'తిరస్కరించబడింది',
  'admin.paid.searchPlaceholder': 'విద్యార్థి పేరు, ఇమెయిల్, రిఫ్ కోడ్ లేదా UTR శోధించండి...',
  'admin.paid.allCourses': 'అన్ని కోర్సులు',
  'admin.paid.colStudent': 'విద్యార్థి',
  'admin.paid.colContact': 'సంప్రదింపు',
  'admin.paid.colCourse': 'కోర్సు',
  'admin.paid.colExpected': 'ఆశించిన మొత్తం',
  'admin.paid.colRefUtr': 'రిఫ్ కోడ్ / UTR',
  'admin.paid.colSubmitted': 'సమర్పించిన తేదీ',
  'admin.paid.colScreenshot': 'స్క్రీన్‌షాట్',
  'admin.paid.colStatus': 'స్థితి',
  'admin.paid.colApprovedInfo': 'ఆమోదించినవారు / సమాచారం',
  'admin.paid.colActions': 'చర్యలు',
  'admin.paid.loading': 'చెల్లింపు కోర్సు నమోదులు లోడ్ అవుతున్నాయి...',
  'admin.paid.empty': 'ఎంచుకున్న ఫిల్టర్‌లకు సరిపోయే {tab} చెల్లింపు కోర్సు నమోదులు లేవు.',
  'admin.paid.noPhone': 'ఫోన్ లేదు',
  'admin.paid.awaitingReview': 'సమీక్ష కోసం వేచి ఉంది',
  'admin.paid.verifiedAdmin': 'ధృవీకరించిన అడ్మిన్',
  'admin.paid.verifyApproveBtn': 'ధృవీకరించి ఆమోదించండి',
  'admin.paid.rejectBtn': 'తిరస్కరించండి',
  'admin.paid.proofModalTitle': 'చెల్లింపు రుజువు — {name}',
  'admin.paid.approveModalTitle': 'బ్యాంక్ రసీదును ధృవీకరించి నమోదును ఆమోదించండి',
  'admin.paid.approveModalDesc': 'కేవలం స్క్రీన్‌షాట్ కాకుండా బ్యాంక్ స్టేట్‌మెంట్‌లో ధృవీకరించండి.',
  'admin.paid.bankWarning': 'కేవలం స్క్రీన్‌షాట్ కాకుండా బ్యాంక్ స్టేట్‌మెంట్‌లో ధృవీకరించండి.',
  'admin.paid.expectedAmountLabel': 'ఆశించిన మొత్తం:',
  'admin.paid.refCodeLabel': 'రిఫరెన్స్ కోడ్:',
  'admin.paid.utrLabel': 'UTR:',
  'admin.paid.receivedAmountLabel': 'ఈ రిఫరెన్స్ కోసం బ్యాంక్ స్టేట్‌మెంట్‌లో మీరు చూసే మొత్తాన్ని నమోదు చేయండి *',
  'admin.paid.notesLabel': 'ధృవీకరణ గమనికలు (ఐచ్ఛికం, గరిష్టంగా 500 అక్షరాలు)',
  'admin.paid.notesPlaceholder': 'ఉదా. HDFC స్టేట్‌మెంట్ బ్యాచ్ #14 లో ధృవీకరించబడింది',
  'admin.paid.rejectCorrectionBtn': 'తిరస్కరించండి / దిద్దుబాటు కోరండి',
  'admin.paid.confirmCheckbox': 'బ్యాంక్ ఖాతాలో ₹{amount} అందుకున్నట్లు నేను ధృవీకరిస్తున్నాను.',
  'admin.paid.approveUnlockBtn': 'ఆమోదించి కోర్సును అన్‌లాక్ చేయండి',
  'admin.paid.rejectModalTitle': 'తిరస్కరించండి / చెల్లింపు దిద్దుబాటు కోరండి',
  'admin.paid.rejectModalDesc': 'విద్యార్థి సరైన చెల్లింపు రుజువును మళ్లీ సమర్పించగలిగేలా స్పష్టమైన కారణాన్ని అందించండి.',
  'admin.paid.rejectReasonLabel': 'తిరస్కరణ కారణం *',
  'admin.paid.rejectReasonPlaceholder': 'ఉదా. మొత్తం సరిపోలలేదు / బ్యాంక్ స్టేట్‌మెంట్‌లో UTR కనుగొనబడలేదు...',
  'admin.paid.confirmRejectBtn': 'తిరస్కరణను నిర్ధారించండి',

  'admin.settings.badge': 'సెట్టింగ్‌లు',
  'admin.settings.title': 'ప్లాట్‌ఫారమ్ & వర్క్‌షాప్ సెట్టింగ్‌లు',
  'admin.settings.subtitle': 'WhatsApp కమ్యూనిటీ లింక్, UPI చెల్లింపు వివరాలు మరియు డిఫాల్ట్ సర్టిఫికెట్ సంతకందారుని నవీకరించండి.',
  'admin.settings.savedMsg': 'సెట్టింగ్‌లు సేవ్ చేయబడ్డాయి. మార్పులు తక్షణమే అమలులోకి వస్తాయి.',
  'admin.settings.invalidEmail': 'దయచేసి చెల్లుబాటు అయ్యే మద్దతు ఇమెయిల్ చిరునామాను అందించండి.',
  'admin.settings.whatsappTitle': 'సందేహ నివృత్తి & WhatsApp కమ్యూనిటీ',
  'admin.settings.whatsappDesc': 'నమోదు చేసుకున్న మరియు ఆమోదించబడిన విద్యార్థులందరికీ అందుబాటులో ఉండే అధికారిక WhatsApp గ్రూప్ లింక్‌ను నవీకరించండి.',
  'admin.settings.whatsappLabel': 'WhatsApp కమ్యూనిటీ గ్రూప్ లింక్ *',
  'admin.settings.whatsappHelper': 'ఈ లింక్‌ను నేరుగా యాక్సెస్ చేయడానికి విద్యార్థులు తమ డ్యాష్‌బోర్డ్‌లో కమ్యూనిటీ బటన్‌ను క్లిక్ చేస్తారు.',
  'admin.settings.paymentTitle': 'చెల్లింపు ధృవీకరణ సమాచారం',
  'admin.settings.paymentDesc': 'పెండింగ్ ధృవీకరణలో ఉన్న విద్యార్థులకు చూపబడే చెల్లింపు స్వీకర్త సమాచారాన్ని కాన్ఫిగర్ చేయండి.',
  'admin.settings.upiLabel': 'అధికారిక స్వీకర్త UPI ID *',
  'admin.settings.accountNameLabel': 'ఖాతాదారు పేరు *',
  'admin.settings.bankNameLabel': 'బ్యాంక్ & బ్రాంచ్ పేరు',
  'admin.settings.accountNoLabel': 'బ్యాంక్ ఖాతా సంఖ్య',
  'admin.settings.ifscLabel': 'IFSC కోడ్',
  'admin.settings.qrUrlLabel': 'ఐచ్ఛిక స్టాటిక్ QR కోడ్ చిత్రం URL',
  'admin.settings.certTitle': 'సర్టిఫికెట్ ఆధారాలు & సంతకందారుడు',
  'admin.settings.certDesc': 'ఉత్తీర్ణులైన విద్యార్థుల కోసం రూపొందించిన PDF సర్టిఫికెట్లపై ముద్రించబడుతుంది.',
  'admin.settings.signatoryNameLabel': 'ప్రాథమిక సంతకందారుని పేరు *',
  'admin.settings.signatoryTitleLabel': 'ప్రాథమిక సంతకందారుని హోదా *',
  'admin.settings.helplineTitle': 'హెల్ప్‌లైన్ సంప్రదింపులు',
  'admin.settings.helplineDesc': 'ల్యాండింగ్ పేజీ ఫుటర్ మరియు విద్యార్థి మద్దతు ఛానెల్‌లలో ప్రదర్శించబడుతుంది.',
  'admin.settings.supportEmailLabel': 'మద్దతు ఇమెయిల్ *',
  'admin.settings.supportPhoneLabel': 'అకడమిక్ హెల్ప్‌లైన్ ఫోన్ *',
  'admin.settings.saveBtn': 'మార్పులను సేవ్ చేయండి',

  'admin.rbac.title': 'పాత్ర ఆధారిత యాక్సెస్ నియంత్రణ (RBAC) సోపానక్రమం',
  'admin.rbac.subtitle': 'పాత్రల క్రమం: మాస్టర్ అడ్మిన్ > సూపర్ అడ్మిన్ > అడ్మిన్ > అడ్మిన్ అసిస్టెంట్ > బోధకుడు > విద్యార్థి',
  'admin.rbac.loading': 'లోడ్ అవుతోంది...',
  'admin.rbac.synced': 'సింక్ చేయబడింది',
  'admin.rbac.default': 'డిఫాల్ట్',
  'admin.rbac.yourRole': 'మీ పాత్ర: {role}',
  'admin.rbac.refresh': 'రిఫ్రెష్',
  'admin.rbac.chain': 'గొలుసు:',
  'admin.rbac.yourSession': 'మీ సెషన్',
  'admin.rbac.direct': 'ప్రత్యక్షం:',
  'admin.rbac.effective': 'ప్రభావవంతం:',
  'admin.rbac.hideInherited': '{count} వారసత్వ అనుమతులను దాచండి',
  'admin.rbac.showInherited': 'దిగువ స్థాయిల నుండి +{count} వారసత్వ అనుమతులను చూపండి',
  'admin.rbac.canManage': 'కేటాయించగల / రద్దు చేయగల పాత్రలు:',
  'admin.rbac.yourPermissions': 'మీ అనుమతులు ({count}):',

  'admin.feedback.title': 'విద్యార్థి అభిప్రాయం, ఫిర్యాదులు & నోట్స్ అభ్యర్థనలు',
  'admin.feedback.subtitle': 'విద్యార్థి సమస్య టిక్కెట్లు, సెషన్ నోట్స్ అభ్యర్థనలను సమీక్షించండి మరియు అధికారిక సమాధానాలను అందించండి.',
  'admin.feedback.tabComplaints': 'ఫిర్యాదులు & మద్దతు టిక్కెట్లు',
  'admin.feedback.tabNotes': 'సెషన్ నోట్స్ అభ్యర్థనలు',
  'admin.feedback.newCount': '{count} కొత్తవి',
  'admin.feedback.colStudent': 'విద్యార్థి',
  'admin.feedback.colCategory': 'వర్గం',
  'admin.feedback.colSubjectDetails': 'విషయం & వివరాలు',
  'admin.feedback.colDate': 'తేదీ',
  'admin.feedback.colStatus': 'స్థితి',
  'admin.feedback.colAction': 'పరిపాలనా చర్య',
  'admin.feedback.colCourseSession': 'కోర్సు & లైవ్ సెషన్',
  'admin.feedback.colRequestNote': 'అభ్యర్థన గమనిక / సందేశం',
  'admin.feedback.colActions': 'చర్యలు',
  'admin.feedback.emptyComplaints': 'ఇంకా విద్యార్థి అభిప్రాయం లేదా మద్దతు టిక్కెట్లు సమర్పించబడలేదు.',
  'admin.feedback.emptyNotes': 'ఇంకా విద్యార్థులు ఎవరూ సెషన్ నోట్స్ అభ్యర్థించలేదు.',
  'admin.feedback.attachment': 'జోడింపు {index}',
  'admin.feedback.replyResolve': 'సమాధానం / పరిష్కారం',
  'admin.feedback.notesSent': 'నోట్స్ పంపబడింది',
  'admin.feedback.fulfillReply': 'పూర్తి చేసి సమాధానం ఇవ్వండి',
  'admin.feedback.replyLabel': 'సమాధానం:',
  'admin.feedback.respondModalTitle': 'విద్యార్థి టిక్కెట్‌కు సమాధానం ఇవ్వండి',
  'admin.feedback.respondModalDesc': 'అభిప్రాయాన్ని అందించండి మరియు అధికారిక పరిష్కార సమాధానాన్ని పంపండి',
  'admin.feedback.attachedFiles': 'జోడించిన ఫైల్‌లు:',
  'admin.feedback.ticketStatusLabel': 'టిక్కెట్ స్థితి *',
  'admin.feedback.responseLabel': 'అధికారిక పరిపాలనా సమాధానం *',
  'admin.feedback.responsePlaceholder': 'విద్యార్థి కోసం పరిష్కార దశలు, సూచనలు లేదా సమాధానాలను వివరించండి...',
  'admin.feedback.saveDeliverBtn': 'సేవ్ చేసి సమాధానం పంపండి',
  'admin.feedback.statusReplied': 'సమాధానం ఇవ్వబడింది',
  'admin.feedback.statusResolved': 'పరిష్కరించబడింది',
  'admin.feedback.statusInProgress': 'ప్రగతిలో ఉంది',
  'admin.feedback.statusClosed': 'మూసివేయబడింది',
  'admin.feedback.statusOpen': 'తెరిచి ఉంది',
  'admin.feedback.notesModalTitle': 'సెషన్ నోట్స్ అభ్యర్థనను పూర్తి చేయండి',
  'admin.feedback.notesModalDesc': 'విద్యార్థికి Google Drive లింక్‌లు, స్లైడ్‌లు లేదా వ్రాతపూర్వక నోట్స్ అందించండి',
  'admin.feedback.sessionLabel': 'సెషన్:',
  'admin.feedback.studentRequestLabel': 'విద్యార్థి అభ్యర్థన:',
  'admin.feedback.notesReplyLabel': 'నోట్స్ వనరులు / అడ్మిన్ సమాధానం *',
  'admin.feedback.notesReplyPlaceholder': 'స్లైడ్‌లు, కోడ్ రిపోజిటరీ లింక్‌లు లేదా సెషన్ నోట్స్ సారాంశాన్ని చేర్చండి...',
  'admin.feedback.sendNotesBtn': 'విద్యార్థికి నోట్స్ పంపండి',

  'admin.reports.title': 'నివేదికలు & విశ్లేషణలు',
  'admin.reports.subtitle': 'విద్యార్థి పూర్తి డేటాను చూడటానికి మరియు CSV నివేదికలను డౌన్‌లోడ్ చేయడానికి ఏదైనా కోర్సును ఎంచుకోండి.',
  'admin.reports.downloadReport': 'నివేదికను డౌన్‌లోడ్ చేయండి',
  'admin.reports.courseReportsTitle': 'కోర్సు నివేదికలు ({count})',
  'admin.reports.selectCourseHint': 'నివేదికలు మరియు విశ్లేషణలను పరిశీలించడానికి కోర్సును ఎంచుకోండి',
  'admin.reports.loading': 'కోర్సులు మరియు కొలమానాలు లోడ్ అవుతున్నాయి...',
  'admin.reports.empty': 'కోర్సులు అందుబాటులో లేవు.',
  'admin.reports.studentsLabel': 'విద్యార్థులు',
  'admin.reports.enrolledCount': '{count} నమోదు',
  'admin.reports.submissionsLabel': 'సమర్పణలు',
  'admin.reports.deliveredCount': '{count} అందించబడింది',
  'admin.reports.examAttemptsLabel': 'పరీక్ష ప్రయత్నాలు',
  'admin.reports.recordedCount': '{count} నమోదైనవి',
  'admin.reports.certificatesLabel': 'సర్టిఫికెట్లు',
  'admin.reports.issuedCount': '{count} జారీ',
  'admin.reports.courseAnalytics': 'కోర్సు విశ్లేషణలు',
  'admin.reports.openReports': 'నివేదికలను తెరవండి',
  'admin.reports.allCourseExports': 'అన్ని కోర్సుల సంస్థాగత డేటా ఎగుమతులు',
  'admin.reports.allEnrollments': 'అన్ని నమోదులు ({count})',
  'admin.reports.allSubmissions': 'అన్ని సమర్పణలు ({count})',
  'admin.reports.allExams': 'అన్ని పరీక్షలు ({count})',
  'admin.reports.allAttendance': 'అన్ని హాజరు ({count})',
  'admin.reports.allCertificates': 'అన్ని సర్టిఫికెట్లు ({count})',
  'admin.reports.backToAll': 'అన్ని కోర్సులకు తిరిగి వెళ్ళండి',
  'admin.reports.downloadCsv': 'నివేదిక డౌన్‌లోడ్ (CSV)',
  'admin.reports.instructorPrefix': 'బోధకుడు: {name}',
  'admin.reports.verifiedApprovedCount': '{count} ధృవీకరించబడింది & ఆమోదించబడింది',
  'admin.reports.gradedByMentorsCount': '{count} మెంటర్ల ద్వారా మూల్యాంకనం చేయబడింది',
  'admin.reports.examPassRate': 'పరీక్ష ఉత్తీర్ణత రేటు',
  'admin.reports.attemptsPassedCount': '{passed} / {total} ప్రయత్నాలు ఉత్తీర్ణం',
  'admin.reports.officialCredentials': 'అధికారిక ఆధారాలు నమోదు చేయబడ్డాయి',
  'admin.reports.exportDatasetsTitle': 'వ్యక్తిగత కోర్సు డేటాసెట్లను ఎగుమతి చేయండి (CSV)',
  'admin.reports.recordsCount': '{count} రికార్డులు',
  'admin.reports.cardEnrollmentsTitle': 'కోర్సు విద్యార్థి నమోదులు',
  'admin.reports.cardEnrollmentsDesc': 'విద్యార్థి జాబితా, కళాశాల పేరు, విభాగం, చదువుతున్న సంవత్సరం, ఫోన్ మరియు ఆమోద స్థితి.',
  'admin.reports.downloadEnrollmentsCsv': 'నమోదుల CSV డౌన్‌లోడ్',
  'admin.reports.cardSubmissionsTitle': 'కోర్సు అసైన్‌మెంట్ సమర్పణలు',
  'admin.reports.cardSubmissionsDesc': 'విద్యార్థి పరిష్కారాలు, రిపోజిటరీ లింక్‌లు, సమర్పణ సమయం, మార్కులు మరియు మూల్యాంకన గమనికలు.',
  'admin.reports.downloadSubmissionsCsv': 'సమర్పణల CSV డౌన్‌లోడ్',
  'admin.reports.cardExamsTitle': 'కోర్సు పరీక్ష పనితీరు',
  'admin.reports.cardExamsDesc': 'విద్యార్థి MCQ పరీక్ష ప్రయత్నాలు, మొత్తం మార్కులు, శాతం, ఉత్తీర్ణత స్థితి మరియు సమయం.',
  'admin.reports.downloadExamsCsv': 'పరీక్షల CSV డౌన్‌లోడ్',
  'admin.reports.cardCertsTitle': 'కోర్సు సర్టిఫికెట్ల పంపిణీ',
  'admin.reports.cardCertsDesc': 'జారీ చేసిన అధికారిక సర్టిఫికెట్లు, సర్టిఫికెట్ సంఖ్యలు, గ్రహీతలు, తేదీలు మరియు ధృవీకరణ స్థితి.',
  'admin.reports.downloadCertsCsv': 'సర్టిఫికెట్ల CSV డౌన్‌లోడ్',

  'admin.courses.tabMain': 'ప్రధాన కోర్సు విభాగం',
  'admin.courses.tabPublished': 'ప్రచురించబడిన కోర్సులు',
  'admin.courses.noDraftTitle': 'ప్రధాన విభాగంలో డ్రాఫ్ట్ కోర్సులు లేవు',
  'admin.courses.noDraftPublishedDesc': 'ప్రచురించబడిన కోర్సుల విభాగంలో {count} కోర్సు(లు) లైవ్‌లో ఉన్నాయి. కొత్త డ్రాఫ్ట్ కోర్సును రూపొందించడానికి క్రింద క్లిక్ చేయండి.',
  'admin.courses.noDraftEmptyDesc': 'మీరు ఇంకా ఏ కోర్సులను రూపొందించలేదు. మీ స్వంత కోర్సును ప్రారంభించడానికి క్రింద క్లిక్ చేయండి.',
  'admin.courses.createNowBtn': 'ఇప్పుడే కోర్సు రూపొందించండి',
  'admin.courses.viewPublishedBtn': 'ప్రచురించబడిన కోర్సులను చూడండి ({count})',
  'admin.courses.noPublishedTitle': 'ఇంకా ప్రచురించబడిన కోర్సులు లేవు',
  'admin.courses.noPublishedDesc': 'మీరు ప్రధాన కోర్సు విభాగం నుండి కోర్సును ప్రచురించిన తర్వాత, అది స్వయంచాలకంగా ఇక్కడకు వస్తుంది మరియు విద్యార్థులకు కనిపిస్తుంది.',
  'admin.courses.goToMainBtn': 'ప్రధాన కోర్సు విభాగానికి వెళ్ళండి',
  'admin.courses.paidBadge': 'చెల్లింపు • ₹{price}',
  'admin.courses.freeBadge': 'ఉచితం',
  'admin.courses.curriculumLabel': 'పాఠ్యాంశం:',
  'admin.courses.modulesSessionsCount': '{modules} మాడ్యూళ్ళు • {sessions} సెషన్లు',
  'admin.courses.enrolledStudentsLabel': 'నమోదైన విద్యార్థులు:',
  'admin.courses.activeStudentsCount': '{count} క్రియాశీల విద్యార్థులు',
  'admin.courses.createdOnLabel': 'రూపొందించిన తేదీ:',
  'admin.courses.editCourseBtn': 'కోర్సును సవరించండి',
  'admin.courses.gradesBtn': 'గ్రేడ్లు',
  'admin.courses.leaderboardBtn': 'లీడర్‌బోర్డ్',
  'admin.courses.unpublishBtn': 'ప్రచురణ నిలిపివేయండి',
  'admin.courses.publishBtn': 'కోర్సును ప్రచురించండి',

  'admin.grades.backToCourses': 'కోర్సులకు తిరిగి వెళ్ళండి',
  'admin.grades.courseNotAssigned': 'కోర్సు కేటాయించబడలేదు',
  'admin.grades.courseNotAssignedDesc': 'మీకు కేటాయించిన కోర్సుల గ్రేడ్లను మాత్రమే మీరు చూడగలరు.',
  'admin.grades.returnMyCourses': 'నా కోర్సులకు తిరిగి వెళ్ళండి',
  'admin.grades.loadingCourse': 'కోర్సు లోడ్ అవుతోంది...',
  'admin.grades.gradesTabSubtitle': 'గ్రేడ్స్ ట్యాబ్ • విద్యార్థి పనితీరు & గ్రేడింగ్ సెట్టింగ్‌లు',
  'admin.grades.panelTitle': 'విద్యార్థి గ్రేడ్లు & వెయిటేజీ',
  'admin.grades.panelSubtitle': 'లేని భాగాలు స్వయంచాలకంగా బరువును పునఃపంపిణీ చేస్తాయి. కోర్సు పూర్తయ్యే వరకు ఫలితాలు తాత్కాలికంగా ఉంటాయి.',
  'admin.grades.gradingSettingsBtn': 'గ్రేడింగ్ సెట్టింగ్‌లు',
  'admin.grades.kpiEnrolledStudents': 'నమోదైన విద్యార్థులు',
  'admin.grades.finalizedCount': '{count} ఖరారైనవి',
  'admin.grades.kpiAverageScore': 'సగటు స్కోరు',
  'admin.grades.weightedScore': 'వెయిటెడ్ మొత్తం స్కోరు',
  'admin.grades.kpiPassingRate': 'ఉత్తీర్ణత రేటు',
  'admin.grades.meetingPassMark': '{passMark}% ఉత్తీర్ణత మార్కును {count} మంది సాధించారు',
  'admin.grades.kpiConfiguredWeights': 'నిర్దేశించిన వెయిటేజీలు',
  'admin.grades.weightsSummary': 'పరీక్ష {exams}% • అసైన్ {assignments}% • క్విజ్ {quizzes}% • హాజరు {attendance}%',
  'admin.grades.passMarkLabel': 'ఉత్తీర్ణత మార్కు: {passMark}%',
  'admin.grades.searchStudentPlaceholder': 'విద్యార్థి పేరు లేదా ఇమెయిల్ శోధించండి...',
  'admin.grades.allStatuses': 'అన్ని స్థితులు',
  'admin.grades.statusPassedOnly': 'ఉత్తీర్ణులైనవారు మాత్రమే',
  'admin.grades.statusFailedOnly': 'ఉత్తీర్ణత కంటే తక్కువ / F',
  'admin.grades.statusProvisional': 'తాత్కాలికం (ప్రగతిలో ఉంది)',
  'admin.grades.statusFinalized': 'ఖరారైనవి (కోర్సు పూర్తయింది)',
  'admin.grades.allGradeLetters': 'అన్ని గ్రేడ్ అక్షరాలు',
  'admin.grades.gradeOption': 'గ్రేడ్ {letter}',
  'admin.grades.calculating': 'విద్యార్థి గ్రేడ్లు లెక్కించబడుతున్నాయి...',
  'admin.grades.noMatchingTitle': 'సరిపోయే విద్యార్థి గ్రేడ్ రికార్డులు లేవు',
  'admin.grades.noMatchingDesc': 'ఈ కోర్సులో విద్యార్థులు చేరిన తర్వాత స్వయంచాలకంగా ఇక్కడ కనిపిస్తారు.',
  'admin.grades.colExam': 'పరీక్ష',
  'admin.grades.colQuizzes': 'క్విజ్‌లు',
  'admin.grades.colAttendance': 'హాజరు',
  'admin.grades.colFinalScore': 'తుది స్కోరు',
  'admin.grades.colGrade': 'గ్రేడ్',
  'admin.grades.notAttempted': 'ప్రయత్నించలేదు',
  'admin.grades.notCounted': 'లెక్కించబడలేదు',
  'admin.grades.attendFinalExam': 'తుది పరీక్షకు హాజరుకండి',
  'admin.grades.finalExamPending': 'తుది పరీక్ష పెండింగ్‌లో',
  'admin.grades.provisional': 'తాత్కాలికం',
  'admin.grades.modalTitle': 'గ్రేడింగ్ సెట్టింగ్‌లు',
  'admin.grades.modalDesc': 'భాగపు వెయిటేజీలు (మొత్తం 100% ఉండాలి), ఉత్తీర్ణత మార్కు మరియు గ్రేడ్ అక్షర పరిమితులను కాన్ఫిగర్ చేయండి.',
  'admin.grades.componentWeightsTitle': 'భాగపు వెయిటేజీలు (%)',
  'admin.grades.totalPercentLabel': 'మొత్తం: {total}% / 100%',
  'admin.grades.examsPct': 'పరీక్షలు (%)',
  'admin.grades.assignmentsPct': 'అసైన్‌మెంట్లు (%)',
  'admin.grades.quizzesPct': 'క్విజ్‌లు (%)',
  'admin.grades.attendancePct': 'హాజరు (%)',
  'admin.grades.gradeBandsTitle': 'గ్రేడ్ బ్యాండ్‌లు (కనీస స్కోరు %)',
  'admin.grades.resetDefaultsBtn': 'డిఫాల్ట్‌కు రీసెట్',
  'admin.grades.saveSettingsBtn': 'సెట్టింగ్‌లను సేవ్ చేయండి',

  'admin.assign.title': 'పాత్ర & కోర్సు కేటాయింపు',
  'admin.assign.subtitle': 'మీ యాక్సెస్ క్రమానికి అనుగుణంగా సిబ్బంది పాత్రలు మరియు కోర్సు అనుమతులను కేటాయించండి.',
  'admin.assign.tabInstructors': 'బోధకులు',
  'admin.assign.tabAdmins': 'అడ్మిన్లు',
  'admin.assign.tabSuperAdmins': 'సూపర్ అడ్మిన్లు',
  'admin.assign.adminsNote': 'అడ్మిన్లు తమకు కేటాయించిన కోర్సులను మాత్రమే నిర్వహిస్తారు.',
  'admin.assign.assignNewAdminBtn': 'కొత్త అడ్మిన్‌ను కేటాయించండి',
  'admin.assign.activeAdmins': 'క్రియాశీల అడ్మిన్లు',
  'admin.assign.courseScopedAdmins': 'కోర్సు-పరిమిత నిర్వాహకులు',
  'admin.assign.courseAssignments': 'కోర్సు కేటాయింపులు',
  'admin.assign.activeCourseAdminLinks': 'క్రియాశీల కోర్సు-అడ్మిన్ లింక్‌లు',
  'admin.assign.eligibleUsers': 'అర్హత కలిగిన వినియోగదారులు',
  'admin.assign.studentsInstructorsAvailable': 'విద్యార్థులు & బోధకులు అందుబాటులో ఉన్నారు',
  'admin.assign.searchAdminsPlaceholder': 'పేరు, ఇమెయిల్, విభాగం ద్వారా శోధించండి...',
  'admin.assign.loadingAdmins': 'అడ్మిన్ కేటాయింపులు లోడ్ అవుతున్నాయి...',
  'admin.assign.noAdminsTitle': 'అడ్మిన్లు ఎవరూ లేరు',
  'admin.assign.noAdminsDesc': 'వినియోగదారుని ప్రోత్సహించి కోర్సులను కేటాయించడానికి "కొత్త అడ్మిన్‌ను కేటాయించండి" ఉపయోగించండి.',
  'admin.assign.noCoursesAssignedYet': 'ఇంకా కోర్సులు కేటాయించబడలేదు',
  'admin.assign.manageCoursesCount': 'కోర్సులను నిర్వహించండి ({count})',
  'admin.assign.revokeRoleBtn': 'పాత్రను రద్దు చేయండి',
  'admin.assign.masterOnlyTitle': 'మాస్టర్ అడ్మిన్ నియంత్రణలు మాత్రమే',
  'admin.assign.masterOnlyDesc': 'సూపర్ అడ్మిన్లకు అన్ని కోర్సులలో పూర్తి యాక్సెస్ ఉంటుంది. మాస్టర్ అడ్మిన్ యాక్సెస్‌ను ఇక్కడి నుండి మార్చలేరు.',
  'admin.assign.assignSuperAdminBtn': 'సూపర్ అడ్మిన్‌ను కేటాయించండి',
  'admin.assign.activeSuperAdmins': 'క్రియాశీల సూపర్ అడ్మిన్లు',
  'admin.assign.fullAccessStaff': 'పూర్తి యాక్సెస్ సిబ్బంది',
  'admin.assign.eligibleSaDesc': 'అడ్మిన్లు, బోధకులు & విద్యార్థులు',
  'admin.assign.searchSaPlaceholder': 'పేరు లేదా ఇమెయిల్ ద్వారా శోధించండి...',
  'admin.assign.loadingSa': 'సూపర్ అడ్మిన్లు లోడ్ అవుతున్నారు...',
  'admin.assign.noSaTitle': 'సూపర్ అడ్మిన్లు కేటాయించబడలేదు',
  'admin.assign.noSaDesc': 'వినియోగదారుని ప్రోత్సహించడానికి "సూపర్ అడ్మిన్‌ను కేటాయించండి" ఉపయోగించండి.',
  'admin.assign.modalAssignAdminTitle': 'కొత్త అడ్మిన్ & కోర్సులను కేటాయించండి',
  'admin.assign.step1SelectUser': '1. వినియోగదారుని ఎంచుకోండి (విద్యార్థులు & బోధకులు)',
  'admin.assign.searchNameEmailPlaceholder': 'పేరు లేదా ఇమెయిల్ ద్వారా శోధించండి...',
  'admin.assign.noEligibleUsers': 'అర్హత గల వినియోగదారులు లేరు.',
  'admin.assign.step2AssignCourses': '2. కోర్సులను కేటాయించండి ({count} ఎంచుకోబడ్డాయి)',
  'admin.assign.confirmAssignAdminBtn': 'అడ్మిన్ కేటాయింపును నిర్ధారించండి',
  'admin.assign.assigning': 'కేటాయిస్తోంది...',
  'admin.assign.modalManageAdminTitle': 'కోర్సులను నిర్వహించండి — {name}',
  'admin.assign.modalManageAdminDesc': 'ఈ అడ్మిన్ నిర్వహించడానికి మరియు వీక్షించడానికి అనుమతించబడిన కోర్సులను ఎంచుకోండి.',
  'admin.assign.saveCourseAssignmentsBtn': 'కోర్సు కేటాయింపులను సేవ్ చేయండి',
  'admin.assign.saving': 'సేవ్ చేస్తోంది...',
  'admin.assign.modalAssignSaTitle': 'సూపర్ అడ్మిన్‌ను కేటాయించండి',
  'admin.assign.modalAssignSaDesc': 'అన్ని కోర్సులలో సూపర్ అడ్మిన్ అధికారాలను మంజూరు చేయడానికి ఒక వినియోగదారుని ఎంచుకోండి.',
  'admin.assign.confirmSaBtn': 'సూపర్ అడ్మిన్‌ను నిర్ధారించండి',
  'admin.assign.modalRevokeTitle': '{role} అధికారాలను రద్దు చేయండి',
  'admin.assign.confirmRevokeQ': 'మీరు ఖచ్చితంగా {role} యాక్సెస్‌ను రద్దు చేయాలనుకుంటున్నారా?',
  'admin.assign.confirmRevokeDesc': '{name} విద్యార్థి పాత్రకు మార్చబడతారు మరియు వారికి కేటాయించిన కోర్సులన్నీ తీసివేయబడతాయి.',
  'admin.assign.confirmRevokeBtn': 'పాత్ర రద్దును నిర్ధారించండి',
  'admin.assign.revoking': 'రద్దు చేస్తోంది...',

  'admin.instructors.embeddedDesc': 'మీకు కేటాయించిన కోర్సులకు బోధకులను నియమించండి లేదా కోర్సు అభ్యర్థనలను సమీక్షించండి.',
  'admin.instructors.restrictedDesc': 'సభ్యులను బోధకులుగా ప్రోత్సహించి పాఠ్యాంశ కేటాయింపులను కాన్ఫిగర్ చేయండి.',
  'admin.instructors.promoteBtn': 'బోధకుడిగా ప్రోత్సహించండి',
  'admin.instructors.title': 'బోధకుడు & ఫ్యాకల్టీ నిర్వహణ',
  'admin.instructors.subtitle': 'సభ్యులను బోధకులుగా ప్రోత్సహించండి, కోర్సు కేటాయింపులు మరియు యాక్సెస్‌ను నిర్వహించండి.',
  'admin.instructors.kpiActiveInstructors': 'క్రియాశీల బోధకులు',
  'admin.instructors.kpiAuthorizedFaculty': 'అధీకృత ఫ్యాకల్టీ సభ్యులు',
  'admin.instructors.kpiAssignedCourses': 'కేటాయించిన కోర్సులు',
  'admin.instructors.kpiWithFaculty': 'ఫ్యాకల్టీ ఉన్న పాఠ్యాంశాలు',
  'admin.instructors.kpiEligibleStudents': 'అర్హత గల విద్యార్థులు',
  'admin.instructors.kpiAvailablePromote': 'బోధకుడిగా ప్రోత్సహించడానికి సిద్ధం',
  'admin.instructors.tabActiveFaculty': 'క్రియాశీల ఫ్యాకల్టీ ({count})',
  'admin.instructors.tabRequests': 'కోర్సు కేటాయింపు అభ్యర్థనలు',
  'admin.instructors.searchPlaceholder': 'పేరు, ఇమెయిల్, విభాగం ద్వారా శోధించండి...',
  'admin.instructors.emptySearch': 'మీ శోధనకు సరిపోయే బోధకులు లేరు.',
  'admin.instructors.emptyList': 'ఇంకా బోధకులు ఎవరూ నియమించబడలేదు.',
  'admin.instructors.emptyDesc': 'నమోదైన సభ్యుడిని బోధకుడిగా ఎంచుకోవడానికి పైన క్లిక్ చేయండి.',
  'admin.instructors.assignedCoursesCount': 'కేటాయించిన కోర్సులు ({count})',
  'admin.instructors.noCoursesYet': 'ఇంకా కోర్సులు కేటాయించబడలేదు. యాక్సెస్ ఇవ్వడానికి "కోర్సులను కేటాయించండి" క్లిక్ చేయండి.',
  'admin.instructors.assignCoursesBtn': 'కోర్సులను కేటాయించండి',
  'admin.instructors.requestsHeading': 'పెండింగ్ & గత కోర్సు కేటాయింపు అభ్యర్థనలు',
  'admin.instructors.requestsDesc': 'కోర్సుల బోధన కోసం అభ్యర్థిస్తున్న బోధకులు.',
  'admin.instructors.totalRequests': 'మొత్తం అభ్యర్థనలు:',
  'admin.instructors.noRequestsTitle': 'ఇంకా కోర్సు కేటాయింపు అభ్యర్థనలు లేవు.',
  'admin.instructors.noRequestsDesc': 'ఫ్యాకల్టీ సభ్యులు డ్యాష్‌బోర్డ్ నుండి అభ్యర్థించినప్పుడు అవి ఆమోదం కోసం ఇక్కడ కనిపిస్తాయి.',
  'admin.instructors.courseRequested': 'కోరిన కోర్సు:',
  'admin.instructors.anyAvailableCourse': 'అందుబాటులో ఉన్న ఏదైనా కోర్సు',
  'admin.instructors.requestedOn': 'అభ్యర్థించిన తేదీ {date}',
  'admin.instructors.reviewedOn': 'సమీక్షించిన తేదీ {date}',
  'admin.instructors.approveBtn': 'ఆమోదించండి',
  'admin.instructors.rejectBtn': 'తిరస్కరించండి',
  'admin.instructors.processing': 'ప్రాసెస్ అవుతోంది...',
  'admin.instructors.approvedAssigned': 'ఆమోదించబడింది & కేటాయించబడింది',
  'admin.instructors.modalPromoteTitle': 'సభ్యుడిని బోధకుడి పాత్రకు ప్రోత్సహించండి',
  'admin.instructors.modalPromoteDesc': 'బోధకుడిగా ప్రోత్సహించడానికి నమోదైన విద్యార్థిని ఎంచుకోండి.',
  'admin.instructors.step1SelectStudent': '1. విద్యార్థి సభ్యుడిని ఎంచుకోండి',
  'admin.instructors.searchStudentsPlaceholder': 'పేరు లేదా ఇమెయిల్ ద్వారా శోధించండి...',
  'admin.instructors.noEligibleStudents': 'అర్హత గల విద్యార్థులు లేరు.',
  'admin.instructors.step2AssignOptional': '2. కోర్సులను కేటాయించండి (ఐచ్ఛికం)',
  'admin.instructors.noCoursesAvailable': 'కోర్సులు అందుబాటులో లేవు.',
  'admin.instructors.promoteConfirmBtn': 'బోధకుడిగా ప్రోత్సహించండి',
  'admin.instructors.promoting': 'ప్రోత్సహిస్తోంది...',
  'admin.instructors.modalAssignTitle': 'కోర్సులను కేటాయించండి: {name}',
  'admin.instructors.modalAssignDesc': 'ఈ బోధకుడు బోధించడానికి మరియు మూల్యాంకనం చేయడానికి అనుమతించబడిన కోర్సులను ఎంచుకోండి.',
  'admin.instructors.noCoursesCreated': 'ఇంకా కోర్సులు రూపొందించబడలేదు.',
  'admin.instructors.saveAssignmentsBtn': 'కేటాయింపులను సేవ్ చేయండి',
  'admin.instructors.modalRevokeTitle': 'బోధకుడి అధికారాలను రద్దు చేయండి',
  'admin.instructors.modalRevokeQ': 'మీరు ఖచ్చితంగా బోధకుడి స్థితిని రద్దు చేయాలనుకుంటున్నారా?',
  'admin.instructors.modalRevokeDesc': '{name} విద్యార్థి పాత్రకు మార్చబడతారు మరియు కోర్సు కేటాయింపులన్నీ తొలగించబడతాయి.',

  'staff.assignments.title': 'అసైన్‌మెంట్ మేనేజర్',
  'staff.assignments.subtitle': 'కోర్సు వారీగా అసైన్‌మెంట్‌లను చూడండి, గ్రేడింగ్ నియమాలను సెట్ చేయండి మరియు విద్యార్థి సమర్పణలను సమీక్షించండి.',
  'staff.assignments.reviewAllSubs': 'అన్ని సమర్పణలను సమీక్షించండి',
  'staff.assignments.newAssignmentBtn': 'కొత్త అసైన్‌మెంట్',
  'staff.assignments.selectCourseCount': 'కోర్సును ఎంచుకోండి ({count})',
  'staff.assignments.selectCourseHint': 'దాని అసైన్‌మెంట్లు మరియు సమర్పణలను చూడటానికి కోర్సు కార్డుపై క్లిక్ చేయండి',
  'staff.assignments.noCoursesEmpty': 'ఇంకా కోర్సులు రూపొందించబడలేదు. ముందుగా కోర్సును రూపొందించండి.',
  'staff.assignments.assignmentsLabel': 'అసైన్‌మెంట్లు',
  'staff.assignments.pendingReviewCount': '● {count} సమీక్ష పెండింగ్‌లో',
  'staff.assignments.allEvaluated': 'అన్నీ మూల్యాంకనం చేయబడ్డాయి',
  'staff.assignments.viewAssignments': 'అసైన్‌మెంట్‌లను చూడండి',
  'staff.assignments.backAllCourses': 'అన్ని కోర్సులకు తిరిగి వెళ్ళండి',
  'staff.assignments.courseAuditBtn': 'కోర్సు ఆడిట్ & సర్టిఫికేషన్',
  'staff.assignments.addToCourseBtn': 'కోర్సుకు అసైన్‌మెంట్ జోడించండి',
  'staff.assignments.courseAssignmentsHeading': 'ఈ కోర్సు అసైన్‌మెంట్లు ({count})',
  'staff.assignments.emptyCourseAssignments': 'ఈ కోర్సుకు ఇంకా అసైన్‌మెంట్లు రూపొందించబడలేదు.',
  'staff.assignments.maxMarksBadge': 'గరిష్ట మార్కులు: {max} (ఉత్తీర్ణత: {pass})',
  'staff.assignments.duePrefix': '• గడువు: {date}',
  'staff.assignments.submissionsLogged': '• {count} సమర్పణలు',
  'staff.assignments.subsUnderCourseHeading': 'ఈ కోర్సు కింద సమర్పణలు ({count})',
  'staff.assignments.emptyCourseSubs': 'ఈ కోర్సుకు ఇంకా విద్యార్థి సమర్పణలు రాలేదు.',
  'staff.assignments.colAssignment': 'అసైన్‌మెంట్',
  'staff.assignments.colSolution': 'సమర్పించిన పరిష్కారం',
  'staff.assignments.colStatusScore': 'స్థితి & స్కోరు',
  'staff.assignments.reEvaluate': 'తిరిగి మూల్యాంకనం',
  'staff.assignments.gradeSubmission': 'గ్రేడ్ ఇవ్వండి',
  'staff.assignments.gradeModalTitle': 'అసైన్‌మెంట్ సమర్పణకు గ్రేడ్ ఇవ్వండి',
  'staff.assignments.studentSubmissionLabel': 'విద్యార్థి సమర్పణ:',
  'staff.assignments.noContent': 'కంటెంట్ అందించబడలేదు',
  'staff.assignments.marksLabel': 'పొందిన మార్కులు (100 కు) *',
  'staff.assignments.feedbackLabel': 'మెంటర్ ఫీడ్‌బ్యాక్ & సమీక్ష గమనికలు',
  'staff.assignments.feedbackPlaceholder': 'విద్యార్థి కోసం నిర్మాణాత్మక మూల్యాంకన గమనికలను వ్రాయండి...',
  'staff.assignments.savePostGradeBtn': 'సేవ్ చేసి గ్రేడ్ పోస్ట్ చేయండి',
  'staff.assignments.createModalTitle': 'కొత్త సాంకేతిక అసైన్‌మెంట్ రూపొందించండి',
  'staff.assignments.createModalDesc': 'సూచనలు, గడువు తేదీలు మరియు స్కోరింగ్ నియమాలను ప్రచురించండి',
  'staff.assignments.associatedCourseLabel': 'సంబంధిత కోర్సు *',
  'staff.assignments.titleLabel': 'అసైన్‌మెంట్ శీర్షిక *',
  'staff.assignments.titlePlaceholder': 'ఉదా. రెస్పాన్సివ్ పోర్ట్‌ఫోలియో పేజీని నిర్మించండి',
  'staff.assignments.descLabel': 'వివరణ & లక్ష్యాలు *',
  'staff.assignments.maxMarksLabel': 'గరిష్ట మార్కులు *',
  'staff.assignments.passingMarksLabel': 'ఉత్తీర్ణత మార్కులు *',
  'staff.assignments.dueDateLabel': 'గడువు తేదీ *',
  'staff.assignments.publishAssignmentBtn': 'అసైన్‌మెంట్ ప్రచురించండి',

  'staff.exams.title': 'పరీక్షల నిర్వహణ',
  'staff.exams.subtitle': 'బహుళ-ఎంపిక పరీక్షలను రూపొందించండి, విద్యార్థి ప్రయత్నాలను సమీక్షించండి మరియు ఉత్తీర్ణత నియమాలను నిర్వహించండి.',
  'staff.exams.createExamBtn': 'పరీక్షను రూపొందించండి',
  'staff.exams.noCoursesEmpty': 'కోర్సులు అందుబాటులో లేవు. పరీక్షలను కాన్ఫిగర్ చేయడానికి ముందుగా కోర్సును రూపొందించండి.',
  'staff.exams.categoryPrefix': 'వర్గం: {category}',
  'staff.exams.noPublishedExam': 'ప్రచురించబడిన పరీక్ష లేదు',
  'staff.exams.publishedActive': 'ప్రచురించబడిన పరీక్ష క్రియాశీలకంగా ఉంది',
  'staff.exams.noExamsForCourse': '"{course}" కోసం ఇంకా పరీక్షలు కాన్ఫిగర్ చేయబడలేదు.',
  'staff.exams.createForCourseBtn': 'ఈ కోర్సు కోసం పరీక్షను రూపొందించండి',
  'staff.exams.durationMins': '{mins} నిమిషాలు',
  'staff.exams.passRule': 'ఉత్తీర్ణత: {pct}% ({pass} / {total} మార్కులు)',
  'staff.exams.maxAttempts': 'గరిష్ట ప్రయత్నాలు: {max}',
  'staff.exams.windowLabel': 'సమయ విండో:',
  'staff.exams.immediate': 'తక్షణమే',
  'staff.exams.noDeadline': 'గడువు లేదు',
  'staff.exams.attemptsSummary': 'మొత్తం ప్రయత్నాలు: {total} ({passed} ఉత్తీర్ణత)',
  'staff.exams.manageQuestionsBtn': 'ప్రశ్నలను నిర్వహించండి',
  'staff.exams.resultsBtn': 'ఫలితాలు ({count})',
  'staff.exams.unpublishBtn': 'ప్రచురణ ఆపండి',
  'staff.exams.publishBtn': 'ప్రచురించండి',
  'staff.exams.editBtn': 'సవరించండి',
  'staff.exams.addQuestionsFirst': 'ముందుగా ప్రశ్నలను జోడించండి',

  'staff.live.title': 'లైవ్ సెషన్ నిర్వహణ',
  'staff.live.subtitle': 'లైవ్ వీడియో సెషన్లను షెడ్యూల్ చేయండి, విద్యార్థులకు నోటిఫికేషన్లు పంపండి మరియు హాజరును ట్రాక్ చేయండి.',
  'staff.live.scheduleBtn': 'లైవ్ సెషన్ షెడ్యూల్ చేయండి',
  'staff.live.retryBtn': 'మళ్లీ ప్రయత్నించండి',
  'staff.live.emptyTitle': 'ఇంకా లైవ్ సెషన్లు షెడ్యూల్ చేయబడలేదు',
  'staff.live.emptyDesc': 'కోర్సును ఎంచుకోవడానికి, మీటింగ్ లింక్ సెట్ చేయడానికి మరియు విద్యార్థులకు తెలియజేయడానికి పైన క్లిక్ చేయండి.',
  'staff.live.testLinkBtn': 'లింక్ పరీక్షించండి',
  'staff.live.fixLinkBtn': 'లింక్ సరిచేయండి',
  'staff.live.endSessionBtn': 'సెషన్ ముగించండి',
  'staff.live.attendanceBtn': 'హాజరు',
  'staff.live.modalCreateTitle': 'లైవ్ సెషన్ షెడ్యూల్ చేయండి',
  'staff.live.modalEditTitle': 'లైవ్ సెషన్ సవరించండి',
  'staff.live.modalDesc': 'కోర్సు, తేదీ, సమయం మరియు వీడియో కాన్ఫరెన్స్ లింక్ సెట్ చేయండి',
  'staff.live.noCoursesWarning': 'కోర్సులు లేవు. ముందుగా కోర్సుల విభాగంలో కోర్సును ప్రచురించండి.',
  'staff.live.publishedActiveTag': '(ప్రచురించబడింది & క్రియాశీలం)',
  'staff.live.notifyHint': 'ఈ కోర్సులో నమోదైన విద్యార్థులందరూ వెంటనే ప్రకటన నోటిఫికేషన్‌ను అందుకుంటారు.',
  'staff.live.sessionTitleLabel': 'సెషన్ శీర్షిక *',
  'staff.live.sessionTitlePlaceholder': 'ఉదా. లైవ్ Q&A మరియు ఫుల్ స్టాక్ వర్క్‌షాప్',
  'staff.live.agendaLabel': 'సెషన్ ఎజెండా / వివరణ',
  'staff.live.agendaPlaceholder': 'కవర్ చేయబడిన అంశాలు, చేరే ముందు సమీక్షించాల్సిన విషయాలు...',
  'staff.live.scheduledDateLabel': 'షెడ్యూల్ చేసిన తేదీ *',
  'staff.live.platformLabel': 'మీటింగ్ ప్లాట్‌ఫారమ్ *',
  'staff.live.startTimeLabel': 'ప్రారంభ సమయం *',
  'staff.live.endTimeLabel': 'ముగింపు సమయం *',
  'staff.live.meetingLinkLabel': 'మీటింగ్ లింక్ URL ({platform}) *',
  'staff.live.scheduleMasterclassBtn': 'సెషన్ షెడ్యూల్ చేయండి',

  'staff.attendance.title': 'లైవ్ హాజరు జాబితా',
  'staff.attendance.subtitle': 'కోర్సు లేదా సెషన్ ద్వారా హాజరును ఫిల్టర్ చేయండి, CSV ఎగుమతి చేయండి మరియు విద్యార్థి హాజరును గుర్తించండి.',
  'staff.attendance.downloadCsvBtn': 'హాజరు డౌన్‌లోడ్ (CSV)',
  'staff.attendance.saveSheetBtn': 'హాజరు షీట్ సేవ్ చేయండి',
  'staff.attendance.savedMsg': 'హాజరు మార్పులు డేటాబేస్‌లో విజయవంతంగా నమోదు చేయబడ్డాయి!',
  'staff.attendance.filterCourse': 'కోర్సు ద్వారా ఫిల్టర్',
  'staff.attendance.filterSession': 'లైవ్ సెషన్ ద్వారా ఫిల్టర్',
  'staff.attendance.allSessionsInCourse': 'కోర్సులోని అన్ని సెషన్లు',
  'staff.attendance.activeRosterSession': 'క్రియాశీల సెషన్',
  'staff.attendance.noneSelected': 'ఏదీ ఎంచుకోబడలేదు',
  'staff.attendance.presentOfTotal': '{present} / {total} హాజరు',
  'staff.attendance.colName': 'విద్యార్థి పేరు',
  'staff.attendance.colEmail': 'ఇమెయిల్',
  'staff.attendance.colCollege': 'కళాశాల',
  'staff.attendance.colStatus': 'ప్రస్తుత హాజరు స్థితి',
  'staff.attendance.colQuickMark': 'త్వరిత గుర్తింపు',
  'staff.attendance.noStudents': 'ప్లాట్‌ఫారమ్‌లో నమోదైన విద్యార్థులు ఎవరూ లేరు.',
  'staff.attendance.selectSessionPrompt': 'హాజరును గుర్తించడానికి దయచేసి పైన ఒక నిర్దిష్ట లైవ్ సెషన్‌ను ఎంచుకోండి.',

  'admin.certTemplates.title': 'సర్టిఫికెట్ టెంప్లేట్లు',
  'admin.certTemplates.subtitle': 'ఖాళీ 3:2 PNG లేదా JPG సర్టిఫికెట్ డిజైన్లను అప్‌లోడ్ చేయండి. కోర్సులు ఏదైనా అప్‌లోడ్ చేసిన టెంప్లేట్‌ను ఎంచుకోవచ్చు లేదా డిఫాల్ట్ సర్టిఫికెట్‌ను ఉంచవచ్చు.',
  'admin.certTemplates.uploadBtn': 'టెంప్లేట్ అప్‌లోడ్ చేయండి',
  'admin.certTemplates.replaceBtn': 'ఫైల్‌ను మార్చండి',
  'admin.certTemplates.formatRulePrefix': 'టెంప్లేట్ ఫార్మాట్ నియమం:',
  'admin.certTemplates.formatRuleFormat': 'PNG లేదా JPG మాత్రమే',
  'admin.certTemplates.formatRuleRatio': '3:2 నిష్పత్తి',
  'admin.certTemplates.formatRuleMid': '(సిఫార్సు చేయబడినది',
  'admin.certTemplates.formatRuleSize': '1536 × 1024 px',
  'admin.certTemplates.formatRuleSuffix': '±2% వ్యత్యాసం), స్థిర టెక్స్ట్ స్థానాలకు సరిపోయే ఖాళీ బ్యాక్‌గ్రౌండ్.',
  'admin.certTemplates.uploadedHeading': 'అప్‌లోడ్ చేసిన టెంప్లేట్లు ({count})',
  'admin.certTemplates.searchPlaceholder': 'అప్‌లోడ్ చేసిన టెంప్లేట్లను శోధించండి...',
  'admin.certTemplates.loading': 'టెంప్లేట్లు లోడ్ అవుతున్నాయి...',
  'admin.certTemplates.empty': 'ఇంకా టెంప్లేట్లు ఏవీ అప్‌లోడ్ కాలేదు. పైన 1536×1024 PNG/JPG సర్టిఫికెట్‌ను అప్‌లోడ్ చేయండి లేదా కోర్సులను డిఫాల్ట్ సర్టిఫికెట్‌లో ఉంచండి.',
  'admin.certTemplates.noMatch': '"{query}" కు సరిపోలే టెంప్లేట్లు లేవు.',
  'admin.certTemplates.nameLabel': 'టెంప్లేట్ పేరు *',
  'admin.certTemplates.namePlaceholder': 'ఉదా. Cloud Bootcamp 2026 సర్టిఫికెట్',
  'admin.certTemplates.baseLayoutNote': 'ప్రామాణిక లేఅవుట్‌లో ఖాళీ 1536x1024 టెంప్లేట్‌ను అప్‌లోడ్ చేయండి. పేరు, కోర్సు, తేదీ, గ్రేడ్, స్థలం మరియు సర్టిఫికెట్ నంబర్ స్వయంచాలకంగా జోడించబడతాయి.',
  'admin.certTemplates.saveNameBtn': 'పేరు సేవ్ చేయండి',
  'admin.certTemplates.samplePreviewTitle': 'నమూనా సర్టిఫికెట్ ప్రివ్యూ',
  'admin.certTemplates.pdfRenderBadge': 'PDF ప్రివ్యూ',
  'admin.certTemplates.testLongSample': 'చాలా పొడవైన పేరు & కోర్సును పరీక్షించండి',
  'admin.certTemplates.renderingPreview': 'PDF నమూనా ప్రివ్యూ లోడ్ అవుతోంది...',
  'admin.certTemplates.previewReplaceTitle': 'సేవ్ చేయడానికి ముందు రీప్లేస్‌మెంట్ టెంప్లేట్‌ను ప్రివ్యూ చేయండి',
  'admin.certTemplates.previewUploadTitle': 'సేవ్ చేయడానికి ముందు అప్‌లోడ్ చేసిన టెంప్లేట్‌ను ప్రివ్యూ చేయండి',
  'admin.certTemplates.previewModalDesc': '{width} × {height} px (3:2 నిష్పత్తి) ధృవీకరించబడింది. సేవ్ చేయడానికి ముందు నమూనా స్థానాన్ని సమీక్షించండి.',
  'admin.certTemplates.confirmSaveBtn': 'నిర్ధారించి టెంప్లేట్ సేవ్ చేయండి',
  'admin.certTemplates.deleteModalTitle': 'సర్టిఫికెట్ టెంప్లేట్‌ను తొలగించండి',
  'admin.certTemplates.deleteModalDesc': '"{name}" తొలగింపును నిర్ధారించండి',
  'admin.certTemplates.deleteTemplateBtn': 'టెంప్లేట్‌ను తొలగించండి',
  'admin.certTemplates.checkingLinked': 'లింక్ చేసిన కోర్సులను తనిఖీ చేస్తోంది...',
  'admin.certTemplates.deleteConfirmQ': 'మీరు ఖచ్చితంగా "{name}" ను తొలగించాలనుకుంటున్నారా?',
  'admin.certTemplates.linkedCoursesWarn': 'ప్రస్తుతం {count} కోర్సు(లు) ఈ టెంప్లేట్‌ను ఉపయోగిస్తున్నాయి మరియు తొలగించిన తర్వాత డిఫాల్ట్ సర్టిఫికెట్ డిజైన్‌కు మారుతాయి.',
  'admin.certTemplates.issuedCertsWarn': 'ఆ కోర్సులకు {count} జారీ చేసిన సర్టిఫికెట్(లు) ఉన్నాయి.',

  'admin.certs.title': 'సర్టిఫికెట్ జారీ & పంపిణీ',
  'admin.certs.subtitle': 'విద్యార్థి పూర్తిని సమీక్షించి కోర్సు సర్టిఫికెట్లను జారీ చేయండి మరియు సర్టిఫికెట్ ఇమెయిల్‌లను పంపండి.',
  'admin.certs.filterAll': 'అన్ని అర్హత పత్రాలు',
  'admin.certs.filterWorkshops': 'వర్క్‌షాప్ సర్టిఫికెట్లు',
  'admin.certs.filterCourse': 'కోర్సు: {title}',
  'admin.certs.issuedBadge': 'జారీ చేసినవి: {count}',
  'admin.certs.thresholdTitle': 'ఎంచుకున్న కోర్సు కోసం ఫోర్స్ ఇష్యూ అర్హత నియమం',
  'admin.certs.thresholdDesc': '100% పూర్తి చేయని విద్యార్థులకు ఫోర్స్ ఇష్యూ ప్రారంభించడానికి కనీస పూర్తి లేదా ఉత్తీర్ణత మార్కు % సెట్ చేయండి. (డిఫాల్ట్: 50%)',
  'admin.certs.minPctLabel': 'కనీస %:',
  'admin.certs.saveRuleBtn': 'నియమాన్ని సేవ్ చేయండి',
  'admin.certs.savedLabel': 'సేవ్ చేయబడింది',
  'admin.certs.bulkGenEmailTitle': 'బల్క్ సర్టిఫికెట్ తయారీ & ఇమెయిల్ సారాంశం',
  'admin.certs.bulkEmailTitle': 'బల్క్ సర్టిఫికెట్ ఇమెయిల్ సారాంశం',
  'admin.certs.bulkGenTitle': 'బల్క్ సర్టిఫికెట్ తయారీ సారాంశం',
  'admin.certs.succeededBadge': '{count} విజయవంతం',
  'admin.certs.failedBadge': '{count} విఫలం',
  'admin.certs.templateUsedBatch': 'బ్యాచ్ కోసం ఉపయోగించిన టెంప్లేట్:',
  'admin.certs.batchIdLabel': 'బ్యాచ్ ID:',
  'admin.certs.retryFailedBtn': 'విఫలమైన వాటిని మాత్రమే మళ్లీ ప్రయత్నించండి ({count})',
  'admin.certs.noEmailTag': '(ఇమెయిల్ లేదు)',
  'admin.certs.certPrefix': 'సర్టిఫికెట్:',
  'admin.certs.emailPrefix': 'ఇమెయిల్:',
  'admin.certs.statusSuccess': 'విజయం',
  'admin.certs.statusFailed': 'విఫలం',
  'admin.certs.activeIssuedHeading': 'క్రియాశీల జారీ చేసిన సర్టిఫికెట్లు',
  'admin.certs.bulkEmailSelectedBtn': 'ఎంచుకున్న వాటికి బల్క్ ఇమెయిల్ ({count})',
  'admin.certs.totalCount': 'మొత్తం: {count}',
  'admin.certs.colCertId': 'సర్టిఫికెట్ ID',
  'admin.certs.colStudent': 'విద్యార్థి',
  'admin.certs.colProgram': 'ప్రోగ్రామ్ / కోర్సు',
  'admin.certs.colScore': 'మొత్తం స్కోరు',
  'admin.certs.colIssueDate': 'జారీ తేదీ',
  'admin.certs.colStatusType': 'స్థితి & రకం',
  'admin.certs.emptyIssued': 'ఈ ఎంపికకు సర్టిఫికెట్లు ఏవీ జారీ కాలేదు.',
  'admin.certs.publicVerifyUrl': 'పబ్లిక్ ధృవీకరణ URL',
  'admin.certs.courseTag': 'కోర్సు',
  'admin.certs.workshopTag': 'వర్క్‌షాప్',
  'admin.certs.activeIssuedBadge': 'క్రియాశీలం & జారీ అయింది',
  'admin.certs.revokedBadge': 'రద్దు చేయబడింది',
  'admin.certs.forceIssuedBadge': 'ఫోర్స్ ఇష్యూ',
  'admin.certs.downloadPdfBtn': 'PDF డౌన్‌లోడ్ చేయండి',
  'admin.certs.sendResendBtn': 'ఇమెయిల్ పంపండి / మళ్లీ పంపండి',
  'admin.certs.revokeBtn': 'రద్దు చేయండి',
  'admin.certs.progressDispatchTitle': 'నమోదైన విద్యార్థుల కోర్సు పురోగతి & బల్క్ సర్టిఫికెట్ పంపిణీ',
  'admin.certs.progressDispatchDesc': 'అర్హులైన విద్యార్థులను ఎంచుకుని, బ్యాచ్ కోసం ఒక టెంప్లేట్ ఎంచుకుని PDF సర్టిఫికెట్లను జారీ చేయండి లేదా ఇమెయిల్ పంపండి.',
  'admin.certs.defaultTemplateOption': 'డిఫాల్ట్ అకాడమీ టెంప్లేట్',
  'admin.certs.templateOption': 'టెంప్లేట్: {name} ({layout})',
  'admin.certs.clearSelectionBtn': 'ఎంపికను క్లియర్ చేయండి',
  'admin.certs.selectAllEligibleBtn': 'అర్హులైన అందరినీ ఎంచుకోండి ({count})',
  'admin.certs.generateOnlyBtn': 'తయారు మాత్రమే ({count})',
  'admin.certs.generateEmailBtn': 'తయారు చేసి ఇమెయిల్ పంపండి ({count})',
  'admin.certs.batchTplNotice': 'ప్రతి విద్యార్థి వారి కోర్సుకు కేటాయించిన సర్టిఫికెట్ టెంప్లేట్‌ను ఉపయోగిస్తారు; కోర్సుకు లేనప్పుడు మాత్రమే ఎంచుకున్న టెంప్లేట్ వర్తిస్తుంది.',
  'admin.certs.simulateFailDev': 'ఇమెయిల్ వైఫల్యాన్ని పరీక్షించండి (Dev మాత్రమే)',
  'admin.certs.noEnrolled': 'ఎంచుకున్న కోర్సులలో విద్యార్థులు ఎవరూ నమోదు కాలేదు.',
  'admin.certs.courseProgressLine': 'కోర్సు: {title} • పురోగతి: {progress}% ({completed}/{total} సెషన్లు)',
  'admin.certs.examPassedBadge': 'తుది పరీక్ష: ఉత్తీర్ణత {score}/{total} ({pct}%)',
  'admin.certs.examFailedBadge': 'తుది పరీక్ష: విఫలం ({score}/{total} — {pct}%)',
  'admin.certs.examPendingBadge': 'తుది పరీక్ష: పెండింగ్‌లో ఉంది',
  'admin.certs.noExamTrackBadge': 'తుది పరీక్ష లేదు (సాధారణ కోర్సు ట్రాక్)',
  'admin.certs.reviewBtn': 'సమీక్షించండి',
  'admin.certs.certActiveBadge': 'సర్టిఫికెట్ క్రియాశీలంలో ఉంది',
  'admin.certs.approveIssueBtn': 'ఆమోదించి సర్టిఫికెట్ జారీ చేయండి',
  'admin.certs.forceIssueBtn': 'ఫోర్స్ ఇష్యూ సర్టిఫికెట్',
  'admin.certs.needsMinPct': 'కనీసం {threshold}% అవసరం (ప్రస్తుతం {progress}%)',
  'admin.certs.reviewModalTitle': 'విద్యార్థి పూర్తి & సర్టిఫికెట్ సమీక్ష',
  'admin.certs.reviewModalDesc': 'సర్టిఫికెట్ జారీ చేసే ముందు కోర్సు పూర్తి మరియు పరీక్షా ఫలితాలను సమీక్షించండి',
  'admin.certs.curriculumHeading': 'కోర్సు మాడ్యూల్స్ & సెషన్లు',
  'admin.certs.progressPct': '{progress}% పురోగతి',
  'admin.certs.completedSessionsLabel': 'పూర్తయిన సెషన్లు',
  'admin.certs.curriculumStatusLabel': 'పాఠ్యప్రణాళిక స్థితి',
  'admin.certs.allSessionsCompleted': 'అన్ని సెషన్లు పూర్తయ్యాయి',
  'admin.certs.inProgressStatus': 'పురోగతిలో ఉంది',
  'admin.certs.finalExamHeading': 'తుది పరీక్ష పనితీరు',
  'admin.certs.examPassed': 'పరీక్షలో ఉత్తీర్ణత',
  'admin.certs.examFailed': 'పరీక్షలో విఫలం',
  'admin.certs.notAttempted': 'ప్రయత్నించలేదు',
  'admin.certs.noExamRequired': 'పరీక్ష అవసరం లేదు',
  'admin.certs.examTitleLabel': 'పరీక్ష శీర్షిక',
  'admin.certs.passingBenchmarkLabel': 'ఉత్తీర్ణత ప్రమాణం',
  'admin.certs.marksScoredLabel': 'సాధించిన మార్కులు',
  'admin.certs.studentScoreLabel': 'విద్యార్థి స్కోరు %',
  'admin.certs.submittedOnLine': 'సమర్పించిన తేదీ: {date} • ట్యాబ్ మార్పులు: {switches}',
  'admin.certs.standardTrackDesc': 'ఈ కోర్సు తుది పరీక్ష అవసరం లేని సాధారణ ట్రాక్‌లో నడుస్తుంది. అన్ని లెక్చర్లు 100% పూర్తయిన తర్వాత సర్టిఫికెట్ అర్హత నిర్ధారించబడుతుంది.',
  'admin.certs.readyToIssueSuffix': '— జారీకి సిద్ధం',
  'admin.certs.eligibleSummaryDesc': 'విద్యార్థి అవసరమైన 100% మాడ్యూల్స్ పూర్తి చేశారు{examNote}. మీరు సర్టిఫికెట్ ఆమోదించి జారీ చేయవచ్చు.',
  'admin.certs.requiresExamDesc': 'విద్యార్థి అన్ని మాడ్యూల్స్ పూర్తి చేసి తుది పరీక్షలో ఉత్తీర్ణత సాధించాలి.',
  'admin.certs.requiresModulesDesc': 'అర్హత పొందడానికి విద్యార్థి అన్ని మాడ్యూల్స్ పూర్తి చేయాలి.',
  'admin.certs.forceModalTitle': 'సర్టిఫికెట్ జారీ (నిర్వాహక ఓవర్‌రైడ్)',
  'admin.certs.forceModalDesc': 'ఈ విద్యార్థికి మాన్యువల్‌గా కోర్సు సర్టిఫికెట్ జారీ చేయండి',
  'admin.certs.manualNoticeTitle': 'మాన్యువల్ జారీ నోటీసు',
  'admin.certs.manualNoticeIntro': '{courseTitle} కోసం మీరు {studentName} కు మాన్యువల్‌గా సర్టిఫికెట్ జారీ చేయబోతున్నారు.',
  'admin.certs.forceBulletScore': 'నమోదైన పూర్తి స్కోరు: {score}%',
  'admin.certs.forceBulletThreshold': 'కనీస విధాన పరిమితి: {threshold}%',
  'admin.certs.forceBulletAudit': 'ఈ చర్య అడ్మిన్ ఆడిట్ లాగ్‌లో మాన్యువల్‌గా జారీ అయినట్లుగా నమోదు చేయబడుతుంది.',
  'admin.certs.forceBulletRevoke': 'అవసరమైతే జారీ చేసిన సర్టిఫికెట్లను తర్వాత రద్దు చేయవచ్చు.',
  'admin.certs.forceConfirmQ': 'నిజమైన స్కోరు {score}% తో ఈ సర్టిఫికెట్ జారీ చేయడానికి మీరు నిర్ధారిస్తున్నారా?',
  'admin.certs.confirmForceIssueBtn': 'ఫోర్స్ ఇష్యూ నిర్ధారించండి',
  'admin.certs.emailAlertsTitle': 'సర్టిఫికెట్ ఇమెయిల్ డెలివరీ హెచ్చరికలు (విఫలమైనవి / క్రియాశీల క్లెయిమ్స్)',
  'admin.certs.emailAlertsHint': 'లోపాలను సమీక్షించి మళ్లీ ప్రయత్నించు పై క్లిక్ చేయండి.',
  'admin.certs.deliveryPending': 'డెలివరీ పెండింగ్‌లో ఉంది / పూర్తి కాలేదు.',
  'admin.certs.retrySendBtn': 'మళ్లీ పంపండి',
  'admin.certs.serverSendTitle': 'సర్టిఫికెట్ ఇమెయిల్ పంపండి (Server PDF + Gmail)',
  'admin.certs.serverSendDesc': '{studentName} ({certNumber}) కోసం సర్వర్‌లో PDF తయారు చేస్తుంది',
  'admin.certs.recipientEmailLabel': 'స్వీకర్త ఇమెయిల్ చిరునామా *',
  'admin.certs.serverSendHint': 'కోర్సుకు కేటాయించిన సర్టిఫికెట్ టెంప్లేట్‌ను Edge Function ద్వారా నేరుగా ఉపయోగిస్తుంది.',
  'admin.certs.sendCertPdfBtn': 'సర్టిఫికెట్ PDF పంపండి',
  'admin.certs.revokeModalTitle': 'సర్టిఫికెట్ రద్దు చేయండి',
  'admin.certs.revokeModalDesc': 'జారీ చేసిన ఈ సర్టిఫికెట్ పబ్లిక్ చెల్లుబాటును శాశ్వతంగా రద్దు చేయండి',
  'admin.certs.revokeConfirmQ': '{studentName} కు చెందిన {certNumber} సర్టిఫికెట్‌ను రద్దు చేయాలనుకుంటున్నారా?',
  'admin.certs.revocationReasonLabel': 'రద్దు చేయడానికి కారణం *',
  'admin.certs.confirmRevokeBtn': 'రద్దును నిర్ధారించండి',
  'admin.certs.previewModalTitle': 'సర్టిఫికెట్ ప్రివ్యూ — {studentName}',
  'admin.certs.previewLiveTab': 'లైవ్ డిజైన్ ప్రివ్యూ',
  'admin.certs.previewPdfTab': 'PDF అవుట్‌పుట్ ప్రివ్యూ',
  'admin.certs.pdfOutputError': 'PDF అవుట్‌పుట్ లోపం',
  'admin.certs.generatingPdf': 'PDF ప్రివ్యూ తయారవుతోంది...',

  'admin.submissions.title': 'సమర్పణలు, కార్యాచరణ & సర్టిఫికేషన్',
  'admin.submissions.subtitle': '100% పూర్తయిన విద్యార్థి కార్యాచరణను ఆడిట్ చేసి, అసైన్‌మెంట్ రిపోలు & క్విజ్ స్కోర్‌లను ధృవీకరించి అధికారిక సర్టిఫికెట్లను జారీ చేయండి.',
  'admin.submissions.tabAudit': '100% కోర్సు పూర్తి ఆడిట్‌లు',
  'admin.submissions.tabSubmissions': 'వ్యక్తిగత అసైన్‌మెంట్లు',
  'admin.submissions.filterCourseCount': 'కోర్సు వారీగా సమర్పణలను ఫిల్టర్ చేయండి ({count})',
  'admin.submissions.resetAllCourses': 'అన్ని కోర్సులకు రీసెట్ చేయండి',
  'admin.submissions.overviewTag': 'అవలోకనం',
  'admin.submissions.allCourses': 'అన్ని కోర్సులు',
  'admin.submissions.submissionsCount': '{count} సమర్పణలు',
  'admin.submissions.asgnsSubsCount': '{asgns} అసైన్‌మెంట్లు • {subs} సమర్పణలు',
  'admin.submissions.searchPlaceholder': 'విద్యార్థి, ఇమెయిల్ లేదా కోర్సు శోధించండి...',
  'admin.submissions.only100Label': '100% పూర్తి అయినవి మాత్రమే చూపించు',
  'admin.submissions.colCandidate': 'విద్యార్థి అభ్యర్థి',
  'admin.submissions.colCourseEnrolled': 'నమోదైన కోర్సు',
  'admin.submissions.colDeliverables': 'అసైన్‌మెంట్ సమర్పణలు',
  'admin.submissions.colAssessments': 'ఉత్తీర్ణమైన అసెస్‌మెంట్లు',
  'admin.submissions.colProgressStatus': 'పురోగతి స్థితి',
  'admin.submissions.colCertification': 'సర్టిఫికేషన్',
  'admin.submissions.colCompletionReport': 'పూర్తి నివేదిక',
  'admin.submissions.loadingAudits': 'విద్యార్థి పూర్తి ఆడిట్‌లు లోడ్ అవుతున్నాయి...',
  'admin.submissions.empty100Audits': '100% పూర్తయిన కోర్సు రికార్డులు కనుగొనబడలేదు. అందరినీ చూడటానికి "100% పూర్తి అయినవి మాత్రమే" టిక్ తీసివేయండి.',
  'admin.submissions.emptySearchAudits': 'శోధనకు సరిపోయే నమోదైన విద్యార్థి రికార్డులు లేవు.',
  'admin.submissions.instructorPrefix': 'బోధకులు: {name}',
  'admin.submissions.noAssignment': 'అసైన్‌మెంట్ లేదు',
  'admin.submissions.submissionsInline': '{count} సమర్పణ(లు)',
  'admin.submissions.passedOfTotal': '{passed} / {total} ఉత్తీర్ణత',
  'admin.submissions.noQuizzes': 'క్విజ్‌లు లేవు',
  'admin.submissions.avgPrefix': 'సగటు:',
  'admin.submissions.pctCompleted': '{pct}% పూర్తయింది',
  'admin.submissions.readyForApproval': 'ఆమోదానికి సిద్ధం',
  'admin.submissions.reviewBtn': 'సమీక్షించండి',
  'admin.submissions.colAssignmentTitle': 'అసైన్‌మెంట్ శీర్షిక',
  'admin.submissions.colSubmittedSolution': 'సమர்ப்பించిన పరిష్కారం',
  'admin.submissions.colDate': 'తేదీ',
  'admin.submissions.colStatusScore': 'స్థితి & స్కోరు',
  'admin.submissions.emptySubs': 'ఇంకా వ్యక్తిగత అసైన్‌మెంట్ సమర్పణలు నమోదు కాలేదు.',
  'admin.submissions.attachmentProvided': 'అటాచ్‌మెంట్ అందించబడింది',
  'admin.submissions.reEvaluate': 'పునఃమూల్యాంకనం',
  'admin.submissions.gradeSubmission': 'గ్రేడ్ ఇవ్వండి',
  'admin.submissions.auditModalTitle': 'విద్యార్థి కార్యాచరణ & సర్టిఫికెట్ సమీక్ష',
  'admin.submissions.auditModalDesc': 'కోర్సు పూర్తి నివేదిక, సమర్పించిన అసైన్‌మెంట్లు మరియు సర్టిఫికెట్ ఆమోదం',
  'admin.submissions.curriculum100Done': '100% పాఠ్యప్రణాళిక పూర్తయింది',
  'admin.submissions.progressPct': '{pct}% పురోగతి',
  'admin.submissions.printReportBtn': 'నివేదిక ప్రింట్ చేయండి',
  'admin.submissions.downloadPdfBtn': 'PDF డౌన్‌లోడ్ చేయండి',
  'admin.submissions.dossierOrgTitle': 'TAMIL NADU VOLUNTEERS ACADEMY',
  'admin.submissions.dossierReportSubtitle': 'విద్యార్థి కోర్సు పూర్తి & కార్యాచరణ నివేదిక',
  'admin.submissions.dossierSummaryTag': 'TNV Workshop పూర్తి సారాంశం',
  'admin.submissions.part1Heading': 'భాగం 1: విద్యార్థి వివరాలు & నమోదైన కోర్సు సమాచారం',
  'admin.submissions.studentFullName': 'విద్యార్థి పూర్తి పేరు',
  'admin.submissions.emailAddress': 'ఇమెయిల్ చిరునామా',
  'admin.submissions.collegeInstitution': 'కళాశాల / సంస్థ',
  'admin.submissions.deptYear': 'విభాగం & సంవత్సరం',
  'admin.submissions.enrolledCourse': 'నమోదైన కోర్సు',
  'admin.submissions.instructorLabel': 'బోధకులు',
  'admin.submissions.part2Heading': 'భాగం 2: కోర్సు పురోగతి సారాంశం',
  'admin.submissions.assignmentsCompleted': 'పూర్తి చేసిన అసైన్‌మెంట్లు',
  'admin.submissions.doneCount': '{count} పూర్తయ్యాయి',
  'admin.submissions.practicalSubmitted': '100% ప్రాక్టికల్ ట్రాక్ సమర్పించబడింది',
  'admin.submissions.assessmentsCompleted': 'పూర్తి చేసిన అసెస్‌మెంట్లు',
  'admin.submissions.passedCount': '{passed} / {total} ఉత్తీర్ణత',
  'admin.submissions.milestonesVerified': 'అన్ని మైలురాయి క్విజ్‌లు ధృవీకరించబడ్డాయి',
  'admin.submissions.overallProgress': 'మొత్తం పురోగతి',
  'admin.submissions.complete100': '100% పూర్తి',
  'admin.submissions.fullCurriculumMet': 'పూర్తి పాఠ్యప్రణాళిక అవసరాలు నెరవేరాయి',
  'admin.submissions.part3Heading': 'భాగం 3: ప్రాక్టికల్ అసైన్‌మెంట్ డెలివరబుల్స్ & రిపోజిటరీ లింక్‌లు',
  'admin.submissions.colModule': 'పాఠ్యప్రణాళిక మాడ్యూల్',
  'admin.submissions.colRepoLink': 'GitHub రిపోజిటరీ / పరిష్కార లింక్',
  'admin.submissions.noAssignmentsRecorded': 'ఈ కోర్సు కోసం అసైన్‌మెంట్లు నమోదు కాలేదు.',
  'admin.submissions.repoLinkRecorded': 'రిపోజిటరీ లింక్ నమోదు చేయబడింది',
  'admin.submissions.completedBadge': 'పూర్తయింది',
  'admin.submissions.reviewedLabel': 'సమీక్షించబడింది',
  'admin.submissions.part4Heading': 'భాగం 4: మాడ్యూల్ అసెస్‌మెంట్ పనితీరు & శాతం రికార్డు',
  'admin.submissions.colAssessmentTitle': 'అసెస్‌మెంట్ శీర్షిక',
  'admin.submissions.colPassBenchmark': 'ఉత్తీర్ణత ప్రమాణం',
  'admin.submissions.colPctObtained': 'సాధించిన శాతం',
  'admin.submissions.colVerificationStatus': 'ధృవీకరణ స్థితి',
  'admin.submissions.noQuizzesRecorded': 'ఈ కోర్సు కోసం అసెస్‌మెంట్ క్విజ్‌లు నమోదు కాలేదు.',
  'admin.submissions.minPassSuffix': '{pct}% కనీస ఉత్తీర్ణత',
  'admin.submissions.passedUpper': 'ఉత్తీర్ణత',
  'admin.submissions.needsRetakeUpper': 'మళ్లీ రాయాలి',
  'admin.submissions.part5Heading': 'భాగం 5: సర్టిఫికేషన్ ఆమోదం',
  'admin.submissions.part5Subheading': 'తుది సమీక్ష మరియు సర్టిఫికెట్ జారీ',
  'admin.submissions.certifiedBadge': 'సర్టిఫైడ్: {certNumber}',
  'admin.submissions.part5Body': 'విద్యార్థి ప్రాక్టికల్ అసైన్‌మెంట్ సమర్పణలు, కోడ్‌బేస్‌లు మరియు మాడ్యూల్ మైలురాయి అసెస్‌మెంట్ శాతాలను విశ్లేషించిన తర్వాత, అన్ని విద్యా పూర్తి ప్రమాణాలు సంతృప్తికరంగా ఉన్నాయని నిర్వాహకులు ధృవీకరిస్తున్నారు.',
  'admin.submissions.officialCertIssued': 'అధికారిక సర్టిఫికెట్ జారీ అయింది & ధృవీకరించబడింది',
  'admin.submissions.certNoLabel': 'సర్టిఫికెట్ నంబర్:',
  'admin.submissions.issueDateLabel': 'జారీ తేదీ:',
  'admin.submissions.downloadPdfReportBtn': 'PDF నివేదిక డౌన్‌లోడ్ చేయండి',
  'admin.submissions.pendingFinalAuth': 'తుది అధికారం కోసం సర్టిఫికేషన్ పెండింగ్‌లో ఉంది',
  'admin.submissions.pendingFinalAuthDesc': "విద్యార్థి 100% కోర్సు పూర్తి చేశారు. అధికారిక సర్టిఫికెట్ జారీ చేయడానికి 'సర్టిఫికెట్ ఇవ్వండి' పై క్లిక్ చేయండి.",
  'admin.submissions.provideCertBtn': 'సర్టిఫికెట్ ఇవ్వండి',
  'admin.submissions.reviewedBy': 'సమీక్షించినవారు',
  'admin.submissions.digitalSig': 'డిజిటల్ ధృవీకరణ సంతకం: ధృవీకరించబడింది',
  'admin.submissions.authenticatedBy': 'స్థితి: TNV Academy ద్వారా ప్రామాణీకరించబడింది',
  'admin.submissions.gradeModalTitle': 'అసైన్‌మెంట్ సమర్పణను గ్రేడ్ చేయండి',
  'admin.submissions.gradeModalDesc': 'విద్యార్థి పరిష్కారాన్ని సమీక్షించి స్కోరు మరియు అభిప్రాయం ఇవ్వండి',
  'admin.submissions.studentLabel': 'విద్యార్థి:',
  'admin.submissions.assignmentLabel': 'అసైన్‌మెంట్:',
  'admin.submissions.submittedContentLabel': 'సమర్పించిన కంటెంట్ / రిపో:',
  'admin.submissions.marksMax100Label': 'సాధించిన మార్కులు (గరిష్టం: 100) *',
  'admin.submissions.mentorFeedbackLabel': 'మెంటార్ రాసిన అభిప్రాయం *',
  'admin.submissions.mentorFeedbackPlaceholder': 'కోడ్ నిర్మాణం, టెస్ట్ కవరేజ్ మరియు డిజైన్ గురించి ఉపయోగకరమైన సూచనలు ఇవ్వండి...',
  'admin.submissions.publishMarksBtn': 'మార్కులు & అభిప్రాయం ప్రచురించండి',
};

const ml: AppTranslationDictionary = {
  'common.language': 'ഭാഷ',
  'common.selectLanguage': 'ഭാഷ തിരഞ്ഞെടുക്കുക',
  'common.contentLanguage': 'ഉള്ളടക്ക ഭാഷ',
  'common.back': 'പിന്നോട്ട്',
  'common.next': 'അടുത്തത്',
  'common.save': 'സേവ് ചെയ്യുക',
  'common.saveDraft': 'ഡ്രാഫ്റ്റായി സേവ് ചെയ്യുക',
  'common.saveAndPublish': 'സേവ് ചെയ്ത് പ്രസിദ്ധീകരിക്കുക',
  'common.cancel': 'റദ്ദാക്കുക',
  'common.close': 'അടയ്ക്കുക',
  'common.delete': 'ഇല്ലാതാക്കുക',
  'common.edit': 'തിരുത്തുക',
  'common.preview': 'പ്രിവ്യൂ',
  'common.submit': 'സമർപ്പിക്കുക',
  'common.loading': 'ലോഡ് ചെയ്യുന്നു...',
  'common.search': 'തിരയുക',
  'common.all': 'എല്ലാം',
  'common.free': 'സൗജന്യം',
  'common.paid': 'പണമടച്ച കോഴ്സ്',
  'common.viewAll': 'എല്ലാം കാണുക',
  'common.continue': 'തുടരുക',
  'common.switchToLight': 'ലൈറ്റ് മോഡിലേക്ക് മാറുക',
  'common.switchToDark': 'ഡാർക്ക് മോഡിലേക്ക് മാറുക',
  'common.signOut': 'സൈൻ ഔട്ട്',
  'common.openMenu': 'മെനു തുറക്കുക',
  'common.closeMenu': 'മെനു അടയ്ക്കുക',
  'common.goToPortal': 'പോർട്ടലിലേക്ക് പോകുക',
  'common.mainNavigation': 'പ്രധാന നാവിഗേഷൻ',
  'common.openPortal': 'പോർട്ടൽ തുറക്കുക',

  'nav.brandName': 'തമിഴ്‌നാട് വോളന്റിയേഴ്സ്',
  'nav.brandSub': 'Tamil Nadu Volunteers',
  'nav.about': 'ഞങ്ങളെക്കുറിച്ച്',
  'nav.courses': 'കോഴ്സുകൾ',
  'nav.howItWorks': 'പ്രവർത്തന രീതി',
  'nav.verifyCertificate': 'സർട്ടിഫിക്കറ്റ് പരിശോധന',
  'nav.faq': 'ചോദ്യങ്ങൾ',
  'nav.login': 'ലോഗിൻ',
  'nav.register': 'രജിസ്റ്റർ ചെയ്യുക',

  'landing.heroSub': 'ഒരുമിച്ച് പഠിക്കാം, ഒരുമിച്ച് സേവനം ചെയ്യാം',
  'landing.heroTitle': 'ലക്ഷ്യത്തോടെ പഠിക്കൂ. അഭിമാനത്തോടെ സേവനം ചെയ്യൂ.',
  'landing.heroDesc':
    'വിദഗ്ധരിൽ നിന്ന് പ്രായോഗിക കഴിവുകൾ പഠിച്ച്, അംഗീകൃത സർട്ടിഫിക്കറ്റുകൾ നേടി സമൂഹത്തിന് മാതൃകയായ നേതാവായി വളരൂ.',
  'landing.startLearning': 'പഠനം ആരംഭിക്കുക',
  'landing.exploreCourses': 'കോഴ്സുകൾ കാണുക',
  'landing.statVolunteers': 'വോളന്റിയർ & NGO ശൃംഖല',
  'landing.statYouth': 'നേതൃത്വ ശില്പശാലകളിൽ യുവാക്കൾ',
  'landing.statTuition': 'സൗജന്യ ട്യൂഷൻ കേന്ദ്രങ്ങൾ',
  'landing.statTrained': '38 ജില്ലകളിൽ പരിശീലനം നേടിയ വിദ്യാർത്ഥികൾ',
  'landing.statSource': 'വിവരങ്ങൾ: tamilnaduvolunteers.org.',

  'landing.catalogBadge': 'കോഴ്സ് കാറ്റലോഗ്',
  'landing.availableCourses': 'ലഭ്യമായ കോഴ്സുകൾ',
  'landing.catalogSubtitle': 'ക്രമീകരിച്ച മൊഡ്യൂളുകൾ, റെക്കോർഡ് ചെയ്ത ക്ലാസുകൾ, പ്രായോഗിക പരീക്ഷകൾ.',
  'landing.viewAllCourses': 'എല്ലാ കോഴ്സുകളും കാണുക',
  'book.exploreCourses': 'കോഴ്സുകൾ കാണുക',
  'book.tagline': 'പഠിക്കുക. സേവിക്കുക. നയിക്കുക.',
  'book.intro': 'സിലബസും മൊഡ്യൂളുകളും കാണുന്നതിന് പട്ടികയിൽ നിന്ന് ഒരു കോഴ്സ് തിരഞ്ഞെടുക്കുക.',
  'book.contents': 'ഉള്ളടക്കം',
  'book.contentsContinued': 'ഉള്ളടക്കം (തുടർച്ച)',
  'book.contentsHelp': 'വിവരങ്ങൾ കാണാൻ ഏതെങ്കിലും കോഴ്സ് തലക്കെട്ടിൽ ക്ലിക്ക് ചെയ്യുക.',
  'book.courseTag': 'കോഴ്സ്',
  'book.insideTag': 'ഉള്ളടക്കം',
  'book.whatYouGain': 'നിങ്ങൾ നേടുന്ന കഴിവുകൾ',
  'book.whatsInside': 'കോഴ്സ് വിവരങ്ങൾ',
  'book.instructor': 'അധ്യാപകൻ',
  'book.studentsEnrolled': 'വിദ്യാർത്ഥികൾ ചേർന്നു',
  'book.sessions': 'സെഷനുകൾ',
  'book.session': 'സെഷൻ',
  'book.certificateOnCompletion': 'പൂർത്തിയാക്കുമ്പോൾ സർട്ടിഫിക്കറ്റ്',
  'book.enroll': 'ചേരുക',
  'book.openDashboard': 'ഡാഷ്ബോർഡ് തുറക്കുക',
  'book.comingSoon': 'കോഴ്സുകൾ ഉടൻ വരുന്നു',
  'book.moreCourses': 'കൂടുതൽ കോഴ്സുകൾ',
  'book.moreCoursesDesc': 'മുഴുവൻ കോഴ്സുകളും പോർട്ടലിൽ കണ്ട് നേരിട്ട് ചേരുക.',
  'book.viewAllLink': 'എല്ലാ കോഴ്സുകളും കാണുക',
  'book.prevPage': 'മുൻ പേജ്',
  'book.nextPage': 'അടുത്ത പേജ്',
  'book.whoIsFor': 'ആർക്കുവേണ്ടി: ഈ വിഷയത്തിൽ പ്രായോഗിക പരിശീലനം ആഗ്രഹിക്കുന്ന വിദ്യാർത്ഥികൾക്ക്.',

  'about.kicker': 'TNV വർക്ക്‌ഷോപ്പിനെക്കുറിച്ച്',
  'about.translation': 'പഠിക്കേണ്ടവ കുറ്റമറ്റ രീതിയിൽ പഠിച്ച് അതനുസരിച്ച് ജീവിക്കുക.',
  'about.kuralCitation': 'തിരുക്കുറൾ 391',
  'about.bodyPrefix': 'TNV വർക്ക്‌ഷോപ്പ് ',
  'about.trustName': 'തമിഴ്‌നാട് വോളന്റിയേഴ്സ് ട്രസ്റ്റ്',
  'about.bodySuffix':
    ' ആണ് നടത്തുന്നത്. കോളേജ് വിദ്യാർത്ഥികൾ ചെറിയ മൊഡ്യൂളുകൾ, അസൈൻമെന്റുകൾ, ലൈവ് ക്ലാസുകൾ എന്നിവയിലൂടെ പഠിച്ച് ഓൺലൈനിൽ പരിശോധിക്കാവുന്ന സർട്ടിഫിക്കറ്റ് നേടുന്നു.',
  'about.pillar1Title': 'പ്രായോഗിക പ്രോജക്ടുകൾ',
  'about.pillar1Desc': 'സ്ലൈഡുകൾ വായിക്കുക മാത്രമല്ല, ഘട്ടം ഘട്ടമായി വെബ്, സോഫ്റ്റ്‌വെയർ പ്രോജക്ടുകൾ നിർമ്മിക്കുക.',
  'about.pillar2Title': 'സാക്ഷ്യപ്പെടുത്തിയ സർട്ടിഫിക്കറ്റുകൾ',
  'about.pillar2Desc': 'എല്ലാ മൊഡ്യൂളുകളും പൂർത്തിയാക്കി പരീക്ഷ വിജയിച്ച ശേഷം നൽകുന്നു.',
  'about.pillar3Title': 'ലൈവ് സെഷനുകൾ',
  'about.pillar3Desc': 'അധ്യാപകരോട് സംശയങ്ങൾ ചോദിച്ച് മറ്റ് കോളേജുകളിലെ വിദ്യാർത്ഥികൾക്കൊപ്പം പഠിക്കുക.',

  'how.kicker': 'പ്രവർത്തന രീതി',
  'how.title': 'രജിസ്ട്രേഷൻ മുതൽ സർട്ടിഫിക്കറ്റ് വരെ',
  'how.subtitle': 'നാല് ലളിതമായ ഘട്ടങ്ങൾ. നിങ്ങളുടെ സമയത്തിനനുസരിച്ച് പഠിക്കുക.',
  'how.step1Title': 'രജിസ്റ്റർ ചെയ്ത് ചേരുക',
  'how.step1Desc': 'നിങ്ങളുടെ കോളേജ് വിവരങ്ങൾ നൽകി സൈൻ അപ്പ് ചെയ്ത് ഒരു കോഴ്സ് തിരഞ്ഞെടുക്കുക.',
  'how.step2Title': 'നിങ്ങളുടെ വേഗത്തിൽ പഠിക്കുക',
  'how.step2Desc': 'റെക്കോർഡ് ചെയ്ത ക്ലാസുകളും നോട്ടുകളും ലൈവ് സെഷനുകളും.',
  'how.step3Title': 'പരിശീലനവും മൂല്യനിർണ്ണയവും',
  'how.step3Desc': 'അസൈൻമെന്റുകൾ സമർപ്പിക്കുക. പരീക്ഷയുണ്ടെങ്കിൽ അതിൽ പങ്കെടുക്കുക.',
  'how.step4Title': 'സർട്ടിഫിക്കറ്റ് നേടുക',
  'how.step4Desc': 'എല്ലാ മൊഡ്യൂളുകളും പൂർത്തിയാക്കി ഓൺലൈൻ സർട്ടിഫിക്കറ്റ് നേടുക.',
  'how.sampleBadge': 'മാതൃക',
  'how.sampleTitle': 'പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ്',
  'how.sampleSubtitle': 'TNV വർക്ക്‌ഷോപ്പ് അക്കാദമി',
  'how.sampleStudent': 'വിദ്യാർത്ഥിയുടെ പേര്',
  'how.sampleCourse': 'കോഴ്സ് തലക്കെട്ട്',
  'how.verifyBoxTitle': 'സർട്ടിഫിക്കറ്റ് പരിശോധിക്കുക',
  'how.verifyPlaceholder': 'സർട്ടിഫിക്കറ്റ് ID നൽകുക (ഉദാ: TNV-2026-C123456)',
  'how.verifyButton': 'പരിശോധിക്കുക',
  'faq.kicker': 'പതിവ് ചോദ്യങ്ങൾ',
  'faq.title': 'കൂടുതലായി ചോദിക്കുന്ന ചോദ്യങ്ങൾ',
  'faq.q1': 'പേയ്‌മെന്റ് പരിശോധന എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?',
  'faq.a1':
    'പണമടച്ച കോഴ്സ് തിരഞ്ഞെടുത്ത ശേഷം UPI വഴി പണമടച്ച് രസീത് അപ്‌ലോഡ് ചെയ്യുക. ഞങ്ങളുടെ ടീം പരിശോധിച്ച് പ്രവേശനം നൽകും.',
  'faq.q2': 'ക്ലാസുകൾ റെക്കോർഡ് ചെയ്തതാണോ അതോ ലൈവ് ആണോ?',
  'faq.a2':
    'രണ്ടും ചേർന്ന രീതിയാണ്. പ്രധാന പാഠങ്ങൾ എപ്പോൾ വേണമെങ്കിലും കാണാനും, സംശയങ്ങൾക്കായി ലൈവ് സെഷനുകളിലും പങ്കെടുക്കാം.',
  'faq.q3': 'സർട്ടിഫിക്കറ്റ് ലഭിക്കുന്നതിനുള്ള മാനദണ്ഡങ്ങൾ എന്താണ്?',
  'faq.a3': 'എല്ലാ മൊഡ്യൂളുകളും (100%) പൂർത്തിയാക്കി പരീക്ഷ ഉണ്ടെങ്കിൽ അതിലും വിജയിക്കണം.',
  'faq.q4': 'കോഴ്സ് കഴിഞ്ഞാലും പഠന സാമഗ്രികൾ ലഭിക്കുമോ?',
  'faq.a4': 'അതെ, ചേർന്ന വിദ്യാർത്ഥികൾക്ക് പോർട്ടലിൽ എപ്പോഴും നോട്ടുകൾ ലഭ്യമാണ്.',
  'closing.title': 'തുടങ്ങാൻ തയ്യാറാണോ?',
  'closing.subtitle': 'രജിസ്റ്റർ ചെയ്ത് ഇഷ്ടമുള്ള കോഴ്സ് തിരഞ്ഞെടുക്കുക.',
  'closing.helpPrefix': 'സഹായം ആവശ്യമുണ്ടോ? വിളിക്കുക',
  'closing.helpOr': 'അല്ലെങ്കിൽ ഇമെയിൽ ചെയ്യുക',

  'footer.academy': 'വർക്ക്‌ഷോപ്പ് അക്കാദമി',
  'footer.tagline':
    'തമിഴ്‌നാട് വോളന്റിയേഴ്സ് ട്രസ്റ്റിന്റെ വിദ്യാഭ്യാസ സംരംഭം — വിദ്യാർത്ഥികൾക്ക് പ്രായോഗിക സാങ്കേതിക പരിശീലനവും സർട്ടിഫിക്കറ്റുകളും നൽകുന്നു.',
  'footer.programsHeading': 'പഠന പദ്ധതികൾ',
  'footer.catalogLink': 'സാങ്കേതിക കോഴ്സുകളുടെ പട്ടിക',
  'footer.howItWorksLink': 'പ്രവർത്തന രീതി',
  'footer.enrollmentLink': 'വിദ്യാർത്ഥി പ്രവേശനം',
  'footer.partnershipsLink': 'കോളേജ് പങ്കാളിത്തങ്ങൾ',
  'footer.verificationHeading': 'സർട്ടിഫിക്കറ്റ് & പരിശോധന',
  'footer.verifyLink': 'പൊതു സർട്ടിഫിക്കറ്റ് പരിശോധന',
  'footer.studentPortalLink': 'വിദ്യാർത്ഥി പോർട്ടൽ',
  'footer.adminPortalLink': 'അഡ്മിൻ കൺസോൾ',
  'footer.hubPortalLink': 'TNV വോളന്റിയർ ഹബ്',
  'footer.contactHeading': 'ബന്ധപ്പെടുക',
  'footer.rightsReserved': 'എല്ലാ അവകാശങ്ങളും നിക്ഷിപ്തം.',

  'auth.welcomeBack': 'തിരികെ സ്വാഗതം!',
  'auth.signInSubtitle': 'നിങ്ങളുടെ കോഴ്സുകളും സർട്ടിഫിക്കറ്റുകളും കാണാൻ സൈൻ ഇൻ ചെയ്യുക.',
  'auth.joinTitle': 'TNV വർക്ക്‌ഷോപ്പിൽ ചേരൂ!',
  'auth.joinSubtitle': 'കോഴ്സുകൾക്കായി നിങ്ങളുടെ Google അക്കൗണ്ട് ഉപയോഗിച്ച് സൈൻ അപ്പ് ചെയ്യുക.',
  'auth.alreadySignedIn': 'നിങ്ങൾ ഇതിനകം സൈൻ ഇൻ ചെയ്തിട്ടുണ്ട്',
  'auth.signInHeading': 'TNV വർക്ക്‌ഷോപ്പിലേക്ക് സൈൻ ഇൻ ചെയ്യുക',
  'auth.emailLabel': 'ഇമെയിൽ വിലാസം',
  'auth.passwordLabel': 'പാസ്‌വേഡ്',
  'auth.signInButton': 'പോർട്ടലിലേക്ക് സൈൻ ഇൻ ചെയ്യുക',
  'auth.continueWithGoogle': 'Google ഉപയോഗിച്ച് തുടരുക',
  'auth.connectingGoogle': 'Google-മായി ബന്ധിപ്പിക്കുന്നു...',
  'auth.switchAccount': 'അക്കൗണ്ട് മാറ്റുക',
  'auth.newToPortal': 'പുതിയ വിദ്യാർത്ഥിയാണോ?',
  'auth.createStudentAccount': 'വിദ്യാർത്ഥി അക്കൗണ്ട് നിർമ്മിക്കുക',
  'auth.studentRegistration': 'വിദ്യാർത്ഥി രജിസ്ട്രേഷൻ',
  'auth.alreadyRegistered': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
  'auth.verifiedGoogleRequired': 'പരിശോധിച്ച Google സൈൻ-ഇൻ ആവശ്യമാണ്',
  'auth.verifiedGoogleDesc':
    'മൊഡ്യൂളുകളും സർട്ടിഫിക്കറ്റുകളും ഉടൻ ലഭിക്കാൻ നിങ്ങളുടെ Google അക്കൗണ്ട് വഴി സൈൻ ഇൻ ചെയ്യുക.',

  'portal.adminConsole': 'അഡ്മിൻ കൺസോൾ',
  'portal.studentPortal': 'വിദ്യാർത്ഥി പോർട്ടൽ',
  'portal.instructorConsole': 'അധ്യാപക കൺസോൾ',
  'portal.switchToStudent': 'വിദ്യാർത്ഥി കാഴ്ചയിലേക്ക് മാറുക',
  'portal.switchToInstructor': 'അധ്യാപക കാഴ്ചയിലേക്ക് മാറുക',
  'portal.openAdminConsole': 'അഡ്മിൻ കൺസോൾ തുറക്കുക',
  'portal.studentView': 'വിദ്യാർത്ഥി കാഴ്ച',
  'portal.instructorView': 'അധ്യാപക കാഴ്ച',
  'portal.admin': 'അഡ്മിൻ',
  'header.searchAdmin': 'വിദ്യാർത്ഥികൾ, കോഴ്സുകൾ തിരയുക...',
  'header.searchInstructor': 'കോഴ്സുകൾ, മെറ്റീരിയലുകൾ തിരയുക...',
  'header.searchStudent': 'എന്റെ മൊഡ്യൂളുകൾ, നോട്ടുകൾ തിരയുക...',
  'header.notifications': 'അറിയിപ്പുകൾ',
  'header.noNotifications': 'ഇപ്പോൾ അറിയിപ്പുകളൊന്നുമില്ല',
  'header.markAllRead': 'എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക',
  'header.viewAllNotifications': 'എല്ലാ അറിയിപ്പുകളും കാണുക',
  'header.myProfile': 'എന്റെ പ്രൊഫൈൽ',

  'sidebar.admin.dashboard': 'ഡാഷ്ബോർഡ് & വിശകലനം',
  'sidebar.admin.courses': 'കോഴ്സുകൾ',
  'sidebar.admin.assign': 'ചുമതലപ്പെടുത്തൽ',
  'sidebar.admin.students': 'വിദ്യാർത്ഥി മാനേജ്‌മെന്റ്',
  'sidebar.admin.paidEnrollments': 'പണമടച്ച പ്രവേശനങ്ങൾ',
  'sidebar.admin.assignments': 'അസൈൻമെന്റ് മാനേജർ',
  'sidebar.admin.submissions': 'സമർപ്പണങ്ങൾ & ഗ്രേഡിംഗ്',
  'sidebar.admin.examinations': 'പരീക്ഷാ കേന്ദ്രം',
  'sidebar.admin.liveSessions': 'ലൈവ് സെഷനുകൾ',
  'sidebar.admin.attendance': 'ഹാജർ രേഖകൾ',
  'sidebar.admin.certificates': 'സർട്ടിഫിക്കറ്റ് കേന്ദ്രം',
  'sidebar.admin.certificateTemplates': 'സർട്ടിഫിക്കറ്റ് ടെംപ്ലേറ്റുകൾ',
  'sidebar.admin.feedback': 'വിദ്യാർത്ഥി അഭിപ്രായം',
  'sidebar.admin.notifications': 'അറിയിപ്പുകൾ',
  'sidebar.admin.reports': 'റിപ്പോർട്ടുകൾ',
  'sidebar.admin.settings': 'പ്ലാറ്റ്‌ഫോം ക്രമീകരണങ്ങൾ',

  'sidebar.student.dashboard': 'ഡാഷ്ബോർഡ്',
  'sidebar.student.availableCourses': 'ലഭ്യമായ കോഴ്സുകൾ',
  'sidebar.student.myCourses': 'എന്റെ കോഴ്സുകൾ',
  'sidebar.student.assignments': 'അസൈൻമെന്റുകൾ',
  'sidebar.student.examinations': 'പരീക്ഷകൾ',
  'sidebar.student.liveSessions': 'ലൈവ് സെഷനുകൾ',
  'sidebar.student.certificates': 'സർട്ടിഫിക്കറ്റുകൾ',
  'sidebar.student.doubts': 'സംശയങ്ങൾ & സമൂഹം',
  'sidebar.student.feedback': 'അഭിപ്രായം & പരാതികൾ',
  'sidebar.student.profile': 'എന്റെ പ്രൊഫൈൽ',
  'sidebar.student.notifications': 'അറിയിപ്പുകൾ',

  'sidebar.instructor.dashboard': 'ഡാഷ്ബോർഡ് & അവലോകനം',
  'sidebar.instructor.courses': 'ചുമതലപ്പെടുത്തിയ കോഴ്സുകൾ',
  'sidebar.instructor.students': 'വിദ്യാർത്ഥി മാനേജ്‌മെന്റ്',
  'sidebar.instructor.paidEnrollments': 'പണമടച്ച പ്രവേശനങ്ങൾ',
  'sidebar.instructor.assignments': 'അസൈൻമെന്റ് മാനേജർ',
  'sidebar.instructor.submissions': 'സമർപ്പണങ്ങൾ & ഗ്രേഡിംഗ്',
  'sidebar.instructor.examinations': 'പരീക്ഷാ കേന്ദ്രം',
  'sidebar.instructor.liveSessions': 'ലൈവ് സെഷനുകൾ',
  'sidebar.instructor.attendance': 'ഹാജർ രേഖകൾ',
  'sidebar.instructor.materials': 'പഠന സാമഗ്രികൾ',
  'sidebar.instructor.notifications': 'അറിയിപ്പുകൾ',

  'student.dashboard.title': 'വിദ്യാർത്ഥി ഡാഷ്ബോർഡ്',
  'student.dashboard.enrolledCourses': 'ചേർന്ന കോഴ്സുകൾ',
  'student.dashboard.completedCourses': 'പൂർത്തിയാക്കിയ കോഴ്സുകൾ',
  'student.dashboard.certificatesEarned': 'ലഭിച്ച സർട്ടിഫിക്കറ്റുകൾ',
  'student.dashboard.exploreCatalog': 'കോഴ്സുകൾ കാണുക',
  'student.courses.availableTitle': 'ലഭ്യമായ കോഴ്സുകൾ',
  'student.courses.availableSubtitle': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾ കണ്ട് സിലബസ് വായിച്ച് ചേരുക.',
  'student.courses.myTitle': 'എന്റെ കോഴ്സുകൾ',
  'student.courses.mySubtitle': 'നിങ്ങൾ ചേർന്ന കോഴ്സുകളുടെ പുരോഗതി പരിശോധിക്കുക.',
  'student.courses.noCourses': 'ഇതുവരെ കോഴ്സുകളിൽ ചേർന്നിട്ടില്ല',
  'student.courses.browseCourses': 'കോഴ്സുകൾ കാണുക',
  'student.courses.enrollNow': 'ഇപ്പോൾ ചേരുക',
  'student.courses.continueLearning': 'പഠനം തുടരുക',
  'student.courses.verificationPending': 'പരിശോധന തുടരുന്നു',
  'student.courses.viewSyllabus': 'സിലബസ് കാണുക',
  'student.courses.modules': 'മൊഡ്യൂളുകൾ',
  'student.courses.lessons': 'പാഠങ്ങൾ',
  'student.courseView.lectures': 'ക്ലാസുകൾ',
  'student.courseView.aboutCourse': 'കോഴ്സിനെക്കുറിച്ച്',
  'student.courseView.myGrade': 'എന്റെ ഗ്രേഡ്',
  'student.courseView.announcements': 'അറിയിപ്പുകൾ',
  'student.courseView.bookmarks': 'ബുക്ക്മാർക്കുകൾ',
  'student.courseView.qa': 'ചോദ്യോത്തരങ്ങൾ',
  'student.courseView.backToCourses': 'എന്റെ കോഴ്സുകളിലേക്ക് മടങ്ങുക',
  'student.courseView.markComplete': 'പൂർത്തിയായതായി അടയാളപ്പെടുത്തുക',
  'student.courseView.completed': 'പൂർത്തിയായി',
  'student.courseView.submitQuiz': 'ക്വിസ് സമർപ്പിക്കുക',
  'student.courseView.finalExam': 'അന്തിമ പരീക്ഷ',
  'student.exams.title': 'പരീക്ഷകൾ & മൂല്യനിർണ്ണയം',
  'student.exams.subtitle': 'തയ്യാറാകുമ്പോൾ അന്തിമ പരീക്ഷ എഴുതുക.',
  'student.exams.startExam': 'പരീക്ഷ ആരംഭിക്കുക',
  'student.exams.resumeExam': 'പരീക്ഷ തുടരുക',
  'student.exams.submitExam': 'പരീക്ഷ സമർപ്പിക്കുക',
  'student.exams.previous': 'മുൻപത്തെ',
  'student.exams.nextQuestion': 'അടുത്ത ചോദ്യം',
  'student.exams.flagReview': 'അവലോകനത്തിനായി അടയാളപ്പെടുത്തുക',
  'student.exams.timeRemaining': 'ബാക്കിയുള്ള സമയം',
  'student.exams.questionOf': 'ചോദ്യം',
  'student.certificates.title': 'എന്റെ സർട്ടിഫിക്കറ്റുകൾ',
  'student.certificates.subtitle': 'ലഭിച്ച സർട്ടിഫിക്കറ്റുകൾ ഡൗൺലോഡ് ചെയ്ത് പങ്കിടുക.',
  'student.certificates.downloadPdf': 'PDF ഡൗൺലോഡ്',
  'student.certificates.print': 'പ്രിന്റ്',
  'student.certificates.verifyPublicly': 'പൊതു പരിശോധന',
  'verify.badge': 'സർട്ടിഫിക്കറ്റ് പരിശോധന',
  'verify.title': 'TNV വർക്ക്‌ഷോപ്പ് സർട്ടിഫിക്കറ്റ് പരിശോധിക്കുക',
  'verify.subtitle': 'സർട്ടിഫിക്കറ്റിലെ നമ്പർ നൽകി ആധികാരികത ഉറപ്പാക്കുക.',
  'verify.placeholder': 'സർട്ടിഫിക്കറ്റ് ID (ഉദാ: TNV-2026-C123456)',
  'verify.button': 'പരിശോധിക്കുക',

  'admin.authoring.bannerTitle': 'ഉള്ളടക്ക നിർമ്മാണ ഭാഷ',
  'admin.authoring.bannerDesc':
    'കോഴ്സ് വിവരങ്ങൾ, മൊഡ്യൂളുകൾ, സെഷനുകൾ, ചോദ്യങ്ങൾ എന്നിവ തിരഞ്ഞെടുത്ത ഭാഷയിൽ നൽകുക. ആ ഭാഷയിൽ കാണുന്ന വിദ്യാർത്ഥികൾക്ക് ഇത് കാണാൻ കഴിയും.',
  'admin.authoring.editingIn': 'നിലവിൽ തയ്യാറാക്കുന്ന ഭാഷ',
  'admin.authoring.fallbackHint': 'ശൂന്യമായാൽ ഇംഗ്ലീഷ് പാഠം കാണിക്കും.',
  'admin.authoring.translationsSaved': 'സേവ് ചെയ്ത ഭാഷകൾ',
  'admin.courses.title': 'കോഴ്സുകളും പാഠ്യപദ്ധതിയും',
  'admin.courses.subtitle': 'സാങ്കേതിക കോഴ്സുകൾ നിർമ്മിക്കുകയും തിരുത്തുകയും പ്രസിദ്ധീകരിക്കുകയും ചെയ്യുക.',
  'admin.courses.createCourse': 'പുതിയ കോഴ്സ് നിർമ്മിക്കുക',
  'admin.courseCreate.createTitle': 'പുതിയ കോഴ്സ് നിർമ്മിക്കുക',
  'admin.courseCreate.editTitle': 'കോഴ്സും സിലബസും തിരുത്തുക',
  'admin.courseCreate.step1': '1. അടിസ്ഥാന വിവരങ്ങൾ',
  'admin.courseCreate.step2': '2. ഉള്ളടക്കവും സെഷനുകളും',
  'admin.courseCreate.step3': '3. പരീക്ഷ',
  'admin.courseCreate.step4': '4. സർട്ടിഫിക്കറ്റുകൾ',
  'admin.courseCreate.step5': '5. അവലോകനവും പ്രസിദ്ധീകരണവും',
  'admin.courseCreate.courseTitleLabel': 'കോഴ്സ് തലക്കെട്ട് *',
  'admin.courseCreate.courseDescLabel': 'കോഴ്സ് വിവരണം *',
  'admin.courseCreate.instructorLabel': 'അധ്യാപകന്റെ പേര്',
  'admin.courseCreate.placeLabel': 'സ്ഥലം (സർട്ടിഫിക്കറ്റിൽ അച്ചടിക്കുന്നത്)',
  'admin.courseCreate.moduleTitleLabel': 'മൊഡ്യൂൾ തലക്കെട്ട്',
  'admin.courseCreate.sessionTitleLabel': 'സെഷൻ തലക്കെട്ട്',
  'admin.courseCreate.examTitleLabel': 'പരീക്ഷയുടെ തലക്കെട്ട്',
  'admin.courseCreate.questionPromptLabel': 'ചോദ്യം',
  'admin.courseCreate.addQuestion': 'ചോദ്യം ചേർക്കുക',
  'admin.courseCreate.updateQuestion': 'ചോദ്യം പുതുക്കുക',
  'admin.exams.title': 'പരീക്ഷാ കേന്ദ്രം',
  'admin.exams.subtitle': 'പരീക്ഷകളും സമയക്രമവും ബഹുഭാഷാ ചോദ്യ ബാങ്കും കൈകാര്യം ചെയ്യുക.',
  'admin.exams.createExam': 'പരീക്ഷ സൃഷ്ടിക്കുക',
  'admin.exams.manageQuestions': 'ചോദ്യങ്ങൾ കൈകാര്യം ചെയ്യുക',
  'admin.exams.questionBank': 'ചോദ്യ ബാങ്ക്',
  'admin.exams.addQuestionTab': 'ചോദ്യം ചേർക്കുക / തിരുത്തുക',
  'admin.exams.csvImportTab': 'CSV / Excel ഇറക്കുമതി',
  'admin.exams.optionA': 'ഓപ്ഷൻ A',
  'admin.exams.optionB': 'ഓപ്ഷൻ B',
  'admin.exams.optionC': 'ഓപ്ഷൻ C',
  'admin.exams.optionD': 'ഓപ്ഷൻ D',
  'admin.exams.saveQuestion': 'ചോദ്യം സേവ് ചെയ്യുക',

  'role.master_admin': 'മാസ്റ്റർ അഡ്മിൻ',
  'role.super_admin': 'സൂപ്പർ അഡ്മിൻ',
  'role.admin': 'അഡ്മിൻ',
  'role.admin_assistant': 'അഡ്മിൻ അസിസ്റ്റന്റ്',
  'role.instructor': 'ഇൻസ്ട്രക്ടർ',
  'role.student': 'വിദ്യാർത്ഥി',
  'role.enrolledStudent': 'ചേർന്ന വിദ്യാർത്ഥി',
  'role.courseInstructor': 'കോഴ്സ് ഇൻസ്ട്രക്ടർ',
  'role.academyAdministrator': 'അക്കാദമി അഡ്മിനിസ്ട്രേറ്റർ',

  'status.approved': 'അംഗീകരിച്ചു',
  'status.verified': 'പരിശോധിച്ചു',
  'status.evaluated': 'വിലയിരുത്തി',
  'status.present': 'ഹാജർ',
  'status.resolved': 'പരിഹരിച്ചു',
  'status.replied': 'മറുപടി നൽകി',
  'status.awaiting_proof': 'പേയ്‌മെന്റ് കാത്തിരിക്കുന്നു',
  'status.pending_review': 'അവലോകനത്തിൽ',
  'status.payment_pending': 'പേയ്‌മെന്റ് ബാക്കി',
  'status.payment_verification_pending': 'പരിശോധന ബാക്കി',
  'status.pending': 'തീരുമാനമാകാത്തത്',
  'status.under_review': 'അവലോകനത്തിൽ',
  'status.in_progress': 'പുരോഗമിക്കുന്നു',
  'status.open': 'തുറന്നിരിക്കുന്നു',
  'status.late': 'വൈകി',
  'status.rejected': 'നിരസിച്ചു',
  'status.suspended': 'സസ്പെൻഡ് ചെയ്തു',
  'status.absent': 'ഹാജരില്ല',
  'status.timed_out': 'സമയം കഴിഞ്ഞു',
  'status.expired': 'കാലാവധി കഴിഞ്ഞു',
  'status.registered': 'രജിസ്റ്റർ ചെയ്തു',
  'status.submitted': 'സമർപ്പിച്ചു',
  'status.excused': 'അവധിയുണ്ട്',
  'status.active': 'സജീവം',
  'status.completed': 'പൂർത്തിയായി',
  'status.not_started': 'തുടങ്ങിയിട്ടില്ല',
  'status.draft': 'ഡ്രാഫ്റ്റ്',
  'status.published': 'പ്രസിദ്ധീകരിച്ചു',
  'status.eligible': 'യോഗ്യൻ',
  'status.pendingCompleteModules': 'ബാക്കി: എല്ലാ മൊഡ്യൂളുകളും പൂർത്തിയാക്കുക',
  'status.pendingPassExam': 'ബാക്കി: പരീക്ഷ വിജയിക്കുക',

  'common.light': 'ലൈറ്റ്',
  'common.dark': 'ഡാർക്ക്',
  'common.logOut': 'ലോഗ് ഔട്ട്',
  'common.closeDialog': 'ഡയലോഗ് അടയ്ക്കുക',
  'common.done': 'പൂർത്തിയായി',
  'common.learning': 'പഠിക്കുന്നു',
  'common.na': 'ലഭ്യമല്ല',
  'header.notifCourse': 'പുതിയ കോഴ്സ്',
  'header.notifLiveSession': 'തത്സമയ സെഷൻ',
  'header.notifMaterial': 'പഠന സാമഗ്രി',
  'header.notifAssignment': 'അസൈൻമെന്റ്',
  'header.notifAcademic': 'അക്കാദമിക്',
  'header.notifAnnouncement': 'അറിയിപ്പ്',
  'header.justNow': 'ഇപ്പോൾ',
  'header.minutesAgo': '{count}മി മുമ്പ്',
  'header.hoursAgo': '{count}മ മുമ്പ്',
  'header.daysAgo': '{count}ദി മുമ്പ്',
  'header.adminDashboard': 'അഡ്മിൻ ഡാഷ്‌ബോർഡ്',
  'header.coursesModules': 'കോഴ്സുകളും മൊഡ്യൂളുകളും',
  'header.scheduleLiveSession': 'തത്സമയ സെഷൻ ഷെഡ്യൂൾ ചെയ്യുക',
  'header.submissionsGrading': 'സമർപ്പണങ്ങളും ഗ്രേഡിംഗും',
  'header.viewStudentPerspective': 'വിദ്യാർത്ഥി കാഴ്ചയിൽ കാണുക',
  'header.instructorDashboard': 'ഇൻസ്ട്രക്ടർ ഡാഷ്‌ബോർഡ്',
  'header.myAssignedCourses': 'എനിക്ക് നൽകിയ കോഴ്സുകൾ',
  'header.learningMaterials': 'പഠന സാമഗ്രികൾ',
  'header.examinations': 'പരീക്ഷകൾ',

  'admin.dashboard.greeting': 'സ്വാഗതം, മാസ്റ്റർ അഡ്മിനിസ്ട്രേറ്റർ!',
  'admin.dashboard.welcome': 'സ്വാഗതം, {name}!',
  'admin.dashboard.activeAdminBadge': 'സജീവ അഡ്മിനിസ്ട്രേറ്റർ',
  'admin.dashboard.overviewBadge': 'അഡ്മിൻ അവലോകനം',
  'admin.dashboard.createCourse': 'കോഴ്സ് സൃഷ്ടിക്കുക',
  'admin.dashboard.enrolledStudentsBtn': 'ചേർന്ന വിദ്യാർത്ഥികൾ',
  'admin.dashboard.publishedCourses': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾ',
  'admin.dashboard.totalCurriculaSingular': 'ആകെ {count} പാഠ്യപദ്ധതി സൃഷ്ടിച്ചു',
  'admin.dashboard.totalCurriculaPlural': 'ആകെ {count} പാഠ്യപദ്ധതികൾ സൃഷ്ടിച്ചു',
  'admin.dashboard.enrolledStudents': 'ചേർന്ന വിദ്യാർത്ഥികൾ',
  'admin.dashboard.activeEnrollmentsSingular': '{count} സജീവ കോഴ്സ് പ്രവേശനം',
  'admin.dashboard.activeEnrollmentsPlural': '{count} സജീവ കോഴ്സ് പ്രവേശനങ്ങൾ',
  'admin.dashboard.pendingEvaluations': 'തീർപ്പാക്കാത്ത മൂല്യനിർണ്ണയങ്ങൾ',
  'admin.dashboard.awaitingGradeSingular': 'ഗ്രേഡിനായി {count} സമർപ്പണം കാത്തിരിക്കുന്നു →',
  'admin.dashboard.awaitingGradePlural': 'ഗ്രേഡിനായി {count} സമർപ്പണങ്ങൾ കാത്തിരിക്കുന്നു →',
  'admin.dashboard.certificatesIssued': 'നൽകിയ സർട്ടിഫിക്കറ്റുകൾ',
  'admin.dashboard.trackCompletionsSingular': '{count} കോഴ്സ് പൂർത്തീകരണം',
  'admin.dashboard.trackCompletionsPlural': '{count} കോഴ്സ് പൂർത്തീകരണങ്ങൾ',
  'admin.dashboard.courseOverviewBadge': 'കോഴ്സ് അവലോകനം',
  'admin.dashboard.courseOverviewTitle': 'കോഴ്സ് പുരോഗതിയും വിദ്യാർത്ഥി പ്രവർത്തനവും',
  'admin.dashboard.courseOverviewSubtitle': 'ചേർന്ന വിദ്യാർത്ഥികൾ, പുരോഗതി, അസൈൻമെന്റുകൾ, പരീക്ഷാ മാർക്കുകൾ എന്നിവ കാണാൻ ഒരു കോഴ്സ് തിരഞ്ഞെടുക്കുക.',
  'admin.dashboard.noCoursesEmpty': 'നിങ്ങൾ ഇതുവരെ കോഴ്സുകളൊന്നും സൃഷ്ടിച്ചിട്ടില്ല. വിദ്യാർത്ഥി പ്രവർത്തനം കാണാൻ ഒരു കോഴ്സ് സൃഷ്ടിക്കുക.',
  'admin.dashboard.createCourseCta': 'കോഴ്സ് സൃഷ്ടിക്കുക',
  'admin.dashboard.loadingActivity': 'കോഴ്സ് പ്രവർത്തന വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
  'admin.dashboard.telemetryEnrolled': 'ചേർന്ന വിദ്യാർത്ഥികൾ:',
  'admin.dashboard.telemetrySubmitted': 'സമർപ്പിച്ച അസൈൻമെന്റുകൾ:',
  'admin.dashboard.telemetryAttempts': 'പരീക്ഷാ ശ്രമങ്ങൾ:',
  'admin.dashboard.telemetryCompleted': 'പൂർത്തിയാക്കിയ വിദ്യാർത്ഥികൾ:',
  'admin.dashboard.studentsEnrolledHeading': '{course} കോഴ്സിൽ ചേർന്ന വിദ്യാർത്ഥികൾ ({count})',
  'admin.dashboard.colStudent': 'വിദ്യാർത്ഥി',
  'admin.dashboard.colProgress': 'പുരോഗതി',
  'admin.dashboard.colAssignments': 'അസൈൻമെന്റുകൾ',
  'admin.dashboard.colExams': 'പരീക്ഷകൾ',
  'admin.dashboard.colEligibility': 'സർട്ടിഫിക്കറ്റ് യോഗ്യത',
  'admin.dashboard.colEnrolledOn': 'ചേർന്ന തീയതി',
  'admin.dashboard.noEnrolledStudents': 'ഈ കോഴ്സിൽ ഇതുവരെ വിദ്യാർത്ഥികളൊന്നും ചേർന്നിട്ടില്ല.',
  'admin.dashboard.submittedCount': '{count} സമർപ്പിച്ചു',
  'admin.dashboard.passedBenchmark': 'വിജയിച്ചു',
  'admin.dashboard.needsRetake': 'വീണ്ടും എഴുതണം',
  'admin.dashboard.pendingAttempt': 'പരീക്ഷ കാത്തിരിക്കുന്നു',
  'admin.dashboard.noExamTrack': 'പരീക്ഷയില്ല',
  'admin.dashboard.reviewIssueCert': 'പരിശോധിച്ച് സർട്ടിഫിക്കറ്റ് നൽകുക →',

  'instructor.dashboard.greeting': 'നമസ്കാരം, {name}!',
  'instructor.dashboard.facultyLabel': 'ഫാക്കൽറ്റിയും കോഴ്സ് ഇൻസ്ട്രക്ടറും',
  'instructor.dashboard.consoleBadge': 'ഇൻസ്ട്രക്ടർ കൺസോൾ',
  'instructor.dashboard.assignedBadge': 'നൽകിയ കോഴ്സുകൾ',
  'instructor.dashboard.gradeSubmissionsBtn': 'സമർപ്പണങ്ങൾ മൂല്യനിർണ്ണയം ചെയ്യുക',
  'instructor.dashboard.uploadMaterialsBtn': 'സാമഗ്രികൾ അപ്‌ലോഡ് ചെയ്യുക',
  'instructor.dashboard.totalCoursesCreatedSingular': 'ആകെ {count} പാഠ്യപദ്ധതി സൃഷ്ടിച്ചു',
  'instructor.dashboard.totalCoursesCreatedPlural': 'ആകെ {count} പാഠ്യപദ്ധതികൾ സൃഷ്ടിച്ചു',
  'instructor.dashboard.noPendingSubmissions': 'ഗ്രേഡ് ചെയ്യാൻ സമർപ്പണങ്ങളൊന്നുമില്ല',
  'instructor.dashboard.certificatesExams': 'സർട്ടിഫിക്കറ്റുകൾ / പരീക്ഷകൾ',
  'instructor.dashboard.examAttemptsCompletedSingular': '{count} പരീക്ഷാ ശ്രമം പൂർത്തിയായി',
  'instructor.dashboard.examAttemptsCompletedPlural': '{count} പരീക്ഷാ ശ്രമങ്ങൾ പൂർത്തിയായി',
  'instructor.dashboard.courseOverviewSubtitle': 'നിങ്ങൾക്ക് നൽകിയ കോഴ്സുകളിലെ വിദ്യാർത്ഥികൾ, പുരോഗതി, അസൈൻമെന്റുകൾ, പരീക്ഷാ മാർക്കുകൾ എന്നിവ പരിശോധിക്കുക.',
  'instructor.dashboard.noAssignedTitle': 'നിങ്ങളുടെ ഫാക്കൽറ്റി പ്രൊഫൈലിലേക്ക് ഇതുവരെ കോഴ്സുകൾ നൽകിയിട്ടില്ല.',
  'instructor.dashboard.noAssignedDesc': 'അക്കാദമി അഡ്മിനിസ്ട്രേറ്റർ ഇൻസ്ട്രക്ടർ മാനേജ്‌മെന്റ് കൺസോളിൽ നിന്ന് കോഴ്സുകൾ നൽകും.',
  'instructor.dashboard.myAssignedCoursesTitle': 'എനിക്ക് നൽകിയ കോഴ്സുകൾ',
  'instructor.dashboard.noAssignedEmptyTitle': 'കോഴ്സുകളൊന്നും നൽകിയിട്ടില്ല',
  'instructor.dashboard.noAssignedEmptyDesc': 'നിങ്ങളുടെ പ്രൊഫൈലിൽ കോഴ്സുകളൊന്നുമില്ല. പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾക്കായി അഭ്യർത്ഥിക്കാം.',
  'instructor.dashboard.pendingRequestSingular': 'പരിശോധനയിലുള്ള {count} കോഴ്സ് അസൈൻമെന്റ് അഭ്യർത്ഥന ഉണ്ട്',
  'instructor.dashboard.pendingRequestPlural': 'പരിശോധനയിലുള്ള {count} കോഴ്സ് അസൈൻമെന്റ് അഭ്യർത്ഥനകൾ ഉണ്ട്',
  'instructor.dashboard.requestAssignmentBtn': 'കോഴ്സ് അസൈൻമെന്റ് അഭ്യർത്ഥിക്കുക',
  'instructor.dashboard.cardStudents': 'വിദ്യാർത്ഥികൾ',
  'instructor.dashboard.cardPendingSubs': 'ബാക്കിയുള്ള സമർപ്പണങ്ങൾ',
  'instructor.dashboard.manageCourseTabs': 'കോഴ്സും ടാബുകളും കൈകാര്യം ചെയ്യുക',
  'instructor.dashboard.quickAssignmentsTitle': 'അസൈൻമെന്റുകളും ഗ്രേഡിംഗും',
  'instructor.dashboard.quickAssignmentsDesc': 'കോഡ്, പ്രോജക്റ്റ് സമർപ്പണങ്ങൾ അവലോകനം ചെയ്യുക',
  'instructor.dashboard.quickExamsTitle': 'പരീക്ഷകൾ',
  'instructor.dashboard.quickExamsDesc': 'കോഴ്സ് പരീക്ഷകൾ സൃഷ്ടിച്ച് കൈകാര്യം ചെയ്യുക',
  'instructor.dashboard.quickAttendanceTitle': 'ഹാജർ രേഖകൾ',
  'instructor.dashboard.quickAttendanceDesc': 'സെഷൻ ഹാജർ രേഖപ്പെടുത്തുകയും ട്രാക്ക് ചെയ്യുകയും ചെയ്യുക',
  'instructor.dashboard.requestModalTitle': 'കോഴ്സ് അസൈൻമെന്റ് അഭ്യർത്ഥിക്കുക',
  'instructor.dashboard.requestModalDesc': 'പ്രസിദ്ധീകരിച്ച കോഴ്സ് തിരഞ്ഞെടുത്ത് അഡ്മിനിസ്ട്രേറ്റർക്ക് അഭ്യർത്ഥന സമർപ്പിക്കുക.',
  'instructor.dashboard.selectCourseLabel': 'പ്രസിദ്ധീകരിച്ച കോഴ്സ് തിരഞ്ഞെടുക്കുക',
  'instructor.dashboard.loadingCourses': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾ ലോഡ് ചെയ്യുന്നു...',
  'instructor.dashboard.messageAdminLabel': 'അക്കാദമി അഡ്മിനുള്ള സന്ദേശം (ഐച്ഛികം)',
  'instructor.dashboard.messageAdminPlaceholder': 'നിങ്ങളുടെ പരിചയസമ്പന്നതയോ ഈ കോഴ്സ് അഭ്യർത്ഥിക്കാനുള്ള കാരണവോ വിശദീകരിക്കുക...',
  'instructor.dashboard.submitting': 'സമർപ്പിക്കുന്നു...',
  'instructor.dashboard.submitRequest': 'അഭ്യർത്ഥന സമർപ്പിക്കുക',

  'student.dashboard.greeting': 'നമസ്കാരം, {name}!',
  'student.dashboard.welcome': 'സ്വാഗതം, {name}!',
  'student.dashboard.batchLabel': '{start}–{end} ബാച്ച്',
  'student.dashboard.joinCommunity': 'കമ്മ്യൂണിറ്റിയിൽ ചേരുക',
  'student.dashboard.milestonesTitle': 'നിങ്ങളുടെ പഠന നാഴികക്കല്ലുകളുടെ പുരോഗതി',
  'student.dashboard.activeProgressBadge': 'സജീവ പുരോഗതി',
  'student.dashboard.milestoneEnrolled': 'ചേർന്ന കോഴ്സുകൾ',
  'student.dashboard.milestoneAttendance': 'തത്സമയ ഹാജർ',
  'student.dashboard.milestoneAssignments': 'അസൈൻമെന്റുകൾ',
  'student.dashboard.milestoneExam': 'സാങ്കേതിക പരീക്ഷ',
  'student.dashboard.milestoneCert': 'പരിശോധിച്ച സർട്ടിഫിക്കറ്റ്',
  'student.dashboard.statusActiveCount': '{count} സജീവം',
  'student.dashboard.statusAttendedCount': '{count} പങ്കെടുത്തു',
  'student.dashboard.statusAllCompleted': 'എല്ലാം പൂർത്തിയായി',
  'student.dashboard.statusPendingCount': '{count} ബാക്കി',
  'student.dashboard.statusNotRequired': 'ആവശ്യമില്ല',
  'student.dashboard.statusPassed': 'വിജയിച്ചു',
  'student.dashboard.statusRemainingCount': '{count} ശേഷിക്കുന്നു',
  'student.dashboard.statusIssuedVerified': 'നൽകി & പരിശോധിച്ചു',
  'student.dashboard.statusInProgress': 'പുരോഗമിക്കുന്നു',
  'student.dashboard.cardProgressSummary': '{inProgress} പുരോഗതിയിൽ • {completed} പൂർത്തിയായി',
  'student.dashboard.overallProgress': 'ആകെ പുരോഗതി',
  'student.dashboard.sessionsCompletedCount': '{count} സെഷനുകൾ പൂർത്തിയായി',
  'student.dashboard.pendingTasks': 'തീർപ്പാക്കാത്ത ജോലികൾ',
  'student.dashboard.upcomingExamSingular': '{count} വരാനിരിക്കുന്ന പരീക്ഷ',
  'student.dashboard.upcomingExamPlural': '{count} വരാനിരിക്കുന്ന പരീക്ഷകൾ',
  'student.dashboard.certificatesCard': 'സർട്ടിഫിക്കറ്റുകൾ',
  'student.dashboard.viewCredentialsLink': 'സർട്ടിഫിക്കറ്റുകൾ കാണുക →',
  'student.dashboard.completeSessionsUnlock': 'തുറക്കാൻ എല്ലാ സെഷനുകളും പൂർത്തിയാക്കുക',
  'student.dashboard.activeCoursesHeading': 'സജീവ കോഴ്സുകൾ',
  'student.dashboard.viewAllEnrolled': 'ചേർന്ന എല്ലാ കോഴ്സുകളും കാണുക ({count})',
  'student.dashboard.resubmitPayment': 'പേയ്‌മെന്റ് വീണ്ടും സമർപ്പിക്കുക',
  'student.dashboard.continueCourse': 'കോഴ്സ് തുടരുക',
  'student.dashboard.courseProgress': 'കോഴ്സ് പുരോഗതി',
  'student.dashboard.sessionsLabel': 'സെഷനുകൾ',
  'student.dashboard.certificateStatus': 'സർട്ടിഫിക്കറ്റ് നില',
  'student.dashboard.certificateIssued': 'സർട്ടിഫിക്കറ്റ് നൽകി',
  'student.dashboard.publishedCatalogTitle': 'പ്രസിദ്ധീകരിച്ച സാങ്കേതിക കോഴ്സുകൾ ({count})',
  'student.dashboard.publishedCatalogDesc': 'നിങ്ങൾ ഇതുവരെ ഒരു കോഴ്സിലും ചേർന്നിട്ടില്ല. ലഭ്യമായ കോഴ്സുകൾ കണ്ട് പഠനം ആരംഭിക്കുക:',
  'student.dashboard.viewFullDirectory': 'മുഴുവൻ പട്ടികയും കാണുക',
  'student.dashboard.publishedTrackBadge': 'പ്രസിദ്ധീകരിച്ച കോഴ്സ്',
  'student.dashboard.noPublishedCourses': 'നിലവിൽ പ്രസിദ്ധീകരിച്ച കോഴ്സുകളൊന്നുമില്ല.',
  'student.dashboard.upcomingLiveTitle': 'വരാനിരിക്കുന്ന തത്സമയ സെഷനുകൾ',
  'student.dashboard.viewSchedule': 'ഷെഡ്യൂൾ കാണുക',
  'student.dashboard.noUpcomingLive': 'വരാനിരിക്കുന്ന തത്സമയ സെഷനുകളൊന്നുമില്ല.',
  'student.dashboard.liveNow': 'ഇപ്പോൾ തത്സമയം',
  'student.dashboard.ended': 'അവസാനിച്ചു',
  'student.dashboard.upcoming': 'വരാനിരിക്കുന്നത്',
  'student.dashboard.joinLiveClass': 'തത്സമയ ക്ലാസ്സിൽ ചേരുക',
  'student.dashboard.sessionEnded': 'സെഷൻ അവസാനിച്ചു',
  'student.dashboard.opensAt': '{time}-ന് തുറക്കും',
  'student.dashboard.technicalExamHeading': 'സാങ്കേതിക പരീക്ഷ',
  'student.dashboard.alreadySubmitted': 'ഇതിനകം സമർപ്പിച്ചു',
  'student.dashboard.durationMins': 'ദൈർഘ്യം: {mins} മിനിറ്റ്',
  'student.dashboard.passingMarks': 'വിജയ മാർക്ക്: {passing} / {total}',
  'student.dashboard.viewCertificate': 'സർട്ടിഫിക്കറ്റ് കാണുക',
  'student.dashboard.noAttemptsLeft': 'ഇതിനകം സമർപ്പിച്ചു (ശ്രമങ്ങളില്ല)',
  'student.dashboard.resumeExam': 'പരീക്ഷ തുടരുക',
  'student.dashboard.retakeExamLeft': 'വീണ്ടും എഴുതുക ({count} ബാക്കി)',
  'student.dashboard.lockedSessionsDone': 'ലോക്ക് ചെയ്തു ({percent}% പൂർത്തിയായി)',
  'student.dashboard.startExam': 'പരീക്ഷ ആരംഭിക്കുക',
  'student.dashboard.noScheduledExams': 'നിലവിൽ പരീക്ഷകളൊന്നും ഷെഡ്യൂൾ ചെയ്തിട്ടില്ല.',
  'student.dashboard.topLearners': 'മികച്ച പഠിതാക്കൾ',
  'student.dashboard.viewFullLeaderboard': 'മുഴുവൻ ലീഡർബോർഡ് കാണുക',
  'student.dashboard.noLeaderboardYet': 'ലീഡർബോർഡിൽ എത്താൻ കോഴ്സുകളും പരീക്ഷകളും പൂർത്തിയാക്കുക.',
  'student.dashboard.youTag': '(നിങ്ങൾ)',
  'student.dashboard.yourOverallRank': 'നിങ്ങളുടെ ആകെ റാങ്ക്',
  'student.dashboard.recentAnnouncements': 'സമീപകാല അറിയിപ്പുകൾ',
  'student.dashboard.noAnnouncementsYet': 'ഇതുവരെ അറിയിപ്പുകളൊന്നുമില്ല.',

  'student.profile.badge': 'അക്കാദമിക് രേഖ',
  'student.profile.title': 'വിദ്യാർത്ഥി പ്രൊഫൈലും വിവരങ്ങളും',
  'student.profile.subtitle': 'സർട്ടിഫിക്കറ്റ് നിർമ്മാണത്തിനും കോളേജ് ഹാജർ പരിശോധനയ്ക്കുമായി നിങ്ങളുടെ വിവരങ്ങൾ ഉപയോഗിക്കുന്നു.',
  'student.profile.savedMsg': 'പ്രൊഫൈൽ വിവരങ്ങൾ വിജയകരമായി സേവ് ചെയ്തു.',
  'student.profile.fullNameLabel': 'മുഴുവൻ പേര് (സർട്ടിഫിക്കറ്റിൽ അച്ചടിക്കുന്നത്)',
  'student.profile.phoneLabel': 'ഫോൺ നമ്പർ (WhatsApp)',
  'student.profile.collegeLabel': 'കോളേജ് / സ്ഥാപനത്തിന്റെ പേര്',
  'student.profile.deptLabel': 'വിഭാഗം / ബിരുദം',
  'student.profile.yearLabel': 'പഠിക്കുന്ന വർഷം',
  'student.profile.leaderboardLabel': 'ലീഡർബോർഡിൽ എന്നെ കാണിക്കുക',
  'student.profile.leaderboardDesc': 'മറ്റ് വിദ്യാർത്ഥികൾക്ക് നിങ്ങളുടെ പേരിന്റെ ആദ്യ ഭാഗം മാത്രമേ കാണാനാകൂ.',
  'student.profile.saveBtn': 'പ്രൊഫൈൽ വിവരങ്ങൾ സേവ് ചെയ്യുക',

  'student.doubts.badge': 'സഹപാഠി & മെന്റർ പിന്തുണ',
  'student.doubts.title': 'വർക്ക്‌ഷോപ്പ് സംശയങ്ങളും കമ്മ്യൂണിറ്റിയും',
  'student.doubts.subtitle': 'പാഠ്യപദ്ധതി സഹായത്തിനായി സഹപാഠികളുമായും ഇൻസ്ട്രക്ടർമാരുമായും WhatsApp വഴി ബന്ധപ്പെടുക.',
  'student.doubts.whatsappTitle': 'ഔദ്യോഗിക ബാച്ച് WhatsApp കമ്മ്യൂണിറ്റി',
  'student.doubts.whatsappDesc': 'തത്സമയ അറിയിപ്പുകൾ, ക്ലാസ് ഓർമ്മപ്പെടുത്തലുകൾ, നോട്ടുകൾ, ഇൻസ്ട്രക്ടർ സഹായം.',
  'student.doubts.joinWhatsappBtn': 'WhatsApp ഗ്രൂപ്പിൽ ചേരുക',
  'student.doubts.whatsappFooter': 'TNV Workshop അക്കാദമിക് കോർഡിനേഷൻ ഡെസ്ക് നിയന്ത്രിക്കുന്നത്.',
  'student.doubts.emailTitle': 'ഇമെയിൽ സഹായം',
  'student.doubts.emailDesc': 'കോഡ് അവലോകനങ്ങൾക്കോ അസൈൻമെന്റ് സംശയങ്ങൾക്കോ ബന്ധപ്പെടുക.',
  'student.doubts.helplineTitle': 'അക്കാദമിക് ഹെൽപ്പ്‌ലൈൻ',
  'student.doubts.helplineDesc': 'തിങ്കൾ മുതൽ ശനി വരെ രാവിലെ 9:00 മുതൽ വൈകിട്ട് 7:00 വരെ ലഭ്യമാണ്.',

  'notifications.studentTitle': 'അറിയിപ്പ് കേന്ദ്രം',
  'notifications.adminTitle': 'അഡ്മിൻ അറിയിപ്പുകൾ',
  'notifications.studentSubtitle': 'പ്രവേശന അംഗീകാരങ്ങൾ, അസൈൻമെന്റ് അവലോകനങ്ങൾ, പരീക്ഷകൾ, തത്സമയ ക്ലാസ് അറിയിപ്പുകൾ എന്നിവ കാണുക.',
  'notifications.adminSubtitle': 'വിദ്യാർത്ഥി പ്രവേശന അറിയിപ്പുകൾ, സമർപ്പണങ്ങൾ, സിസ്റ്റം സന്ദേശങ്ങൾ.',
  'notifications.unreadCount': '{count} വായിക്കാത്തവ',
  'notifications.markAllRead': 'എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക',
  'notifications.emptyStudent': 'കാണിക്കാൻ അറിയിപ്പുകളൊന്നുമില്ല.',
  'notifications.emptyAdmin': 'നിങ്ങളുടെ അഡ്മിൻ ഇൻബോക്സിൽ അറിയിപ്പുകളൊന്നുമില്ല.',
  'notifications.openLink': 'തുറക്കുക',
  'notifications.goToLink': 'ലിങ്കിലേക്ക് പോകുക',
  'notifications.markRead': 'വായിച്ചതായി അടയാളപ്പെടുത്തുക',
  'notifications.detailsTitle': 'അറിയിപ്പ് വിശദാംശങ്ങൾ',
  'notifications.typeSuffix': '{type} അറിയിപ്പ്',

  'verify.officialVerified': 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ് പരിശോധിച്ചുറപ്പിച്ചു',
  'verify.validActive': 'സാധുതയുള്ളതും സജീവവും',
  'verify.recipientName': 'സ്വീകർത്താവിന്റെ പേര്:',
  'verify.credentialStatus': 'സർട്ടിഫിക്കറ്റ് നില:',
  'verify.courseProgramTitle': 'കോഴ്സ് / പ്രോഗ്രാം പേര്:',
  'verify.overallScoreGrade': 'ആകെ സ്കോറും ഗ്രേഡും:',
  'verify.issueDate': 'നൽകിയ തീയതി:',
  'verify.signatory': 'ഒപ്പിട്ടയാൾ:',
  'verify.downloadOfficialPdf': 'ഔദ്യോഗിക PDF സർട്ടിഫിക്കറ്റ് ഡൗൺലോഡ് ചെയ്യുക',
  'verify.invalidTitle': 'അസാധുവായ അല്ലെങ്കിൽ തിരിച്ചറിയാനാകാത്ത സർട്ടിഫിക്കറ്റ്',
  'verify.invalidDesc': '"{id}" എന്ന സർട്ടിഫിക്കറ്റ് ഞങ്ങളുടെ രേഖകളിൽ കണ്ടെത്തിയില്ല. ദയവായി ID പരിശോധിക്കുക അല്ലെങ്കിൽ contact@tamilnaduvolunteers.org-ൽ ബന്ധപ്പെടുക.',

  'auth.forgot.title': 'പാസ്‌വേഡ് വീണ്ടെടുക്കൽ',
  'auth.forgot.subtitle': 'പാസ്‌വേഡ് വീണ്ടെടുക്കൽ നിർദ്ദേശങ്ങൾ ലഭിക്കാൻ നിങ്ങളുടെ രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ നൽകുക.',
  'auth.forgot.invalidEmail': 'ദയവായി സാധുവായ ഒരു ഇമെയിൽ വിലാസം നൽകുക.',
  'auth.forgot.sentDesc': 'പാസ്‌വേഡ് റീസെറ്റ് ലിങ്ക് {email}-ലേക്ക് അയച്ചിട്ടുണ്ട്. ദയവായി നിങ്ങളുടെ ഇൻബോക്സ് പരിശോധിക്കുക.',
  'auth.forgot.backSignIn': 'സൈൻ ഇന്നിലേക്ക് മടങ്ങുക',
  'auth.forgot.emailLabel': 'രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ *',
  'auth.forgot.sendBtn': 'പാസ്‌വേഡ് റീസെറ്റ് ലിങ്ക് അയയ്ക്കുക',
  'auth.forgot.returnLogin': 'ലോഗിനിലേക്ക് മടങ്ങുക',

  'common.course': 'കോഴ്സ്',
  'common.student': 'വിദ്യാർത്ഥി',
  'common.flexible': 'സൗകര്യപ്രദം',
  'common.clear': 'മായ്ക്കുക',
  'common.actions': 'പ്രവർത്തനങ്ങൾ',
  'common.noFile': 'ഫയൽ ഇല്ല',
  'common.dismiss': 'നിരസിക്കുക',
  'common.view': 'കാണുക',
  'status.passed': 'വിജയിച്ചു',
  'status.failed': 'പരാജയപ്പെട്ടു',
  'status.closed': 'അടച്ചു',
  'status.fulfilled': 'നിറവേറ്റി',

  'admin.students.title': 'വിദ്യാർത്ഥി മാനേജ്മെന്റ്',
  'admin.students.subtitle': 'നിങ്ങളുടെ കോഴ്സുകളിൽ ചേർന്ന വിദ്യാർത്ഥികളെ പ്രദർശിപ്പിക്കുന്നു ({name}). ഒന്നിലധികം കോഴ്സ് എൻറോൾമെന്റുകൾ വിദ്യാർത്ഥി തിരിച്ച് ഗ്രൂപ്പുചെയ്തിരിക്കുന്നു.',
  'admin.students.enrolledCount': 'ചേർന്ന വിദ്യാർത്ഥികൾ: {count}',
  'admin.students.bulkAddBtn': 'വിദ്യാർത്ഥികളെ ബൾക്കായി ചേർക്കുക',
  'admin.students.searchPlaceholder': 'വിദ്യാർത്ഥിയുടെ പേര്, ഇമെയിൽ, കോളേജ് എന്നിവ തിരയുക...',
  'admin.students.allCourses': 'എന്റെ എല്ലാ കോഴ്സുകളും',
  'admin.students.allStatuses': 'എല്ലാ എൻറോൾമെന്റ് നിലകളും',
  'admin.students.statusActive': 'സജീവമായി പഠിക്കുന്നു',
  'admin.students.statusCompleted': 'പാഠ്യപദ്ധതി പൂർത്തിയായി',
  'admin.students.statusPending': 'അംഗീകാരം തീർച്ചപ്പെടുത്തിയിട്ടില്ല',
  'admin.students.colStudent': 'വിദ്യാർത്ഥി',
  'admin.students.colCollegeContact': 'കോളേജ് & ബന്ധപ്പെടാനുള്ള വിവരം',
  'admin.students.colCourses': 'ചേർന്ന കോഴ്സ്(കൾ)',
  'admin.students.colTracks': 'ട്രാക്കുകൾ',
  'admin.students.colEnrolledDate': 'ചേർന്ന തീയതി',
  'admin.students.colActions': 'പ്രവർത്തനങ്ങൾ',
  'admin.students.loading': 'വിദ്യാർത്ഥി ഡയറക്ടറി ലോഡ് ചെയ്യുന്നു...',
  'admin.students.empty': 'നിങ്ങളുടെ ഫിൽട്ടറുകളുമായി പൊരുത്തപ്പെടുന്ന വിദ്യാർത്ഥികളെ കണ്ടെത്തിയില്ല.',
  'admin.students.noPhone': 'ഫോൺ രേഖപ്പെടുത്തിയിട്ടില്ല',
  'admin.students.courseSingular': 'കോഴ്സ്',
  'admin.students.coursePlural': 'കോഴ്സുകൾ',
  'admin.students.inspectProgress': 'പുരോഗതി പരിശോധിക്കുക',
  'admin.students.modalTitle': 'വിദ്യാർത്ഥി പ്രൊഫൈൽ: {name}',
  'admin.students.modalDesc': 'സമഗ്ര കോഴ്സ് പുരോഗതി, അസൈൻമെന്റുകൾ, പാഠ്യപദ്ധതി നില',
  'admin.students.emailLabel': 'ഇമെയിൽ:',
  'admin.students.phoneLabel': 'ഫോൺ:',
  'admin.students.collegeLabel': 'കോളേജ്:',
  'admin.students.tracksLabel': 'ചേർന്ന ട്രാക്കുകൾ:',
  'admin.students.breakdownTitle': 'ചേർന്ന കോഴ്സുകളും അക്കാദമിക് പുരോഗതിയും',
  'admin.students.enrolledOnLabel': 'ചേർന്ന തീയതി: {date}',
  'admin.students.progressLabel': 'കോഴ്സ് സെഷൻ പുരോഗതി:',
  'admin.students.badgeCompleted': 'പൂർത്തിയായി',
  'admin.students.badgeInProgress': 'പുരോഗതിയിലാണ്',

  'admin.bulkStudents.title': 'വിദ്യാർത്ഥികളെ ബൾക്കായി ചേർക്കുക',
  'admin.bulkStudents.desc': 'നിലവിലുള്ള ഉപയോക്താക്കളെ മാറ്റിയെഴുതാതെ പുതിയ വിദ്യാർത്ഥി അക്കൗണ്ടുകൾ സൃഷ്ടിക്കാൻ CSV അല്ലെങ്കിൽ Excel (.xlsx) ഫയൽ അപ്‌ലോഡ് ചെയ്യുക.',
  'admin.bulkStudents.uploadAnother': 'മറ്റൊരു ഫയൽ അപ്‌ലോഡ് ചെയ്യുക',
  'admin.bulkStudents.createBtn': '{count} വിദ്യാർത്ഥി അക്കൗണ്ട്(കൾ) സൃഷ്ടിക്കുക',
  'admin.bulkStudents.step1Title': '1. ടെംപ്ലേറ്റ് ഡൗൺലോഡ് ചെയ്ത് വിദ്യാർത്ഥി പട്ടിക അപ്‌ലോഡ് ചെയ്യുക',
  'admin.bulkStudents.step1Desc': 'ആവശ്യമായ കോളങ്ങൾ: Full Name, Email. ഓപ്ഷണൽ: Phone, College Name, Department, Year of Study. നിലവിലുള്ള അക്കൗണ്ടുകൾ മാറ്റിയെഴുതില്ല.',
  'admin.bulkStudents.downloadCsv': 'CSV ടെംപ്ലേറ്റ് ഡൗൺലോഡ്',
  'admin.bulkStudents.downloadExcel': 'Excel ടെംപ്ലേറ്റ് ഡൗൺലോഡ്',
  'admin.bulkStudents.selectedFile': 'തിരഞ്ഞെടുത്ത ഫയൽ: {name}',
  'admin.bulkStudents.supportedFormats': '.csv, .xlsx ഫയലുകൾ പിന്തുണയ്ക്കുന്നു (പരമാവധി 5 MB, 500 വരികൾ).',
  'admin.bulkStudents.validating': 'ഫയൽ സാധൂകരിക്കുന്നു...',
  'admin.bulkStudents.chooseDifferent': 'മറ്റൊരു ഫയൽ തിരഞ്ഞെടുക്കുക',
  'admin.bulkStudents.uploadFile': 'CSV / Excel അപ്‌ലോഡ്',
  'admin.bulkStudents.totalParsed': 'ആകെ വരികൾ',
  'admin.bulkStudents.validReady': 'സാധുവായതും സൃഷ്ടിക്കാൻ തയ്യാറായതും',
  'admin.bulkStudents.invalidExists': 'അസാധു / ഇതിനകം നിലവിലുണ്ട്',
  'admin.bulkStudents.step2Title': '2. പ്രിവ്യൂ & പ്രീ-വാലിഡേഷൻ ഫലങ്ങൾ',
  'admin.bulkStudents.tabAll': 'എല്ലാം ({count})',
  'admin.bulkStudents.tabReady': 'തയ്യാർ ({count})',
  'admin.bulkStudents.tabIssues': 'പ്രശ്നങ്ങൾ ({count})',
  'admin.bulkStudents.colRow': 'വരി',
  'admin.bulkStudents.colFullName': 'പൂർണ്ണ നാമം',
  'admin.bulkStudents.colEmail': 'ഇമെയിൽ',
  'admin.bulkStudents.colCollegeDept': 'കോളേജ് / വകുപ്പ്',
  'admin.bulkStudents.colValidation': 'സാധൂകരണം',
  'admin.bulkStudents.missing': 'കാണാനില്ല',
  'admin.bulkStudents.ready': 'തയ്യാർ',
  'admin.bulkStudents.studentsAdded': 'ചേർത്ത വിദ്യാർത്ഥികൾ',
  'admin.bulkStudents.failedSkipped': 'പരാജയപ്പെട്ട / ഒഴിവാക്കിയ വരികൾ',
  'admin.bulkStudents.downloadFailedCsv': 'പരാജയപ്പെട്ട വരികളുടെ CSV ഡൗൺലോഡ്',
  'admin.bulkStudents.addedAccounts': 'ചേർത്ത അക്കൗണ്ടുകൾ ({count})',
  'admin.bulkStudents.failedRowsTitle': 'പരാജയപ്പെട്ട / ഒഴിവാക്കിയ വരികൾ ({count})',

  'admin.paid.title': 'പണമടച്ചുള്ള കോഴ്സ് എൻറോൾമെന്റുകൾ',
  'admin.paid.subtitleCanApprove': 'വിദ്യാർത്ഥി ആക്സസ് അംഗീകരിക്കുന്നതിന് മുമ്പ് നിങ്ങളുടെ ബാങ്ക് സ്റ്റേറ്റ്മെന്റിൽ റഫറൻസ് കോഡുകളും ലഭിച്ച തുകയും പരിശോധിക്കുക.',
  'admin.paid.subtitleViewOnly': 'നിങ്ങൾക്ക് നിയോഗിച്ച കോഴ്സുകളുടെ പണമടച്ചുള്ള എൻറോൾമെന്റ് സമർപ്പണങ്ങളും സ്ഥിരീകരണ നിലയും കാണുക.',
  'admin.paid.exportCsv': 'CSV എക്സ്പോർട്ട്',
  'admin.paid.tabPending': 'അംഗീകാരം തീർച്ചപ്പെടുത്തിയിട്ടില്ല',
  'admin.paid.tabApproved': 'അംഗീകരിച്ചു',
  'admin.paid.tabRejected': 'നിരസിച്ചു',
  'admin.paid.searchPlaceholder': 'വിദ്യാർത്ഥിയുടെ പേര്, ഇമെയിൽ, റഫ് കോഡ് അല്ലെങ്കിൽ UTR തിരയുക...',
  'admin.paid.allCourses': 'എല്ലാ കോഴ്സുകളും',
  'admin.paid.colStudent': 'വിദ്യാർത്ഥി',
  'admin.paid.colContact': 'ബന്ധപ്പെടാൻ',
  'admin.paid.colCourse': 'കോഴ്സ്',
  'admin.paid.colExpected': 'പ്രതീക്ഷിച്ച തുക',
  'admin.paid.colRefUtr': 'റഫ് കോഡ് / UTR',
  'admin.paid.colSubmitted': 'സമർപ്പിച്ച തീയതി',
  'admin.paid.colScreenshot': 'സ്ക്രീൻഷോട്ട്',
  'admin.paid.colStatus': 'നില',
  'admin.paid.colApprovedInfo': 'അംഗീകരിച്ചത് / വിവരം',
  'admin.paid.colActions': 'പ്രവർത്തനങ്ങൾ',
  'admin.paid.loading': 'പണമടച്ചുള്ള കോഴ്സ് എൻറോൾമെന്റുകൾ ലോഡ് ചെയ്യുന്നു...',
  'admin.paid.empty': 'തിരഞ്ഞെടുത്ത ഫിൽട്ടറുകളുമായി പൊരുത്തപ്പെടുന്ന {tab} എൻറോൾമെന്റുകളൊന്നുമില്ല.',
  'admin.paid.noPhone': 'ഫോൺ ഇല്ല',
  'admin.paid.awaitingReview': 'അവലോകനത്തിനായി കാത്തിരിക്കുന്നു',
  'admin.paid.verifiedAdmin': 'പരിശോധിച്ച അഡ്മിൻ',
  'admin.paid.verifyApproveBtn': 'പരിശോധിച്ച് അംഗീകരിക്കുക',
  'admin.paid.rejectBtn': 'നിരസിക്കുക',
  'admin.paid.proofModalTitle': 'പേയ്‌മെന്റ് തെളിവ് — {name}',
  'admin.paid.approveModalTitle': 'ബാങ്ക് രസീത് പരിശോധിച്ച് എൻറോൾമെന്റ് അംഗീകരിക്കുക',
  'admin.paid.approveModalDesc': 'സ്ക്രീൻഷോട്ട് മാത്രമല്ല, ബാങ്ക് സ്റ്റേറ്റ്മെന്റിൽ പരിശോധിക്കുക.',
  'admin.paid.bankWarning': 'സ്ക്രീൻഷോട്ട് മാത്രമല്ല, ബാങ്ക് സ്റ്റേറ്റ്മെന്റിൽ പരിശോധിക്കുക.',
  'admin.paid.expectedAmountLabel': 'പ്രതീക്ഷിച്ച തുക:',
  'admin.paid.refCodeLabel': 'റഫറൻസ് കോഡ്:',
  'admin.paid.utrLabel': 'UTR:',
  'admin.paid.receivedAmountLabel': 'ഈ റഫറൻസിനായി ബാങ്ക് സ്റ്റേറ്റ്മെന്റിൽ കാണുന്ന തുക നൽകുക *',
  'admin.paid.notesLabel': 'പരിശോധന കുറിപ്പുകൾ (ഓപ്ഷണൽ, പരമാവധി 500 അക്ഷരങ്ങൾ)',
  'admin.paid.notesPlaceholder': 'ഉദാ. HDFC സ്റ്റേറ്റ്മെന്റ് ബാച്ച് #14-ൽ പരിശോധിച്ചു',
  'admin.paid.rejectCorrectionBtn': 'നിരസിക്കുക / തിരുത്തൽ അഭ്യർത്ഥിക്കുക',
  'admin.paid.confirmCheckbox': 'ബാങ്ക് അക്കൗണ്ടിൽ ₹{amount} ലഭിച്ചതായി ഞാൻ സ്ഥിരീകരിക്കുന്നു.',
  'admin.paid.approveUnlockBtn': 'അംഗീകരിച്ച് കോഴ്സ് അൺലോക്ക് ചെയ്യുക',
  'admin.paid.rejectModalTitle': 'നിരസിക്കുക / പേയ്‌മെന്റ് തിരുത്തൽ അഭ്യർത്ഥിക്കുക',
  'admin.paid.rejectModalDesc': 'വിദ്യാർത്ഥിക്ക് ശരിയായ പേയ്‌മെന്റ് തെളിവ് വീണ്ടും സമർപ്പിക്കാൻ കഴിയുന്ന തരത്തിൽ വ്യക്തമായ കാരണം നൽകുക.',
  'admin.paid.rejectReasonLabel': 'നിരസിക്കാനുള്ള കാരണം *',
  'admin.paid.rejectReasonPlaceholder': 'ഉദാ. തുക പൊരുത്തപ്പെടുന്നില്ല / ബാങ്ക് സ്റ്റേറ്റ്മെന്റിൽ UTR കണ്ടെത്തിയില്ല...',
  'admin.paid.confirmRejectBtn': 'നിരസിക്കൽ സ്ഥിരീകരിക്കുക',

  'admin.settings.badge': 'ക്രമീകരണങ്ങൾ',
  'admin.settings.title': 'പ്ലാറ്റ്‌ഫോം & വർക്ക്‌ഷോപ്പ് ക്രമീകരണങ്ങൾ',
  'admin.settings.subtitle': 'WhatsApp കമ്മ്യൂണിറ്റി ലിങ്ക്, UPI പേയ്‌മെന്റ് വിശദാംശങ്ങൾ, ഡിഫോൾട്ട് സർട്ടിഫിക്കറ്റ് ഒപ്പിടുന്നയാൾ എന്നിവ അപ്ഡേറ്റ് ചെയ്യുക.',
  'admin.settings.savedMsg': 'ക്രമീകരണങ്ങൾ സംരക്ഷിച്ചു. മാറ്റങ്ങൾ ഉടനടി പ്രാബല്യത്തിൽ വരും.',
  'admin.settings.invalidEmail': 'ദയവായി സാധുവായ ഒരു സപ്പോർട്ട് ഇമെയിൽ വിലാസം നൽകുക.',
  'admin.settings.whatsappTitle': 'സംശയ നിവാരണ & WhatsApp കമ്മ്യൂണിറ്റി',
  'admin.settings.whatsappDesc': 'രജിസ്റ്റർ ചെയ്തതും അംഗീകരിക്കപ്പെട്ടതുമായ എല്ലാ വിദ്യാർത്ഥികൾക്കും ലഭ്യമായ ഔദ്യോഗിക WhatsApp ഗ്രൂപ്പ് ലിങ്ക് അപ്ഡേറ്റ് ചെയ്യുക.',
  'admin.settings.whatsappLabel': 'WhatsApp കമ്മ്യൂണിറ്റി ഗ്രൂപ്പ് ലിങ്ക് *',
  'admin.settings.whatsappHelper': 'ഈ ലിങ്കിലേക്ക് നേരിട്ട് പ്രവേശിക്കാൻ വിദ്യാർത്ഥികൾ അവരുടെ ഡാഷ്‌ബോർഡിൽ കമ്മ്യൂണിറ്റി ബട്ടൺ ക്ലിക്ക് ചെയ്യുന്നു.',
  'admin.settings.paymentTitle': 'പേയ്‌മെന്റ് സ്ഥിരീകരണ വിവരങ്ങൾ',
  'admin.settings.paymentDesc': 'സ്ഥിരീകരണം തീർച്ചപ്പെടുത്തിയിട്ടില്ലാത്ത വിദ്യാർത്ഥികൾക്ക് കാണിക്കുന്ന പേയ്‌മെന്റ് സ്വീകർത്താവിന്റെ വിവരങ്ങൾ ക്രമീകരിക്കുക.',
  'admin.settings.upiLabel': 'ഔദ്യോഗിക സ്വീകർത്താവിന്റെ UPI ID *',
  'admin.settings.accountNameLabel': 'അക്കൗണ്ട് ഉടമയുടെ പേര് *',
  'admin.settings.bankNameLabel': 'ബാങ്ക് & ബ്രാഞ്ചിന്റെ പേര്',
  'admin.settings.accountNoLabel': 'ബാങ്ക് അക്കൗണ്ട് നമ്പർ',
  'admin.settings.ifscLabel': 'IFSC കോഡ്',
  'admin.settings.qrUrlLabel': 'ഓപ്ഷണൽ സ്റ്റാറ്റിക് QR കോഡ് ഇമേജ് URL',
  'admin.settings.certTitle': 'സർട്ടിഫിക്കറ്റ് വിവരങ്ങളും ഒപ്പിടുന്നയാളും',
  'admin.settings.certDesc': 'വിജയിക്കുന്ന വിദ്യാർത്ഥികൾക്കായി തയ്യാറാക്കുന്ന PDF സർട്ടിഫിക്കറ്റുകളിൽ അച്ചടിക്കുന്നു.',
  'admin.settings.signatoryNameLabel': 'പ്രാഥമിക ഒപ്പിടുന്നയാളുടെ പേര് *',
  'admin.settings.signatoryTitleLabel': 'പ്രാഥമിക ഒപ്പിടുന്നയാളുടെ പദവി *',
  'admin.settings.helplineTitle': 'ഹെൽപ്പ്‌ലൈൻ കോൺടാക്റ്റുകൾ',
  'admin.settings.helplineDesc': 'ലാൻഡിംഗ് പേജ് ഫുട്ടറിലും വിദ്യാർത്ഥി സപ്പോർട്ട് ചാനലുകളിലും പ്രദർശിപ്പിക്കുന്നു.',
  'admin.settings.supportEmailLabel': 'സപ്പോർട്ട് ഇമെയിൽ *',
  'admin.settings.supportPhoneLabel': 'അക്കാദമിക് ഹെൽപ്പ്‌ലൈൻ ഫോൺ *',
  'admin.settings.saveBtn': 'മാറ്റങ്ങൾ സംരക്ഷിക്കുക',

  'admin.rbac.title': 'റോൾ അധിഷ്ഠിത ആക്സസ് നിയന്ത്രണ (RBAC) ശ്രേണി',
  'admin.rbac.subtitle': 'റോൾ ശ്രേണി: മാസ്റ്റർ അഡ്മിൻ > സൂപ്പർ അഡ്മിൻ > അഡ്മിൻ > അഡ്മിൻ അസിസ്റ്റന്റ് > ഇൻസ്ട്രക്ടർ > വിദ്യാർത്ഥി',
  'admin.rbac.loading': 'ലോഡ് ചെയ്യുന്നു...',
  'admin.rbac.synced': 'സമന്വയിപ്പിച്ചു',
  'admin.rbac.default': 'ഡിഫോൾട്ട്',
  'admin.rbac.yourRole': 'നിങ്ങളുടെ റോൾ: {role}',
  'admin.rbac.refresh': 'പുതുക്കുക',
  'admin.rbac.chain': 'ശൃംഖല:',
  'admin.rbac.yourSession': 'നിങ്ങളുടെ സെഷൻ',
  'admin.rbac.direct': 'നേരിട്ട്:',
  'admin.rbac.effective': 'ഫലപ്രദമായത്:',
  'admin.rbac.hideInherited': '{count} പാരമ്പര്യ അനുമതികൾ മറയ്ക്കുക',
  'admin.rbac.showInherited': 'താഴ്ന്ന തലങ്ങളിൽ നിന്നുള്ള +{count} പാരമ്പര്യ അനുമതികൾ കാണിക്കുക',
  'admin.rbac.canManage': 'നിയോഗിക്കാനും നീക്കം ചെയ്യാനും കഴിയുന്നവ:',
  'admin.rbac.yourPermissions': 'നിങ്ങളുടെ അനുമതികൾ ({count}):',

  'admin.feedback.title': 'വിദ്യാർത്ഥി ഫീഡ്‌ബാക്ക്, പരാതികൾ & നോട്ട്സ് അഭ്യർത്ഥനകൾ',
  'admin.feedback.subtitle': 'വിദ്യാർത്ഥികളുടെ പരാതി ടിക്കറ്റുകളും സെഷൻ നോട്ട്സ് അഭ്യർത്ഥനകളും പരിശോധിച്ച് ഔദ്യോഗിക മറുപടികൾ നൽകുക.',
  'admin.feedback.tabComplaints': 'പരാതികൾ & സപ്പോർട്ട് ടിക്കറ്റുകൾ',
  'admin.feedback.tabNotes': 'സെഷൻ നോട്ട്സ് അഭ്യർത്ഥനകൾ',
  'admin.feedback.newCount': '{count} പുതിയത്',
  'admin.feedback.colStudent': 'വിദ്യാർത്ഥി',
  'admin.feedback.colCategory': 'വിഭാഗം',
  'admin.feedback.colSubjectDetails': 'വിഷയവും വിശദാംശങ്ങളും',
  'admin.feedback.colDate': 'തീയതി',
  'admin.feedback.colStatus': 'നില',
  'admin.feedback.colAction': 'ഭരണപരമായ നടപടി',
  'admin.feedback.colCourseSession': 'കോഴ്സ് & ലൈവ് സെഷൻ',
  'admin.feedback.colRequestNote': 'അഭ്യർത്ഥന കുറിപ്പ് / സന്ദേശം',
  'admin.feedback.colActions': 'പ്രവർത്തനങ്ങൾ',
  'admin.feedback.emptyComplaints': 'ഇതുവരെ വിദ്യാർത്ഥി ഫീഡ്‌ബാക്കോ സപ്പോർട്ട് ടിക്കറ്റുകളോ സമർപ്പിച്ചിട്ടില്ല.',
  'admin.feedback.emptyNotes': 'ഇതുവരെ വിദ്യാർത്ഥികൾ സെഷൻ നോട്ട്സ് അഭ്യർത്ഥിച്ചിട്ടില്ല.',
  'admin.feedback.attachment': 'അറ്റാച്ച്മെന്റ് {index}',
  'admin.feedback.replyResolve': 'മറുപടി / പരിഹരിക്കുക',
  'admin.feedback.notesSent': 'നോട്ട്സ് അയച്ചു',
  'admin.feedback.fulfillReply': 'നിറവേറ്റി മറുപടി നൽകുക',
  'admin.feedback.replyLabel': 'മറുപടി:',
  'admin.feedback.respondModalTitle': 'വിദ്യാർത്ഥി ടിക്കറ്റിന് മറുപടി നൽകുക',
  'admin.feedback.respondModalDesc': 'ഫീഡ്‌ബാക്ക് നൽകി ഔദ്യോഗിക പരിഹാര മറുപടി അയയ്ക്കുക',
  'admin.feedback.attachedFiles': 'അറ്റാച്ച് ചെയ്ത ഫയലുകൾ:',
  'admin.feedback.ticketStatusLabel': 'ടിക്കറ്റ് നില *',
  'admin.feedback.responseLabel': 'ഔദ്യോഗിക ഭരണപരമായ മറുപടി *',
  'admin.feedback.responsePlaceholder': 'വിദ്യാർത്ഥിക്കുള്ള പരിഹാര ഘട്ടങ്ങൾ, നിർദ്ദേശങ്ങൾ അല്ലെങ്കിൽ ഉത്തരങ്ങൾ വിശദീകരിക്കുക...',
  'admin.feedback.saveDeliverBtn': 'സംരക്ഷിച്ച് മറുപടി അയയ്ക്കുക',
  'admin.feedback.statusReplied': 'മറുപടി നൽകി',
  'admin.feedback.statusResolved': 'പരിഹരിച്ചു',
  'admin.feedback.statusInProgress': 'പുരോഗതിയിലാണ്',
  'admin.feedback.statusClosed': 'അടച്ചു',
  'admin.feedback.statusOpen': 'തുറന്ന നില',
  'admin.feedback.notesModalTitle': 'സെഷൻ നോട്ട്സ് അഭ്യർത്ഥന നിറവേറ്റുക',
  'admin.feedback.notesModalDesc': 'വിദ്യാർത്ഥിക്ക് Google Drive ലിങ്കുകൾ, സ്ലൈഡുകൾ അല്ലെങ്കിൽ എഴുതിയ കുറിപ്പുകൾ നൽകുക',
  'admin.feedback.sessionLabel': 'സെഷൻ:',
  'admin.feedback.studentRequestLabel': 'വിദ്യാർത്ഥിയുടെ അഭ്യർത്ഥന:',
  'admin.feedback.notesReplyLabel': 'നോട്ട്സ് വിഭവങ്ങൾ / അഡ്മിൻ മറുപടി *',
  'admin.feedback.notesReplyPlaceholder': 'സ്ലൈഡുകൾ, കോഡ് ലിങ്കുകൾ അല്ലെങ്കിൽ സെഷൻ നോട്ട്സ് സംഗ്രഹം ഉൾപ്പെടുത്തുക...',
  'admin.feedback.sendNotesBtn': 'വിദ്യാർത്ഥിക്ക് നോട്ട്സ് അയയ്ക്കുക',

  'admin.reports.title': 'റിപ്പോർട്ടുകളും വിശകലനവും',
  'admin.reports.subtitle': 'വിദ്യാർത്ഥികളുടെ പൂർത്തീകരണ വിവരങ്ങൾ കാണാനും CSV റിപ്പോർട്ടുകൾ ഡൗൺലോഡ് ചെയ്യാനും ഏതെങ്കിലും കോഴ്സ് തിരഞ്ഞെടുക്കുക.',
  'admin.reports.downloadReport': 'റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക',
  'admin.reports.courseReportsTitle': 'കോഴ്സ് റിപ്പോർട്ടുകൾ ({count})',
  'admin.reports.selectCourseHint': 'റിപ്പോർട്ടുകളും വിശകലനവും കാണാൻ ഒരു കോഴ്സ് തിരഞ്ഞെടുക്കുക',
  'admin.reports.loading': 'കോഴ്സുകളും അളവുകളും ലോഡ് ചെയ്യുന്നു...',
  'admin.reports.empty': 'കോഴ്സുകളൊന്നും ലഭ്യമല്ല.',
  'admin.reports.studentsLabel': 'വിദ്യാർത്ഥികൾ',
  'admin.reports.enrolledCount': '{count} ചേർന്നു',
  'admin.reports.submissionsLabel': 'സമർപ്പണങ്ങൾ',
  'admin.reports.deliveredCount': '{count} നൽകി',
  'admin.reports.examAttemptsLabel': 'പരീക്ഷാ ശ്രമങ്ങൾ',
  'admin.reports.recordedCount': '{count} രേഖപ്പെടുത്തി',
  'admin.reports.certificatesLabel': 'സർട്ടിഫിക്കറ്റുകൾ',
  'admin.reports.issuedCount': '{count} നൽകി',
  'admin.reports.courseAnalytics': 'കോഴ്സ് വിശകലനം',
  'admin.reports.openReports': 'റിപ്പോർട്ടുകൾ തുറക്കുക',
  'admin.reports.allCourseExports': 'എല്ലാ കോഴ്സ് സ്ഥാപന ഡാറ്റ എക്സ്പോർട്ടുകളും',
  'admin.reports.allEnrollments': 'എല്ലാ എൻറോൾമെന്റുകളും ({count})',
  'admin.reports.allSubmissions': 'എല്ലാ സമർപ്പണങ്ങളും ({count})',
  'admin.reports.allExams': 'എല്ലാ പരീക്ഷകളും ({count})',
  'admin.reports.allAttendance': 'എല്ലാ ഹാജരും ({count})',
  'admin.reports.allCertificates': 'എല്ലാ സർട്ടിഫിക്കറ്റുകളും ({count})',
  'admin.reports.backToAll': 'എല്ലാ കോഴ്സുകളിലേക്കും മടങ്ങുക',
  'admin.reports.downloadCsv': 'റിപ്പോർട്ട് ഡൗൺലോഡ് (CSV)',
  'admin.reports.instructorPrefix': 'ഇൻസ്ട്രക്ടർ: {name}',
  'admin.reports.verifiedApprovedCount': '{count} പരിശോധിച്ച് അംഗീകരിച്ചു',
  'admin.reports.gradedByMentorsCount': '{count} മെന്റർമാർ മൂല്യനിർണ്ണയം നടത്തി',
  'admin.reports.examPassRate': 'പരീക്ഷാ വിജയ നിരക്ക്',
  'admin.reports.attemptsPassedCount': '{passed} / {total} ശ്രമങ്ങൾ വിജയിച്ചു',
  'admin.reports.officialCredentials': 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റുകൾ രജിസ്റ്റർ ചെയ്തു',
  'admin.reports.exportDatasetsTitle': 'വ്യക്തിഗത കോഴ്സ് ഡാറ്റാസെറ്റുകൾ എക്സ്പോർട്ട് ചെയ്യുക (CSV)',
  'admin.reports.recordsCount': '{count} രേഖകൾ',
  'admin.reports.cardEnrollmentsTitle': 'കോഴ്സ് വിദ്യാർത്ഥി എൻറോൾമെന്റുകൾ',
  'admin.reports.cardEnrollmentsDesc': 'വിദ്യാർത്ഥി പട്ടിക, കോളേജ് പേര്, വകുപ്പ്, പഠന വർഷം, ഫോൺ, അംഗീകാര നില.',
  'admin.reports.downloadEnrollmentsCsv': 'എൻറോൾമെന്റ് CSV ഡൗൺലോഡ്',
  'admin.reports.cardSubmissionsTitle': 'കോഴ്സ് അസൈൻമെന്റ് സമർപ്പണങ്ങൾ',
  'admin.reports.cardSubmissionsDesc': 'വിദ്യാർത്ഥി പരിഹാരങ്ങൾ, ലിങ്കുകൾ, സമർപ്പിച്ച സമയം, മാർക്കുകൾ, മൂല്യനിർണ്ണയ കുറിപ്പുകൾ.',
  'admin.reports.downloadSubmissionsCsv': 'സമർപ്പണങ്ങൾ CSV ഡൗൺലോഡ്',
  'admin.reports.cardExamsTitle': 'കോഴ്സ് പരീക്ഷാ പ്രകടനം',
  'admin.reports.cardExamsDesc': 'വിദ്യാർത്ഥി MCQ പരീക്ഷാ ശ്രമങ്ങൾ, ആകെ മാർക്ക്, ശതമാനം, വിജയ/പരാജയ നില, സമയം.',
  'admin.reports.downloadExamsCsv': 'പരീക്ഷാ CSV ഡൗൺലോഡ്',
  'admin.reports.cardCertsTitle': 'കോഴ്സ് സർട്ടിഫിക്കറ്റ് വിതരണം',
  'admin.reports.cardCertsDesc': 'നൽകിയ ഔദ്യോഗിക സർട്ടിഫിക്കറ്റുകൾ, നമ്പറുകൾ, സ്വീകർത്താക്കൾ, തീയതികൾ, സാധൂകരണ നില.',
  'admin.reports.downloadCertsCsv': 'സർട്ടിഫിക്കറ്റ് CSV ഡൗൺലോഡ്',

  'admin.courses.tabMain': 'പ്രധാന കോഴ്സ് വിഭാഗം',
  'admin.courses.tabPublished': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾ',
  'admin.courses.noDraftTitle': 'പ്രധാന വിഭാഗത്തിൽ ഡ്രാഫ്റ്റ് കോഴ്സുകളൊന്നുമില്ല',
  'admin.courses.noDraftPublishedDesc': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകളുടെ വിഭാഗത്തിൽ {count} കോഴ്സ്(കൾ) ഉണ്ട്. പുതിയ ഡ്രാഫ്റ്റ് കോഴ്സ് സൃഷ്ടിക്കാൻ താഴെ ക്ലിക്ക് ചെയ്യുക.',
  'admin.courses.noDraftEmptyDesc': 'നിങ്ങൾ ഇതുവരെ കോഴ്സുകളൊന്നും സൃഷ്ടിച്ചിട്ടില്ല. നിങ്ങളുടെ കോഴ്സ് നിർമ്മിക്കാൻ താഴെ ക്ലിക്ക് ചെയ്യുക.',
  'admin.courses.createNowBtn': 'ഇപ്പോൾ കോഴ്സ് സൃഷ്ടിക്കുക',
  'admin.courses.viewPublishedBtn': 'പ്രസിദ്ധീകരിച്ച കോഴ്സുകൾ കാണുക ({count})',
  'admin.courses.noPublishedTitle': 'ഇതുവരെ പ്രസിദ്ധീകരിച്ച കോഴ്സുകളില്ല',
  'admin.courses.noPublishedDesc': 'പ്രധാന വിഭാഗത്തിൽ നിന്ന് ഒരു കോഴ്സ് പ്രസിദ്ധീകരിച്ചാൽ അത് സ്വയമേവ ഇവിടെ വരികയും വിദ്യാർത്ഥികൾക്ക് ദൃശ്യമാവുകയും ചെയ്യും.',
  'admin.courses.goToMainBtn': 'പ്രധാന കോഴ്സ് വിഭാഗത്തിലേക്ക് പോകുക',
  'admin.courses.paidBadge': 'പണമടച്ചത് • ₹{price}',
  'admin.courses.freeBadge': 'സൗജന്യം',
  'admin.courses.curriculumLabel': 'പാഠ്യപദ്ധതി:',
  'admin.courses.modulesSessionsCount': '{modules} മൊഡ്യൂളുകൾ • {sessions} സെഷനുകൾ',
  'admin.courses.enrolledStudentsLabel': 'ചേർന്ന വിദ്യാർത്ഥികൾ:',
  'admin.courses.activeStudentsCount': '{count} സജീവ വിദ്യാർത്ഥികൾ',
  'admin.courses.createdOnLabel': 'സൃഷ്ടിച്ച തീയതി:',
  'admin.courses.editCourseBtn': 'കോഴ്സ് എഡിറ്റ് ചെയ്യുക',
  'admin.courses.gradesBtn': 'ഗ്രേഡുകൾ',
  'admin.courses.leaderboardBtn': 'ലീഡർബോർഡ്',
  'admin.courses.unpublishBtn': 'പ്രസിദ്ധീകരണം പിൻവലിക്കുക',
  'admin.courses.publishBtn': 'കോഴ്സ് പ്രസിദ്ധീകരിക്കുക',

  'admin.grades.backToCourses': 'കോഴ്സുകളിലേക്ക് മടങ്ങുക',
  'admin.grades.courseNotAssigned': 'കോഴ്സ് നിയോഗിച്ചിട്ടില്ല',
  'admin.grades.courseNotAssignedDesc': 'നിങ്ങൾക്ക് നിയോഗിച്ച കോഴ്സുകളുടെ ഗ്രേഡുകൾ മാത്രമേ കാണാൻ കഴിയൂ.',
  'admin.grades.returnMyCourses': 'എന്റെ കോഴ്സുകളിലേക്ക് മടങ്ങുക',
  'admin.grades.loadingCourse': 'കോഴ്സ് ലോഡ് ചെയ്യുന്നു...',
  'admin.grades.gradesTabSubtitle': 'ഗ്രേഡ്സ് ടാബ് • വിദ്യാർത്ഥി പ്രകടനവും ഗ്രേഡിംഗ് ക്രമീകരണങ്ങളും',
  'admin.grades.panelTitle': 'വിദ്യാർത്ഥി ഗ്രേഡുകളും വെയിറ്റേജും',
  'admin.grades.panelSubtitle': 'ലഭ്യമല്ലാത്ത ഘടകങ്ങൾ സ്വയമേവ ഭാരം പുനർവിതരണം ചെയ്യും. കോഴ്സ് പൂർത്തിയാകുന്നത് വരെ ഫലങ്ങൾ താൽക്കാലികമായിരിക്കും.',
  'admin.grades.gradingSettingsBtn': 'ഗ്രേഡിംഗ് ക്രമീകരണങ്ങൾ',
  'admin.grades.kpiEnrolledStudents': 'ചേർന്ന വിദ്യാർത്ഥികൾ',
  'admin.grades.finalizedCount': '{count} അന്തിമമാക്കി',
  'admin.grades.kpiAverageScore': 'ശരാശരി സ്കോർ',
  'admin.grades.weightedScore': 'വെയിറ്റഡ് ആകെ സ്കോർ',
  'admin.grades.kpiPassingRate': 'വിജയ നിരക്ക്',
  'admin.grades.meetingPassMark': '{passMark}% പാസ് മാർക്ക് {count} പേർ നേടി',
  'admin.grades.kpiConfiguredWeights': 'ക്രമീകരിച്ച ഭാരങ്ങൾ',
  'admin.grades.weightsSummary': 'പരീക്ഷ {exams}% • അസൈൻ {assignments}% • ക്വിസ് {quizzes}% • ഹാജർ {attendance}%',
  'admin.grades.passMarkLabel': 'പാസ് മാർക്ക്: {passMark}%',
  'admin.grades.searchStudentPlaceholder': 'വിദ്യാർത്ഥിയുടെ പേര് അല്ലെങ്കിൽ ഇമെയിൽ തിരയുക...',
  'admin.grades.allStatuses': 'എല്ലാ നിലകളും',
  'admin.grades.statusPassedOnly': 'വിജയിച്ചവർ മാത്രം',
  'admin.grades.statusFailedOnly': 'പാസ് മാർക്കിന് താഴെ / F',
  'admin.grades.statusProvisional': 'താൽക്കാലികം (പുരോഗതിയിൽ)',
  'admin.grades.statusFinalized': 'അന്തിമമാക്കിയത് (കോഴ്സ് പൂർത്തിയായി)',
  'admin.grades.allGradeLetters': 'എല്ലാ ഗ്രേഡ് അക്ഷരങ്ങളും',
  'admin.grades.gradeOption': 'ഗ്രേഡ് {letter}',
  'admin.grades.calculating': 'വിദ്യാർത്ഥി ഗ്രേഡുകൾ കണക്കാക്കുന്നു...',
  'admin.grades.noMatchingTitle': 'പൊരുത്തപ്പെടുന്ന വിദ്യാർത്ഥി ഗ്രേഡ് രേഖകളൊന്നുമില്ല',
  'admin.grades.noMatchingDesc': 'ഈ കോഴ്സിൽ വിദ്യാർത്ഥികൾ ചേർന്നാൽ സ്വയമേവ ഇവിടെ ദൃശ്യമാകും.',
  'admin.grades.colExam': 'പരീക്ഷ',
  'admin.grades.colQuizzes': 'ക്വിസുകൾ',
  'admin.grades.colAttendance': 'ഹാജർ',
  'admin.grades.colFinalScore': 'അന്തിമ സ്കോർ',
  'admin.grades.colGrade': 'ഗ്രേഡ്',
  'admin.grades.notAttempted': 'ശ്രമിച്ചിട്ടില്ല',
  'admin.grades.notCounted': 'കണക്കാക്കിയിട്ടില്ല',
  'admin.grades.attendFinalExam': 'അന്തിമ പരീക്ഷ എഴുതുക',
  'admin.grades.finalExamPending': 'അന്തിമ പരീക്ഷ ബാക്കിയാണ്',
  'admin.grades.provisional': 'താൽക്കാലികം',
  'admin.grades.modalTitle': 'ഗ്രേഡിംഗ് ക്രമീകരണങ്ങൾ',
  'admin.grades.modalDesc': 'ഘടക ഭാരങ്ങൾ (ആകെ 100% ആയിരിക്കണം), പാസ് മാർക്ക്, ഗ്രേഡ് അക്ഷര പരിധികൾ എന്നിവ ക്രമീകരിക്കുക.',
  'admin.grades.componentWeightsTitle': 'ഘടക ഭാരങ്ങൾ (%)',
  'admin.grades.totalPercentLabel': 'ആകെ: {total}% / 100%',
  'admin.grades.examsPct': 'പരീക്ഷകൾ (%)',
  'admin.grades.assignmentsPct': 'അസൈൻമെന്റുകൾ (%)',
  'admin.grades.quizzesPct': 'ക്വിസുകൾ (%)',
  'admin.grades.attendancePct': 'ഹാജർ (%)',
  'admin.grades.gradeBandsTitle': 'ഗ്രേഡ് ബാൻഡുകൾ (കുറഞ്ഞ സ്കോർ %)',
  'admin.grades.resetDefaultsBtn': 'ഡിഫോൾട്ട് പുനഃസജ്ജമാക്കുക',
  'admin.grades.saveSettingsBtn': 'ക്രമീകരണങ്ങൾ സംരക്ഷിക്കുക',

  'admin.assign.title': 'റോൾ & കോഴ്സ് നിയോഗം',
  'admin.assign.subtitle': 'നിങ്ങളുടെ ആക്സസ് ശ്രേണി അനുസരിച്ച് സ്റ്റാഫ് റോളുകളും കോഴ്സ് അനുമതികളും നൽകുക.',
  'admin.assign.tabInstructors': 'ഇൻസ്ട്രക്ടർമാർ',
  'admin.assign.tabAdmins': 'അഡ്മിൻമാർ',
  'admin.assign.tabSuperAdmins': 'സൂപ്പർ അഡ്മിൻമാർ',
  'admin.assign.adminsNote': 'അഡ്മിൻമാർ തങ്ങൾക്ക് നിയോഗിച്ച കോഴ്സുകൾ മാത്രമാണ് കൈകാര്യം ചെയ്യുന്നത്.',
  'admin.assign.assignNewAdminBtn': 'പുതിയ അഡ്മിനെ നിയോഗിക്കുക',
  'admin.assign.activeAdmins': 'സജീവ അഡ്മിൻമാർ',
  'admin.assign.courseScopedAdmins': 'കോഴ്സ്-പരിമിത അഡ്മിനിസ്ട്രേറ്റർമാർ',
  'admin.assign.courseAssignments': 'കോഴ്സ് നിയോഗങ്ങൾ',
  'admin.assign.activeCourseAdminLinks': 'സജീവ കോഴ്സ്-അഡ്മിൻ ലിങ്കുകൾ',
  'admin.assign.eligibleUsers': 'യോഗ്യരായ ഉപയോക്താക്കൾ',
  'admin.assign.studentsInstructorsAvailable': 'വിദ്യാർത്ഥികളും ഇൻസ്ട്രക്ടർമാരും ലഭ്യമാണ്',
  'admin.assign.searchAdminsPlaceholder': 'പേര്, ഇമെയിൽ, വകുപ്പ് എന്നിവ തിരയുക...',
  'admin.assign.loadingAdmins': 'അഡ്മിൻ നിയോഗങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
  'admin.assign.noAdminsTitle': 'അഡ്മിൻമാരാരും ഇല്ല',
  'admin.assign.noAdminsDesc': 'ഒരു ഉപയോക്താവിനെ പ്രൊമോട്ട് ചെയ്ത് കോഴ്സുകൾ നൽകാൻ "പുതിയ അഡ്മിനെ നിയോഗിക്കുക" ഉപയോഗിക്കുക.',
  'admin.assign.noCoursesAssignedYet': 'ഇതുവരെ കോഴ്സുകളൊന്നും നൽകിയിട്ടില്ല',
  'admin.assign.manageCoursesCount': 'കോഴ്സുകൾ കൈകാര്യം ചെയ്യുക ({count})',
  'admin.assign.revokeRoleBtn': 'റോൾ പിൻവലിക്കുക',
  'admin.assign.masterOnlyTitle': 'മാസ്റ്റർ അഡ്മിൻ നിയന്ത്രണങ്ങൾ മാത്രം',
  'admin.assign.masterOnlyDesc': 'സൂപ്പർ അഡ്മിൻമാർക്ക് എല്ലാ കോഴ്സുകളിലും പൂർണ്ണ ആക്സസ് ഉണ്ട്. മാസ്റ്റർ അഡ്മിൻ ആക്സസ് ഇവിടെ നിന്ന് മാറ്റാനാവില്ല.',
  'admin.assign.assignSuperAdminBtn': 'സൂപ്പർ അഡ്മിനെ നിയോഗിക്കുക',
  'admin.assign.activeSuperAdmins': 'സജീവ സൂപ്പർ അഡ്മിൻമാർ',
  'admin.assign.fullAccessStaff': 'പൂർണ്ണ ആക്സസ് സ്റ്റാഫ്',
  'admin.assign.eligibleSaDesc': 'അഡ്മിൻമാർ, ഇൻസ്ട്രക്ടർമാർ & വിദ്യാർത്ഥികൾ',
  'admin.assign.searchSaPlaceholder': 'പേര് അല്ലെങ്കിൽ ഇമെയിൽ തിരയുക...',
  'admin.assign.loadingSa': 'സൂപ്പർ അഡ്മിൻമാരെ ലോഡ് ചെയ്യുന്നു...',
  'admin.assign.noSaTitle': 'സൂപ്പർ അഡ്മിൻമാരെ നിയോഗിച്ചിട്ടില്ല',
  'admin.assign.noSaDesc': 'ഒരു ഉപയോക്താവിനെ പ്രൊമോട്ട് ചെയ്യാൻ "സൂപ്പർ അഡ്മിനെ നിയോഗിക്കുക" ഉപയോഗിക്കുക.',
  'admin.assign.modalAssignAdminTitle': 'പുതിയ അഡ്മിനെയും കോഴ്സുകളെയും നിയോഗിക്കുക',
  'admin.assign.step1SelectUser': '1. ഉപയോക്താവിനെ തിരഞ്ഞെടുക്കുക (വിദ്യാർത്ഥികളും ഇൻസ്ട്രക്ടർമാരും)',
  'admin.assign.searchNameEmailPlaceholder': 'പേര് അല്ലെങ്കിൽ ഇമെയിൽ തിരയുക...',
  'admin.assign.noEligibleUsers': 'യോഗ്യരായ ഉപയോക്താക്കളെ കണ്ടെത്തിയില്ല.',
  'admin.assign.step2AssignCourses': '2. കോഴ്സുകൾ നൽകുക ({count} തിരഞ്ഞെടുത്തു)',
  'admin.assign.confirmAssignAdminBtn': 'അഡ്മിൻ നിയോഗം സ്ഥിരീകരിക്കുക',
  'admin.assign.assigning': 'നിയോഗിക്കുന്നു...',
  'admin.assign.modalManageAdminTitle': 'കോഴ്സുകൾ കൈകാര്യം ചെയ്യുക — {name}',
  'admin.assign.modalManageAdminDesc': 'ഈ അഡ്മിന് നിയന്ത്രിക്കാനും കാണാനും അനുവദിച്ചിട്ടുള്ള കോഴ്സുകൾ തിരഞ്ഞെടുക്കുക.',
  'admin.assign.saveCourseAssignmentsBtn': 'കോഴ്സ് നിയോഗങ്ങൾ സംരക്ഷിക്കുക',
  'admin.assign.saving': 'സംരക്ഷിക്കുന്നു...',
  'admin.assign.modalAssignSaTitle': 'സൂപ്പർ അഡ്മിനെ നിയോഗിക്കുക',
  'admin.assign.modalAssignSaDesc': 'എല്ലാ കോഴ്സുകളിലും സൂപ്പർ അഡ്മിൻ അധികാരങ്ങൾ നൽകാൻ ഒരു ഉപയോക്താവിനെ തിരഞ്ഞെടുക്കുക.',
  'admin.assign.confirmSaBtn': 'സൂപ്പർ അഡ്മിനെ സ്ഥിരീകരിക്കുക',
  'admin.assign.modalRevokeTitle': '{role} അധികാരങ്ങൾ പിൻവലിക്കുക',
  'admin.assign.confirmRevokeQ': '{role} ആക്സസ് പിൻവലിക്കണമെന്ന് ഉറപ്പാണോ?',
  'admin.assign.confirmRevokeDesc': '{name}-നെ വിദ്യാർത്ഥി റോളിലേക്ക് മാറ്റുകയും അവർക്ക് നൽകിയ എല്ലാ കോഴ്സുകളും നീക്കം ചെയ്യുകയും ചെയ്യും.',
  'admin.assign.confirmRevokeBtn': 'റോൾ പിൻവലിക്കൽ സ്ഥിരീകരിക്കുക',
  'admin.assign.revoking': 'പിൻവലിക്കുന്നു...',

  'admin.instructors.embeddedDesc': 'നിങ്ങളുടെ കോഴ്സുകളിലേക്ക് ഇൻസ്ട്രക്ടർമാരെ നിയോഗിക്കുക അല്ലെങ്കിൽ കോഴ്സ് അഭ്യർത്ഥനകൾ അവലോകനം ചെയ്യുക.',
  'admin.instructors.restrictedDesc': 'അംഗങ്ങളെ ഇൻസ്ട്രക്ടർമാരായി ഉയർത്തുകയും കോഴ്സ് നിയോഗങ്ങൾ ക്രമീകരിക്കുകയും ചെയ്യുക.',
  'admin.instructors.promoteBtn': 'ഇൻസ്ട്രക്ടറായി പ്രൊമോട്ട് ചെയ്യുക',
  'admin.instructors.title': 'ഇൻസ്ട്രക്ടർ & ഫാക്കൽറ്റി മാനേജ്മെന്റ്',
  'admin.instructors.subtitle': 'അംഗങ്ങളെ ഇൻസ്ട്രക്ടർമാരായി ഉയർത്തുക, കോഴ്സ് നിയോഗങ്ങളും ആക്സസ് അവകാശങ്ങളും കൈകാര്യം ചെയ്യുക.',
  'admin.instructors.kpiActiveInstructors': 'സജീവ ഇൻസ്ട്രക്ടർമാർ',
  'admin.instructors.kpiAuthorizedFaculty': 'അംഗീകൃത ഫാക്കൽറ്റി അംഗങ്ങൾ',
  'admin.instructors.kpiAssignedCourses': 'നൽകിയ കോഴ്സുകൾ',
  'admin.instructors.kpiWithFaculty': 'ഫാക്കൽറ്റിയുള്ള പാഠ്യപദ്ധതികൾ',
  'admin.instructors.kpiEligibleStudents': 'യോഗ്യരായ വിദ്യാർത്ഥികൾ',
  'admin.instructors.kpiAvailablePromote': 'ഇൻസ്ട്രക്ടറാക്കാൻ ലഭ്യമായവർ',
  'admin.instructors.tabActiveFaculty': 'സജീവ ഫാക്കൽറ്റി ({count})',
  'admin.instructors.tabRequests': 'കോഴ്സ് നിയോഗ അഭ്യർത്ഥനകൾ',
  'admin.instructors.searchPlaceholder': 'പേര്, ഇമെയിൽ, വകുപ്പ് എന്നിവ തിരയുക...',
  'admin.instructors.emptySearch': 'നിങ്ങളുടെ തിരയലുമായി പൊരുത്തപ്പെടുന്ന ഇൻസ്ട്രക്ടർമാരില്ല.',
  'admin.instructors.emptyList': 'ഇതുവരെ ഇൻസ്ട്രക്ടർമാരെ നിയമിച്ചിട്ടില്ല.',
  'admin.instructors.emptyDesc': 'ഒരു വിദ്യാർത്ഥിയെ ഇൻസ്ട്രക്ടറായി തിരഞ്ഞെടുത്ത് കോഴ്സ് ചുമതല നൽകാൻ മുകളിൽ ക്ലിക്ക് ചെയ്യുക.',
  'admin.instructors.assignedCoursesCount': 'നൽകിയ കോഴ്സുകൾ ({count})',
  'admin.instructors.noCoursesYet': 'ഇതുവരെ കോഴ്സുകൾ നൽകിയിട്ടില്ല. ആക്സസ് നൽകാൻ "കോഴ്സുകൾ നൽകുക" ക്ലിക്ക് ചെയ്യുക.',
  'admin.instructors.assignCoursesBtn': 'കോഴ്സുകൾ നൽകുക',
  'admin.instructors.requestsHeading': 'തീർച്ചപ്പെടുത്താത്ത & പഴയ കോഴ്സ് നിയോഗ അഭ്യർത്ഥനകൾ',
  'admin.instructors.requestsDesc': 'കോഴ്സുകൾ പഠിപ്പിക്കാൻ അനുമതി തേടുന്ന ഇൻസ്ട്രക്ടർമാർ.',
  'admin.instructors.totalRequests': 'ആകെ അഭ്യർത്ഥനകൾ:',
  'admin.instructors.noRequestsTitle': 'ഇതുവരെ കോഴ്സ് നിയോഗ അഭ്യർത്ഥനകളില്ല.',
  'admin.instructors.noRequestsDesc': 'ഫാക്കൽറ്റി അംഗങ്ങൾ ഡാഷ്‌ബോർഡിൽ നിന്ന് അഭ്യർത്ഥിക്കുമ്പോൾ അംഗീകാരത്തിനായി അവ ഇവിടെ ദൃശ്യമാകും.',
  'admin.instructors.courseRequested': 'ആവശ്യപ്പെട്ട കോഴ്സ്:',
  'admin.instructors.anyAvailableCourse': 'ലഭ്യമായ ഏതെങ്കിലും കോഴ്സ്',
  'admin.instructors.requestedOn': 'അഭ്യർത്ഥിച്ച തീയതി {date}',
  'admin.instructors.reviewedOn': 'അവലോകനം ചെയ്തത് {date}',
  'admin.instructors.approveBtn': 'അംഗീകരിക്കുക',
  'admin.instructors.rejectBtn': 'നിരസിക്കുക',
  'admin.instructors.processing': 'പ്രോസസ്സ് ചെയ്യുന്നു...',
  'admin.instructors.approvedAssigned': 'അംഗീകരിച്ചു & നിയോഗിച്ചു',
  'admin.instructors.modalPromoteTitle': 'അംഗത്തെ ഇൻസ്ട്രക്ടർ റോളിലേക്ക് പ്രൊമോട്ട് ചെയ്യുക',
  'admin.instructors.modalPromoteDesc': 'ഇൻസ്ട്രക്ടറായി ഉയർത്താൻ രജിസ്റ്റർ ചെയ്ത ഒരു വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കുക.',
  'admin.instructors.step1SelectStudent': '1. വിദ്യാർത്ഥി അംഗത്തെ തിരഞ്ഞെടുക്കുക',
  'admin.instructors.searchStudentsPlaceholder': 'പേര് അല്ലെങ്കിൽ ഇമെയിൽ തിരയുക...',
  'admin.instructors.noEligibleStudents': 'യോഗ്യരായ വിദ്യാർത്ഥികളെ കണ്ടെത്തിയില്ല.',
  'admin.instructors.step2AssignOptional': '2. കോഴ്സുകൾ നൽകുക (ഓപ്ഷണൽ)',
  'admin.instructors.noCoursesAvailable': 'കോഴ്സുകളൊന്നും ലഭ്യമല്ല.',
  'admin.instructors.promoteConfirmBtn': 'ഇൻസ്ട്രക്ടറായി പ്രൊമോട്ട് ചെയ്യുക',
  'admin.instructors.promoting': 'പ്രൊമോട്ട് ചെയ്യുന്നു...',
  'admin.instructors.modalAssignTitle': 'കോഴ്സുകൾ നൽകുക: {name}',
  'admin.instructors.modalAssignDesc': 'ഈ ഇൻസ്ട്രക്ടർക്ക് പഠിപ്പിക്കാനും വിലയിരുത്താനും അധികാരമുള്ള കോഴ്സുകൾ തിരഞ്ഞെടുക്കുക.',
  'admin.instructors.noCoursesCreated': 'ഇതുവരെ കോഴ്സുകളൊന്നും സൃഷ്ടിച്ചിട്ടില്ല.',
  'admin.instructors.saveAssignmentsBtn': 'നിയോഗങ്ങൾ സംരക്ഷിക്കുക',
  'admin.instructors.modalRevokeTitle': 'ഇൻസ്ട്രക്ടർ അധികാരങ്ങൾ പിൻവലിക്കുക',
  'admin.instructors.modalRevokeQ': 'ഇൻസ്ട്രക്ടർ പദവി പിൻവലിക്കണമെന്ന് ഉറപ്പാണോ?',
  'admin.instructors.modalRevokeDesc': '{name}-നെ വിദ്യാർത്ഥി റോളിലേക്ക് മാറ്റുകയും അവരുടെ എല്ലാ കോഴ്സ് നിയോഗങ്ങളും നീക്കം ചെയ്യുകയും ചെയ്യും.',

  'staff.assignments.title': 'അസൈൻമെന്റ് മാനേജർ',
  'staff.assignments.subtitle': 'കോഴ്സ് തിരിച്ച് അസൈൻമെന്റുകൾ കാണുക, ഗ്രേഡിംഗ് നിയമങ്ങൾ സജ്ജീകരിക്കുക, വിദ്യാർത്ഥി സമർപ്പണങ്ങൾ അവലോകനം ചെയ്യുക.',
  'staff.assignments.reviewAllSubs': 'എല്ലാ സമർപ്പണങ്ങളും കാണുക',
  'staff.assignments.newAssignmentBtn': 'പുതിയ അസൈൻമെന്റ്',
  'staff.assignments.selectCourseCount': 'ഒരു കോഴ്സ് തിരഞ്ഞെടുക്കുക ({count})',
  'staff.assignments.selectCourseHint': 'അസൈൻമെന്റുകളും സമർപ്പണങ്ങളും കാണാൻ ഒരു കോഴ്സ് കാർഡിൽ ക്ലിക്ക് ചെയ്യുക',
  'staff.assignments.noCoursesEmpty': 'ഇതുവരെ കോഴ്സുകളൊന്നും സൃഷ്ടിച്ചിട്ടില്ല.',
  'staff.assignments.assignmentsLabel': 'അസൈൻമെന്റുകൾ',
  'staff.assignments.pendingReviewCount': '● {count} അവലോകനം ബാക്കി',
  'staff.assignments.allEvaluated': 'എല്ലാം വിലയിരുത്തി',
  'staff.assignments.viewAssignments': 'അസൈൻമെന്റുകൾ കാണുക',
  'staff.assignments.backAllCourses': 'എല്ലാ കോഴ്സുകളിലേക്കും മടങ്ങുക',
  'staff.assignments.courseAuditBtn': 'കോഴ്സ് ഓഡിറ്റ് & സർട്ടിഫിക്കേഷൻ',
  'staff.assignments.addToCourseBtn': 'കോഴ്സിലേക്ക് അസൈൻമെന്റ് ചേർക്കുക',
  'staff.assignments.courseAssignmentsHeading': 'ഈ കോഴ്സിലെ അസൈൻമെന്റുകൾ ({count})',
  'staff.assignments.emptyCourseAssignments': 'ഈ കോഴ്സിനായി ഇതുവരെ അസൈൻമെന്റുകളൊന്നും സൃഷ്ടിച്ചിട്ടില്ല.',
  'staff.assignments.maxMarksBadge': 'പരമാവധി മാർക്ക്: {max} (വിജയം: {pass})',
  'staff.assignments.duePrefix': '• അവസാന തീയതി: {date}',
  'staff.assignments.submissionsLogged': '• {count} സമർപ്പണങ്ങൾ',
  'staff.assignments.subsUnderCourseHeading': 'ഈ കോഴ്സിലെ സമർപ്പണങ്ങൾ ({count})',
  'staff.assignments.emptyCourseSubs': 'ഈ കോഴ്സിന് ഇതുവരെ വിദ്യാർത്ഥി സമർപ്പണങ്ങളൊന്നും ലഭിച്ചിട്ടില്ല.',
  'staff.assignments.colAssignment': 'അസൈൻമെന്റ്',
  'staff.assignments.colSolution': 'സമർപ്പിച്ച പരിഹാരം',
  'staff.assignments.colStatusScore': 'നില & സ്കോർ',
  'staff.assignments.reEvaluate': 'വീണ്ടും വിലയിരുത്തുക',
  'staff.assignments.gradeSubmission': 'മാർക്ക് നൽകുക',
  'staff.assignments.gradeModalTitle': 'അസൈൻമെന്റ് സമർപ്പണം വിലയിരുത്തുക',
  'staff.assignments.studentSubmissionLabel': 'വിദ്യാർത്ഥി സമർപ്പണം:',
  'staff.assignments.noContent': 'ഉള്ളടക്കമൊന്നും നൽകിയിട്ടില്ല',
  'staff.assignments.marksLabel': 'ലഭിച്ച മാർക്ക് (100-ൽ) *',
  'staff.assignments.feedbackLabel': 'മെന്റർ ഫീഡ്‌ബാക്കും അവലോകന കുറിപ്പുകളും',
  'staff.assignments.feedbackPlaceholder': 'വിദ്യാർത്ഥിക്കായി ക്രിയാത്മകമായ വിലയിരുത്തൽ കുറിപ്പുകൾ എഴുതുക...',
  'staff.assignments.savePostGradeBtn': 'സംരക്ഷിച്ച് ഗ്രേഡ് പോസ്റ്റ് ചെയ്യുക',
  'staff.assignments.createModalTitle': 'പുതിയ സാങ്കേതിക അസൈൻമെന്റ് സൃഷ്ടിക്കുക',
  'staff.assignments.createModalDesc': 'നിർദ്ദേശങ്ങളും സമയപരിധിയും സ്കോറിംഗ് നിയമങ്ങളും പ്രസിദ്ധീകരിക്കുക',
  'staff.assignments.associatedCourseLabel': 'ബന്ധപ്പെട്ട കോഴ്സ് *',
  'staff.assignments.titleLabel': 'അസൈൻമെന്റ് ശീർഷകം *',
  'staff.assignments.titlePlaceholder': 'ഉദാ. റെസ്‌പോൺസീവ് പോർട്ട്‌ഫോളിയോ പേജ് നിർമ്മിക്കുക',
  'staff.assignments.descLabel': 'വിവരണവും ലക്ഷ്യങ്ങളും *',
  'staff.assignments.maxMarksLabel': 'പരമാവധി മാർക്ക് *',
  'staff.assignments.passingMarksLabel': 'പാസ് മാർക്ക് *',
  'staff.assignments.dueDateLabel': 'അവസാന തീയതി *',
  'staff.assignments.publishAssignmentBtn': 'അസൈൻമെന്റ് പ്രസിദ്ധീകരിക്കുക',

  'staff.exams.title': 'പരീക്ഷാ മാനേജ്മെന്റ്',
  'staff.exams.subtitle': 'മൾട്ടിപ്പിൾ ചോയ്‌സ് പരീക്ഷകൾ സൃഷ്ടിക്കുക, വിദ്യാർത്ഥി ശ്രമങ്ങൾ അവലോകനം ചെയ്യുക, വിജയ നിയമങ്ങൾ നിയന്ത്രിക്കുക.',
  'staff.exams.createExamBtn': 'പരീക്ഷ സൃഷ്ടിക്കുക',
  'staff.exams.noCoursesEmpty': 'കോഴ്സുകളൊന്നും ലഭ്യമല്ല. പരീക്ഷകൾ സജ്ജമാക്കുന്നതിന് മുമ്പ് ഒരു കോഴ്സ് സൃഷ്ടിക്കുക.',
  'staff.exams.categoryPrefix': 'വിഭാഗം: {category}',
  'staff.exams.noPublishedExam': 'പ്രസിദ്ധീകരിച്ച പരീക്ഷയില്ല',
  'staff.exams.publishedActive': 'പ്രസിദ്ധീകരിച്ച പരീക്ഷ സജീവമാണ്',
  'staff.exams.noExamsForCourse': '"{course}"-നായി ഇതുവരെ പരീക്ഷകളൊന്നും സജ്ജമാക്കിയിട്ടില്ല.',
  'staff.exams.createForCourseBtn': 'ഈ കോഴ്സിനായി പരീക്ഷ സൃഷ്ടിക്കുക',
  'staff.exams.durationMins': '{mins} മിനിറ്റ്',
  'staff.exams.passRule': 'വിജയം: {pct}% ({pass} / {total} മാർക്ക്)',
  'staff.exams.maxAttempts': 'പരമാവധി ശ്രമങ്ങൾ: {max}',
  'staff.exams.windowLabel': 'സമയപരിധി:',
  'staff.exams.immediate': 'ഉടനടി',
  'staff.exams.noDeadline': 'അവസാന തീയതിയില്ല',
  'staff.exams.attemptsSummary': 'ആകെ ശ്രമങ്ങൾ: {total} ({passed} വിജയിച്ചു)',
  'staff.exams.manageQuestionsBtn': 'ചോദ്യങ്ങൾ കൈകാര്യം ചെയ്യുക',
  'staff.exams.resultsBtn': 'ഫലങ്ങൾ ({count})',
  'staff.exams.unpublishBtn': 'പിൻവലിക്കുക',
  'staff.exams.publishBtn': 'പ്രസിദ്ധീകരിക്കുക',
  'staff.exams.editBtn': 'എഡിറ്റ് ചെയ്യുക',
  'staff.exams.addQuestionsFirst': 'ആദ്യം ചോദ്യങ്ങൾ ചേർക്കുക',

  'staff.live.title': 'ലൈവ് സെഷൻ മാനേജ്മെന്റ്',
  'staff.live.subtitle': 'തത്സമയ വീഡിയോ ക്ലാസുകൾ ഷെഡ്യൂൾ ചെയ്യുക, വിദ്യാർത്ഥികൾക്ക് അറിയിപ്പുകൾ അയയ്ക്കുക, ഹാജർ രേഖപ്പെടുത്തുക.',
  'staff.live.scheduleBtn': 'ലൈവ് സെഷൻ ഷെഡ്യൂൾ ചെയ്യുക',
  'staff.live.retryBtn': 'വീണ്ടും ശ്രമിക്കുക',
  'staff.live.emptyTitle': 'ഇതുവരെ ലൈവ് സെഷനുകളൊന്നും ഷെഡ്യൂൾ ചെയ്തിട്ടില്ല',
  'staff.live.emptyDesc': 'സജീവമായ ഒരു കോഴ്സ് തിരഞ്ഞെടുത്ത് മീറ്റിംഗ് ലിങ്ക് നൽകി വിദ്യാർത്ഥികളെ അറിയിക്കാൻ മുകളിൽ ക്ലിക്ക് ചെയ്യുക.',
  'staff.live.testLinkBtn': 'ലിങ്ക് പരിശോധിക്കുക',
  'staff.live.fixLinkBtn': 'ലിങ്ക് ശരിയാക്കുക',
  'staff.live.endSessionBtn': 'സെഷൻ അവസാനിപ്പിക്കുക',
  'staff.live.attendanceBtn': 'ഹാജർ',
  'staff.live.modalCreateTitle': 'ലൈവ് സെഷൻ ഷെഡ്യൂൾ ചെയ്യുക',
  'staff.live.modalEditTitle': 'ലൈവ് സെഷൻ എഡിറ്റ് ചെയ്യുക',
  'staff.live.modalDesc': 'കോഴ്സ്, തീയതി, സമയം, വീഡിയോ കോൺഫറൻസ് ലിങ്ക് എന്നിവ സജ്ജമാക്കുക',
  'staff.live.noCoursesWarning': 'കോഴ്സുകളൊന്നുമില്ല. ആദ്യം കോഴ്സ് പ്രസിദ്ധീകരിക്കുക.',
  'staff.live.publishedActiveTag': '(പ്രസിദ്ധീകരിച്ചത് & സജീവം)',
  'staff.live.notifyHint': 'ഈ കോഴ്സിൽ ചേർന്ന എല്ലാ വിദ്യാർത്ഥികൾക്കും ഉടൻ തന്നെ അറിയിപ്പ് ലഭിക്കും.',
  'staff.live.sessionTitleLabel': 'സെഷൻ ശീర్షിക *',
  'staff.live.sessionTitlePlaceholder': 'ഉദാ. ലൈവ് Q&A & ഫുൾ സ്റ്റാക്ക് വർക്ക്‌ഷോപ്പ്',
  'staff.live.agendaLabel': 'സെഷൻ അജണ്ട / വിവരണം',
  'staff.live.agendaPlaceholder': 'ചർച്ച ചെയ്യുന്ന വിഷയങ്ങൾ, ചേരുന്നതിന് മുമ്പ് വായിക്കേണ്ട കാര്യങ്ങൾ...',
  'staff.live.scheduledDateLabel': 'നിശ്ചയിച്ച തീയതി *',
  'staff.live.platformLabel': 'മീറ്റിംഗ് പ്ലാറ്റ്‌ഫോം *',
  'staff.live.startTimeLabel': 'ആരംഭ സമയം *',
  'staff.live.endTimeLabel': 'അവസാന സമയം *',
  'staff.live.meetingLinkLabel': 'മീറ്റിംഗ് ലിങ്ക് URL ({platform}) *',
  'staff.live.scheduleMasterclassBtn': 'സെഷൻ ഷെഡ്യൂൾ ചെയ്യുക',

  'staff.attendance.title': 'ലൈവ് ഹാജർ പട്ടിക',
  'staff.attendance.subtitle': 'കോഴ്സ് അല്ലെങ്കിൽ സെഷൻ അനുസരിച്ച് ഹാജർ ഫിൽട്ടർ ചെയ്യുക, CSV എക്സ്പോർട്ട് ചെയ്യുക, വിദ്യാർത്ഥികളുടെ ഹാജർ രേഖപ്പെടുത്തുക.',
  'staff.attendance.downloadCsvBtn': 'ഹാജർ ഡൗൺലോഡ് (CSV)',
  'staff.attendance.saveSheetBtn': 'ഹാജർ ഷീറ്റ് സംരക്ഷിക്കുക',
  'staff.attendance.savedMsg': 'ഹാജർ മാറ്റങ്ങൾ ഡാറ്റാബേസിൽ വിജയകരമായി രേഖപ്പെടുത്തി!',
  'staff.attendance.filterCourse': 'കോഴ്സ് അനുസരിച്ച് ഫിൽട്ടർ',
  'staff.attendance.filterSession': 'ലൈവ് സെഷൻ അനുസരിച്ച് ഫിൽട്ടർ',
  'staff.attendance.allSessionsInCourse': 'കോഴ്സിലെ എല്ലാ സെഷനുകളും',
  'staff.attendance.activeRosterSession': 'സജീവ റോസ്റ്റർ സെഷൻ',
  'staff.attendance.noneSelected': 'ഒന്നും തിരഞ്ഞെടുത്തിട്ടില്ല',
  'staff.attendance.presentOfTotal': '{present} / {total} ഹാജർ',
  'staff.attendance.colName': 'വിദ്യാർത്ഥിയുടെ പേര്',
  'staff.attendance.colEmail': 'ഇമെയിൽ',
  'staff.attendance.colCollege': 'കോളേജ്',
  'staff.attendance.colStatus': 'നിലവിലെ ഹാജർ നില',
  'staff.attendance.colQuickMark': 'വേഗത്തിലുള്ള അടയാളപ്പെടുത്തൽ',
  'staff.attendance.noStudents': 'രജിസ്റ്റർ ചെയ്ത വിദ്യാർത്ഥികളെ കണ്ടെത്തിയില്ല.',
  'staff.attendance.selectSessionPrompt': 'ഹാജർ രേഖപ്പെടുത്താൻ ദയവായി മുകളിൽ ഒരു നിർദ്ദിഷ്ട ലൈവ് സെഷൻ തിരഞ്ഞെടുക്കുക.',

  'admin.certTemplates.title': 'സർട്ടിഫിക്കറ്റ് ടെംപ്ലേറ്റുകൾ',
  'admin.certTemplates.subtitle': 'ഒഴിഞ്ഞ 3:2 PNG അല്ലെങ്കിൽ JPG സർട്ടിഫിക്കറ്റ് ഡിസൈനുകൾ അപ്‌ലോഡ് ചെയ്യുക. കോഴ്സുകൾക്ക് അപ്‌ലോഡ് ചെയ്ത ടെംപ്ലേറ്റ് അല്ലെങ്കിൽ ഡിഫോൾട്ട് സർട്ടിഫിക്കറ്റ് തിരഞ്ഞെടുക്കാം.',
  'admin.certTemplates.uploadBtn': 'ടെംപ്ലേറ്റ് അപ്‌ലോഡ് ചെയ്യുക',
  'admin.certTemplates.replaceBtn': 'ഫയൽ മാറ്റുക',
  'admin.certTemplates.formatRulePrefix': 'ടെംപ്ലേറ്റ് ഫോർമാറ്റ് നിയമം:',
  'admin.certTemplates.formatRuleFormat': 'PNG അല്ലെങ്കിൽ JPG മാത്രം',
  'admin.certTemplates.formatRuleRatio': '3:2 അനുപാതം',
  'admin.certTemplates.formatRuleMid': '(ശുപാർശ ചെയ്യുന്നത്',
  'admin.certTemplates.formatRuleSize': '1536 × 1024 px',
  'admin.certTemplates.formatRuleSuffix': '±2% പരിധി), നിശ്ചിത ടെക്സ്റ്റ് സ്ഥാനങ്ങൾക്ക് അനുയോജ്യമായ ഒഴിഞ്ഞ പശ്ചാത്തലം.',
  'admin.certTemplates.uploadedHeading': 'അപ്‌ലോഡ് ചെയ്ത ടെംപ്ലേറ്റുകൾ ({count})',
  'admin.certTemplates.searchPlaceholder': 'അപ്‌ലോഡ് ചെയ്ത ടെംപ്ലേറ്റുകൾ തിരയുക...',
  'admin.certTemplates.loading': 'ടെംപ്ലേറ്റുകൾ ലോഡ് ചെയ്യുന്നു...',
  'admin.certTemplates.empty': 'ഇതുവരെ ടെംപ്ലേറ്റുകൾ ഒന്നും അപ്‌ലോഡ് ചെയ്തിട്ടില്ല. മുകളിൽ 1536×1024 PNG/JPG സർട്ടിഫിക്കറ്റ് അപ്‌ലോഡ് ചെയ്യുക അല്ലെങ്കിൽ ഡിഫോൾട്ട് സർട്ടിഫിക്കറ്റ് ഉപയോഗിക്കുക.',
  'admin.certTemplates.noMatch': '"{query}" എന്നതുമായി പൊരുത്തപ്പെടുന്ന ടെംപ്ലേറ്റുകൾ ഇല്ല.',
  'admin.certTemplates.nameLabel': 'ടെംപ്ലേറ്റ് പേര് *',
  'admin.certTemplates.namePlaceholder': 'ഉദാ. Cloud Bootcamp 2026 സർട്ടിഫിക്കറ്റ്',
  'admin.certTemplates.baseLayoutNote': 'സാധാരണ ലേഔട്ടിൽ ഒഴിഞ്ഞ 1536x1024 ടെംപ്ലേറ്റ് അപ്‌ലോഡ് ചെയ്യുക. പേര്, കോഴ്സ്, തീയതി, ഗ്രേഡ്, സ്ഥലം, സർട്ടിഫിക്കറ്റ് നമ്പർ എന്നിവ സ്വയമേവ ചേർക്കപ്പെടും.',
  'admin.certTemplates.saveNameBtn': 'പേര് സംരക്ഷിക്കുക',
  'admin.certTemplates.samplePreviewTitle': 'സാമ്പിൾ സർട്ടിഫിക്കറ്റ് പ്രിവ്യൂ',
  'admin.certTemplates.pdfRenderBadge': 'PDF ദൃശ്യം',
  'admin.certTemplates.testLongSample': 'നീളമുള്ള പേരും കോഴ്സും പരീക്ഷിക്കുക',
  'admin.certTemplates.renderingPreview': 'PDF സാമ്പിൾ പ്രിവ്യൂ തയ്യാറാകുന്നു...',
  'admin.certTemplates.previewReplaceTitle': 'സംരക്ഷിക്കുന്നതിന് മുമ്പ് പകരമുള്ള ടെംപ്ലേറ്റ് പ്രിവ്യൂ ചെയ്യുക',
  'admin.certTemplates.previewUploadTitle': 'സംരക്ഷിക്കുന്നതിന് മുമ്പ് അപ്‌ലോഡ് ചെയ്ത ടെംപ്ലേറ്റ് പ്രിവ്യൂ ചെയ്യുക',
  'admin.certTemplates.previewModalDesc': '{width} × {height} px (3:2 അനുപാതം) സാധൂകരിച്ചു. സംരക്ഷിക്കുന്നതിന് മുമ്പ് സാമ്പിൾ ക്രമീകരണം പരിശോധിക്കുക.',
  'admin.certTemplates.confirmSaveBtn': 'ഉറപ്പാക്കി ടെംപ്ലേറ്റ് സംരക്ഷിക്കുക',
  'admin.certTemplates.deleteModalTitle': 'സർട്ടിഫിക്കറ്റ് ടെംപ്ലേറ്റ് ഇല്ലാതാക്കുക',
  'admin.certTemplates.deleteModalDesc': '"{name}" നീക്കംചെയ്യൽ സ്ഥിരീകരിക്കുക',
  'admin.certTemplates.deleteTemplateBtn': 'ടെംപ്ലേറ്റ് ഇല്ലാതാക്കുക',
  'admin.certTemplates.checkingLinked': 'ബന്ധിപ്പിച്ച കോഴ്സുകൾ പരിശോധിക്കുന്നു...',
  'admin.certTemplates.deleteConfirmQ': '"{name}" ഇല്ലാതാക്കണമെന്ന് ഉറപ്പാണോ?',
  'admin.certTemplates.linkedCoursesWarn': 'നിലവിൽ {count} കോഴ്സ്(കൾ) ഈ ടെംപ്ലേറ്റ് ഉപയോഗിക്കുന്നുണ്ട്; ഇല്ലാതാക്കിയ ശേഷം അവ ഡിഫോൾട്ട് സർട്ടിഫിക്കറ്റ് ഡിസൈനിലേക്ക് മാറും.',
  'admin.certTemplates.issuedCertsWarn': 'ആ കോഴ്സുകൾക്കായി {count} നൽകിയ സർട്ടിഫിക്കറ്റ്(കൾ) നിലവിലുണ്ട്.',

  'admin.certs.title': 'സർട്ടിഫിക്കറ്റ് വിതരണവും വിന്യാസവും',
  'admin.certs.subtitle': 'വിദ്യാർത്ഥി പൂർത്തീകരണം അവലോകനം ചെയ്ത് കോഴ്സ് സർട്ടിഫിക്കറ്റുകൾ നൽകുകയും ഇമെയിൽ അയക്കുകയും ചെയ്യുക.',
  'admin.certs.filterAll': 'എല്ലാ സർട്ടിഫിക്കറ്റുകളും',
  'admin.certs.filterWorkshops': 'വർക്ക്‌ഷോപ്പ് സർട്ടിഫിക്കറ്റുകൾ',
  'admin.certs.filterCourse': 'കോഴ്സ്: {title}',
  'admin.certs.issuedBadge': 'നൽകിയത്: {count}',
  'admin.certs.thresholdTitle': 'തിരഞ്ഞെടുത്ത കോഴ്സിനുള്ള ഫോഴ്സ് ഇഷ്യു യോഗ്യതാ നിയമം',
  'admin.certs.thresholdDesc': '100% പൂർത്തിയാക്കാത്ത വിദ്യാർത്ഥികൾക്ക് ഫോഴ്സ് ഇഷ്യു അനുവദിക്കാൻ കുറഞ്ഞ പൂർത്തീകരണ അല്ലെങ്കിൽ വിജയ ശതമാനം സജ്ജമാക്കുക. (ഡിഫോൾട്ട്: 50%)',
  'admin.certs.minPctLabel': 'കുറഞ്ഞ %:',
  'admin.certs.saveRuleBtn': 'നിയമം സംരക്ഷിക്കുക',
  'admin.certs.savedLabel': 'സംരക്ഷിച്ചു',
  'admin.certs.bulkGenEmailTitle': 'ബൾക്ക് സർട്ടിഫിക്കറ്റ് നിർമ്മാണവും ഇമെയിൽ സംഗ്രഹവും',
  'admin.certs.bulkEmailTitle': 'ബൾക്ക് സർട്ടിഫിക്കറ്റ് ഇമെയിൽ സംഗ്രഹം',
  'admin.certs.bulkGenTitle': 'ബൾക്ക് സർട്ടിഫിക്കറ്റ് നിർമ്മാണ സംഗ്രഹം',
  'admin.certs.succeededBadge': '{count} വിജയിച്ചു',
  'admin.certs.failedBadge': '{count} പരാജയപ്പെട്ടു',
  'admin.certs.templateUsedBatch': 'ബാച്ചിനായി ഉപയോഗിച്ച ടെംപ്ലേറ്റ്:',
  'admin.certs.batchIdLabel': 'ബാച്ച് ID:',
  'admin.certs.retryFailedBtn': 'പരാജയപ്പെട്ടവ മാത്രം വീണ്ടും ശ്രമിക്കുക ({count})',
  'admin.certs.noEmailTag': '(ഇമെയിൽ ഇല്ല)',
  'admin.certs.certPrefix': 'സർട്ടിഫിക്കറ്റ്:',
  'admin.certs.emailPrefix': 'ഇമെയിൽ:',
  'admin.certs.statusSuccess': 'വിജയം',
  'admin.certs.statusFailed': 'പരാജയം',
  'admin.certs.activeIssuedHeading': 'നിലവിലുള്ള നൽകിയ സർട്ടിഫിക്കറ്റുകൾ',
  'admin.certs.bulkEmailSelectedBtn': 'തിരഞ്ഞെടുത്തവയ്ക്ക് ബൾക്ക് ഇമെയിൽ ({count})',
  'admin.certs.totalCount': 'ആകെ: {count}',
  'admin.certs.colCertId': 'സർട്ടിഫിക്കറ്റ് ID',
  'admin.certs.colStudent': 'വിദ്യാർത്ഥി',
  'admin.certs.colProgram': 'പ്രോഗ്രാം / കോഴ്സ്',
  'admin.certs.colScore': 'ആകെ സ്കോർ',
  'admin.certs.colIssueDate': 'നൽകിയ തീയതി',
  'admin.certs.colStatusType': 'നില & തരം',
  'admin.certs.emptyIssued': 'ഈ തിരഞ്ഞെടുപ്പിന് സർട്ടിഫിക്കറ്റുകൾ ഒന്നും നൽകിയിട്ടില്ല.',
  'admin.certs.publicVerifyUrl': 'പൊതു പരിശോധന URL',
  'admin.certs.courseTag': 'കോഴ്സ്',
  'admin.certs.workshopTag': 'വർക്ക്‌ഷോപ്പ്',
  'admin.certs.activeIssuedBadge': 'സജീവം & നൽകി',
  'admin.certs.revokedBadge': 'റദ്ദാക്കി',
  'admin.certs.forceIssuedBadge': 'ഫോഴ്സ് ഇഷ്യു',
  'admin.certs.downloadPdfBtn': 'PDF ഡൗൺലോഡ് ചെയ്യുക',
  'admin.certs.sendResendBtn': 'ഇമെയിൽ അയക്കുക / വീണ്ടും അയക്കുക',
  'admin.certs.revokeBtn': 'റദ്ദാക്കുക',
  'admin.certs.progressDispatchTitle': 'ചേർന്ന വിദ്യാർത്ഥികളുടെ കോഴ്സ് പുരോഗതിയും ബൾക്ക് സർട്ടിഫിക്കറ്റ് അയയ്ക്കലും',
  'admin.certs.progressDispatchDesc': 'യോഗ്യരായ വിദ്യാർത്ഥികളെ തിരഞ്ഞെടുത്ത് ബാച്ചിന് ഒരു ടെംപ്ലേറ്റ് തിരഞ്ഞെടുത്ത് PDF സർട്ടിഫിക്കറ്റുകൾ നൽകുക അല്ലെങ്കിൽ ഇമെയിൽ ചെയ്യുക.',
  'admin.certs.defaultTemplateOption': 'ഡിഫോൾട്ട് അക്കാദമി ടെംപ്ലേറ്റ്',
  'admin.certs.templateOption': 'ടെംപ്ലേറ്റ്: {name} ({layout})',
  'admin.certs.clearSelectionBtn': 'തിരഞ്ഞെടുക്കൽ മായ്ക്കുക',
  'admin.certs.selectAllEligibleBtn': 'യോഗ്യരായ എല്ലാവരെയും തിരഞ്ഞെടുക്കുക ({count})',
  'admin.certs.generateOnlyBtn': 'നിർമ്മിക്കുക മാത്രം ({count})',
  'admin.certs.generateEmailBtn': 'നിർമ്മിച്ച് ഇമെയിൽ അയക്കുക ({count})',
  'admin.certs.batchTplNotice': 'ഓരോ വിദ്യാർത്ഥിയും അവരുടെ കോഴ്സിന് നൽകിയ സർട്ടിഫിക്കറ്റ് ടെംപ്ലേറ്റ് ഉപയോഗിക്കുന്നു; കോഴ്സിന് ഇല്ലാത്തപ്പോൾ മാത്രം തിരഞ്ഞെടുത്ത ടെംപ്ലേറ്റ് ബാധകമാകും.',
  'admin.certs.simulateFailDev': 'ഇമെയിൽ പരാജയം പരീക്ഷിക്കുക (Dev മാത്രം)',
  'admin.certs.noEnrolled': 'തിരഞ്ഞെടുത്ത കോഴ്സുകളിൽ വിദ്യാർത്ഥികൾ ആരും ചേർന്നിട്ടില്ല.',
  'admin.certs.courseProgressLine': 'കോഴ്സ്: {title} • പുരോഗതി: {progress}% ({completed}/{total} സെഷനുകൾ)',
  'admin.certs.examPassedBadge': 'അവസാന പരീക്ഷ: വിജയിച്ചു {score}/{total} ({pct}%)',
  'admin.certs.examFailedBadge': 'അവസാന പരീക്ഷ: പരാജയം ({score}/{total} — {pct}%)',
  'admin.certs.examPendingBadge': 'അവസാന പരീക്ഷ: ബാക്കിയുണ്ട്',
  'admin.certs.noExamTrackBadge': 'അവസാന പരീക്ഷ ഇല്ല (സാധാരണ പാഠ്യപദ്ധതി)',
  'admin.certs.reviewBtn': 'അവലോകനം',
  'admin.certs.certActiveBadge': 'സർട്ടിഫിക്കറ്റ് സജീവമാണ്',
  'admin.certs.approveIssueBtn': 'അംഗീകരിച്ച് സർട്ടിഫിക്കറ്റ് നൽകുക',
  'admin.certs.forceIssueBtn': 'ഫോഴ്സ് ഇഷ്യു സർട്ടിഫിക്കറ്റ്',
  'admin.certs.needsMinPct': 'കുറഞ്ഞത് {threshold}% ആവശ്യമാണ് (നിലവിൽ {progress}%)',
  'admin.certs.reviewModalTitle': 'വിദ്യാർത്ഥി പൂർത്തീകരണവും സർട്ടിഫിക്കറ്റ് അവലോകനവും',
  'admin.certs.reviewModalDesc': 'സർട്ടിഫിക്കറ്റ് നൽകുന്നതിന് മുമ്പ് കോഴ്സ് പൂർത്തീകരണവും പരീക്ഷാ ഫലങ്ങളും അവലോകനം ചെയ്യുക',
  'admin.certs.curriculumHeading': 'കോഴ്സ് മൊഡ്യൂളുകളും സെഷനുകളും',
  'admin.certs.progressPct': '{progress}% പുരോഗതി',
  'admin.certs.completedSessionsLabel': 'പൂർത്തിയായ സെഷനുകൾ',
  'admin.certs.curriculumStatusLabel': 'പാഠ്യപദ്ധതി നില',
  'admin.certs.allSessionsCompleted': 'എല്ലാ സെഷനുകളും പൂർത്തിയായി',
  'admin.certs.inProgressStatus': 'പുരോഗതിയിലാണ്',
  'admin.certs.finalExamHeading': 'അവസാന പരീക്ഷാ പ്രകടനം',
  'admin.certs.examPassed': 'പരീക്ഷ വിജയിച്ചു',
  'admin.certs.examFailed': 'പരീക്ഷ പരാജയപ്പെട്ടു',
  'admin.certs.notAttempted': 'ശ്രമിച്ചിട്ടില്ല',
  'admin.certs.noExamRequired': 'പരീക്ഷ ആവശ്യമില്ല',
  'admin.certs.examTitleLabel': 'പരീക്ഷയുടെ പേര്',
  'admin.certs.passingBenchmarkLabel': 'വിജയ മാനദണ്ഡം',
  'admin.certs.marksScoredLabel': 'ലഭിച്ച മാർക്ക്',
  'admin.certs.studentScoreLabel': 'വിദ്യാർത്ഥി സ്കോർ %',
  'admin.certs.submittedOnLine': 'സമർപ്പിച്ച തീയതി: {date} • ടാബ് മാറ്റങ്ങൾ: {switches}',
  'admin.certs.standardTrackDesc': 'അവസാന പരീക്ഷ ആവശ്യമില്ലാത്ത സാധാരണ പാഠ്യപദ്ധതിയിലാണ് ഈ കോഴ്സ് പ്രവർത്തിക്കുന്നത്. എല്ലാ ക്ലാസുകളും 100% പൂർത്തിയാകുമ്പോൾ സർട്ടിഫിക്കറ്റ് യോഗ്യത ലഭിക്കും.',
  'admin.certs.readyToIssueSuffix': '— നൽകാൻ തയ്യാറാണ്',
  'admin.certs.eligibleSummaryDesc': 'വിദ്യാർത്ഥി ആവശ്യമായ 100% മൊഡ്യൂളുകളും പൂർത്തിയാക്കി{examNote}. സർട്ടിഫിക്കറ്റ് അംഗീകരിച്ച് നൽകാം.',
  'admin.certs.requiresExamDesc': 'വിദ്യാർത്ഥി എല്ലാ മൊഡ്യൂളുകളും പൂർത്തിയാക്കി അവസാന പരീക്ഷയിൽ വിജയിക്കണം.',
  'admin.certs.requiresModulesDesc': 'യോഗ്യത നേടാൻ വിദ്യാർത്ഥി എല്ലാ മൊഡ്യൂളുകളും പൂർത്തിയാക്കണം.',
  'admin.certs.forceModalTitle': 'സർട്ടിഫിക്കറ്റ് നൽകുക (അഡ്മിൻ അനുമതി)',
  'admin.certs.forceModalDesc': 'ഈ വിദ്യാർത്ഥിക്ക് സ്വമേധയാ കോഴ്സ് സർട്ടിഫിക്കറ്റ് നൽകുക',
  'admin.certs.manualNoticeTitle': 'സ്വമേധയാ നൽകുന്നതിനുള്ള അറിയിപ്പ്',
  'admin.certs.manualNoticeIntro': '{courseTitle} എന്നതിനായി {studentName}-ന് സ്വമേധയാ സർട്ടിഫിക്കറ്റ് നൽകാൻ പോകുകയാണ്.',
  'admin.certs.forceBulletScore': 'രേഖപ്പെടുത്തിയ പൂർത്തീകരണ സ്കോർ: {score}%',
  'admin.certs.forceBulletThreshold': 'കുറഞ്ഞ നയ പരിധി: {threshold}%',
  'admin.certs.forceBulletAudit': 'ഈ നടപടി അഡ്മിൻ ഓഡിറ്റ് ലോഗിൽ സ്വമേധയാ നൽകിയതായി രേഖപ്പെടുത്തും.',
  'admin.certs.forceBulletRevoke': 'ആവശ്യമെങ്കിൽ നൽകിയ സർട്ടിഫിക്കറ്റുകൾ പിന്നീട് റദ്ദാക്കാം.',
  'admin.certs.forceConfirmQ': 'യഥാർത്ഥ സ്കോർ {score}% ഉപയോഗിച്ച് ഈ സർട്ടിഫിക്കറ്റ് നൽകുന്നത് സ്ഥിരീകരിക്കുന്നുണ്ടോ?',
  'admin.certs.confirmForceIssueBtn': 'ഫോഴ്സ് ഇഷ്യു സ്ഥിരീകരിക്കുക',
  'admin.certs.emailAlertsTitle': 'സർട്ടിഫിക്കറ്റ് ഇമെയിൽ വിതരണ മുന്നറിയിപ്പുകൾ (പരാജയപ്പെട്ടവ / സജീവ ക്ലെയിമുകൾ)',
  'admin.certs.emailAlertsHint': 'പിശകുകൾ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക എന്നതിൽ ക്ലിക്ക് ചെയ്യുക.',
  'admin.certs.deliveryPending': 'വിതരണം ബാക്കിയാണ് / പൂർത്തിയായില്ല.',
  'admin.certs.retrySendBtn': 'വീണ്ടും അയക്കുക',
  'admin.certs.serverSendTitle': 'സർട്ടിഫിക്കറ്റ് ഇమెയിൽ അയക്കുക (Server PDF + Gmail)',
  'admin.certs.serverSendDesc': '{studentName} ({certNumber}) എന്നിവർക്കായി സെർവറിൽ PDF നിർമ്മിക്കുന്നു',
  'admin.certs.recipientEmailLabel': 'സ്വീകർത്താവിന്റെ ഇമെയിൽ വിലാസം *',
  'admin.certs.serverSendHint': 'Edge Function വഴി കോഴ്സിന് നൽകിയ സർട്ടിഫിക്കറ്റ് ടെംപ്ലേറ്റ് നേരിട്ട് ഉപയോഗിക്കുന്നു.',
  'admin.certs.sendCertPdfBtn': 'സർട്ടിഫിക്കറ്റ് PDF അയക്കുക',
  'admin.certs.revokeModalTitle': 'സർട്ടിഫിക്കറ്റ് റദ്ദാക്കുക',
  'admin.certs.revokeModalDesc': 'നൽകിയ ഈ സർട്ടിഫിക്കറ്റിന്റെ പൊതു സാധുത സ്ഥിരമായി റദ്ദാക്കുക',
  'admin.certs.revokeConfirmQ': '{studentName}-ന്റെ {certNumber} സർട്ടിഫിക്കറ്റ് റദ്ദാക്കണമെന്ന് ഉറപ്പാണോ?',
  'admin.certs.revocationReasonLabel': 'റദ്ദാക്കാനുള്ള കാരണം *',
  'admin.certs.confirmRevokeBtn': 'റദ്ദാക്കൽ സ്ഥിരീകരിക്കുക',
  'admin.certs.previewModalTitle': 'സർട്ടിഫിക്കറ്റ് പ്രിവ്യൂ — {studentName}',
  'admin.certs.previewLiveTab': 'ലൈവ് ഡിസൈൻ പ്രിവ്യൂ',
  'admin.certs.previewPdfTab': 'PDF ഔട്ട്പുട്ട് പ്രിവ്യൂ',
  'admin.certs.pdfOutputError': 'PDF ഔട്ട്പുട്ട് പിശക്',
  'admin.certs.generatingPdf': 'PDF പ്രിവ്യൂ തയ്യാറാകുന്നു...',

  'admin.submissions.title': 'സമർപ്പണങ്ങൾ, പ്രവർത്തനങ്ങൾ & സർട്ടിഫിക്കേഷൻ',
  'admin.submissions.subtitle': '100% പൂർത്തിയാക്കിയ വിദ്യാർത്ഥി പ്രവർത്തനങ്ങൾ ഓഡിറ്റ് ചെയ്ത് അസൈൻമെന്റുകളും ക്വിസ് സ്കോറുകളും പരിശോധിച്ച് സർട്ടിഫിക്കറ്റുകൾ നൽകുക.',
  'admin.submissions.tabAudit': '100% കോഴ്സ് പൂർത്തീകരണ ഓഡിറ്റുകൾ',
  'admin.submissions.tabSubmissions': 'വ്യക്തിഗത അസൈൻമെന്റുകൾ',
  'admin.submissions.filterCourseCount': 'കോഴ്സ് അനുസരിച്ച് സമർപ്പണങ്ങൾ ഫിൽട്ടർ ചെയ്യുക ({count})',
  'admin.submissions.resetAllCourses': 'എല്ലാ കോഴ്സുകളിലേക്കും പുനഃസജ്ജമാക്കുക',
  'admin.submissions.overviewTag': 'അവലോകനം',
  'admin.submissions.allCourses': 'എല്ലാ കോഴ്സുകളും',
  'admin.submissions.submissionsCount': '{count} സമർപ്പണങ്ങൾ',
  'admin.submissions.asgnsSubsCount': '{asgns} അസൈൻമെന്റ് • {subs} സമർപ്പണം',
  'admin.submissions.searchPlaceholder': 'വിദ്യാർത്ഥി, ഇമെയിൽ അല്ലെങ്കിൽ కోഴ്സ് തിരയുക...',
  'admin.submissions.only100Label': '100% പൂർത്തിയാക്കിയവർ മാത്രം കാണിക്കുക',
  'admin.submissions.colCandidate': 'വിദ്യാർത്ഥി',
  'admin.submissions.colCourseEnrolled': 'ചേർന്ന കോഴ്സ്',
  'admin.submissions.colDeliverables': 'അസൈൻമെന്റ് സമർപ്പണങ്ങൾ',
  'admin.submissions.colAssessments': 'വിജയിച്ച വിലയിരുത്തലുകൾ',
  'admin.submissions.colProgressStatus': 'പുരോഗതി നില',
  'admin.submissions.colCertification': 'സർട്ടിഫിക്കേഷൻ',
  'admin.submissions.colCompletionReport': 'പൂർത്തീകരണ റിപ്പോർട്ട്',
  'admin.submissions.loadingAudits': 'വിദ്യാർത്ഥി പൂർത്തീകരണ ഓഡിറ്റുകൾ ലോഡ് ചെയ്യുന്നു...',
  'admin.submissions.empty100Audits': '100% പൂർത്തിയാക്കിയ കോഴ്സ് രേഖകളൊന്നും കണ്ടെത്തിയില്ല. എല്ലാവരെയും കാണാൻ "100% പൂർത്തിയാക്കിയവർ മാത്രം" എന്നത് അൺചെക്ക് ചെയ്യുക.',
  'admin.submissions.emptySearchAudits': 'തിരയലുമായി പൊരുത്തപ്പെടുന്ന വിദ്യാർത്ഥി രേഖകളൊന്നുമില്ല.',
  'admin.submissions.instructorPrefix': 'അധ്യാപകൻ: {name}',
  'admin.submissions.noAssignment': 'അസൈൻമെന്റ് ഇല്ല',
  'admin.submissions.submissionsInline': '{count} സമർപ്പണം(ങ്ങൾ)',
  'admin.submissions.passedOfTotal': '{passed} / {total} വിജയിച്ചു',
  'admin.submissions.noQuizzes': 'ക്വിസുകൾ ഇല്ല',
  'admin.submissions.avgPrefix': 'ശരാശരി:',
  'admin.submissions.pctCompleted': '{pct}% പൂർത്തിയായി',
  'admin.submissions.readyForApproval': 'അംഗീകാരത്തിന് തയ്യാർ',
  'admin.submissions.reviewBtn': 'അവലോകനം',
  'admin.submissions.colAssignmentTitle': 'അസൈൻമെന്റ് പേര്',
  'admin.submissions.colSubmittedSolution': 'സമർപ്പിച്ച പരിഹാരം',
  'admin.submissions.colDate': 'തീയതി',
  'admin.submissions.colStatusScore': 'നില & സ്കോർ',
  'admin.submissions.emptySubs': 'ഇതുവരെ വ്യക്തിഗത അസൈൻമെന്റ് സമർപ്പണങ്ങളൊന്നും രേഖപ്പെടുത്തിയിട്ടില്ല.',
  'admin.submissions.attachmentProvided': 'അറ്റാച്ച്മെന്റ് നൽകിയിട്ടുണ്ട്',
  'admin.submissions.reEvaluate': 'വീണ്ടും വിലയിരുത്തുക',
  'admin.submissions.gradeSubmission': 'ഗ്രേഡ് നൽകുക',
  'admin.submissions.auditModalTitle': 'വിദ്യാർത്ഥി പ്രവർത്തനവും സർട്ടിഫിക്കറ്റ് അവലോകനവും',
  'admin.submissions.auditModalDesc': 'കോഴ്സ് പൂർത്തീകരണ റിപ്പോർട്ട്, സമർപ്പിച്ച അസൈൻമെന്റുകൾ, സർട്ടിഫിക്കറ്റ് അംഗീകാരം',
  'admin.submissions.curriculum100Done': '100% പാഠ്യപദ്ധതി പൂർത്തിയായി',
  'admin.submissions.progressPct': '{pct}% പുരോഗതി',
  'admin.submissions.printReportBtn': 'റിപ്പോർട്ട് പ്രിന്റ് ചെയ്യുക',
  'admin.submissions.downloadPdfBtn': 'PDF ഡൗൺലോഡ് ചെയ്യുക',
  'admin.submissions.dossierOrgTitle': 'TAMIL NADU VOLUNTEERS ACADEMY',
  'admin.submissions.dossierReportSubtitle': 'വിദ്യാർത്ഥി കോഴ്സ് പൂർത്തീകരണ & പ്രവർത്തന റിപ്പോർട്ട്',
  'admin.submissions.dossierSummaryTag': 'TNV Workshop പൂർത്തീകരണ സംഗ്രഹം',
  'admin.submissions.part1Heading': 'ഭാഗം 1: വിദ്യാർത്ഥി വിവരങ്ങളും ചേർന്ന കോഴ്സ് വിവരങ്ങളും',
  'admin.submissions.studentFullName': 'വിദ്യാർത്ഥിയുടെ മുഴുവൻ പേര്',
  'admin.submissions.emailAddress': 'ഇമെയിൽ വിലാസം',
  'admin.submissions.collegeInstitution': 'കോളേജ് / സ്ഥാപനം',
  'admin.submissions.deptYear': 'വിഭാഗവും വർഷവും',
  'admin.submissions.enrolledCourse': 'ചേർന്ന കോഴ്സ്',
  'admin.submissions.instructorLabel': 'അധ്യാപകൻ',
  'admin.submissions.part2Heading': 'ഭാഗം 2: കോഴ്സ് പുരോഗതി സംഗ്രഹം',
  'admin.submissions.assignmentsCompleted': 'പൂർത്തിയാക്കിയ അസൈൻമെന്റുകൾ',
  'admin.submissions.doneCount': '{count} പൂർത്തിയായി',
  'admin.submissions.practicalSubmitted': '100% പ്രാക്ടിക്കൽ ട്രാക്ക് സമർപ്പിച്ചു',
  'admin.submissions.assessmentsCompleted': 'പൂർത്തിയാക്കിയ വിലയിരുത്തലുകൾ',
  'admin.submissions.passedCount': '{passed} / {total} വിജയിച്ചു',
  'admin.submissions.milestonesVerified': 'എല്ലാ മைൽസ്റ്റോൺ ക്വിസുകളും പരിശോധിച്ചു',
  'admin.submissions.overallProgress': 'ആകെ പുരോഗതി',
  'admin.submissions.complete100': '100% പൂർണ്ണം',
  'admin.submissions.fullCurriculumMet': 'മുഴുവൻ പാഠ്യപദ്ധതി ആവശ്യകതകളും നിറവേറ്റി',
  'admin.submissions.part3Heading': 'ഭാഗം 3: പ്രാക്ടിക്കൽ അസൈൻമെന്റ് സമർപ്പണങ്ങളും റെപ്പോ ലിങ്കുകളും',
  'admin.submissions.colModule': 'പാഠ്യപദ്ധതി മൊഡ്യൂൾ',
  'admin.submissions.colRepoLink': 'GitHub റെപ്പോസിറ്ററി / പരിഹാര ലിങ്ക്',
  'admin.submissions.noAssignmentsRecorded': 'ഈ കോഴ്സിനായി അസൈൻമെന്റുകളൊന്നും രേഖപ്പെടുത്തിയിട്ടില്ല.',
  'admin.submissions.repoLinkRecorded': 'റെപ്പോസിറ്ററി ലിങ്ക് രേഖപ്പെടുത്തി',
  'admin.submissions.completedBadge': 'പൂർത്തിയായി',
  'admin.submissions.reviewedLabel': 'അവലോകനം ചെയ്തു',
  'admin.submissions.part4Heading': 'ഭാഗം 4: മൊഡ്യൂൾ വിലയിരുത്തൽ പ്രകടനവും ശതമാന രേഖയും',
  'admin.submissions.colAssessmentTitle': 'വിലയിരുത്തൽ പേര്',
  'admin.submissions.colPassBenchmark': 'വിജയ മാനദണ്ഡം',
  'admin.submissions.colPctObtained': 'ലഭിച്ച ശതമാനം',
  'admin.submissions.colVerificationStatus': 'പരിശോധന നില',
  'admin.submissions.noQuizzesRecorded': 'ഈ കോഴ്സിനായി വിലയിരുത്തൽ ക്വിസുകളൊന്നും രേഖപ്പെടുത്തിയിട്ടില്ല.',
  'admin.submissions.minPassSuffix': '{pct}% കുറഞ്ഞ വിജയം',
  'admin.submissions.passedUpper': 'വിജയിച്ചു',
  'admin.submissions.needsRetakeUpper': 'വീണ്ടും എഴുതണം',
  'admin.submissions.part5Heading': 'ഭാഗം 5: സർട്ടിഫിക്കറ്റ് അംഗീകാരം',
  'admin.submissions.part5Subheading': 'അന്തിമ അവലോകനവും സർട്ടിഫിക്കറ്റ് വിതരണവും',
  'admin.submissions.certifiedBadge': 'സാക്ഷ്യപ്പെടുത്തിയത്: {certNumber}',
  'admin.submissions.part5Body': 'വിദ്യാർത്ഥിയുടെ പ്രാക്ടിക്കൽ അസൈൻമെന്റ് സമർപ്പണങ്ങളും കോഡ്ബേസുകളും മൊഡ്യൂൾ വിലയിരുത്തൽ ശതമാനങ്ങളും പരിശോധിച്ച ശേഷം എല്ലാ അക്കാദമിക് പൂർത്തീകരണ മാനദണ്ഡങ്ങളും പാലിച്ചതായി അഡ്മിനിസ്ട്രേറ്റർ സാക്ഷ്യപ്പെടുത്തുന്നു.',
  'admin.submissions.officialCertIssued': 'ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ് നൽകി & പരിശോധിച്ചു',
  'admin.submissions.certNoLabel': 'സർട്ടിഫിക്കറ്റ് നంబർ:',
  'admin.submissions.issueDateLabel': 'നൽകിയ തീയതി:',
  'admin.submissions.downloadPdfReportBtn': 'PDF റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്യുക',
  'admin.submissions.pendingFinalAuth': 'അന്തിമ അംഗീകാരത്തിനായി സർട്ടിഫിക്കേഷൻ കാത്തിരിക്കുന്നു',
  'admin.submissions.pendingFinalAuthDesc': "വിദ്യാർത്ഥി 100% കോഴ്സ് പൂർത്തിയാക്കി. ഔദ്യോഗിക സർട്ടിഫിക്കറ്റ് നൽകാൻ 'സർട്ടിഫിക്കറ്റ് നൽകുക' ക്ലിക്ക് ചെയ്യുക.",
  'admin.submissions.provideCertBtn': 'സർട്ടിഫിക്കറ്റ് നൽകുക',
  'admin.submissions.reviewedBy': 'അവലോകനം ചെയ്തത്',
  'admin.submissions.digitalSig': 'ഡിജിറ്റൽ പരിശോധന ഒപ്പ്: സാധുതയുള്ളത്',
  'admin.submissions.authenticatedBy': 'നില: TNV Academy അംഗീകരിച്ചത്',
  'admin.submissions.gradeModalTitle': 'അസൈൻമെന്റ് സമർപ്പണം ഗ്രേഡ് ചെയ്യുക',
  'admin.submissions.gradeModalDesc': 'വിദ്യാർത്ഥിയുടെ പരിഹാരം പരിശോധിച്ച് മാർക്കും അഭിപ്രായവും നൽകുക',
  'admin.submissions.studentLabel': 'വിద్యാർത്ഥി:',
  'admin.submissions.assignmentLabel': 'അസൈൻമെന്റ്:',
  'admin.submissions.submittedContentLabel': 'സമർപ്പിച്ച ഉള്ളടക്കം / റെപ്പോ:',
  'admin.submissions.marksMax100Label': 'ലഭിച്ച മാർക്ക് (പരമാവധി: 100) *',
  'admin.submissions.mentorFeedbackLabel': 'മെന്ററുടെ എഴുതിയ അഭിപ്രായം *',
  'admin.submissions.mentorFeedbackPlaceholder': 'കോഡ് ഘടന, ടെസ്റ്റ് കവറേജ്, ഡിസൈൻ എന്നിവയെക്കുറിച്ച് പ്രയോജനപ്രദമായ അഭിപ്രായങ്ങൾ നൽകുക...',
  'admin.submissions.publishMarksBtn': 'മാർക്കും അഭിപ്രായവും പ്രസിദ്ധീകരിക്കുക',
};

const hi: AppTranslationDictionary = {
  'common.language': 'भाषा',
  'common.selectLanguage': 'भाषा चुनें',
  'common.contentLanguage': 'सामग्री की भाषा',
  'common.back': 'पीछे',
  'common.next': 'आगे',
  'common.save': 'सहेजें',
  'common.saveDraft': 'ड्राफ्ट सहेजें',
  'common.saveAndPublish': 'सहेजें और प्रकाशित करें',
  'common.cancel': 'रद्द करें',
  'common.close': 'बंद करें',
  'common.delete': 'हटाएं',
  'common.edit': 'संपादित करें',
  'common.preview': 'पूर्वावलोकन',
  'common.submit': 'जमा करें',
  'common.loading': 'लोड हो रहा है...',
  'common.search': 'खोजें',
  'common.all': 'सभी',
  'common.free': 'निःशुल्क',
  'common.paid': 'सशुल्क कोर्स',
  'common.viewAll': 'सभी देखें',
  'common.continue': 'जारी रखें',
  'common.switchToLight': 'लाइट मोड पर जाएं',
  'common.switchToDark': 'डार्क मोड पर जाएं',
  'common.signOut': 'साइन आउट',
  'common.openMenu': 'मेनू खोलें',
  'common.closeMenu': 'मेनू बंद करें',
  'common.goToPortal': 'पोर्टल पर जाएं',
  'common.mainNavigation': 'मुख्य नेविगेशन',
  'common.openPortal': 'पोर्टल खोलें',

  'nav.brandName': 'तमिलनाडु वॉलंटियर्स',
  'nav.brandSub': 'Tamil Nadu Volunteers',
  'nav.about': 'हमारे बारे में',
  'nav.courses': 'कोर्स',
  'nav.howItWorks': 'यह कैसे काम करता है',
  'nav.verifyCertificate': 'प्रमाणपत्र सत्यापित करें',
  'nav.faq': 'सामान्य प्रश्न',
  'nav.login': 'लॉग इन',
  'nav.register': 'पंजीकरण करें',

  'landing.heroSub': 'साथ सीखें, साथ सेवा करें',
  'landing.heroTitle': 'उद्देश्य के साथ सीखें। गर्व के साथ सेवा करें।',
  'landing.heroDesc':
    'विशेषज्ञ प्रशिक्षकों से व्यावहारिक कौशल सीखें, सत्यापित प्रमाणपत्र अर्जित करें, और एक जिम्मेदार नेतृत्वकर्ता बनें।',
  'landing.startLearning': 'सीखना शुरू करें',
  'landing.exploreCourses': 'कोर्स देखें',
  'landing.statVolunteers': 'स्वयंसेवक और NGO नेटवर्क',
  'landing.statYouth': 'नेतृत्व कार्यशालाओं में युवा',
  'landing.statTuition': 'निःशुल्क शिक्षण केंद्र',
  'landing.statTrained': '38 जिलों में प्रशिक्षित छात्र',
  'landing.statSource': 'आंकड़े tamilnaduvolunteers.org से लिए गए हैं।',

  'landing.catalogBadge': 'कोर्स सूची',
  'landing.availableCourses': 'उपलब्ध कोर्स',
  'landing.catalogSubtitle': 'व्यवस्थित मॉड्यूल, रिकॉर्ड किए गए पाठ और व्यावहारिक मूल्यांकन।',
  'landing.viewAllCourses': 'सभी कोर्स देखें',
  'book.exploreCourses': 'कोर्स देखें',
  'book.tagline': 'सीखें. सेवा करें. नेतृत्व करें.',
  'book.intro': 'पाठ्यक्रम और मॉड्यूल देखने के लिए सूची से किसी भी कोर्स को चुनें।',
  'book.contents': 'विषय-सूची',
  'book.contentsContinued': 'विषय-सूची (जारी)',
  'book.contentsHelp': 'विवरण देखने के लिए किसी भी कोर्स के शीर्षक पर क्लिक करें।',
  'book.courseTag': 'कोर्स',
  'book.insideTag': 'कोर्स सामग्री',
  'book.whatYouGain': 'आप क्या सीखेंगे',
  'book.whatsInside': 'कोर्स में क्या है',
  'book.instructor': 'प्रशिक्षक',
  'book.studentsEnrolled': 'छात्र नामांकित हैं',
  'book.sessions': 'सत्र',
  'book.session': 'सत्र',
  'book.certificateOnCompletion': 'पूर्ण होने पर प्रमाणपत्र',
  'book.enroll': 'नामांकन करें',
  'book.openDashboard': 'डैशबोर्ड खोलें',
  'book.comingSoon': 'कोर्स जल्द ही आ रहे हैं',
  'book.moreCourses': 'और कोर्स',
  'book.moreCoursesDesc': 'पोर्टल के भीतर पूरा कोर्स कैटलॉग देखें और सीधे नामांकन करें।',
  'book.viewAllLink': 'सभी कोर्स देखें',
  'book.prevPage': 'पिछला पृष्ठ',
  'book.nextPage': 'अगला पृष्ठ',
  'book.whoIsFor': 'किसके लिए है: इस विषय में व्यावहारिक सीखने के इच्छुक छात्रों के लिए।',

  'about.kicker': 'TNV कार्यशाला के बारे में',
  'about.translation': 'जो सीखने योग्य है उसे अच्छी तरह सीखें, फिर उसके अनुसार आचरण करें।',
  'about.kuralCitation': 'तिरुक्कुरल 391',
  'about.bodyPrefix': 'TNV कार्यशाला का संचालन ',
  'about.trustName': 'तमिलनाडु वॉलंटियर्स ट्रस्ट',
  'about.bodySuffix':
    ' द्वारा किया जाता है। कॉलेज के छात्र छोटे मॉड्यूल, समीक्षित असाइनमेंट और लाइव सत्रों के माध्यम से सीखते हैं और ऑनलाइन सत्यापित प्रमाणपत्र प्राप्त करते हैं।',
  'about.pillar1Title': 'व्यावहारिक प्रोजेक्ट्स',
  'about.pillar1Desc': 'केवल स्लाइड पढ़ने के बजाय चरणबद्ध तरीके से काम करने वाले वेब और सॉफ्टवेयर प्रोजेक्ट बनाएं।',
  'about.pillar2Title': 'सत्यापित प्रमाणपत्र',
  'about.pillar2Desc': 'सभी मॉड्यूल पूरे करने और परीक्षा उत्तीर्ण करने के बाद जारी किया जाता है।',
  'about.pillar3Title': 'लाइव सत्र',
  'about.pillar3Desc': 'प्रशिक्षक से अपने प्रश्न पूछें और अन्य कॉलेजों के छात्रों के साथ सीखें।',

  'how.kicker': 'यह कैसे काम करता है',
  'how.title': 'पंजीकरण से प्रमाणपत्र तक',
  'how.subtitle': 'चार आसान चरण। अपनी गति से सीखें और किसी भी क्रम में पूरा करें।',
  'how.step1Title': 'पंजीकरण और नामांकन करें',
  'how.step1Desc': 'अपने कॉलेज विवरण के साथ साइन अप करें और कोर्स चुनें।',
  'how.step2Title': 'अपनी गति से सीखें',
  'how.step2Desc': 'रिकॉर्ड किए गए पाठ, नोट्स और प्रशिक्षक के साथ लाइव सत्र।',
  'how.step3Title': 'अभ्यास और समीक्षा',
  'how.step3Desc': 'समीक्षा के लिए असाइनमेंट जमा करें। यदि कोर्स में परीक्षा है तो दें।',
  'how.step4Title': 'प्रमाणपत्र प्राप्त करें',
  'how.step4Desc': 'सभी मॉड्यूल पूरे करें और ऑनलाइन सत्यापित प्रमाणपत्र पाएं।',
  'how.sampleBadge': 'नमूना',
  'how.sampleTitle': 'पूर्णता प्रमाणपत्र',
  'how.sampleSubtitle': 'TNV कार्यशाला अकादमी',
  'how.sampleStudent': 'छात्र का नाम',
  'how.sampleCourse': 'कोर्स का शीर्षक',
  'how.verifyBoxTitle': 'प्रमाणपत्र सत्यापित करें',
  'how.verifyPlaceholder': 'प्रमाणपत्र ID दर्ज करें (जैसे TNV-2026-C123456)',
  'how.verifyButton': 'सत्यापित करें',
  'faq.kicker': 'सामान्य प्रश्न',
  'faq.title': 'अक्सर पूछे जाने वाले प्रश्न',
  'faq.q1': 'भुगतान सत्यापन कैसे काम करता है?',
  'faq.a1':
    'सशुल्क कोर्स चुनने के बाद UPI से भुगतान करें और रसीद अपलोड करें। हमारी टीम सत्यापित कर कोर्स एक्सेस खोलती है।',
  'faq.q2': 'वीडियो कक्षाएं रिकॉर्ड की गई हैं या लाइव?',
  'faq.a2':
    'यह हाइब्रिड मॉडल है। मुख्य पाठ रिकॉर्ड किए गए हैं ताकि आप कभी भी देख सकें, साथ ही प्रश्नोत्तर के लिए लाइव सत्र होते हैं।',
  'faq.q3': 'प्रमाणपत्र प्राप्त करने की क्या शर्तें हैं?',
  'faq.a3': 'छात्रों को सभी आवश्यक मॉड्यूल (100%) पूरे करने होंगे और परीक्षा होने पर उसमें उत्तीर्ण होना होगा।',
  'faq.q4': 'क्या कोर्स पूरा होने के बाद सामग्री देखी जा सकती है?',
  'faq.a4': 'हां, नामांकित छात्र अपने पोर्टल में नोट्स और फाइलें हमेशा देख सकते हैं।',
  'closing.title': 'शुरू करने के लिए तैयार हैं?',
  'closing.subtitle': 'पंजीकरण करें, कोर्स चुनें और किसी भी मॉड्यूल से शुरुआत करें।',
  'closing.helpPrefix': 'मदद चाहिए? कॉल करें',
  'closing.helpOr': 'या ईमेल लिखें',

  'footer.academy': 'कार्यशाला अकादमी',
  'footer.tagline':
    'तमिलनाडु वॉलंटियर्स ट्रस्ट की शैक्षिक पहल — छात्रों के लिए व्यावहारिक तकनीकी कोर्स और सत्यापित प्रमाणपत्र।',
  'footer.programsHeading': 'शैक्षणिक कार्यक्रम',
  'footer.catalogLink': 'तकनीकी कोर्स सूची',
  'footer.howItWorksLink': 'यह कैसे काम करता है',
  'footer.enrollmentLink': 'छात्र नामांकन',
  'footer.partnershipsLink': 'कॉलेज साझेदारी',
  'footer.verificationHeading': 'प्रमाणपत्र और सत्यापन',
  'footer.verifyLink': 'सार्वजनिक प्रमाणपत्र सत्यापन',
  'footer.studentPortalLink': 'छात्र पोर्टल',
  'footer.adminPortalLink': 'प्रशासक कंसोल',
  'footer.hubPortalLink': 'TNV वॉलंटियर हब पोर्टल',
  'footer.contactHeading': 'ट्रस्ट और संपर्क',
  'footer.rightsReserved': 'सर्वाधिकार सुरक्षित।',

  'auth.welcomeBack': 'वापसी पर स्वागत है!',
  'auth.signInSubtitle': 'अपने कोर्स, असाइनमेंट और प्रमाणपत्र देखने के लिए साइन इन करें।',
  'auth.joinTitle': 'TNV कार्यशाला से जुड़ें!',
  'auth.joinSubtitle': 'कोर्स और प्रमाणपत्रों तक पहुंचने के लिए Google खाते से साइन अप करें।',
  'auth.alreadySignedIn': 'आप पहले से ही साइन इन हैं',
  'auth.signInHeading': 'TNV कार्यशाला में साइन इन करें',
  'auth.emailLabel': 'ईमेल पता',
  'auth.passwordLabel': 'पासवर्ड',
  'auth.signInButton': 'पोर्टल में लॉग इन करें',
  'auth.continueWithGoogle': 'Google के साथ जारी रखें',
  'auth.connectingGoogle': 'Google से जुड़ रहा है...',
  'auth.switchAccount': 'खाता बदलें',
  'auth.newToPortal': 'नए छात्र हैं?',
  'auth.createStudentAccount': 'छात्र खाता बनाएं',
  'auth.studentRegistration': 'छात्र पंजीकरण',
  'auth.alreadyRegistered': 'पहले से पंजीकृत हैं?',
  'auth.verifiedGoogleRequired': 'सत्यापित Google साइन-इन आवश्यक है',
  'auth.verifiedGoogleDesc':
    'अपने सीखने के मॉड्यूल, असाइनमेंट और प्रमाणपत्र तुरंत प्राप्त करने के लिए Google खाते से साइन इन करें।',

  'portal.adminConsole': 'प्रशासक कंसोल',
  'portal.studentPortal': 'छात्र पोर्टल',
  'portal.instructorConsole': 'प्रशिक्षक कंसोल',
  'portal.switchToStudent': 'छात्र दृश्य पर जाएं',
  'portal.switchToInstructor': 'प्रशिक्षक दृश्य पर जाएं',
  'portal.openAdminConsole': 'प्रशासक कंसोल खोलें',
  'portal.studentView': 'छात्र दृश्य',
  'portal.instructorView': 'प्रशिक्षक दृश्य',
  'portal.admin': 'प्रशासक',
  'header.searchAdmin': 'छात्र, कोर्स, सबमिशन खोजें...',
  'header.searchInstructor': 'कोर्स, सामग्री, छात्र खोजें...',
  'header.searchStudent': 'मेरे मॉड्यूल, सत्र, नोट्स खोजें...',
  'header.notifications': 'सूचनाएं',
  'header.noNotifications': 'अभी कोई सूचना नहीं है',
  'header.markAllRead': 'सभी को पढ़ा हुआ चिह्नित करें',
  'header.viewAllNotifications': 'सभी सूचनाएं देखें',
  'header.myProfile': 'मेरी प्रोफ़ाइल',

  'sidebar.admin.dashboard': 'डैशबोर्ड और विश्लेषण',
  'sidebar.admin.courses': 'कोर्स',
  'sidebar.admin.assign': 'सौंपें',
  'sidebar.admin.students': 'छात्र प्रबंधन',
  'sidebar.admin.paidEnrollments': 'सशुल्क नामांकन',
  'sidebar.admin.assignments': 'असाइनमेंट प्रबंधक',
  'sidebar.admin.submissions': 'सबमिशन और ग्रेडिंग',
  'sidebar.admin.examinations': 'परीक्षा केंद्र',
  'sidebar.admin.liveSessions': 'लाइव सत्र',
  'sidebar.admin.attendance': 'उपस्थिति रिकॉर्ड',
  'sidebar.admin.certificates': 'प्रमाणपत्र केंद्र',
  'sidebar.admin.certificateTemplates': 'प्रमाणपत्र टेम्पलेट्स',
  'sidebar.admin.feedback': 'छात्र प्रतिक्रिया',
  'sidebar.admin.notifications': 'सूचनाएं',
  'sidebar.admin.reports': 'रिपोर्ट और निर्यात',
  'sidebar.admin.settings': 'प्लेटफ़ॉर्म सेटिंग्स',

  'sidebar.student.dashboard': 'डैशबोर्ड',
  'sidebar.student.availableCourses': 'उपलब्ध कोर्स',
  'sidebar.student.myCourses': 'मेरे कोर्स',
  'sidebar.student.assignments': 'असाइनमेंट',
  'sidebar.student.examinations': 'परीक्षाएं',
  'sidebar.student.liveSessions': 'लाइव सत्र',
  'sidebar.student.certificates': 'प्रमाणपत्र',
  'sidebar.student.doubts': 'संदेह और समुदाय',
  'sidebar.student.feedback': 'प्रतिक्रिया और समस्याएं',
  'sidebar.student.profile': 'मेरी प्रोफ़ाइल',
  'sidebar.student.notifications': 'सूचनाएं',

  'sidebar.instructor.dashboard': 'डैशबोर्ड और अवलोकन',
  'sidebar.instructor.courses': 'सौंपे गए कोर्स',
  'sidebar.instructor.students': 'छात्र प्रबंधन',
  'sidebar.instructor.paidEnrollments': 'सशुल्क नामांकन',
  'sidebar.instructor.assignments': 'असाइनमेंट प्रबंधक',
  'sidebar.instructor.submissions': 'सबमिशन और ग्रेडिंग',
  'sidebar.instructor.examinations': 'परीक्षा केंद्र',
  'sidebar.instructor.liveSessions': 'लाइव सत्र',
  'sidebar.instructor.attendance': 'उपस्थिति रिकॉर्ड',
  'sidebar.instructor.materials': 'अध्ययन सामग्री',
  'sidebar.instructor.notifications': 'सूचनाएं',

  'student.dashboard.title': 'छात्र डैशबोर्ड',
  'student.dashboard.enrolledCourses': 'नामांकित कोर्स',
  'student.dashboard.completedCourses': 'पूर्ण कोर्स',
  'student.dashboard.certificatesEarned': 'अर्जित प्रमाणपत्र',
  'student.dashboard.exploreCatalog': 'कोर्स देखें',
  'student.courses.availableTitle': 'उपलब्ध कोर्स निर्देशिका',
  'student.courses.availableSubtitle': 'प्रकाशित तकनीकी कोर्स देखें, पाठ्यक्रम जांचें और नामांकन करें।',
  'student.courses.myTitle': 'मेरे नामांकित कोर्स',
  'student.courses.mySubtitle': 'अपने सभी नामांकित कोर्स की प्रगति अलग-अलग देखें।',
  'student.courses.noCourses': 'अभी तक कोई नामांकित कोर्स नहीं है',
  'student.courses.browseCourses': 'उपलब्ध कोर्स देखें',
  'student.courses.enrollNow': 'अभी नामांकन करें',
  'student.courses.continueLearning': 'सीखना जारी रखें',
  'student.courses.verificationPending': 'सत्यापन लंबित है',
  'student.courses.viewSyllabus': 'पाठ्यक्रम देखें',
  'student.courses.modules': 'मॉड्यूल',
  'student.courses.lessons': 'पाठ',
  'student.courseView.lectures': 'व्याख्यान',
  'student.courseView.aboutCourse': 'कोर्स के बारे में',
  'student.courseView.myGrade': 'मेरा ग्रेड',
  'student.courseView.announcements': 'घोषणाएं',
  'student.courseView.bookmarks': 'बुकमार्क',
  'student.courseView.qa': 'प्रश्न और उत्तर',
  'student.courseView.backToCourses': 'मेरे कोर्स पर वापस जाएं',
  'student.courseView.markComplete': 'पूर्ण चिह्नित करें',
  'student.courseView.completed': 'पूर्ण हुआ',
  'student.courseView.submitQuiz': 'क्विज़ जमा करें',
  'student.courseView.finalExam': 'अंतिम परीक्षा',
  'student.exams.title': 'परीक्षाएं और मूल्यांकन',
  'student.exams.subtitle': 'तैयार होने पर निर्धारित अंतिम परीक्षा दें।',
  'student.exams.startExam': 'परीक्षा शुरू करें',
  'student.exams.resumeExam': 'परीक्षा जारी रखें',
  'student.exams.submitExam': 'परीक्षा जमा करें',
  'student.exams.previous': 'पिछला',
  'student.exams.nextQuestion': 'अगला प्रश्न',
  'student.exams.flagReview': 'समीक्षा के लिए चिह्नित करें',
  'student.exams.timeRemaining': 'शेष समय',
  'student.exams.questionOf': 'प्रश्न',
  'student.certificates.title': 'मेरे प्रमाणपत्र',
  'student.certificates.subtitle': 'अपने प्रमाणपत्र डाउनलोड करें या सत्यापन लिंक साझा करें।',
  'student.certificates.downloadPdf': 'PDF डाउनलोड करें',
  'student.certificates.print': 'प्रिंट करें',
  'student.certificates.verifyPublicly': 'सार्वजनिक सत्यापन',
  'verify.badge': 'प्रमाणपत्र सत्यापन',
  'verify.title': 'TNV कार्यशाला प्रमाणपत्र सत्यापित करें',
  'verify.subtitle': 'सत्यापन के लिए दस्तावेज़ पर मुद्रित प्रमाणपत्र ID दर्ज करें।',
  'verify.placeholder': 'प्रमाणपत्र ID (जैसे TNV-2026-C123456)',
  'verify.button': 'सत्यापित करें',

  'admin.authoring.bannerTitle': 'सामग्री लेखन भाषा',
  'admin.authoring.bannerDesc':
    'चुनी गई भाषा में कोर्स विवरण, मॉड्यूल, सत्र और प्रश्न दर्ज करें। उस भाषा का उपयोग करने वाले छात्रों को यह सामग्री स्वतः दिखाई देगी।',
  'admin.authoring.editingIn': 'वर्तमान लेखन भाषा',
  'admin.authoring.fallbackHint': 'खाली छोड़ने पर डिफ़ॉल्ट अंग्रेज़ी पाठ दिखाया जाएगा।',
  'admin.authoring.translationsSaved': 'सहेजी गई भाषाएं',
  'admin.courses.title': 'कोर्स और पाठ्यक्रम प्रबंधन',
  'admin.courses.subtitle': 'तकनीकी कोर्स बनाएं, संपादित करें और प्रकाशित करें।',
  'admin.courses.createCourse': 'नया कोर्स बनाएं',
  'admin.courseCreate.createTitle': 'नया कोर्स बनाएं',
  'admin.courseCreate.editTitle': 'कोर्स और पाठ्यक्रम संपादित करें',
  'admin.courseCreate.step1': '1. बुनियादी विवरण',
  'admin.courseCreate.step2': '2. सामग्री और सत्र',
  'admin.courseCreate.step3': '3. परीक्षा',
  'admin.courseCreate.step4': '4. प्रमाणपत्र',
  'admin.courseCreate.step5': '5. समीक्षा और प्रकाशन',
  'admin.courseCreate.courseTitleLabel': 'कोर्स का शीर्षक *',
  'admin.courseCreate.courseDescLabel': 'कोर्स का विवरण *',
  'admin.courseCreate.instructorLabel': 'प्रशिक्षक का नाम',
  'admin.courseCreate.placeLabel': 'स्थान (वैकल्पिक, प्रमाणपत्र पर छपेगा)',
  'admin.courseCreate.moduleTitleLabel': 'मॉड्यूल शीर्षक',
  'admin.courseCreate.sessionTitleLabel': 'सत्र शीर्षक',
  'admin.courseCreate.examTitleLabel': 'परीक्षा का शीर्षक',
  'admin.courseCreate.questionPromptLabel': 'प्रश्न पाठ',
  'admin.courseCreate.addQuestion': 'प्रश्न जोड़ें',
  'admin.courseCreate.updateQuestion': 'प्रश्न अपडेट करें',
  'admin.exams.title': 'परीक्षा केंद्र',
  'admin.exams.subtitle': 'परीक्षाएं, समय और बहुभाषी प्रश्न बैंक प्रबंधित करें।',
  'admin.exams.createExam': 'परीक्षा बनाएं',
  'admin.exams.manageQuestions': 'प्रश्न प्रबंधित करें',
  'admin.exams.questionBank': 'प्रश्न बैंक',
  'admin.exams.addQuestionTab': 'प्रश्न जोड़ें / संपादित करें',
  'admin.exams.csvImportTab': 'CSV / Excel आयात',
  'admin.exams.optionA': 'विकल्प A',
  'admin.exams.optionB': 'विकल्प B',
  'admin.exams.optionC': 'विकल्प C',
  'admin.exams.optionD': 'विकल्प D',
  'admin.exams.saveQuestion': 'प्रश्न सहेजें',

  'role.master_admin': 'मास्टर एडमिन',
  'role.super_admin': 'सुपर एडमिन',
  'role.admin': 'एडमिन',
  'role.admin_assistant': 'एडमिन सहायक',
  'role.instructor': 'प्रशिक्षक',
  'role.student': 'छात्र',
  'role.enrolledStudent': 'नामांकित छात्र',
  'role.courseInstructor': 'कोर्स प्रशिक्षक',
  'role.academyAdministrator': 'अकादमी प्रशासक',

  'status.approved': 'स्वीकृत',
  'status.verified': 'सत्यापित',
  'status.evaluated': 'मूल्यांकित',
  'status.present': 'उपस्थित',
  'status.resolved': 'समाधान किया गया',
  'status.replied': 'उत्तर दिया गया',
  'status.awaiting_proof': 'भुगतान प्रतीक्षित',
  'status.pending_review': 'समीक्षाधीन',
  'status.payment_pending': 'भुगतान लंबित',
  'status.payment_verification_pending': 'सत्यापन लंबित',
  'status.pending': 'लंबित',
  'status.under_review': 'समीक्षाधीन',
  'status.in_progress': 'प्रगति पर',
  'status.open': 'खुला',
  'status.late': 'देर से',
  'status.rejected': 'अस्वीकृत',
  'status.suspended': 'निलंबित',
  'status.absent': 'अनुपस्थित',
  'status.timed_out': 'समय समाप्त',
  'status.expired': 'समयसीमा समाप्त',
  'status.registered': 'पंजीकृत',
  'status.submitted': 'जमा किया गया',
  'status.excused': 'स्वीकृत अवकाश',
  'status.active': 'सक्रिय',
  'status.completed': 'पूर्ण',
  'status.not_started': 'शुरू नहीं हुआ',
  'status.draft': 'ड्राफ्ट',
  'status.published': 'प्रकाशित',
  'status.eligible': 'पात्र',
  'status.pendingCompleteModules': 'लंबित: सभी मॉड्यूल पूरे करें',
  'status.pendingPassExam': 'लंबित: परीक्षा उत्तीर्ण करें',

  'common.light': 'लाइट',
  'common.dark': 'डार्क',
  'common.logOut': 'लॉग आउट',
  'common.closeDialog': 'संवाद बंद करें',
  'common.done': 'पूर्ण',
  'common.learning': 'सीख रहे हैं',
  'common.na': 'लागू नहीं',
  'header.notifCourse': 'नया कोर्स',
  'header.notifLiveSession': 'लाइव सत्र',
  'header.notifMaterial': 'अध्ययन सामग्री',
  'header.notifAssignment': 'असाइनमेंट',
  'header.notifAcademic': 'शैक्षणिक',
  'header.notifAnnouncement': 'घोषणा',
  'header.justNow': 'अभी',
  'header.minutesAgo': '{count}मि पहले',
  'header.hoursAgo': '{count}घं पहले',
  'header.daysAgo': '{count}दि पहले',
  'header.adminDashboard': 'एडमिन डैशबोर्ड',
  'header.coursesModules': 'कोर्स और मॉड्यूल',
  'header.scheduleLiveSession': 'लाइव सत्र शेड्यूल करें',
  'header.submissionsGrading': 'सबमिशन और ग्रेडिंग',
  'header.viewStudentPerspective': 'छात्र दृष्टिकोण देखें',
  'header.instructorDashboard': 'प्रशिक्षक डैशबोर्ड',
  'header.myAssignedCourses': 'मेरे सौंपे गए कोर्स',
  'header.learningMaterials': 'अध्ययन सामग्री',
  'header.examinations': 'परीक्षाएं',

  'admin.dashboard.greeting': 'स्वागत है, मास्टर एडमिनिस्ट्रेटर!',
  'admin.dashboard.welcome': 'स्वागत है, {name}!',
  'admin.dashboard.activeAdminBadge': 'सक्रिय प्रशासक',
  'admin.dashboard.overviewBadge': 'एडमिन अवलोकन',
  'admin.dashboard.createCourse': 'कोर्स बनाएं',
  'admin.dashboard.enrolledStudentsBtn': 'नामांकित छात्र',
  'admin.dashboard.publishedCourses': 'प्रकाशित कोर्स',
  'admin.dashboard.totalCurriculaSingular': 'कुल {count} पाठ्यक्रम बनाया गया',
  'admin.dashboard.totalCurriculaPlural': 'कुल {count} पाठ्यक्रम बनाए गए',
  'admin.dashboard.enrolledStudents': 'नामांकित छात्र',
  'admin.dashboard.activeEnrollmentsSingular': '{count} सक्रिय कोर्स नामांकन',
  'admin.dashboard.activeEnrollmentsPlural': '{count} सक्रिय कोर्स नामांकन',
  'admin.dashboard.pendingEvaluations': 'लंबित मूल्यांकन',
  'admin.dashboard.awaitingGradeSingular': 'ग्रेडिंग के लिए {count} सबमिशन प्रतीक्षारत →',
  'admin.dashboard.awaitingGradePlural': 'ग्रेडिंग के लिए {count} सबमिशन प्रतीक्षारत →',
  'admin.dashboard.certificatesIssued': 'जारी प्रमाणपत्र',
  'admin.dashboard.trackCompletionsSingular': '{count} कोर्स पूर्णता',
  'admin.dashboard.trackCompletionsPlural': '{count} कोर्स पूर्णताएं',
  'admin.dashboard.courseOverviewBadge': 'कोर्स अवलोकन',
  'admin.dashboard.courseOverviewTitle': 'कोर्स प्रगति और छात्र गतिविधि',
  'admin.dashboard.courseOverviewSubtitle': 'नामांकित छात्रों, प्रगति, असाइनमेंट और परीक्षा अंकों को देखने के लिए किसी कोर्स का चयन करें।',
  'admin.dashboard.noCoursesEmpty': 'आपने अभी तक कोई कोर्स नहीं बनाया है। छात्र गतिविधि देखने के लिए एक कोर्स बनाएं।',
  'admin.dashboard.createCourseCta': 'कोर्स बनाएं',
  'admin.dashboard.loadingActivity': 'कोर्स गतिविधि विवरण लोड हो रहे हैं...',
  'admin.dashboard.telemetryEnrolled': 'नामांकित छात्र:',
  'admin.dashboard.telemetrySubmitted': 'जमा किए गए असाइनमेंट:',
  'admin.dashboard.telemetryAttempts': 'परीक्षा प्रयास:',
  'admin.dashboard.telemetryCompleted': 'पूर्ण करने वाले छात्र:',
  'admin.dashboard.studentsEnrolledHeading': '{course} में नामांकित छात्र ({count})',
  'admin.dashboard.colStudent': 'छात्र',
  'admin.dashboard.colProgress': 'प्रगति',
  'admin.dashboard.colAssignments': 'असाइनमेंट',
  'admin.dashboard.colExams': 'परीक्षाएं',
  'admin.dashboard.colEligibility': 'प्रमाणपत्र पात्रता',
  'admin.dashboard.colEnrolledOn': 'नामांकन तिथि',
  'admin.dashboard.noEnrolledStudents': 'इस कोर्स में अभी तक कोई छात्र नामांकित नहीं है।',
  'admin.dashboard.submittedCount': '{count} जमा',
  'admin.dashboard.passedBenchmark': 'उत्तीर्ण',
  'admin.dashboard.needsRetake': 'पुनः परीक्षा आवश्यक',
  'admin.dashboard.pendingAttempt': 'प्रयास लंबित',
  'admin.dashboard.noExamTrack': 'कोई परीक्षा नहीं',
  'admin.dashboard.reviewIssueCert': 'समीक्षा करें और प्रमाणपत्र जारी करें →',

  'instructor.dashboard.greeting': 'नमस्ते, {name}!',
  'instructor.dashboard.facultyLabel': 'संकाय और कोर्स प्रशिक्षक',
  'instructor.dashboard.consoleBadge': 'प्रशिक्षक कंसोल',
  'instructor.dashboard.assignedBadge': 'सौंपे गए कोर्स',
  'instructor.dashboard.gradeSubmissionsBtn': 'सबमिशन की ग्रेडिंग करें',
  'instructor.dashboard.uploadMaterialsBtn': 'सामग्री अपलोड करें',
  'instructor.dashboard.totalCoursesCreatedSingular': 'कुल {count} पाठ्यक्रम बनाया गया',
  'instructor.dashboard.totalCoursesCreatedPlural': 'कुल {count} पाठ्यक्रम बनाए गए',
  'instructor.dashboard.noPendingSubmissions': 'ग्रेडिंग के लिए कोई सबमिशन नहीं',
  'instructor.dashboard.certificatesExams': 'प्रमाणपत्र / परीक्षाएं',
  'instructor.dashboard.examAttemptsCompletedSingular': '{count} परीक्षा प्रयास पूर्ण हुआ',
  'instructor.dashboard.examAttemptsCompletedPlural': '{count} परीक्षा प्रयास पूर्ण हुए',
  'instructor.dashboard.courseOverviewSubtitle': 'अपने सौंपे गए कोर्स में नामांकित छात्रों, प्रगति, असाइनमेंट और परीक्षा अंकों का निरीक्षण करें।',
  'instructor.dashboard.noAssignedTitle': 'आपके संकाय प्रोफ़ाइल को अभी तक कोई कोर्स नहीं सौंपा गया है।',
  'instructor.dashboard.noAssignedDesc': 'अकादमी प्रशासक प्रशिक्षक प्रबंधन कंसोल से कोर्स सौंपते हैं।',
  'instructor.dashboard.myAssignedCoursesTitle': 'मेरे सौंपे गए कोर्स',
  'instructor.dashboard.noAssignedEmptyTitle': 'अभी तक कोई कोर्स नहीं सौंपा गया',
  'instructor.dashboard.noAssignedEmptyDesc': 'आपकी प्रोफ़ाइल को अभी कोई कोर्स नहीं सौंपा गया है। आप हमारे प्रकाशित कोर्स के लिए अनुरोध कर सकते हैं।',
  'instructor.dashboard.pendingRequestSingular': 'समीक्षा के लिए {count} कोर्स आवंटन अनुरोध लंबित है',
  'instructor.dashboard.pendingRequestPlural': 'समीक्षा के लिए {count} कोर्स आवंटन अनुरोध लंबित हैं',
  'instructor.dashboard.requestAssignmentBtn': 'कोर्स आवंटन का अनुरोध करें',
  'instructor.dashboard.cardStudents': 'छात्र',
  'instructor.dashboard.cardPendingSubs': 'लंबित सबमिशन',
  'instructor.dashboard.manageCourseTabs': 'कोर्स और टैब प्रबंधित करें',
  'instructor.dashboard.quickAssignmentsTitle': 'असाइनमेंट और ग्रेडिंग',
  'instructor.dashboard.quickAssignmentsDesc': 'कोड और प्रोजेक्ट सबमिशन की समीक्षा करें',
  'instructor.dashboard.quickExamsTitle': 'परीक्षाएं',
  'instructor.dashboard.quickExamsDesc': 'कोर्स परीक्षाएं बनाएं और प्रबंधित करें',
  'instructor.dashboard.quickAttendanceTitle': 'उपस्थिति रिकॉर्ड',
  'instructor.dashboard.quickAttendanceDesc': 'सत्र उपस्थिति दर्ज करें और ट्रैक करें',
  'instructor.dashboard.requestModalTitle': 'कोर्स आवंटन का अनुरोध करें',
  'instructor.dashboard.requestModalDesc': 'एक प्रकाशित कोर्स चुनें और अकादमी प्रशासकों को आवंटन अनुरोध सबमिट करें।',
  'instructor.dashboard.selectCourseLabel': 'प्रकाशित कोर्स चुनें',
  'instructor.dashboard.loadingCourses': 'प्रकाशित कोर्स लोड हो रहे हैं...',
  'instructor.dashboard.messageAdminLabel': 'अकादमी एडमिन को संदेश (वैकल्पिक)',
  'instructor.dashboard.messageAdminPlaceholder': 'अपने अनुभव, शिक्षण उपलब्धता या इस कोर्स का अनुरोध करने का कारण बताएं...',
  'instructor.dashboard.submitting': 'सबमिट हो रहा है...',
  'instructor.dashboard.submitRequest': 'अनुरोध सबमिट करें',

  'student.dashboard.greeting': 'नमस्ते, {name}!',
  'student.dashboard.welcome': 'स्वागत है, {name}!',
  'student.dashboard.batchLabel': '{start}–{end} बैच',
  'student.dashboard.joinCommunity': 'समुदाय से जुड़ें',
  'student.dashboard.milestonesTitle': 'आपकी शैक्षणिक मील का पत्थर प्रगति',
  'student.dashboard.activeProgressBadge': 'सक्रिय प्रगति',
  'student.dashboard.milestoneEnrolled': 'नामांकित कोर्स',
  'student.dashboard.milestoneAttendance': 'लाइव उपस्थिति',
  'student.dashboard.milestoneAssignments': 'असाइनमेंट',
  'student.dashboard.milestoneExam': 'तकनीकी परीक्षा',
  'student.dashboard.milestoneCert': 'सत्यापित प्रमाणपत्र',
  'student.dashboard.statusActiveCount': '{count} सक्रिय',
  'student.dashboard.statusAttendedCount': '{count} उपस्थित',
  'student.dashboard.statusAllCompleted': 'सभी पूर्ण',
  'student.dashboard.statusPendingCount': '{count} लंबित',
  'student.dashboard.statusNotRequired': 'आवश्यक नहीं',
  'student.dashboard.statusPassed': 'उत्तीर्ण',
  'student.dashboard.statusRemainingCount': '{count} शेष',
  'student.dashboard.statusIssuedVerified': 'जारी और सत्यापित',
  'student.dashboard.statusInProgress': 'प्रगति पर',
  'student.dashboard.cardProgressSummary': '{inProgress} प्रगति पर • {completed} पूर्ण',
  'student.dashboard.overallProgress': 'कुल प्रगति',
  'student.dashboard.sessionsCompletedCount': '{count} सत्र पूर्ण',
  'student.dashboard.pendingTasks': 'लंबित कार्य',
  'student.dashboard.upcomingExamSingular': '{count} आगामी परीक्षा',
  'student.dashboard.upcomingExamPlural': '{count} आगामी परीक्षाएं',
  'student.dashboard.certificatesCard': 'प्रमाणपत्र',
  'student.dashboard.viewCredentialsLink': 'प्रमाणपत्र देखें →',
  'student.dashboard.completeSessionsUnlock': 'अनलॉक करने के लिए सभी सत्र पूरे करें',
  'student.dashboard.activeCoursesHeading': 'सक्रिय कोर्स',
  'student.dashboard.viewAllEnrolled': 'सभी नामांकित कोर्स देखें ({count})',
  'student.dashboard.resubmitPayment': 'भुगतान पुनः सबमिट करें',
  'student.dashboard.continueCourse': 'कोर्स जारी रखें',
  'student.dashboard.courseProgress': 'कोर्स प्रगति',
  'student.dashboard.sessionsLabel': 'सत्र',
  'student.dashboard.certificateStatus': 'प्रमाणपत्र स्थिति',
  'student.dashboard.certificateIssued': 'प्रमाणपत्र जारी किया गया',
  'student.dashboard.publishedCatalogTitle': 'प्रकाशित तकनीकी कोर्स ({count})',
  'student.dashboard.publishedCatalogDesc': 'आपने अभी तक किसी कोर्स में नामांकन नहीं किया है। प्रकाशित कोर्स देखें और सीखना शुरू करें:',
  'student.dashboard.viewFullDirectory': 'पूर्ण निर्देशिका देखें',
  'student.dashboard.publishedTrackBadge': 'प्रकाशित कोर्स',
  'student.dashboard.noPublishedCourses': 'इस समय कोई प्रकाशित कोर्स उपलब्ध नहीं है।',
  'student.dashboard.upcomingLiveTitle': 'आगामी लाइव सत्र',
  'student.dashboard.viewSchedule': 'समय-सारणी देखें',
  'student.dashboard.noUpcomingLive': 'कोई आगामी लाइव सत्र निर्धारित नहीं है।',
  'student.dashboard.liveNow': 'अभी लाइव',
  'student.dashboard.ended': 'समाप्त',
  'student.dashboard.upcoming': 'आगामी',
  'student.dashboard.joinLiveClass': 'लाइव क्लास में शामिल हों',
  'student.dashboard.sessionEnded': 'सत्र समाप्त',
  'student.dashboard.opensAt': '{time} बजे खुलेगा',
  'student.dashboard.technicalExamHeading': 'तकनीकी परीक्षा',
  'student.dashboard.alreadySubmitted': 'पहले ही जमा किया गया',
  'student.dashboard.durationMins': 'अवधि: {mins} मिनट',
  'student.dashboard.passingMarks': 'उत्तीर्णांक: {passing} / {total}',
  'student.dashboard.viewCertificate': 'प्रमाणपत्र देखें',
  'student.dashboard.noAttemptsLeft': 'पहले ही जमा किया गया (कोई प्रयास शेष नहीं)',
  'student.dashboard.resumeExam': 'परीक्षा जारी रखें',
  'student.dashboard.retakeExamLeft': 'पुनः परीक्षा दें ({count} शेष)',
  'student.dashboard.lockedSessionsDone': 'लॉक ({percent}% सत्र पूर्ण)',
  'student.dashboard.startExam': 'परीक्षा शुरू करें',
  'student.dashboard.noScheduledExams': 'इस समय कोई परीक्षा निर्धारित नहीं है।',
  'student.dashboard.topLearners': 'शीर्ष शिक्षार्थी',
  'student.dashboard.viewFullLeaderboard': 'पूर्ण लीडरबोर्ड देखें',
  'student.dashboard.noLeaderboardYet': 'लीडरबोर्ड पर आने के लिए कोर्स और मूल्यांकन पूरे करें।',
  'student.dashboard.youTag': '(आप)',
  'student.dashboard.yourOverallRank': 'आपकी कुल रैंक',
  'student.dashboard.recentAnnouncements': 'हाल की घोषणाएं',
  'student.dashboard.noAnnouncementsYet': 'अभी तक कोई घोषणा नहीं।',

  'student.profile.badge': 'शैक्षणिक रिकॉर्ड',
  'student.profile.title': 'छात्र प्रोफ़ाइल और विवरण',
  'student.profile.subtitle': 'प्रमाणपत्र बनाने और कॉलेज उपस्थिति सत्यापन के लिए आपके आधिकारिक विवरण का उपयोग किया जाता है।',
  'student.profile.savedMsg': 'प्रोफ़ाइल विवरण सफलतापूर्वक सहेजे गए।',
  'student.profile.fullNameLabel': 'पूरा नाम (प्रमाणपत्र पर मुद्रित होगा)',
  'student.profile.phoneLabel': 'फ़ोन नंबर (WhatsApp)',
  'student.profile.collegeLabel': 'कॉलेज / संस्थान का नाम',
  'student.profile.deptLabel': 'विभाग / डिग्री',
  'student.profile.yearLabel': 'अध्ययन वर्ष',
  'student.profile.leaderboardLabel': 'मुझे लीडरबोर्ड पर दिखाएं',
  'student.profile.leaderboardDesc': 'अन्य छात्र केवल आपका पहला नाम और अंतिम अक्षर देखेंगे।',
  'student.profile.saveBtn': 'प्रोफ़ाइल जानकारी सहेजें',

  'student.doubts.badge': 'सहपाठी और मेंटर सहायता',
  'student.doubts.title': 'कार्यशाला शंकाएं और समुदाय',
  'student.doubts.subtitle': 'कोर्स सहायता के लिए सहपाठियों, मेंटर्स और प्रशिक्षकों से WhatsApp पर जुड़ें।',
  'student.doubts.whatsappTitle': 'आधिकारिक बैच WhatsApp समुदाय',
  'student.doubts.whatsappDesc': 'लाइव अपडेट, सत्र अनुस्मारक, नोट्स और प्रशिक्षक से सीधी सहायता।',
  'student.doubts.joinWhatsappBtn': 'WhatsApp समूह से जुड़ें',
  'student.doubts.whatsappFooter': 'TNV Workshop शैक्षणिक समन्वय डेस्क द्वारा संचालित।',
  'student.doubts.emailTitle': 'ईमेल सहायता',
  'student.doubts.emailDesc': 'कोड समीक्षा या असाइनमेंट स्पष्टीकरण के लिए संपर्क करें।',
  'student.doubts.helplineTitle': 'शैक्षणिक हेल्पलाइन',
  'student.doubts.helplineDesc': 'सोमवार से शनिवार सुबह 9:00 बजे से शाम 7:00 बजे तक उपलब्ध।',

  'notifications.studentTitle': 'अधिसूचना केंद्र',
  'notifications.adminTitle': 'एडमिन सूचनाएं',
  'notifications.studentSubtitle': 'नामांकन स्वीकृति, असाइनमेंट समीक्षा, परीक्षा और लाइव सत्र अलर्ट से अपडेट रहें।',
  'notifications.adminSubtitle': 'छात्र नामांकन अलर्ट, असाइनमेंट सबमिशन और सिस्टम सूचनाएं।',
  'notifications.unreadCount': '{count} अपठित',
  'notifications.markAllRead': 'सभी को पठित चिह्नित करें',
  'notifications.emptyStudent': 'दिखाने के लिए कोई सूचना नहीं है।',
  'notifications.emptyAdmin': 'आपके एडमिन इनबॉक्स में कोई सूचना नहीं है।',
  'notifications.openLink': 'खोलें',
  'notifications.goToLink': 'लिंक पर जाएं',
  'notifications.markRead': 'पठित चिह्नित करें',
  'notifications.detailsTitle': 'सूचना विवरण',
  'notifications.typeSuffix': '{type} सूचना',

  'verify.officialVerified': 'आधिकारिक प्रमाणपत्र सत्यापित',
  'verify.validActive': 'मान्य और सक्रिय',
  'verify.recipientName': 'प्राप्तकर्ता का नाम:',
  'verify.credentialStatus': 'प्रमाणपत्र स्थिति:',
  'verify.courseProgramTitle': 'कोर्स / कार्यक्रम शीर्षक:',
  'verify.overallScoreGrade': 'कुल स्कोर और ग्रेड:',
  'verify.issueDate': 'जारी तिथि:',
  'verify.signatory': 'हस्ताक्षरकर्ता:',
  'verify.downloadOfficialPdf': 'आधिकारिक PDF प्रमाणपत्र डाउनलोड करें',
  'verify.invalidTitle': 'अमान्य या अज्ञात प्रमाणपत्र',
  'verify.invalidDesc': '"{id}" से मेल खाने वाला कोई सक्रिय प्रमाणपत्र नहीं मिला। कृपया ID जांचें या contact@tamilnaduvolunteers.org पर संपर्क करें।',

  'auth.forgot.title': 'पासवर्ड पुनर्प्राप्ति',
  'auth.forgot.subtitle': 'पुनर्प्राप्ति निर्देश प्राप्त करने के लिए अपना पंजीकृत ईमेल दर्ज करें।',
  'auth.forgot.invalidEmail': 'कृपया एक मान्य ईमेल पता दर्ज करें।',
  'auth.forgot.sentDesc': 'पासवर्ड रीसेट लिंक {email} पर भेज दिया गया है। कृपया अपना इनबॉक्स जांचें।',
  'auth.forgot.backSignIn': 'साइन इन पर वापस जाएं',
  'auth.forgot.emailLabel': 'पंजीकृत ईमेल *',
  'auth.forgot.sendBtn': 'पासवर्ड रीसेट लिंक भेजें',
  'auth.forgot.returnLogin': 'लॉगिन पर वापस जाएं',

  'common.course': 'कोर्स',
  'common.student': 'छात्र',
  'common.flexible': 'लचीला',
  'common.clear': 'साफ़ करें',
  'common.actions': 'कार्रवाई',
  'common.noFile': 'कोई फ़ाइल नहीं',
  'common.dismiss': 'खारिज करें',
  'common.view': 'देखें',
  'status.passed': 'उत्तीर्ण',
  'status.failed': 'अनुत्तीर्ण',
  'status.closed': 'बंद',
  'status.fulfilled': 'पूर्ण',

  'admin.students.title': 'छात्र प्रबंधन',
  'admin.students.subtitle': 'आपके कोर्स में नामांकित छात्रों को दिखाया जा रहा है ({name})। कई कोर्स नामांकन प्रति छात्र समूहीकृत हैं।',
  'admin.students.enrolledCount': 'नामांकित छात्र: {count}',
  'admin.students.bulkAddBtn': 'थोक में छात्र जोड़ें',
  'admin.students.searchPlaceholder': 'छात्र का नाम, ईमेल, कॉलेज खोजें...',
  'admin.students.allCourses': 'मेरे सभी कोर्स',
  'admin.students.allStatuses': 'सभी नामांकन स्थितियां',
  'admin.students.statusActive': 'सक्रिय रूप से सीख रहे हैं',
  'admin.students.statusCompleted': 'पाठ्यक्रम पूर्ण',
  'admin.students.statusPending': 'स्वीकृति लंबित',
  'admin.students.colStudent': 'छात्र',
  'admin.students.colCollegeContact': 'कॉलेज और संपर्क',
  'admin.students.colCourses': 'नामांकित कोर्स',
  'admin.students.colTracks': 'ट्रैक',
  'admin.students.colEnrolledDate': 'नामांकन तिथि',
  'admin.students.colActions': 'कार्रवाई',
  'admin.students.loading': 'छात्र निर्देशिका लोड हो रही है...',
  'admin.students.empty': 'आपके फ़िल्टर से मेल खाने वाला कोई छात्र नहीं मिला।',
  'admin.students.noPhone': 'फ़ोन दर्ज नहीं',
  'admin.students.courseSingular': 'कोर्स',
  'admin.students.coursePlural': 'कोर्स',
  'admin.students.inspectProgress': 'प्रगति देखें',
  'admin.students.modalTitle': 'छात्र प्रोफ़ाइल: {name}',
  'admin.students.modalDesc': 'संपूर्ण कोर्स प्रगति, असाइनमेंट और पाठ्यक्रम स्थिति',
  'admin.students.emailLabel': 'ईमेल:',
  'admin.students.phoneLabel': 'फ़ोन:',
  'admin.students.collegeLabel': 'कॉलेज:',
  'admin.students.tracksLabel': 'नामांकित ट्रैक:',
  'admin.students.breakdownTitle': 'नामांकित कोर्स और शैक्षणिक प्रगति',
  'admin.students.enrolledOnLabel': 'नामांकन तिथि: {date}',
  'admin.students.progressLabel': 'कोर्स सत्र प्रगति:',
  'admin.students.badgeCompleted': 'पूर्ण',
  'admin.students.badgeInProgress': 'प्रगति पर',

  'admin.bulkStudents.title': 'थोक में छात्र जोड़ें',
  'admin.bulkStudents.desc': 'मौजूदा उपयोगकर्ताओं को ओवरराइट किए बिना नए छात्र खाते बनाने के लिए CSV या Excel (.xlsx) सूची अपलोड करें।',
  'admin.bulkStudents.uploadAnother': 'दूसरी फ़ाइल अपलोड करें',
  'admin.bulkStudents.createBtn': '{count} छात्र खाते बनाएं',
  'admin.bulkStudents.step1Title': '1. टेम्पलेट डाउनलोड करें और छात्र सूची अपलोड करें',
  'admin.bulkStudents.step1Desc': 'अनिवार्य कॉलम: Full Name, Email। वैकल्पिक: Phone, College Name, Department, Year of Study। मौजूदा खाते कभी ओवरराइट नहीं होते।',
  'admin.bulkStudents.downloadCsv': 'CSV टेम्पलेट डाउनलोड करें',
  'admin.bulkStudents.downloadExcel': 'Excel टेम्पलेट डाउनलोड करें',
  'admin.bulkStudents.selectedFile': 'चयनित फ़ाइल: {name}',
  'admin.bulkStudents.supportedFormats': '.csv और .xlsx फ़ाइलें समर्थित हैं (अधिकतम 5 MB, 500 पंक्तियां)।',
  'admin.bulkStudents.validating': 'फ़ाइल सत्यापित हो रही है...',
  'admin.bulkStudents.chooseDifferent': 'दूसरी फ़ाइल चुनें',
  'admin.bulkStudents.uploadFile': 'CSV / Excel अपलोड करें',
  'admin.bulkStudents.totalParsed': 'कुल पार्स की गई पंक्तियां',
  'admin.bulkStudents.validReady': 'मान्य और बनाने के लिए तैयार',
  'admin.bulkStudents.invalidExists': 'अमान्य / पहले से मौजूद',
  'admin.bulkStudents.step2Title': '2. पूर्वावलोकन और पूर्व-सत्यापन परिणाम',
  'admin.bulkStudents.tabAll': 'सभी ({count})',
  'admin.bulkStudents.tabReady': 'तैयार ({count})',
  'admin.bulkStudents.tabIssues': 'समस्याएं ({count})',
  'admin.bulkStudents.colRow': 'पंक्ति',
  'admin.bulkStudents.colFullName': 'पूरा नाम',
  'admin.bulkStudents.colEmail': 'ईमेल',
  'admin.bulkStudents.colCollegeDept': 'कॉलेज / विभाग',
  'admin.bulkStudents.colValidation': 'सत्यापन',
  'admin.bulkStudents.missing': 'अनुपलब्ध',
  'admin.bulkStudents.ready': 'तैयार',
  'admin.bulkStudents.studentsAdded': 'जोड़े गए छात्र',
  'admin.bulkStudents.failedSkipped': 'विफल / छोड़ी गई पंक्तियां',
  'admin.bulkStudents.downloadFailedCsv': 'विफल पंक्तियां CSV डाउनलोड करें',
  'admin.bulkStudents.addedAccounts': 'जोड़े गए खाते ({count})',
  'admin.bulkStudents.failedRowsTitle': 'विफल / छोड़ी गई पंक्तियां ({count})',

  'admin.paid.title': 'सशुल्क कोर्स नामांकन',
  'admin.paid.subtitleCanApprove': 'छात्र एक्सेस स्वीकृत करने से पहले अपने बैंक स्टेटमेंट में संदर्भ कोड और प्राप्त राशि सत्यापित करें।',
  'admin.paid.subtitleViewOnly': 'अपने आवंटित कोर्स के लिए सशुल्क नामांकन और सत्यापन स्थिति देखें।',
  'admin.paid.exportCsv': 'CSV निर्यात करें',
  'admin.paid.tabPending': 'स्वीकृति लंबित',
  'admin.paid.tabApproved': 'स्वीकृत',
  'admin.paid.tabRejected': 'अस्वीकृत',
  'admin.paid.searchPlaceholder': 'छात्र का नाम, ईमेल, संदर्भ कोड या UTR खोजें...',
  'admin.paid.allCourses': 'सभी कोर्स',
  'admin.paid.colStudent': 'छात्र',
  'admin.paid.colContact': 'संपर्क',
  'admin.paid.colCourse': 'कोर्स',
  'admin.paid.colExpected': 'अपेक्षित राशि',
  'admin.paid.colRefUtr': 'संदर्भ कोड / UTR',
  'admin.paid.colSubmitted': 'जमा तिथि',
  'admin.paid.colScreenshot': 'स्क्रीनशॉट',
  'admin.paid.colStatus': 'स्थिति',
  'admin.paid.colApprovedInfo': 'स्वीकृतकर्ता / जानकारी',
  'admin.paid.colActions': 'कार्रवाई',
  'admin.paid.loading': 'सशुल्क कोर्स नामांकन लोड हो रहे हैं...',
  'admin.paid.empty': 'चयनित फ़िल्टर से मेल खाने वाला कोई नामांकन नहीं है।',
  'admin.paid.noPhone': 'फ़ोन नहीं',
  'admin.paid.awaitingReview': 'समीक्षा की प्रतीक्षा में',
  'admin.paid.verifiedAdmin': 'सत्यापित व्यवस्थापक',
  'admin.paid.verifyApproveBtn': 'सत्यापित और स्वीकृत करें',
  'admin.paid.rejectBtn': 'अस्वीकार करें',
  'admin.paid.proofModalTitle': 'भुगतान प्रमाण — {name}',
  'admin.paid.approveModalTitle': 'बैंक रसीद सत्यापित करें और नामांकन स्वीकृत करें',
  'admin.paid.approveModalDesc': 'केवल स्क्रीनशॉट नहीं, बैंक स्टेटमेंट में सत्यापित करें।',
  'admin.paid.bankWarning': 'केवल स्क्रीनशॉट नहीं, बैंक स्टेटमेंट में सत्यापित करें।',
  'admin.paid.expectedAmountLabel': 'अपेक्षित राशि:',
  'admin.paid.refCodeLabel': 'संदर्भ कोड:',
  'admin.paid.utrLabel': 'UTR:',
  'admin.paid.receivedAmountLabel': 'इस संदर्भ के लिए बैंक स्टेटमेंट में दिखने वाली राशि दर्ज करें *',
  'admin.paid.notesLabel': 'सत्यापन नोट्स (वैकल्पिक, अधिकतम 500 अक्षर)',
  'admin.paid.notesPlaceholder': 'उदा. HDFC स्टेटमेंट बैच #14 में सत्यापित',
  'admin.paid.rejectCorrectionBtn': 'अस्वीकार करें / सुधार मांगें',
  'admin.paid.confirmCheckbox': 'मैं पुष्टि करता हूं कि बैंक खाते में ₹{amount} प्राप्त हुए हैं।',
  'admin.paid.approveUnlockBtn': 'स्वीकृत करें और कोर्स अनलॉक करें',
  'admin.paid.rejectModalTitle': 'अस्वीकार करें / भुगतान सुधार का अनुरोध करें',
  'admin.paid.rejectModalDesc': 'स्पष्ट कारण दें ताकि छात्र वैध भुगतान प्रमाण पुनः जमा कर सके।',
  'admin.paid.rejectReasonLabel': 'अस्वीकृति कारण *',
  'admin.paid.rejectReasonPlaceholder': 'उदा. राशि मेल नहीं खाती / बैंक स्टेटमेंट में UTR नहीं मिला...',
  'admin.paid.confirmRejectBtn': 'अस्वीकृति की पुष्टि करें',

  'admin.settings.badge': 'सेटिंग्स',
  'admin.settings.title': 'प्लेटफ़ॉर्म और कार्यशाला सेटिंग्स',
  'admin.settings.subtitle': 'WhatsApp समुदाय लिंक, UPI भुगतान विवरण और डिफ़ॉल्ट प्रमाणपत्र हस्ताक्षरकर्ता अपडेट करें।',
  'admin.settings.savedMsg': 'सेटिंग्स सहेजी गईं। परिवर्तन तुरंत लागू होंगे।',
  'admin.settings.invalidEmail': 'कृपया एक मान्य सहायता ईमेल पता प्रदान करें।',
  'admin.settings.whatsappTitle': 'संदेह निवारण और WhatsApp समुदाय',
  'admin.settings.whatsappDesc': 'सभी पंजीकृत और स्वीकृत छात्रों के लिए सुलभ आधिकारिक WhatsApp समूह लिंक अपडेट करें।',
  'admin.settings.whatsappLabel': 'WhatsApp समुदाय समूह लिंक *',
  'admin.settings.whatsappHelper': 'इस लिंक तक सीधे पहुंचने के लिए छात्र अपने डैशबोर्ड पर समुदाय बटन पर क्लिक करते हैं।',
  'admin.settings.paymentTitle': 'भुगतान सत्यापन जानकारी',
  'admin.settings.paymentDesc': 'लंबित सत्यापन वाले छात्रों को दिखाई जाने वाली भुगतान प्राप्तकर्ता जानकारी कॉन्फ़िगर करें।',
  'admin.settings.upiLabel': 'आधिकारिक प्राप्तकर्ता UPI ID *',
  'admin.settings.accountNameLabel': 'खाताधारक का नाम *',
  'admin.settings.bankNameLabel': 'बैंक और शाखा का नाम',
  'admin.settings.accountNoLabel': 'बैंक खाता संख्या',
  'admin.settings.ifscLabel': 'IFSC कोड',
  'admin.settings.qrUrlLabel': 'वैकल्पिक स्थैतिक QR कोड छवि URL',
  'admin.settings.certTitle': 'प्रमाणपत्र क्रेडेंशियल और हस्ताक्षरकर्ता',
  'admin.settings.certDesc': 'उत्तीर्ण छात्रों के लिए बनाए जाने वाले PDF प्रमाणपत्रों पर मुद्रित।',
  'admin.settings.signatoryNameLabel': 'प्राथमिक हस्ताक्षरकर्ता नाम *',
  'admin.settings.signatoryTitleLabel': 'प्राथमिक हस्ताक्षरकर्ता पद *',
  'admin.settings.helplineTitle': 'हेल्पलाइन संपर्क',
  'admin.settings.helplineDesc': 'लैंडिंग पृष्ठ फ़ुटर और छात्र सहायता चैनलों में प्रदर्शित।',
  'admin.settings.supportEmailLabel': 'सहायता ईमेल *',
  'admin.settings.supportPhoneLabel': 'शैक्षणिक हेल्पलाइन फ़ोन *',
  'admin.settings.saveBtn': 'परिवर्तन सहेजें',

  'admin.rbac.title': 'भूमिका-आधारित पहुंच नियंत्रण (RBAC) पदानुक्रम',
  'admin.rbac.subtitle': 'भूमिका पदानुक्रम: मास्टर एडमिन > सुपर एडमिन > एडमिन > एडमिन सहायक > प्रशिक्षक > छात्र',
  'admin.rbac.loading': 'लोड हो रहा है...',
  'admin.rbac.synced': 'सिंक किया गया',
  'admin.rbac.default': 'डिफ़ॉल्ट',
  'admin.rbac.yourRole': 'आपकी भूमिका: {role}',
  'admin.rbac.refresh': 'रीफ़्रेश करें',
  'admin.rbac.chain': 'श्रृंखला:',
  'admin.rbac.yourSession': 'आपका सत्र',
  'admin.rbac.direct': 'प्रत्यक्ष:',
  'admin.rbac.effective': 'प्रभावी:',
  'admin.rbac.hideInherited': '{count} विरासत में मिली अनुमतियां छिपाएं',
  'admin.rbac.showInherited': 'निचले स्तरों से +{count} विरासत में मिली अनुमतियां दिखाएं',
  'admin.rbac.canManage': 'नियुक्त/रद्द कर सकते हैं:',
  'admin.rbac.yourPermissions': 'आपकी अनुमतियां ({count}):',

  'admin.feedback.title': 'छात्र फ़ीडबैक, शिकायतें और नोट्स अनुरोध',
  'admin.feedback.subtitle': 'छात्र समस्या टिकट और सत्र नोट्स अनुरोधों की समीक्षा करें तथा आधिकारिक प्रशासनिक उत्तर दें।',
  'admin.feedback.tabComplaints': 'शिकायतें और सहायता टिकट',
  'admin.feedback.tabNotes': 'सत्र नोट्स अनुरोध',
  'admin.feedback.newCount': '{count} नया',
  'admin.feedback.colStudent': 'छात्र',
  'admin.feedback.colCategory': 'श्रेणी',
  'admin.feedback.colSubjectDetails': 'विषय और विवरण',
  'admin.feedback.colDate': 'तिथि',
  'admin.feedback.colStatus': 'स्थिति',
  'admin.feedback.colAction': 'प्रशासनिक कार्रवाई',
  'admin.feedback.colCourseSession': 'कोर्स और लाइव सत्र',
  'admin.feedback.colRequestNote': 'अनुरोध नोट / संदेश',
  'admin.feedback.colActions': 'कार्रवाई',
  'admin.feedback.emptyComplaints': 'अभी तक कोई छात्र फ़ीडबैक या सहायता टिकट जमा नहीं हुआ है।',
  'admin.feedback.emptyNotes': 'अभी तक छात्रों द्वारा कोई सत्र नोट्स अनुरोध नहीं किया गया है।',
  'admin.feedback.attachment': 'संलग्नक {index}',
  'admin.feedback.replyResolve': 'उत्तर दें / हल करें',
  'admin.feedback.notesSent': 'नोट्स भेजे गए',
  'admin.feedback.fulfillReply': 'पूरा करें और उत्तर दें',
  'admin.feedback.replyLabel': 'उत्तर:',
  'admin.feedback.respondModalTitle': 'छात्र टिकट का उत्तर दें',
  'admin.feedback.respondModalDesc': 'फ़ीडबैक दें और आधिकारिक समाधान उत्तर भेजें',
  'admin.feedback.attachedFiles': 'संलग्न फ़ाइलें:',
  'admin.feedback.ticketStatusLabel': 'टिकट स्थिति *',
  'admin.feedback.responseLabel': 'आधिकारिक प्रशासनिक उत्तर *',
  'admin.feedback.responsePlaceholder': 'छात्र के लिए समाधान चरण, निर्देश या उत्तर लिखें...',
  'admin.feedback.saveDeliverBtn': 'सहेजें और उत्तर भेजें',
  'admin.feedback.statusReplied': 'उत्तर दिया गया',
  'admin.feedback.statusResolved': 'हल हो गया',
  'admin.feedback.statusInProgress': 'प्रगति पर',
  'admin.feedback.statusClosed': 'बंद',
  'admin.feedback.statusOpen': 'खुला',
  'admin.feedback.notesModalTitle': 'सत्र नोट्स अनुरोध पूरा करें',
  'admin.feedback.notesModalDesc': 'छात्र को Google Drive लिंक, स्लाइड या लिखित नोट्स प्रदान करें',
  'admin.feedback.sessionLabel': 'सत्र:',
  'admin.feedback.studentRequestLabel': 'छात्र का अनुरोध:',
  'admin.feedback.notesReplyLabel': 'नोट्स संसाधन / व्यवस्थापक उत्तर *',
  'admin.feedback.notesReplyPlaceholder': 'स्लाइड लिंक, कोड रिपॉजिटरी लिंक या सत्र नोट्स सारांश शामिल करें...',
  'admin.feedback.sendNotesBtn': 'छात्र को नोट्स भेजें',

  'admin.reports.title': 'रिपोर्ट और विश्लेषण',
  'admin.reports.subtitle': 'छात्र पूर्णता डेटा देखने और CSV रिपोर्ट डाउनलोड करने के लिए कोई भी कोर्स चुनें।',
  'admin.reports.downloadReport': 'रिपोर्ट डाउनलोड करें',
  'admin.reports.courseReportsTitle': 'कोर्स रिपोर्ट ({count})',
  'admin.reports.selectCourseHint': 'रिपोर्ट और विश्लेषण देखने के लिए कोर्स चुनें',
  'admin.reports.loading': 'कोर्स और मेट्रिक्स लोड हो रहे हैं...',
  'admin.reports.empty': 'कोई कोर्स उपलब्ध नहीं है।',
  'admin.reports.studentsLabel': 'छात्र',
  'admin.reports.enrolledCount': '{count} नामांकित',
  'admin.reports.submissionsLabel': 'प्रस्तुतियां',
  'admin.reports.deliveredCount': '{count} प्राप्त',
  'admin.reports.examAttemptsLabel': 'परीक्षा प्रयास',
  'admin.reports.recordedCount': '{count} दर्ज',
  'admin.reports.certificatesLabel': 'प्रमाणपत्र',
  'admin.reports.issuedCount': '{count} जारी',
  'admin.reports.courseAnalytics': 'कोर्स विश्लेषण',
  'admin.reports.openReports': 'रिपोर्ट खोलें',
  'admin.reports.allCourseExports': 'सभी कोर्स का संस्थागत डेटा निर्यात',
  'admin.reports.allEnrollments': 'सभी नामांकन ({count})',
  'admin.reports.allSubmissions': 'सभी प्रस्तुतियां ({count})',
  'admin.reports.allExams': 'सभी परीक्षाएं ({count})',
  'admin.reports.allAttendance': 'सभी उपस्थिति ({count})',
  'admin.reports.allCertificates': 'सभी प्रमाणपत्र ({count})',
  'admin.reports.backToAll': 'सभी कोर्स पर वापस जाएं',
  'admin.reports.downloadCsv': 'रिपोर्ट डाउनलोड करें (CSV)',
  'admin.reports.instructorPrefix': 'प्रशिक्षक: {name}',
  'admin.reports.verifiedApprovedCount': '{count} सत्यापित और स्वीकृत',
  'admin.reports.gradedByMentorsCount': '{count} मेंटर्स द्वारा मूल्यांकित',
  'admin.reports.examPassRate': 'परीक्षा उत्तीर्ण दर',
  'admin.reports.attemptsPassedCount': '{passed} / {total} प्रयास उत्तीर्ण',
  'admin.reports.officialCredentials': 'आधिकारिक क्रेडेंशियल पंजीकृत',
  'admin.reports.exportDatasetsTitle': 'व्यक्तिगत कोर्स डेटासेट निर्यात करें (CSV)',
  'admin.reports.recordsCount': '{count} रिकॉर्ड',
  'admin.reports.cardEnrollmentsTitle': 'कोर्स छात्र नामांकन',
  'admin.reports.cardEnrollmentsDesc': 'छात्र सूची, कॉलेज का नाम, विभाग, अध्ययन वर्ष, फ़ोन और स्वीकृति स्थिति।',
  'admin.reports.downloadEnrollmentsCsv': 'नामांकन CSV डाउनलोड करें',
  'admin.reports.cardSubmissionsTitle': 'कोर्स असाइनमेंट प्रस्तुतियां',
  'admin.reports.cardSubmissionsDesc': 'छात्र समाधान, रिपॉजिटरी लिंक, समय, अंक और मूल्यांकन नोट्स।',
  'admin.reports.downloadSubmissionsCsv': 'प्रस्तुतियां CSV डाउनलोड करें',
  'admin.reports.cardExamsTitle': 'कोर्स परीक्षा प्रदर्शन',
  'admin.reports.cardExamsDesc': 'छात्र MCQ परीक्षा प्रयास, अंक, प्रतिशत, उत्तीर्ण/अनुत्तीर्ण स्थिति और समय।',
  'admin.reports.downloadExamsCsv': 'परीक्षा CSV डाउनलोड करें',
  'admin.reports.cardCertsTitle': 'कोर्स प्रमाणपत्र वितरण',
  'admin.reports.cardCertsDesc': 'जारी आधिकारिक प्रमाणपत्र, संख्याएं, प्राप्तकर्ता, तिथियां और सत्यापन स्थिति।',
  'admin.reports.downloadCertsCsv': 'प्रमाणपत्र CSV डाउनलोड करें',

  'admin.courses.tabMain': 'मुख्य कोर्स अनुभाग',
  'admin.courses.tabPublished': 'प्रकाशित कोर्स',
  'admin.courses.noDraftTitle': 'मुख्य अनुभाग में कोई ड्राफ्ट कोर्स नहीं है',
  'admin.courses.noDraftPublishedDesc': 'आपके पास प्रकाशित कोर्स अनुभाग में {count} लाइव कोर्स हैं। नया ड्राफ्ट बनाने के लिए नीचे क्लिक करें।',
  'admin.courses.noDraftEmptyDesc': 'आपने अभी तक कोई कोर्स नहीं बनाया है। अपना कस्टम कोर्स बनाने के लिए नीचे क्लिक करें।',
  'admin.courses.createNowBtn': 'अभी कोर्स बनाएं',
  'admin.courses.viewPublishedBtn': 'प्रकाशित कोर्स देखें ({count})',
  'admin.courses.noPublishedTitle': 'अभी तक कोई प्रकाशित कोर्स नहीं है',
  'admin.courses.noPublishedDesc': 'जब आप मुख्य अनुभाग से कोई कोर्स प्रकाशित करेंगे, तो वह यहां दिखाई देगा और छात्रों के लिए उपलब्ध होगा।',
  'admin.courses.goToMainBtn': 'मुख्य कोर्स अनुभाग पर जाएं',
  'admin.courses.paidBadge': 'सशुल्क • ₹{price}',
  'admin.courses.freeBadge': 'निःशुल्क',
  'admin.courses.curriculumLabel': 'पाठ्यक्रम:',
  'admin.courses.modulesSessionsCount': '{modules} मॉड्यूल • {sessions} सत्र',
  'admin.courses.enrolledStudentsLabel': 'नामांकित छात्र:',
  'admin.courses.activeStudentsCount': '{count} सक्रिय छात्र',
  'admin.courses.createdOnLabel': 'निर्मित तिथि:',
  'admin.courses.editCourseBtn': 'कोर्स संपादित करें',
  'admin.courses.gradesBtn': 'ग्रेड',
  'admin.courses.leaderboardBtn': 'लीडरबोर्ड',
  'admin.courses.unpublishBtn': 'अप्रकाशित करें',
  'admin.courses.publishBtn': 'कोर्स प्रकाशित करें',

  'admin.grades.backToCourses': 'कोर्स पर वापस जाएं',
  'admin.grades.courseNotAssigned': 'कोर्स आवंटित नहीं है',
  'admin.grades.courseNotAssignedDesc': 'आप केवल अपने आवंटित कोर्स के ग्रेड देख सकते हैं।',
  'admin.grades.returnMyCourses': 'मेरे कोर्स पर लौटें',
  'admin.grades.loadingCourse': 'कोर्स लोड हो रहा है...',
  'admin.grades.gradesTabSubtitle': 'ग्रेड टैब • छात्र प्रदर्शन और ग्रेडिंग सेटिंग्स',
  'admin.grades.panelTitle': 'छात्र ग्रेड और भारांक',
  'admin.grades.panelSubtitle': 'अनुपलब्ध घटक स्वचालित रूप से भारांक पुनर्वितरित करते हैं। कोर्स पूर्ण होने तक परिणाम अनंतिम रहते हैं।',
  'admin.grades.gradingSettingsBtn': 'ग्रेडिंग सेटिंग्स',
  'admin.grades.kpiEnrolledStudents': 'नामांकित छात्र',
  'admin.grades.finalizedCount': '{count} अंतिम रूप दिए गए',
  'admin.grades.kpiAverageScore': 'औसत स्कोर',
  'admin.grades.weightedScore': 'भारित कुल स्कोर',
  'admin.grades.kpiPassingRate': 'उत्तीर्ण दर',
  'admin.grades.meetingPassMark': '{passMark}% उत्तीर्ण अंक प्राप्त करने वाले {count}',
  'admin.grades.kpiConfiguredWeights': 'कॉन्फ़िगर भारांक',
  'admin.grades.weightsSummary': 'परीक्षा {exams}% • असाइनमेंट {assignments}% • क्विज़ {quizzes}% • उपस्थिति {attendance}%',
  'admin.grades.passMarkLabel': 'उत्तीर्ण अंक: {passMark}%',
  'admin.grades.searchStudentPlaceholder': 'छात्र का नाम या ईमेल खोजें...',
  'admin.grades.allStatuses': 'सभी स्थितियां',
  'admin.grades.statusPassedOnly': 'केवल उत्तीर्ण',
  'admin.grades.statusFailedOnly': 'उत्तीर्ण से कम / F',
  'admin.grades.statusProvisional': 'अनंतिम (प्रगति पर)',
  'admin.grades.statusFinalized': 'अंतिम (कोर्स पूर्ण)',
  'admin.grades.allGradeLetters': 'सभी ग्रेड अक्षर',
  'admin.grades.gradeOption': 'ग्रेड {letter}',
  'admin.grades.calculating': 'छात्र ग्रेड की गणना हो रही है...',
  'admin.grades.noMatchingTitle': 'कोई मेल खाता छात्र ग्रेड रिकॉर्ड नहीं',
  'admin.grades.noMatchingDesc': 'इस कोर्स में नामांकन के बाद छात्र स्वचालित रूप से यहां दिखाई देते हैं।',
  'admin.grades.colExam': 'परीक्षा',
  'admin.grades.colQuizzes': 'क्विज़',
  'admin.grades.colAttendance': 'उपस्थिति',
  'admin.grades.colFinalScore': 'अंतिम स्कोर',
  'admin.grades.colGrade': 'ग्रेड',
  'admin.grades.notAttempted': 'प्रयास नहीं किया',
  'admin.grades.notCounted': 'गिना नहीं गया',
  'admin.grades.attendFinalExam': 'अंतिम परीक्षा दें',
  'admin.grades.finalExamPending': 'अंतिम परीक्षा लंबित',
  'admin.grades.provisional': 'अनंतिम',
  'admin.grades.modalTitle': 'ग्रेडिंग सेटिंग्स',
  'admin.grades.modalDesc': 'घटक भारांक (कुल 100% होना चाहिए), उत्तीर्ण अंक और ग्रेड सीमाएं कॉन्फ़िगर करें।',
  'admin.grades.componentWeightsTitle': 'घटक भारांक (%)',
  'admin.grades.totalPercentLabel': 'कुल: {total}% / 100%',
  'admin.grades.examsPct': 'परीक्षा (%)',
  'admin.grades.assignmentsPct': 'असाइनमेंट (%)',
  'admin.grades.quizzesPct': 'क्विज़ (%)',
  'admin.grades.attendancePct': 'उपस्थिति (%)',
  'admin.grades.gradeBandsTitle': 'ग्रेड बैंड (न्यूनतम स्कोर %)',
  'admin.grades.resetDefaultsBtn': 'डिफ़ॉल्ट रीसेट करें',
  'admin.grades.saveSettingsBtn': 'सेटिंग्स सहेजें',

  'admin.assign.title': 'भूमिका और कोर्स आवंटन',
  'admin.assign.subtitle': 'अपने एक्सेस पदानुक्रम के अनुसार स्टाफ भूमिकाएं और कोर्स अनुमतियां आवंटित करें।',
  'admin.assign.tabInstructors': 'प्रशिक्षक',
  'admin.assign.tabAdmins': 'एडमिन',
  'admin.assign.tabSuperAdmins': 'सुपर एडमिन',
  'admin.assign.adminsNote': 'एडमिन केवल उन्हें आवंटित कोर्स का प्रबंधन करते हैं।',
  'admin.assign.assignNewAdminBtn': 'नया एडमिन नियुक्त करें',
  'admin.assign.activeAdmins': 'सक्रिय एडमिन',
  'admin.assign.courseScopedAdmins': 'कोर्स-सीमित व्यवस्थापक',
  'admin.assign.courseAssignments': 'कोर्स आवंटन',
  'admin.assign.activeCourseAdminLinks': 'सक्रिय कोर्स-एडमिन लिंक',
  'admin.assign.eligibleUsers': 'पात्र उपयोगकर्ता',
  'admin.assign.studentsInstructorsAvailable': 'छात्र और प्रशिक्षक उपलब्ध',
  'admin.assign.searchAdminsPlaceholder': 'नाम, ईमेल, विभाग द्वारा खोजें...',
  'admin.assign.loadingAdmins': 'एडमिन आवंटन लोड हो रहे हैं...',
  'admin.assign.noAdminsTitle': 'कोई एडमिन नहीं मिला',
  'admin.assign.noAdminsDesc': 'उपयोगकर्ता को पदोन्नत करने और कोर्स देने के लिए "नया एडमिन नियुक्त करें" का उपयोग करें।',
  'admin.assign.noCoursesAssignedYet': 'अभी तक कोई कोर्स आवंटित नहीं',
  'admin.assign.manageCoursesCount': 'कोर्स प्रबंधित करें ({count})',
  'admin.assign.revokeRoleBtn': 'भूमिका रद्द करें',
  'admin.assign.masterOnlyTitle': 'केवल मास्टर एडमिन नियंत्रण',
  'admin.assign.masterOnlyDesc': 'सुपर एडमिन के पास सभी कोर्स में पूर्ण पहुंच है। मास्टर एडमिन पहुंच यहां से नहीं बदली जा सकती।',
  'admin.assign.assignSuperAdminBtn': 'सुपर एडमिन नियुक्त करें',
  'admin.assign.activeSuperAdmins': 'सक्रिय सुपर एडमिन',
  'admin.assign.fullAccessStaff': 'पूर्ण पहुंच स्टाफ',
  'admin.assign.eligibleSaDesc': 'एडमिन, प्रशिक्षक और छात्र',
  'admin.assign.searchSaPlaceholder': 'नाम या ईमेल द्वारा खोजें...',
  'admin.assign.loadingSa': 'सुपर एडमिन लोड हो रहे हैं...',
  'admin.assign.noSaTitle': 'कोई सुपर एडमिन नियुक्त नहीं',
  'admin.assign.noSaDesc': 'उपयोगकर्ता को पदोन्नत करने के लिए "सुपर एडमिन नियुक्त करें" का उपयोग करें।',
  'admin.assign.modalAssignAdminTitle': 'नया एडमिन और कोर्स नियुक्त करें',
  'admin.assign.step1SelectUser': '1. उपयोगकर्ता चुनें (छात्र और प्रशिक्षक)',
  'admin.assign.searchNameEmailPlaceholder': 'नाम या ईमेल द्वारा खोजें...',
  'admin.assign.noEligibleUsers': 'कोई पात्र उपयोगकर्ता नहीं मिला।',
  'admin.assign.step2AssignCourses': '2. कोर्स आवंटित करें ({count} चयनित)',
  'admin.assign.confirmAssignAdminBtn': 'एडमिन नियुक्ति की पुष्टि करें',
  'admin.assign.assigning': 'नियुक्त किया जा रहा है...',
  'admin.assign.modalManageAdminTitle': 'कोर्स प्रबंधित करें — {name}',
  'admin.assign.modalManageAdminDesc': 'चुनें कि यह एडमिन एडमिन कंसोल में किन कोर्स का प्रबंधन कर सकता है।',
  'admin.assign.saveCourseAssignmentsBtn': 'कोर्स आवंटन सहेजें',
  'admin.assign.saving': 'सहेजा जा रहा है...',
  'admin.assign.modalAssignSaTitle': 'सुपर एडमिन नियुक्त करें',
  'admin.assign.modalAssignSaDesc': 'सभी कोर्स में सुपर एडमिन अधिकार देने के लिए एक उपयोगकर्ता चुनें।',
  'admin.assign.confirmSaBtn': 'सुपर एडमिन की पुष्टि करें',
  'admin.assign.modalRevokeTitle': '{role} अधिकार रद्द करें',
  'admin.assign.confirmRevokeQ': 'क्या आप वाकई {role} पहुंच रद्द करना चाहते हैं?',
  'admin.assign.confirmRevokeDesc': '{name} को छात्र भूमिका में वापस कर दिया जाएगा और उनके सभी आवंटित कोर्स हटा दिए जाएंगे।',
  'admin.assign.confirmRevokeBtn': 'भूमिका रद्द करने की पुष्टि करें',
  'admin.assign.revoking': 'रद्द किया जा रहा है...',

  'admin.instructors.embeddedDesc': 'अपने आवंटित कोर्स के लिए प्रशिक्षक नियुक्त करें या कोर्स अनुरोधों की समीक्षा करें।',
  'admin.instructors.restrictedDesc': 'सदस्यों को प्रशिक्षक के रूप में पदोन्नत करें और पाठ्यक्रम आवंटन सेट करें।',
  'admin.instructors.promoteBtn': 'प्रशिक्षक के रूप में पदोन्नत करें',
  'admin.instructors.title': 'प्रशिक्षक और संकाय प्रबंधन',
  'admin.instructors.subtitle': 'सदस्यों को प्रशिक्षक बनाएं, कोर्स पाठ्यक्रम आवंटन और पहुंच अधिकार प्रबंधित करें।',
  'admin.instructors.kpiActiveInstructors': 'सक्रिय प्रशिक्षक',
  'admin.instructors.kpiAuthorizedFaculty': 'अधिकृत संकाय सदस्य',
  'admin.instructors.kpiAssignedCourses': 'आवंटित कोर्स',
  'admin.instructors.kpiWithFaculty': 'संकाय वाले पाठ्यक्रम',
  'admin.instructors.kpiEligibleStudents': 'पात्र छात्र',
  'admin.instructors.kpiAvailablePromote': 'प्रशिक्षक के लिए उपलब्ध',
  'admin.instructors.tabActiveFaculty': 'सक्रिय संकाय ({count})',
  'admin.instructors.tabRequests': 'कोर्स आवंटन अनुरोध',
  'admin.instructors.searchPlaceholder': 'नाम, ईमेल, विभाग द्वारा खोजें...',
  'admin.instructors.emptySearch': 'आपकी खोज से कोई प्रशिक्षक मेल नहीं खाता।',
  'admin.instructors.emptyList': 'अभी तक कोई प्रशिक्षक नियुक्त नहीं है।',
  'admin.instructors.emptyDesc': 'पंजीकृत सदस्य को चुनने और कोर्स की जिम्मेदारी देने के लिए ऊपर क्लिक करें।',
  'admin.instructors.assignedCoursesCount': 'आवंटित कोर्स ({count})',
  'admin.instructors.noCoursesYet': 'अभी कोई कोर्स आवंटित नहीं। एक्सेस देने के लिए "कोर्स आवंटित करें" पर क्लिक करें।',
  'admin.instructors.assignCoursesBtn': 'कोर्स आवंटित करें',
  'admin.instructors.requestsHeading': 'लंबित और पिछले कोर्स आवंटन अनुरोध',
  'admin.instructors.requestsDesc': 'पाठ्यक्रम पढ़ाने का अनुरोध करने वाले प्रशिक्षक।',
  'admin.instructors.totalRequests': 'कुल अनुरोध:',
  'admin.instructors.noRequestsTitle': 'अभी तक कोई कोर्स आवंटन अनुरोध नहीं है।',
  'admin.instructors.noRequestsDesc': 'जब संकाय सदस्य अपने डैशबोर्ड से अनुरोध करेंगे तो वे अनुमोदन के लिए यहां दिखाई देंगे।',
  'admin.instructors.courseRequested': 'अनुरोधित कोर्स:',
  'admin.instructors.anyAvailableCourse': 'कोई भी उपलब्ध कोर्स',
  'admin.instructors.requestedOn': 'अनुरोध तिथि {date}',
  'admin.instructors.reviewedOn': 'समीक्षा तिथि {date}',
  'admin.instructors.approveBtn': 'स्वीकृत करें',
  'admin.instructors.rejectBtn': 'अस्वीकार करें',
  'admin.instructors.processing': 'प्रक्रिया जारी...',
  'admin.instructors.approvedAssigned': 'स्वीकृत और आवंटित',
  'admin.instructors.modalPromoteTitle': 'सदस्य को प्रशिक्षक भूमिका में पदोन्नत करें',
  'admin.instructors.modalPromoteDesc': 'प्रशिक्षक के रूप में पदोन्नत करने के लिए एक पंजीकृत छात्र चुनें।',
  'admin.instructors.step1SelectStudent': '1. छात्र सदस्य चुनें',
  'admin.instructors.searchStudentsPlaceholder': 'नाम या ईमेल द्वारा खोजें...',
  'admin.instructors.noEligibleStudents': 'कोई पात्र छात्र नहीं मिला।',
  'admin.instructors.step2AssignOptional': '2. कोर्स आवंटित करें (वैकल्पिक)',
  'admin.instructors.noCoursesAvailable': 'कोई कोर्स उपलब्ध नहीं।',
  'admin.instructors.promoteConfirmBtn': 'प्रशिक्षक के रूप में पदोन्नत करें',
  'admin.instructors.promoting': 'पदोन्नत हो रहा है...',
  'admin.instructors.modalAssignTitle': 'कोर्स आवंटित करें: {name}',
  'admin.instructors.modalAssignDesc': 'चुनें कि यह प्रशिक्षक किन कोर्स को पढ़ा और मूल्यांकन कर सकता है।',
  'admin.instructors.noCoursesCreated': 'अभी तक कोई कोर्स नहीं बना है।',
  'admin.instructors.saveAssignmentsBtn': 'आवंटन सहेजें',
  'admin.instructors.modalRevokeTitle': 'प्रशिक्षक अधिकार रद्द करें',
  'admin.instructors.modalRevokeQ': 'क्या आप वाकई प्रशिक्षक स्थिति रद्द करना चाहते हैं?',
  'admin.instructors.modalRevokeDesc': '{name} को छात्र भूमिका में वापस कर दिया जाएगा और सभी कोर्स आवंटन हटा दिए जाएंगे।',

  'staff.assignments.title': 'असाइनमेंट प्रबंधक',
  'staff.assignments.subtitle': 'कोर्स के अनुसार असाइनमेंट देखें, ग्रेडिंग नियम सेट करें और छात्र प्रस्तुतियों की समीक्षा करें।',
  'staff.assignments.reviewAllSubs': 'सभी प्रस्तुतियां देखें',
  'staff.assignments.newAssignmentBtn': 'नया असाइनमेंट',
  'staff.assignments.selectCourseCount': 'एक कोर्स चुनें ({count})',
  'staff.assignments.selectCourseHint': 'इसके असाइनमेंट और प्रस्तुतियां देखने के लिए कोर्स कार्ड पर क्लिक करें',
  'staff.assignments.noCoursesEmpty': 'अभी तक कोई कोर्स नहीं बनाया गया है।',
  'staff.assignments.assignmentsLabel': 'असाइनमेंट',
  'staff.assignments.pendingReviewCount': '● {count} समीक्षा लंबित',
  'staff.assignments.allEvaluated': 'सभी मूल्यांकित',
  'staff.assignments.viewAssignments': 'असाइनमेंट देखें',
  'staff.assignments.backAllCourses': 'सभी कोर्स पर वापस जाएं',
  'staff.assignments.courseAuditBtn': 'कोर्स ऑडिट और प्रमाणन',
  'staff.assignments.addToCourseBtn': 'कोर्स में असाइनमेंट जोड़ें',
  'staff.assignments.courseAssignmentsHeading': 'इस कोर्स के असाइनमेंट ({count})',
  'staff.assignments.emptyCourseAssignments': 'इस कोर्स के लिए अभी तक कोई असाइनमेंट नहीं बना है।',
  'staff.assignments.maxMarksBadge': 'अधिकतम अंक: {max} (उत्तीर्ण: {pass})',
  'staff.assignments.duePrefix': '• अंतिम तिथि: {date}',
  'staff.assignments.submissionsLogged': '• {count} प्रस्तुतियां',
  'staff.assignments.subsUnderCourseHeading': 'इस कोर्स के अंतर्गत प्रस्तुतियां ({count})',
  'staff.assignments.emptyCourseSubs': 'इस कोर्स के लिए अभी तक कोई छात्र प्रस्तुति प्राप्त नहीं हुई है।',
  'staff.assignments.colAssignment': 'असाइनमेंट',
  'staff.assignments.colSolution': 'प्रस्तुत समाधान',
  'staff.assignments.colStatusScore': 'स्थिति और स्कोर',
  'staff.assignments.reEvaluate': 'पुनर्मूल्यांकन करें',
  'staff.assignments.gradeSubmission': 'ग्रेड दें',
  'staff.assignments.gradeModalTitle': 'असाइनमेंट प्रस्तुति को ग्रेड दें',
  'staff.assignments.studentSubmissionLabel': 'छात्र प्रस्तुति:',
  'staff.assignments.noContent': 'कोई सामग्री नहीं दी गई',
  'staff.assignments.marksLabel': 'प्राप्त अंक (100 में से) *',
  'staff.assignments.feedbackLabel': 'मेंटर फ़ीडबैक और समीक्षा नोट्स',
  'staff.assignments.feedbackPlaceholder': 'छात्र के लिए रचनात्मक मूल्यांकन नोट्स लिखें...',
  'staff.assignments.savePostGradeBtn': 'सहेजें और ग्रेड पोस्ट करें',
  'staff.assignments.createModalTitle': 'नया तकनीकी असाइनमेंट बनाएं',
  'staff.assignments.createModalDesc': 'निर्देश, समय सीमा और अंक नियम प्रकाशित करें',
  'staff.assignments.associatedCourseLabel': 'संबंधित कोर्स *',
  'staff.assignments.titleLabel': 'असाइनमेंट शीर्षक *',
  'staff.assignments.titlePlaceholder': 'उदा. रिस्पॉन्सिव पोर्टफ़ोलियो पेज बनाएं',
  'staff.assignments.descLabel': 'विवरण और उद्देश्य *',
  'staff.assignments.maxMarksLabel': 'अधिकतम अंक *',
  'staff.assignments.passingMarksLabel': 'उत्तीर्ण अंक *',
  'staff.assignments.dueDateLabel': 'अंतिम तिथि *',
  'staff.assignments.publishAssignmentBtn': 'असाइनमेंट प्रकाशित करें',

  'staff.exams.title': 'परीक्षा प्रबंधन',
  'staff.exams.subtitle': 'बहुविकल्पीय परीक्षाएं बनाएं, छात्र प्रयासों की समीक्षा करें और उत्तीर्ण नियम प्रबंधित करें।',
  'staff.exams.createExamBtn': 'परीक्षा बनाएं',
  'staff.exams.noCoursesEmpty': 'कोई कोर्स उपलब्ध नहीं है। परीक्षा सेट करने से पहले एक कोर्स बनाएं।',
  'staff.exams.categoryPrefix': 'श्रेणी: {category}',
  'staff.exams.noPublishedExam': 'कोई प्रकाशित परीक्षा नहीं',
  'staff.exams.publishedActive': 'प्रकाशित परीक्षा सक्रिय',
  'staff.exams.noExamsForCourse': '"{course}" के लिए अभी तक कोई परीक्षा कॉन्फ़िगर नहीं है।',
  'staff.exams.createForCourseBtn': 'इस कोर्स के लिए परीक्षा बनाएं',
  'staff.exams.durationMins': '{mins} मिनट',
  'staff.exams.passRule': 'उत्तीर्ण: {pct}% ({pass} / {total} अंक)',
  'staff.exams.maxAttempts': 'अधिकतम प्रयास: {max}',
  'staff.exams.windowLabel': 'समय अवधि:',
  'staff.exams.immediate': 'तत्काल',
  'staff.exams.noDeadline': 'कोई समय सीमा नहीं',
  'staff.exams.attemptsSummary': 'कुल प्रयास: {total} ({passed} उत्तीर्ण)',
  'staff.exams.manageQuestionsBtn': 'प्रश्न प्रबंधित करें',
  'staff.exams.resultsBtn': 'परिणाम ({count})',
  'staff.exams.unpublishBtn': 'अप्रकाशित करें',
  'staff.exams.publishBtn': 'प्रकाशित करें',
  'staff.exams.editBtn': 'संपादित करें',
  'staff.exams.addQuestionsFirst': 'पहले प्रश्न जोड़ें',

  'staff.live.title': 'लाइव सत्र प्रबंधन',
  'staff.live.subtitle': 'लाइव वीडियो सत्र शेड्यूल करें, छात्रों को सूचनाएं भेजें और उपस्थिति ट्रैक करें।',
  'staff.live.scheduleBtn': 'लाइव सत्र शेड्यूल करें',
  'staff.live.retryBtn': 'पुनः प्रयास करें',
  'staff.live.emptyTitle': 'अभी तक कोई लाइव सत्र शेड्यूल नहीं है',
  'staff.live.emptyDesc': 'सक्रिय कोर्स चुनने, मीटिंग लिंक सेट करने और छात्रों को सूचित करने के लिए ऊपर क्लिक करें।',
  'staff.live.testLinkBtn': 'लिंक जांचें',
  'staff.live.fixLinkBtn': 'लिंक सुधारें',
  'staff.live.endSessionBtn': 'सत्र समाप्त करें',
  'staff.live.attendanceBtn': 'उपस्थिति',
  'staff.live.modalCreateTitle': 'लाइव सत्र शेड्यूल करें',
  'staff.live.modalEditTitle': 'लाइव सत्र संपादित करें',
  'staff.live.modalDesc': 'कोर्स, तिथि, समय और वीडियो कॉन्फ़्रेंस लिंक सेट करें',
  'staff.live.noCoursesWarning': 'कोई कोर्स उपलब्ध नहीं। कृपया पहले कोई कोर्स प्रकाशित करें।',
  'staff.live.publishedActiveTag': '(प्रकाशित और सक्रिय)',
  'staff.live.notifyHint': 'इस कोर्स में नामांकित सभी छात्रों को तुरंत घोषणा सूचना प्राप्त होगी।',
  'staff.live.sessionTitleLabel': 'सत्र शीर्षक *',
  'staff.live.sessionTitlePlaceholder': 'उदा. लाइव प्रश्नोत्तर और फुल स्टैक कार्यशाला',
  'staff.live.agendaLabel': 'सत्र एजेंडा / विवरण',
  'staff.live.agendaPlaceholder': 'कवर किए जाने वाले विषय, शामिल होने से पहले पढ़ने की सामग्री...',
  'staff.live.scheduledDateLabel': 'निर्धारित तिथि *',
  'staff.live.platformLabel': 'मीटिंग प्लेटफ़ॉर्म *',
  'staff.live.startTimeLabel': 'प्रारंभ समय *',
  'staff.live.endTimeLabel': 'समाप्ति समय *',
  'staff.live.meetingLinkLabel': 'मीटिंग लिंक URL ({platform}) *',
  'staff.live.scheduleMasterclassBtn': 'सत्र शेड्यूल करें',

  'staff.attendance.title': 'लाइव उपस्थिति सूची',
  'staff.attendance.subtitle': 'कोर्स या सत्र के अनुसार उपस्थिति फ़िल्टर करें, CSV निर्यात करें और छात्र उपस्थिति दर्ज करें।',
  'staff.attendance.downloadCsvBtn': 'उपस्थिति डाउनलोड करें (CSV)',
  'staff.attendance.saveSheetBtn': 'उपस्थिति शीट सहेजें',
  'staff.attendance.savedMsg': 'उपस्थिति परिवर्तन डेटाबेस में सफलतापूर्वक दर्ज किए गए!',
  'staff.attendance.filterCourse': 'कोर्स के अनुसार फ़िल्टर करें',
  'staff.attendance.filterSession': 'लाइव सत्र के अनुसार फ़िल्टर करें',
  'staff.attendance.allSessionsInCourse': 'कोर्स के सभी सत्र',
  'staff.attendance.activeRosterSession': 'सक्रिय रोस्टर सत्र',
  'staff.attendance.noneSelected': 'कोई चयनित नहीं',
  'staff.attendance.presentOfTotal': '{present} / {total} उपस्थित',
  'staff.attendance.colName': 'छात्र का नाम',
  'staff.attendance.colEmail': 'ईमेल',
  'staff.attendance.colCollege': 'कॉलेज',
  'staff.attendance.colStatus': 'वर्तमान उपस्थिति स्थिति',
  'staff.attendance.colQuickMark': 'त्वरित अंकन',
  'staff.attendance.noStudents': 'प्लेटफ़ॉर्म रोस्टर में कोई पंजीकृत छात्र नहीं मिला।',
  'staff.attendance.selectSessionPrompt': 'उपस्थिति दर्ज करने के लिए कृपया ऊपर एक विशिष्ट लाइव सत्र चुनें।',

  'admin.certTemplates.title': 'प्रमाणपत्र टेम्पलेट्स',
  'admin.certTemplates.subtitle': 'खाली 3:2 PNG या JPG प्रमाणपत्र डिज़ाइन अपलोड करें। कोर्स किसी भी अपलोड किए गए टेम्पलेट को चुन सकते हैं या डिफ़ॉल्ट प्रमाणपत्र रख सकते हैं।',
  'admin.certTemplates.uploadBtn': 'टेम्पलेट अपलोड करें',
  'admin.certTemplates.replaceBtn': 'फ़ाइल बदलें',
  'admin.certTemplates.formatRulePrefix': 'टेम्पलेट प्रारूप नियम:',
  'admin.certTemplates.formatRuleFormat': 'केवल PNG या JPG',
  'admin.certTemplates.formatRuleRatio': '3:2 अनुपात',
  'admin.certTemplates.formatRuleMid': '(अनुशंसित',
  'admin.certTemplates.formatRuleSize': '1536 × 1024 px',
  'admin.certTemplates.formatRuleSuffix': '±2% सहनशीलता), तय टेक्स्ट स्थानों से मेल खाने वाली खाली पृष्ठभूमि।',
  'admin.certTemplates.uploadedHeading': 'अपलोड किए गए टेम्पलेट्स ({count})',
  'admin.certTemplates.searchPlaceholder': 'अपलोड किए गए टेम्पलेट्स खोजें...',
  'admin.certTemplates.loading': 'टेम्पलेट्स लोड हो रहे हैं...',
  'admin.certTemplates.empty': 'अभी तक कोई टेम्पलेट अपलोड नहीं हुआ है। ऊपर 1536×1024 PNG/JPG प्रमाणपत्र अपलोड करें या कोर्स को डिफ़ॉल्ट प्रमाणपत्र पर रहने दें।',
  'admin.certTemplates.noMatch': '"{query}" से कोई टेम्पलेट मेल नहीं खाया।',
  'admin.certTemplates.nameLabel': 'टेम्पलेट नाम *',
  'admin.certTemplates.namePlaceholder': 'उदा. Cloud Bootcamp 2026 प्रमाणपत्र',
  'admin.certTemplates.baseLayoutNote': 'मानक लेआउट में एक खाली 1536x1024 टेम्पलेट अपलोड करें। नाम, कोर्स, तिथि, ग्रेड, स्थान और प्रमाणपत्र संख्या स्वचालित रूप से जुड़ जाएंगे।',
  'admin.certTemplates.saveNameBtn': 'नाम सहेजें',
  'admin.certTemplates.samplePreviewTitle': 'नमूना प्रमाणपत्र पूर्वावलोकन',
  'admin.certTemplates.pdfRenderBadge': 'PDF रेंडर',
  'admin.certTemplates.testLongSample': 'बहुत लंबे नाम व कोर्स का परीक्षण करें',
  'admin.certTemplates.renderingPreview': 'PDF नमूना पूर्वावलोकन बन रहा है...',
  'admin.certTemplates.previewReplaceTitle': 'सहेजने से पहले प्रतिस्थापन टेम्पलेट का पूर्वावलोकन करें',
  'admin.certTemplates.previewUploadTitle': 'सहेजने से पहले अपलोड किए गए टेम्पलेट का पूर्वावलोकन करें',
  'admin.certTemplates.previewModalDesc': '{width} × {height} px (3:2 अनुपात) सत्यापित। सहेजने से पहले नमूना स्थान जांचें।',
  'admin.certTemplates.confirmSaveBtn': 'पुष्टि करें और टेम्पलेट सहेजें',
  'admin.certTemplates.deleteModalTitle': 'प्रमाणपत्र टेम्पलेट हटाएं',
  'admin.certTemplates.deleteModalDesc': '"{name}" हटाने की पुष्टि करें',
  'admin.certTemplates.deleteTemplateBtn': 'टेम्पलेट हटाएं',
  'admin.certTemplates.checkingLinked': 'जुड़े कोर्स की जांच हो रही है...',
  'admin.certTemplates.deleteConfirmQ': 'क्या आप वाकई "{name}" को हटाना चाहते हैं?',
  'admin.certTemplates.linkedCoursesWarn': 'वर्तमान में {count} कोर्स इस टेम्पलेट का उपयोग कर रहे हैं और हटाने के बाद डिफ़ॉल्ट प्रमाणपत्र डिज़ाइन पर लौट जाएंगे।',
  'admin.certTemplates.issuedCertsWarn': 'उन कोर्स के लिए {count} जारी किए गए प्रमाणपत्र मौजूद हैं।',

  'admin.certs.title': 'प्रमाणपत्र जारी करना और वितरण',
  'admin.certs.subtitle': 'छात्र पूर्णता की समीक्षा करें, कोर्स प्रमाणपत्र जारी करें और प्रमाणपत्र ईमेल भेजें।',
  'admin.certs.filterAll': 'सभी अनुमत प्रमाणपत्र',
  'admin.certs.filterWorkshops': 'कार्यशाला प्रमाणपत्र',
  'admin.certs.filterCourse': 'कोर्स: {title}',
  'admin.certs.issuedBadge': 'जारी: {count}',
  'admin.certs.thresholdTitle': 'चयनित कोर्स के लिए बलपूर्वक जारी करने का पात्रता नियम',
  'admin.certs.thresholdDesc': '100% पूर्ण न करने वाले छात्रों के लिए बलपूर्वक जारी करने हेतु न्यूनतम पूर्णता या उत्तीर्ण अंक % सेट करें। (डिफ़ॉल्ट: 50%)',
  'admin.certs.minPctLabel': 'न्यूनतम %:',
  'admin.certs.saveRuleBtn': 'नियम सहेजें',
  'admin.certs.savedLabel': 'सहेजा गया',
  'admin.certs.bulkGenEmailTitle': 'थोक प्रमाणपत्र निर्माण और ईमेल सारांश',
  'admin.certs.bulkEmailTitle': 'थोक प्रमाणपत्र ईमेल सारांश',
  'admin.certs.bulkGenTitle': 'थोक प्रमाणपत्र निर्माण सारांश',
  'admin.certs.succeededBadge': '{count} सफल',
  'admin.certs.failedBadge': '{count} विफल',
  'admin.certs.templateUsedBatch': 'बैच के लिए प्रयुक्त टेम्पलेट:',
  'admin.certs.batchIdLabel': 'बैच ID:',
  'admin.certs.retryFailedBtn': 'केवल विफल को पुनः प्रयास करें ({count})',
  'admin.certs.noEmailTag': '(कोई ईमेल नहीं)',
  'admin.certs.certPrefix': 'प्रमाणपत्र:',
  'admin.certs.emailPrefix': 'ईमेल:',
  'admin.certs.statusSuccess': 'सफल',
  'admin.certs.statusFailed': 'विफल',
  'admin.certs.activeIssuedHeading': 'सक्रिय जारी किए गए प्रमाणपत्र',
  'admin.certs.bulkEmailSelectedBtn': 'चयनित को थोक ईमेल भेजें ({count})',
  'admin.certs.totalCount': 'कुल: {count}',
  'admin.certs.colCertId': 'प्रमाणपत्र ID',
  'admin.certs.colStudent': 'छात्र',
  'admin.certs.colProgram': 'कार्यक्रम / कोर्स',
  'admin.certs.colScore': 'कुल स्कोर',
  'admin.certs.colIssueDate': 'जारी तिथि',
  'admin.certs.colStatusType': 'स्थिति व प्रकार',
  'admin.certs.emptyIssued': 'इस चयन के लिए कोई प्रमाणपत्र जारी नहीं हुआ है।',
  'admin.certs.publicVerifyUrl': 'सार्वजनिक सत्यापन URL',
  'admin.certs.courseTag': 'कोर्स',
  'admin.certs.workshopTag': 'कार्यशाला',
  'admin.certs.activeIssuedBadge': 'सक्रिय व जारी',
  'admin.certs.revokedBadge': 'निरस्त',
  'admin.certs.forceIssuedBadge': 'बलपूर्वक जारी',
  'admin.certs.downloadPdfBtn': 'PDF डाउनलोड करें',
  'admin.certs.sendResendBtn': 'ईमेल भेजें / पुनः भेजें',
  'admin.certs.revokeBtn': 'निरस्त करें',
  'admin.certs.progressDispatchTitle': 'नामांकित छात्रों की कोर्स प्रगति और थोक प्रमाणपत्र प्रेषण',
  'admin.certs.progressDispatchDesc': 'पात्र छात्रों का चयन करें, बैच के लिए एक टेम्पलेट चुनें और PDF प्रमाणपत्र जारी करें या ईमेल भेजें।',
  'admin.certs.defaultTemplateOption': 'डिफ़ॉल्ट अकादमी टेम्पलेट',
  'admin.certs.templateOption': 'टेम्पलेट: {name} ({layout})',
  'admin.certs.clearSelectionBtn': 'चयन साफ़ करें',
  'admin.certs.selectAllEligibleBtn': 'सभी पात्र चुनें ({count})',
  'admin.certs.generateOnlyBtn': 'केवल बनाएं ({count})',
  'admin.certs.generateEmailBtn': 'बनाएं और ईमेल भेजें ({count})',
  'admin.certs.batchTplNotice': 'प्रत्येक छात्र अपने कोर्स का निर्धारित प्रमाणपत्र टेम्पलेट उपयोग करता है; चयनित टेम्पलेट केवल तभी लागू होता है जब कोर्स का अपना टेम्पलेट न हो।',
  'admin.certs.simulateFailDev': 'ईमेल विफलता का अनुकरण करें (केवल Dev)',
  'admin.certs.noEnrolled': 'चयनित कोर्स में कोई छात्र नामांकित नहीं है।',
  'admin.certs.courseProgressLine': 'कोर्स: {title} • प्रगति: {progress}% ({completed}/{total} सत्र)',
  'admin.certs.examPassedBadge': 'अंतिम परीक्षा: उत्तीर्ण {score}/{total} ({pct}%)',
  'admin.certs.examFailedBadge': 'अंतिम परीक्षा: अनुत्तीर्ण ({score}/{total} — {pct}%)',
  'admin.certs.examPendingBadge': 'अंतिम परीक्षा: प्रयास लंबित',
  'admin.certs.noExamTrackBadge': 'अंतिम परीक्षा नहीं (मानक पाठ्यक्रम ट्रैक)',
  'admin.certs.reviewBtn': 'समीक्षा',
  'admin.certs.certActiveBadge': 'प्रमाणपत्र सक्रिय',
  'admin.certs.approveIssueBtn': 'स्वीकृत करें और प्रमाणपत्र जारी करें',
  'admin.certs.forceIssueBtn': 'बलपूर्वक प्रमाणपत्र जारी करें',
  'admin.certs.needsMinPct': 'न्यूनतम {threshold}% आवश्यक (वर्तमान {progress}%)',
  'admin.certs.reviewModalTitle': 'छात्र पूर्णता और प्रमाणपत्र समीक्षा',
  'admin.certs.reviewModalDesc': 'प्रमाणपत्र जारी करने से पहले कोर्स पूर्णता और परीक्षा परिणामों की समीक्षा करें',
  'admin.certs.curriculumHeading': 'कोर्स पाठ्यक्रम मॉड्यूल व सत्र',
  'admin.certs.progressPct': '{progress}% प्रगति',
  'admin.certs.completedSessionsLabel': 'पूर्ण सत्र',
  'admin.certs.curriculumStatusLabel': 'पाठ्यक्रम स्थिति',
  'admin.certs.allSessionsCompleted': 'सभी सत्र पूर्ण',
  'admin.certs.inProgressStatus': 'प्रगति में',
  'admin.certs.finalExamHeading': 'अंतिम परीक्षा प्रदर्शन',
  'admin.certs.examPassed': 'परीक्षा उत्तीर्ण',
  'admin.certs.examFailed': 'परीक्षा अनुत्तीर्ण',
  'admin.certs.notAttempted': 'प्रयास नहीं किया',
  'admin.certs.noExamRequired': 'परीक्षा आवश्यक नहीं',
  'admin.certs.examTitleLabel': 'परीक्षा शीर्षक',
  'admin.certs.passingBenchmarkLabel': 'उत्तीर्ण मानदंड',
  'admin.certs.marksScoredLabel': 'प्राप्त अंक',
  'admin.certs.studentScoreLabel': 'छात्र स्कोर %',
  'admin.certs.submittedOnLine': 'जमा तिथि: {date} • टैब बदलाव दर्ज: {switches}',
  'admin.certs.standardTrackDesc': 'यह कोर्स बिना अंतिम परीक्षा वाले मानक पाठ्यक्रम ट्रैक पर चलता है। सभी व्याख्यान और मॉड्यूल 100% पूर्ण होने पर प्रमाणपत्र पात्रता सत्यापित हो जाती है।',
  'admin.certs.readyToIssueSuffix': '— जारी करने हेतु तैयार',
  'admin.certs.eligibleSummaryDesc': 'छात्र ने सभी आवश्यक मॉड्यूल 100% पूर्ण कर लिए हैं{examNote}। आप प्रमाणपत्र स्वीकृत कर जारी कर सकते हैं।',
  'admin.certs.requiresExamDesc': 'छात्र को सभी आवश्यक मॉड्यूल पूर्ण करने और अंतिम परीक्षा उत्तीर्ण करनी होगी।',
  'admin.certs.requiresModulesDesc': 'पात्र बनने के लिए छात्र को सभी आवश्यक मॉड्यूल पूर्ण करने होंगे।',
  'admin.certs.forceModalTitle': 'प्रमाणपत्र जारी करें (एडमिन ओवरराइड)',
  'admin.certs.forceModalDesc': 'इस छात्र को मैन्युअल रूप से कोर्स प्रमाणपत्र जारी करें',
  'admin.certs.manualNoticeTitle': 'मैन्युअल जारी करने की सूचना',
  'admin.certs.manualNoticeIntro': 'आप {courseTitle} के लिए {studentName} को मैन्युअल रूप से प्रमाणपत्र जारी करने जा रहे हैं।',
  'admin.certs.forceBulletScore': 'दर्ज पूर्णता स्कोर: {score}%',
  'admin.certs.forceBulletThreshold': 'न्यूनतम नीति सीमा: {threshold}%',
  'admin.certs.forceBulletAudit': 'यह कार्रवाई एडमिन ऑडिट लॉग में मैन्युअल रूप से जारी के रूप में दर्ज की जाएगी।',
  'admin.certs.forceBulletRevoke': 'आवश्यक होने पर जारी किए गए प्रमाणपत्र बाद में निरस्त किए जा सकते हैं।',
  'admin.certs.forceConfirmQ': 'क्या आप वास्तविक स्कोर {score}% के साथ यह प्रमाणपत्र जारी करने की पुष्टि करते हैं?',
  'admin.certs.confirmForceIssueBtn': 'बलपूर्वक जारी पुष्टि करें',
  'admin.certs.emailAlertsTitle': 'प्रमाणपत्र ईमेल वितरण अलर्ट (विफल / सक्रिय दावे)',
  'admin.certs.emailAlertsHint': 'त्रुटियों की समीक्षा करें और पुनः प्रयास करें पर क्लिक करें।',
  'admin.certs.deliveryPending': 'वितरण लंबित है / पूर्ण नहीं हुआ।',
  'admin.certs.retrySendBtn': 'पुनः भेजें',
  'admin.certs.serverSendTitle': 'प्रमाणपत्र ईमेल भेजें (Server PDF + Gmail)',
  'admin.certs.serverSendDesc': '{studentName} ({certNumber}) के लिए सर्वर पर PDF बनाता है',
  'admin.certs.recipientEmailLabel': 'प्राप्तकर्ता ईमेल पता *',
  'admin.certs.serverSendHint': 'Edge Function के माध्यम से सीधे कोर्स के निर्धारित प्रमाणपत्र टेम्पलेट का उपयोग करता है।',
  'admin.certs.sendCertPdfBtn': 'प्रमाणपत्र PDF भेजें',
  'admin.certs.revokeModalTitle': 'प्रमाणपत्र निरस्त करें',
  'admin.certs.revokeModalDesc': 'इस जारी प्रमाणपत्र की सार्वजनिक वैधता स्थायी रूप से निरस्त करें',
  'admin.certs.revokeConfirmQ': 'क्या आप वाकई {studentName} का प्रमाणपत्र {certNumber} निरस्त करना चाहते हैं?',
  'admin.certs.revocationReasonLabel': 'निरस्त करने का ऑडिट कारण *',
  'admin.certs.confirmRevokeBtn': 'निरस्तीकरण की पुष्टि करें',
  'admin.certs.previewModalTitle': 'प्रमाणपत्र पूर्वावलोकन — {studentName}',
  'admin.certs.previewLiveTab': 'लाइव डिज़ाइन पूर्वावलोकन',
  'admin.certs.previewPdfTab': 'PDF आउटपुट पूर्वावलोकन',
  'admin.certs.pdfOutputError': 'PDF आउटपुट त्रुटि',
  'admin.certs.generatingPdf': 'PDF पूर्वावलोकन बन रहा है...',

  'admin.submissions.title': 'सबमिशन, गतिविधि और प्रमाणन',
  'admin.submissions.subtitle': '100% पूर्ण छात्र गतिविधि का ऑडिट करें, असाइनमेंट रेपो व क्विज़ स्कोर सत्यापित करें और आधिकारिक प्रमाणपत्र जारी करें।',
  'admin.submissions.tabAudit': '100% कोर्स पूर्णता ऑडिट',
  'admin.submissions.tabSubmissions': 'व्यक्तिगत असाइनमेंट',
  'admin.submissions.filterCourseCount': 'कोर्स के अनुसार सबमिशन फ़िल्टर करें ({count})',
  'admin.submissions.resetAllCourses': 'सभी कोर्स पर रीसेट करें',
  'admin.submissions.overviewTag': 'सारांश',
  'admin.submissions.allCourses': 'सभी कोर्स',
  'admin.submissions.submissionsCount': '{count} सबमिशन',
  'admin.submissions.asgnsSubsCount': '{asgns} असाइनमेंट • {subs} सबमिशन',
  'admin.submissions.searchPlaceholder': 'छात्र, ईमेल या कोर्स खोजें...',
  'admin.submissions.only100Label': 'केवल 100% पूर्ण दिखाएं',
  'admin.submissions.colCandidate': 'छात्र अभ्यर्थी',
  'admin.submissions.colCourseEnrolled': 'नामांकित कोर्स',
  'admin.submissions.colDeliverables': 'असाइनमेंट सबमिशन',
  'admin.submissions.colAssessments': 'उत्तीर्ण मूल्यांकन',
  'admin.submissions.colProgressStatus': 'प्रगति स्थिति',
  'admin.submissions.colCertification': 'प्रमाणन',
  'admin.submissions.colCompletionReport': 'पूर्णता रिपोर्ट',
  'admin.submissions.loadingAudits': 'छात्र पूर्णता ऑडिट लोड हो रहे हैं...',
  'admin.submissions.empty100Audits': 'कोई 100% पूर्ण कोर्स रिकॉर्ड नहीं मिला। सभी नामांकित छात्रों को देखने के लिए "केवल 100% पूर्ण दिखाएं" से टिक हटाएं।',
  'admin.submissions.emptySearchAudits': 'खोज से मेल खाने वाला कोई नामांकित छात्र रिकॉर्ड नहीं मिला।',
  'admin.submissions.instructorPrefix': 'प्रशिक्षक: {name}',
  'admin.submissions.noAssignment': 'कोई असाइनमेंट नहीं',
  'admin.submissions.submissionsInline': '{count} सबमिशन',
  'admin.submissions.passedOfTotal': '{passed} / {total} उत्तीर्ण',
  'admin.submissions.noQuizzes': 'कोई क्विज़ नहीं',
  'admin.submissions.avgPrefix': 'औसत:',
  'admin.submissions.pctCompleted': '{pct}% पूर्ण',
  'admin.submissions.readyForApproval': 'स्वीकृति हेतु तैयार',
  'admin.submissions.reviewBtn': 'समीक्षा',
  'admin.submissions.colAssignmentTitle': 'असाइनमेंट शीर्षक',
  'admin.submissions.colSubmittedSolution': 'जमा किया गया समाधान',
  'admin.submissions.colDate': 'तिथि',
  'admin.submissions.colStatusScore': 'स्थिति व स्कोर',
  'admin.submissions.emptySubs': 'अभी तक कोई व्यक्तिगत असाइनमेंट सबमिशन दर्ज नहीं हुआ है।',
  'admin.submissions.attachmentProvided': 'अनुलग्नक संलग्न',
  'admin.submissions.reEvaluate': 'पुनर्मूल्यांकन',
  'admin.submissions.gradeSubmission': 'ग्रेड दें',
  'admin.submissions.auditModalTitle': 'छात्र गतिविधि और प्रमाणपत्र समीक्षा',
  'admin.submissions.auditModalDesc': 'कोर्स पूर्णता रिपोर्ट, जमा असाइनमेंट और प्रमाणपत्र स्वीकृति',
  'admin.submissions.curriculum100Done': '100% पाठ्यक्रम पूर्ण',
  'admin.submissions.progressPct': '{pct}% प्रगति',
  'admin.submissions.printReportBtn': 'रिपोर्ट प्रिंट करें',
  'admin.submissions.downloadPdfBtn': 'PDF डाउनलोड करें',
  'admin.submissions.dossierOrgTitle': 'TAMIL NADU VOLUNTEERS ACADEMY',
  'admin.submissions.dossierReportSubtitle': 'छात्र कोर्स पूर्णता व गतिविधि रिपोर्ट',
  'admin.submissions.dossierSummaryTag': 'TNV Workshop पूर्णता सारांश',
  'admin.submissions.part1Heading': 'भाग 1: छात्र विवरण व नामांकित कोर्स जानकारी',
  'admin.submissions.studentFullName': 'छात्र का पूरा नाम',
  'admin.submissions.emailAddress': 'ईमेल पता',
  'admin.submissions.collegeInstitution': 'कॉलेज / संस्थान',
  'admin.submissions.deptYear': 'विभाग व वर्ष',
  'admin.submissions.enrolledCourse': 'नामांकित कोर्स',
  'admin.submissions.instructorLabel': 'प्रशिक्षक',
  'admin.submissions.part2Heading': 'भाग 2: कोर्स प्रगति सारांश',
  'admin.submissions.assignmentsCompleted': 'पूर्ण असाइनमेंट',
  'admin.submissions.doneCount': '{count} पूर्ण',
  'admin.submissions.practicalSubmitted': '100% प्रैक्टिकल ट्रैक जमा',
  'admin.submissions.assessmentsCompleted': 'पूर्ण मूल्यांकन',
  'admin.submissions.passedCount': '{passed} / {total} उत्तीर्ण',
  'admin.submissions.milestonesVerified': 'सभी माइलस्टोन क्विज़ सत्यापित',
  'admin.submissions.overallProgress': 'कुल प्रगति',
  'admin.submissions.complete100': '100% पूर्ण',
  'admin.submissions.fullCurriculumMet': 'पूर्ण पाठ्यक्रम आवश्यकताएं पूरी हुईं',
  'admin.submissions.part3Heading': 'भाग 3: प्रैक्टिकल असाइनमेंट विवरण व रिपॉजिटरी लिंक',
  'admin.submissions.colModule': 'पाठ्यक्रम मॉड्यूल',
  'admin.submissions.colRepoLink': 'GitHub रिपॉजिटरी / समाधान लिंक',
  'admin.submissions.noAssignmentsRecorded': 'इस कोर्स के लिए कोई असाइनमेंट दर्ज नहीं है।',
  'admin.submissions.repoLinkRecorded': 'रिपॉजिटरी लिंक दर्ज',
  'admin.submissions.completedBadge': 'पूर्ण',
  'admin.submissions.reviewedLabel': 'समीक्षित',
  'admin.submissions.part4Heading': 'भाग 4: मॉड्यूल मूल्यांकन प्रदर्शन व प्रतिशत रिकॉर्ड',
  'admin.submissions.colAssessmentTitle': 'मूल्यांकन शीर्षक',
  'admin.submissions.colPassBenchmark': 'उत्तीर्ण मानदंड',
  'admin.submissions.colPctObtained': 'प्राप्त प्रतिशत',
  'admin.submissions.colVerificationStatus': 'सत्यापन स्थिति',
  'admin.submissions.noQuizzesRecorded': 'इस कोर्स के लिए कोई मूल्यांकन क्विज़ दर्ज नहीं है।',
  'admin.submissions.minPassSuffix': '{pct}% न्यूनतम उत्तीर्ण',
  'admin.submissions.passedUpper': 'उत्तीर्ण',
  'admin.submissions.needsRetakeUpper': 'पुनः प्रयास आवश्यक',
  'admin.submissions.part5Heading': 'भाग 5: प्रमाणन स्वीकृति',
  'admin.submissions.part5Subheading': 'अंतिम समीक्षा व प्रमाणपत्र जारी करना',
  'admin.submissions.certifiedBadge': 'प्रमाणित: {certNumber}',
  'admin.submissions.part5Body': 'छात्र के प्रैक्टिकल असाइनमेंट विवरण, जमा कोडबेस और मॉड्यूल मूल्यांकन प्रतिशत का विश्लेषण करने के बाद प्रशासक सत्यापित करते हैं कि सभी शैक्षणिक पूर्णता मानक उत्कृष्टता से पूरे हो चुके हैं।',
  'admin.submissions.officialCertIssued': 'आधिकारिक प्रमाणपत्र जारी व सत्यापित',
  'admin.submissions.certNoLabel': 'प्रमाणपत्र संख्या:',
  'admin.submissions.issueDateLabel': 'जारी तिथि:',
  'admin.submissions.downloadPdfReportBtn': 'PDF रिपोर्ट डाउनलोड करें',
  'admin.submissions.pendingFinalAuth': 'अंतिम स्वीकृति हेतु प्रमाणन लंबित',
  'admin.submissions.pendingFinalAuthDesc': "छात्र ने 100% कोर्स पूर्ण कर लिया है। आधिकारिक प्रमाणपत्र जारी करने के लिए 'प्रमाणपत्र प्रदान करें' पर क्लिक करें।",
  'admin.submissions.provideCertBtn': 'प्रमाणपत्र प्रदान करें',
  'admin.submissions.reviewedBy': 'समीक्षाकर्ता',
  'admin.submissions.digitalSig': 'डिजिटल सत्यापन हस्ताक्षर: मान्य',
  'admin.submissions.authenticatedBy': 'स्थिति: TNV Academy द्वारा प्रमाणित',
  'admin.submissions.gradeModalTitle': 'असाइनमेंट सबमिशन ग्रेड करें',
  'admin.submissions.gradeModalDesc': 'छात्र के समाधान की समीक्षा करें, अंक दें और प्रतिक्रिया प्रदान करें',
  'admin.submissions.studentLabel': 'छात्र:',
  'admin.submissions.assignmentLabel': 'असाइनमेंट:',
  'admin.submissions.submittedContentLabel': 'जमा सामग्री / रेपो:',
  'admin.submissions.marksMax100Label': 'प्राप्त अंक (अधिकतम: 100) *',
  'admin.submissions.mentorFeedbackLabel': 'मेंटर की लिखित प्रतिक्रिया *',
  'admin.submissions.mentorFeedbackPlaceholder': 'कोड संरचना, टेस्ट कवरेज और डिज़ाइन पर उपयोगी प्रतिक्रिया दें...',
  'admin.submissions.publishMarksBtn': 'अंक व प्रतिक्रिया प्रकाशित करें',
};

export type TranslationKey = keyof AppTranslationDictionary;

export const TRANSLATIONS: Record<SupportedLanguage, AppTranslationDictionary> = {
  en,
  ta,
  te,
  ml,
  hi,
};
