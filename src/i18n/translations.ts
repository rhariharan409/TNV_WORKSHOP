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
};

export type TranslationKey = keyof AppTranslationDictionary;

export const TRANSLATIONS: Record<SupportedLanguage, AppTranslationDictionary> = {
  en,
  ta,
  te,
  ml,
  hi,
};
