import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatLocalizedCourseDuration,
  localizeCourse,
  localizeModule,
  localizeSession,
} from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course, CourseStudentGrade, Module, Session, SessionProgress, Quiz } from '../../types/database';
import { StudentMyGradeCard } from '../../components/student/StudentMyGradeCard';
import { CourseLeaderboardModal } from '../../components/common/CourseLeaderboardModal';
import { CourseTabNav } from '../../components/common/CourseTabNav';
import { RecordedSessionVideoPlayer } from '../../components/student/RecordedSessionVideoPlayer';
import { parseGoogleDriveLink } from '../../lib/utils';
import { Logo } from '../../components/common/Logo';
import { usePageTitle } from '../../hooks/usePageTitle';
import { isCourseDraft } from '../../lib/courseUtils';
import {
  isCourseGradeAwaitingFinalExam,
  isCourseGradeNotStarted,
} from '../../lib/gradingUtils.js';
import {
  ALLOW_ANY_MODULE_ORDER as MODULE_ORDER_FLAG,
  computeCourseCompletionStatus,
  computeModuleCompletionSummary,
} from '../../lib/moduleProgress';

export const ALLOW_ANY_MODULE_ORDER = MODULE_ORDER_FLAG;
import {
  StudentQuizAnswerValue,
  gradeQuizQuestions,
  normalizeQuizQuestion,
  serializeQuizAnswers,
} from '../../lib/quizScoring';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  Layers,
  Video,
  FileText,
  FileDown,
  FileCheck2,
  Check,
  CheckCircle2,
  Circle,
  PlayCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Award,
  GraduationCap,
  Lock,
  Unlock,
  Bookmark,
  ExternalLink,
  HelpCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  CheckSquare,
  AlertTriangle,
  BookOpen,
  MessageSquare,
  Bell,
  Info,
  Send,
  Trophy,
} from 'lucide-react';

// Helper to ensure Quiz / Milestone Assessments are ALWAYS ordered LAST in every module
export const sortModuleSessions = (sessions: Session[]): Session[] => {
  if (!sessions || sessions.length <= 1) return sessions || [];

  const nonQuiz: Session[] = [];
  const quizzes: Session[] = [];

  sessions.forEach((s) => {
    const isQuiz =
      s.session_type === 'quiz' ||
      Boolean(s.description?.includes('"is_quiz":true')) ||
      s.title?.toLowerCase().includes('assessment') ||
      s.title?.toLowerCase().includes('quiz');
    if (isQuiz) {
      quizzes.push(s);
    } else {
      nonQuiz.push(s);
    }
  });

  nonQuiz.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  quizzes.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));

  return [...nonQuiz, ...quizzes];
};

export const CourseView: React.FC = () => {
  const { id: routeId, moduleId: routeModuleId } = useParams<{ id: string; moduleId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [rawCourse, setCourse] = useState<Course | null>(null);
  const [rawModules, setModules] = useState<Module[]>([]);
  const [rawSessionsMap, setSessionsMap] = useState<Record<string, Session[]>>({});
  const course = React.useMemo(
    () => (rawCourse ? localizeCourse(rawCourse, language) : null),
    [rawCourse, language]
  );
  const modules = React.useMemo(
    () => rawModules.map((m) => localizeModule(m, language)),
    [rawModules, language]
  );
  const sessionsMap = React.useMemo(() => {
    const out: Record<string, Session[]> = {};
    Object.entries(rawSessionsMap).forEach(([mId, list]) => {
      out[mId] = (list || []).map((s) => localizeSession(s, language));
    });
    return out;
  }, [rawSessionsMap, language]);
  const [progressList, setProgressList] = useState<SessionProgress[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active navigation selection
  const [activeModuleId, setActiveModuleId] = useState<string>('');
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // Top tabs: curriculum, about, grade, announcements, bookmarks, qa
  const [activeTab, setActiveTab] = useState<'curriculum' | 'about' | 'grade' | 'announcements' | 'bookmarks' | 'qa'>('curriculum');
  const [myGrade, setMyGrade] = useState<CourseStudentGrade | null>(null);
  const [loadingGrade, setLoadingGrade] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [bookmarkedSessionIds, setBookmarkedSessionIds] = useState<Set<string>>(new Set());

  const [activeVideoIndex, setActiveVideoIndex] = useState<number>(0);

  // Locking system: stores module IDs & quiz IDs that student passed with criteria
  const [passedQuizzes, setPassedQuizzes] = useState<Set<string>>(new Set());

  // Interactive Quiz Taking state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, StudentQuizAnswerValue>>({});
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizModalResult, setQuizModalResult] = useState<{
    isOpen: boolean;
    score: number;
    totalMarks: number;
    percentage: number;
    isPassed: boolean;
    passBenchmark: number;
    nextModuleTitle?: string;
    nextModuleId?: string;
  } | null>(null);

  // Final Examination state
  const [courseExam, setCourseExam] = useState<any | null>(null);
  const [examAttempt, setExamAttempt] = useState<any | null>(null);
  const [isExamPassed, setIsExamPassed] = useState<boolean>(false);

  // Load student's grade breakdown for this course
  useEffect(() => {
    if (!course?.id || !user?.id) return;
    setLoadingGrade(true);
    dataProvider
      .getCourseStudentGrades(course.id, user.id)
      .then((rows) => {
        setMyGrade(rows[0] || null);
      })
      .catch(() => setMyGrade(null))
      .finally(() => setLoadingGrade(false));
  }, [course?.id, user?.id, activeTab, isExamPassed]);

  // Assignment submission state
  const [assignmentText, setAssignmentText] = useState('');
  const [assignmentSubmitted, setAssignmentSubmitted] = useState(false);

  // Q&A forum state
  const [newQuestion, setNewQuestion] = useState('');
  const [qaThreads, setQaThreads] = useState<Array<{ id: string; user: string; text: string; time: string; replies: number }>>([]);

  usePageTitle(course?.title);

  // Load course and curriculum
  useEffect(() => {
    // If routeId is missing or literally "undefined", recover automatically
    if (!routeId || routeId === 'undefined') {
      const recoverCourse = async () => {
        try {
          if (user?.id) {
            const enrs = await dataProvider.getStudentCourseEnrollments(user.id);
            if (enrs.length > 0) {
              const targetId = enrs[0].course?.id || enrs[0].course_id;
              if (targetId && targetId !== 'undefined') {
                navigate(`/student/courses/${targetId}`, { replace: true });
                return;
              }
            }
          }
          const allCourses = await dataProvider.getCourses({ publishedOnly: true });
          if (allCourses.length > 0 && allCourses[0].id) {
            navigate(`/student/courses/${allCourses[0].id}`, { replace: true });
            return;
          }
        } catch (err) {
          console.error('Failed to recover course ID:', err);
        }
        navigate('/student/my-courses', { replace: true });
      };
      recoverCourse();
      return;
    }

    const loadData = async () => {
      setIsLoading(true);
      try {
        const isStudentUser = !user || user.role === 'student';
        const rawCoursesList = await dataProvider
          .getCourses(isStudentUser ? { publishedOnly: true } : undefined)
          .catch(() => []);
        const coursesList = isStudentUser
          ? rawCoursesList.filter((c) => !isCourseDraft(c))
          : rawCoursesList;
        let currentCourse: Course | null | undefined = coursesList.find((c) => c.id === routeId || c.slug === routeId);

        if (!currentCourse) {
          const fetchedById = await dataProvider.getCourseById(routeId).catch(() => null);
          if (fetchedById && (!isStudentUser || !isCourseDraft(fetchedById))) {
            currentCourse = fetchedById;
          }
        }

        if (isStudentUser && isCourseDraft(currentCourse)) {
          navigate('/student/available-courses', { replace: true });
          return;
        }

        if (!currentCourse) {
          // If the course couldn't be found, try first published course
          if (coursesList.length > 0) {
            currentCourse = coursesList[0];
          } else {
            setIsLoading(false);
            return;
          }
        }

        setCourse(currentCourse);

        // Fetch modules safely using the resolved course's ID
        let modList: Module[] = [];
        try {
          modList = await dataProvider.getModules(currentCourse.id);
        } catch (mErr) {
          console.error('Failed to load modules:', mErr);
          modList = [];
        }
        setModules(modList);

        // Fetch sessions for all modules (Quizzes always ordered LAST)
        const map: Record<string, Session[]> = {};
        for (const m of modList) {
          try {
            const rawList = await dataProvider.getSessions(m.id);
            map[m.id] = sortModuleSessions(rawList);
          } catch {
            map[m.id] = [];
          }
        }
        setSessionsMap(map);

        // Fetch user progress, quizzes, and course final exam status
        if (user?.id) {
          const [userProg, courseQuizzes, finalExam, examStatus] = await Promise.all([
            dataProvider.getSessionProgress(user.id).catch(() => []),
            dataProvider.getQuizzes(currentCourse.id).catch(() => []),
            dataProvider.getCourseFinalExam(currentCourse.id).catch(() => null),
            dataProvider.getStudentCourseExamStatus(user.id, currentCourse.id).catch(() => null),
          ]);
          setProgressList(userProg);
          setQuizzes(courseQuizzes);
          setCourseExam(finalExam);
          setExamAttempt(examStatus?.latestAttempt || null);
          setIsExamPassed(Boolean(examStatus?.isPassed));

          // Load passed quizzes from localStorage
          const savedPassed = localStorage.getItem(`passed_quizzes_${user.id}_${currentCourse.id}`);
          if (savedPassed) {
            try {
              setPassedQuizzes(new Set(JSON.parse(savedPassed)));
            } catch {}
          }
        }

        // Set default active module and session
        const initialModuleId = routeModuleId || (modList[0]?.id ?? '');
        setActiveModuleId(initialModuleId);

        const initialSessions = map[initialModuleId] || [];
        const querySession = searchParams.get('session');
        const initialSessionId = querySession || (initialSessions[0]?.id ?? '');
        setActiveSessionId(initialSessionId);

        // Expand all modules by default
        const expMap: Record<string, boolean> = {};
        modList.forEach((m) => {
          expMap[m.id] = true;
        });
        setExpandedModules(expMap);
      } catch (err) {
        console.error('Failed to load course view:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [routeId, routeModuleId, user?.id]);

  // ----------------------------------------------------
  // LOCKING SYSTEM COMPUTATION
  // ----------------------------------------------------
  // When ALLOW_ANY_MODULE_ORDER = true, enrolled students can access modules in any order.
  // When ALLOW_ANY_MODULE_ORDER = false, Module N > 0 unlocks only after Module N-1 completes.
  const isModuleUnlocked = (moduleIndex: number, currentProg: SessionProgress[] = progressList): boolean => {
    if (ALLOW_ANY_MODULE_ORDER) {
      return Boolean(course);
    }

    if (moduleIndex === 0) return true;
    const prevModule = modules[moduleIndex - 1];
    if (!prevModule) return true;

    const prevSessions = sessionsMap[prevModule.id] || [];
    if (prevSessions.length === 0) return true;

    // Prerequisite sessions (lectures, readings, assignments)
    const nonQuizSessions = prevSessions.filter(
      (s) =>
        s.session_type !== 'quiz' &&
        !s.description?.includes('"is_quiz":true') &&
        !s.title?.toLowerCase().includes('assessment') &&
        !s.title?.toLowerCase().includes('quiz')
    );
    const prevQuiz = prevSessions.find(
      (s) =>
        s.session_type === 'quiz' ||
        Boolean(s.description?.includes('"is_quiz":true')) ||
        s.title?.toLowerCase().includes('assessment') ||
        s.title?.toLowerCase().includes('quiz')
    );

    // 1. ALL lectures, readings, and assignments in the previous module MUST be completed!
    const allNonQuizCompleted =
      nonQuizSessions.length === 0 ||
      nonQuizSessions.every((s) => currentProg.some((p) => p.session_id === s.id && p.is_completed));

    if (!allNonQuizCompleted) {
      return false;
    }

    // 2. If previous module has a milestone quiz, it MUST also be passed!
    if (prevQuiz) {
      const isQuizPassed =
        passedQuizzes.has(prevModule.id) ||
        passedQuizzes.has(prevQuiz.id) ||
        currentProg.some((p) => p.session_id === prevQuiz.id && p.is_completed);
      return isQuizPassed;
    }

    // 3. If no quiz, completing all sessions unlocks the module
    return true;
  };

  // Helper to get active module index
  const activeModuleIndex = modules.findIndex((m) => m.id === activeModuleId);
  const activeModule = modules[activeModuleIndex] || modules[0];
  const activeSessions = activeModule ? sessionsMap[activeModule.id] || [] : [];
  const activeSession = activeSessions.find((s) => s.id === activeSessionId) || activeSessions[0];
  const isCurrentModuleLocked = !isModuleUnlocked(activeModuleIndex);

  // Fallback on-demand video loader for current session
  useEffect(() => {
    if (!activeSessionId || !activeModuleId) return;

    const currSess = (sessionsMap[activeModuleId] || []).find((s) => s.id === activeSessionId);
    if (!currSess?.drive_url && !currSess?.video_lecture?.drive_url && !currSess?.video_lectures?.length) {
      dataProvider.getVideoBySession(activeSessionId).then((vl) => {
        if (vl && vl.drive_url) {
          setSessionsMap((prev) => {
            const modSessions = prev[activeModuleId] || [];
            return {
              ...prev,
              [activeModuleId]: modSessions.map((s) =>
                s.id === activeSessionId
                  ? {
                      ...s,
                      drive_url: vl.drive_url,
                      video_lecture: vl,
                      video_lectures: [vl],
                      content_data: {
                        video_links: [
                          {
                            id: vl.id,
                            title: vl.title || s.title || 'Lecture Video',
                            url: vl.drive_url,
                            duration_minutes: vl.duration_minutes || 45,
                          },
                        ],
                      },
                    }
                  : s
              ),
            };
          });
        }
      });
    }
  }, [activeSessionId, activeModuleId]);

  // Overall & Per-Module Course Progress
  const allSessions = Object.values(sessionsMap).flat();
  const hasCourseExam = Boolean(courseExam);
  const courseCompletion = computeCourseCompletionStatus({
    modules,
    sessionsByModule: sessionsMap,
    progressList,
    passedQuizzes,
    hasCourseExam,
    isExamPassed,
  });
  const totalSessionsCount = courseCompletion.totalSessionsCount;
  const completedSessionsCount = courseCompletion.completedSessionsCount;
  const allSessionsDone = courseCompletion.allSessionsCompleted;
  const progressPercent = courseCompletion.progressPercent;
  const isCourseCompleted = courseCompletion.canEarnCertificate;

  // Auto-sync course enrollment progress to Supabase
  useEffect(() => {
    if (user?.id && course?.id && progressPercent !== undefined) {
      dataProvider.updateCourseEnrollmentProgress(user.id, course.id, progressPercent, isCourseCompleted);
    }
  }, [user?.id, course?.id, progressPercent, isCourseCompleted]);

  // Toggle module accordion
  const toggleModuleAccordion = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  // Handle selecting a session
  const handleSelectSession = (modId: string, sessId: string, isLocked: boolean) => {
    setActiveModuleId(modId);
    setActiveSessionId(sessId);
    setSearchParams({ module: modId, session: sessId });
    setQuizAnswers({});
    setActiveVideoIndex(0);
    try {
      if (user?.id) {
        const cached = localStorage.getItem(`assignment_sub_${user.id}_${sessId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          setAssignmentText(parsed.text || '');
          setAssignmentSubmitted(true);
        } else {
          setAssignmentText('');
          setAssignmentSubmitted(false);
        }
      }
    } catch {
      setAssignmentText('');
      setAssignmentSubmitted(false);
    }
  };

  const isSessionDone = (sId: string) => progressList.some((p) => p.session_id === sId && p.is_completed);

  // Mark session as completed (does not toggle off if already completed)
  const handleMarkCompleted = async (sessId: string): Promise<SessionProgress[] | undefined> => {
    if (!user?.id || !sessId) return;
    if (isSessionDone(sessId)) return progressList;

    // Optimistically update progressList immediately so progressPercent and module unlocks update right away
    const optimisticProg: SessionProgress[] = (() => {
      const existingIdx = progressList.findIndex((p) => p.session_id === sessId);
      if (existingIdx >= 0) {
        const next = [...progressList];
        next[existingIdx] = { ...next[existingIdx], is_completed: true, completed_at: new Date().toISOString() };
        return next;
      }
      return [
        ...progressList,
        {
          id: `prog-${Date.now()}`,
          student_id: user.id,
          session_id: sessId,
          is_completed: true,
          completed_at: new Date().toISOString(),
          last_accessed_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
      ];
    })();
    setProgressList(optimisticProg);

    try {
      await dataProvider.updateSessionProgress(user.id, sessId, true);
      const updated = await dataProvider.getSessionProgress(user.id);
      if (updated && updated.length > 0) {
        setProgressList(updated);
        return updated;
      }
      return optimisticProg;
    } catch (err: any) {
      console.error('Failed to mark session as completed:', err);
      return optimisticProg;
    }
  };

  // Toggle mark completed
  const handleToggleCompleted = async (sessId: string) => {
    if (!user?.id) return;
    try {
      const newStatus = await dataProvider.toggleSessionCompleted(user.id, sessId);
      const updated = await dataProvider.getSessionProgress(user.id);
      setProgressList(updated);
    } catch (err: any) {
      console.error('Failed to update progress:', err);
    }
  };

  // Toggle bookmark
  const toggleBookmark = (sessId: string) => {
    setBookmarkedSessionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sessId)) next.delete(sessId);
      else next.add(sessId);
      return next;
    });
  };

  // Extract quiz data for active quiz session
  const getSessionQuizData = (sess: Session) => {
    // 1. Check if description has embedded quiz JSON
    if (sess.description && sess.description.includes('"is_quiz":true')) {
      try {
        const parsed = JSON.parse(sess.description);
        const passBenchmark = Number(parsed.passing_percentage) || 50;
        return {
          quiz_title: parsed.quiz_title || sess.title,
          quiz_description: parsed.quiz_description || `Complete this milestone assessment. Minimum ${passBenchmark}% required to unlock the next module.`,
          passing_percentage: passBenchmark,
          time_limit_minutes: parsed.time_limit_minutes || 15,
          questions: (parsed.questions || []).map((q: any, idx: number) => normalizeQuizQuestion(q, idx)),
        };
      } catch {}
    }

    // 2. Check if content_data has quiz details
    if (sess.content_data?.is_quiz || sess.content_data?.questions) {
      const passBenchmark = Number(sess.content_data.passing_percentage) || 50;
      return {
        quiz_title: sess.content_data.quiz_title || sess.title,
        quiz_description: sess.content_data.quiz_description || `Complete this milestone assessment. Minimum ${passBenchmark}% required to unlock the next module.`,
        passing_percentage: passBenchmark,
        time_limit_minutes: sess.content_data.time_limit_minutes || 15,
        questions: (sess.content_data.questions || []).map((q: any, idx: number) => normalizeQuizQuestion(q, idx)),
      };
    }

    // 3. Check quizzes table
    const matched = quizzes.find((q) => q.session_id === sess.id || q.module_id === sess.module_id);
    if (matched && matched.questions && matched.questions.length > 0) {
      const passBenchmark = Number(matched.passing_percentage) || 50;
      return {
        quiz_title: matched.title,
        quiz_description: matched.description || `Complete this milestone assessment. Minimum ${passBenchmark}% required to unlock the next module.`,
        passing_percentage: passBenchmark,
        time_limit_minutes: matched.time_limit_minutes || 15,
        questions: matched.questions.map((q: any, idx: number) => normalizeQuizQuestion(q, idx)),
      };
    }

    // 4. Fallback standard curriculum quiz questions
    return {
      quiz_title: `${sess.title} Assessment`,
      quiz_description: 'Complete this comprehensive assessment to test your mastery. Minimum 50% required to unlock the next module.',
      passing_percentage: 50,
      time_limit_minutes: 15,
      questions: [
        {
          id: 'q1',
          question_text: `What is the fundamental architectural principle introduced in ${activeModule?.title || 'this module'}?`,
          options: [
            'Systematic modular decomposition and standardized interfaces',
            'Arbitrary global memory mutation without locks',
            'Unsynchronized peer process execution',
            'Monolithic non-extensible control flow',
          ],
          correct_option_index: 0,
          marks: 1,
        },
        {
          id: 'q2',
          question_text: 'Which practice ensures optimal performance and maintainability?',
          options: [
            'Adhering to verified architectural standards and thorough automated testing',
            'Skipping verification protocols in production',
            'Hardcoding dynamic system parameters',
            'Bypassing row-level security checks',
          ],
          correct_option_index: 0,
          marks: 1,
        },
        {
          id: 'q3',
          question_text: 'What is the recommended approach for handling state transitions?',
          options: [
            'Deterministic state machines with validated input boundaries',
            'Uncontrolled side-effects in render loops',
            'Shared mutable global pointers',
            'Discarding error acknowledgments',
          ],
          correct_option_index: 0,
          marks: 1,
        },
      ],
    };
  };

  const toggleQuizCheckbox = (questionId: string, optIdx: number) => {
    setQuizAnswers((prev) => {
      const existing = Array.isArray(prev[questionId]) ? (prev[questionId] as number[]) : [];
      const next = existing.includes(optIdx)
        ? existing.filter((i) => i !== optIdx)
        : [...existing, optIdx].sort((a, b) => a - b);
      return { ...prev, [questionId]: next };
    });
  };

  // Submit quiz and grade
  const handleQuizSubmit = async (sess: Session, quizData: any) => {
    setIsSubmittingQuiz(true);
    const questions = (quizData.questions || []).map((q: any, idx: number) =>
      normalizeQuizQuestion(q, idx)
    );
    const graded = gradeQuizQuestions(questions, quizAnswers);
    const earnedScore = graded.score;
    const totalMarks = graded.totalMarks;
    const passBenchmark = Number(quizData.passing_percentage) || 50;
    const percentage = graded.percentage;
    const isPassed = percentage >= passBenchmark;

    if (user?.id) {
      try {
        localStorage.setItem(
          `quiz_score_${user.id}_${sess.id}`,
          JSON.stringify({
            session_id: sess.id,
            module_id: sess.module_id,
            title: sess.title,
            score: earnedScore,
            total_marks: totalMarks,
            percentage,
            isPassed,
            submitted_at: new Date().toISOString(),
          })
        );
      } catch (e) {
        console.warn('Failed to cache quiz score', e);
      }

      try {
        await dataProvider.submitQuiz(
          sess.id,
          user.id,
          serializeQuizAnswers(questions, quizAnswers)
        );
      } catch (e) {
        console.warn('submitQuiz server sync fallback:', e);
      }

      if (isPassed) {
        // Mark session as complete
        await dataProvider.toggleSessionCompleted(user.id, sess.id);
        const updatedProg = await dataProvider.getSessionProgress(user.id);
        setProgressList(updatedProg);

        // Record passed module
        const newPassed = new Set(passedQuizzes);
        newPassed.add(sess.module_id);
        newPassed.add(sess.id);
        setPassedQuizzes(newPassed);
        localStorage.setItem(`passed_quizzes_${user.id}_${course?.id}`, JSON.stringify([...newPassed]));
      }
    }

    const currentModIdx = modules.findIndex((m) => m.id === sess.module_id);
    const nextMod = currentModIdx >= 0 && currentModIdx < modules.length - 1 ? modules[currentModIdx + 1] : null;

    setQuizModalResult({
      isOpen: true,
      score: earnedScore,
      totalMarks,
      percentage,
      isPassed,
      passBenchmark,
      nextModuleTitle: nextMod ? nextMod.title : undefined,
      nextModuleId: nextMod ? nextMod.id : undefined,
    });
    setIsSubmittingQuiz(false);
  };

  // Next session navigation
  const handleNavigateNext = async () => {
    let currentProg = progressList;
    if (activeSession) {
      const isQuiz =
        activeSession.session_type === 'quiz' ||
        Boolean(activeSession.description?.includes('"is_quiz":true')) ||
        activeSession.title?.toLowerCase().includes('assessment') ||
        activeSession.title?.toLowerCase().includes('quiz') ||
        quizzes.some((q) => q.session_id === activeSession.id);

      const isAssignment =
        activeSession.session_type === 'assignment' ||
        Boolean(activeSession.title && activeSession.title.toLowerCase().includes('assignment')) ||
        Boolean(activeSession.title && activeSession.title.toLowerCase().includes('project')) ||
        Boolean(activeSession.title && activeSession.title.toUpperCase().includes('CREATE AN HTML'));

      // Mark video, lesson, document, link sessions completed before advancing
      if (!isQuiz && !isAssignment) {
        const res = await handleMarkCompleted(activeSession.id);
        if (res) {
          currentProg = res;
        }
      }
    }

    const curIdx = activeSessions.findIndex((s) => s.id === activeSession?.id);
    if (curIdx < activeSessions.length - 1) {
      const nextSess = activeSessions[curIdx + 1];
      handleSelectSession(activeModuleId, nextSess.id, false);
    } else {
      // Jump to next module if unlocked
      const nextModIdx = activeModuleIndex + 1;
      if (nextModIdx < modules.length && isModuleUnlocked(nextModIdx, currentProg)) {
        const nextMod = modules[nextModIdx];
        const nextModSessions = sessionsMap[nextMod.id] || [];
        if (nextModSessions.length > 0) {
          handleSelectSession(nextMod.id, nextModSessions[0].id, false);
        }
      }
    }
  };

  // Previous session navigation
  const handleNavigatePrev = () => {
    const curIdx = activeSessions.findIndex((s) => s.id === activeSession?.id);
    if (curIdx > 0) {
      const prevSess = activeSessions[curIdx - 1];
      handleSelectSession(activeModuleId, prevSess.id, false);
    } else if (activeModuleIndex > 0) {
      const prevMod = modules[activeModuleIndex - 1];
      const prevModSessions = sessionsMap[prevMod.id] || [];
      if (prevModSessions.length > 0) {
        handleSelectSession(prevMod.id, prevModSessions[prevModSessions.length - 1].id, false);
      }
    }
  };

  if (isLoading) {
    return (
      <div data-portal="student" className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="max-w-5xl mx-auto py-24 text-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-t-transparent mx-auto"></div>
          <p className="text-xs text-slate-500 font-extrabold uppercase tracking-wider">
            {t('student.courseView.initEnv')}
          </p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div data-portal="student" className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md mx-auto py-24 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t('student.courseView.notFoundTitle')}</h2>
          <p className="text-xs text-slate-500">
            {t('student.courseView.notFoundDesc')}
          </p>
          <Button variant="primary" size="sm" onClick={() => navigate('/student/my-courses')}>
            {t('student.courseView.returnMyCourses')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div data-portal="student" className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-16">
      {/* ======================================================== */}
      {/* 1. TOP TNV ACADEMY HEADER BAR (100% Full-Screen View) */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3 xl:gap-4">
          {/* Left: Branding & Course Title */}
          <div className="flex items-center gap-4 min-w-0">
            {/* TNV Academy Logo Badge */}
            <div className="flex items-center gap-2.5 border-r border-slate-200 dark:border-slate-800 pr-4 shrink-0">
              <Logo variant="mark" size="sm" />
              <div className="flex flex-col items-start leading-tight">
                <span className="text-xs font-black tracking-tight text-brand-600 dark:text-brand-400">
                  {t('student.courseView.academyBadge')}
                </span>
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {t('student.courseView.learningPortal')}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <Link
                  to="/student/my-courses"
                  className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 inline-flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 gap-1 font-bold text-xs shrink-0"
                  title={t('student.courseView.returnMyCourses')}
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {course.title}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400 mt-0.5">
                <span>{t('student.courseView.instructorLine', { name: course.instructor_name || t('role.instructor') })}</span>
                {modules.length > 0 && (
                  <>
                    <span>•</span>
                    <span className="font-semibold text-brand-600 dark:text-brand-400">
                      {t('student.courseView.modulesProgressLine', {
                        done: courseCompletion.completedModulesCount,
                        total: courseCompletion.requiredModulesCount || modules.length,
                        pct: progressPercent,
                        sessDone: completedSessionsCount,
                        sessTotal: totalSessionsCount,
                      })}
                    </span>
                  </>
                )}
                {isCourseCompleted && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> {t('student.courseView.courseCompletedBadge')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Top Navigation Tabs (Scrollbar-Free with More Menu) */}
          <div className="w-full xl:w-auto xl:max-w-[60%] min-w-0">
            <CourseTabNav
              activeKey={activeTab}
              onSelect={(key) => {
                if (key === 'leaderboard') {
                  setIsLeaderboardOpen(true);
                  return;
                }
                setActiveTab(key as any);
              }}
              items={[
                { key: 'curriculum', label: t('student.courseView.lectures'), icon: BookOpen },
                { key: 'about', label: t('student.courseView.aboutCourse'), icon: Info },
                {
                  key: 'grade',
                  label: myGrade
                    ? isCourseGradeAwaitingFinalExam(myGrade)
                      ? `${t('student.courseView.myGrade')}`
                      : isCourseGradeNotStarted(myGrade)
                      ? t('student.courseView.myGrade')
                      : `${t('student.courseView.myGrade')} (${myGrade.grade_letter})`
                    : t('student.courseView.myGrade'),
                  icon: Award,
                },
                { key: 'announcements', label: t('student.courseView.announcements'), icon: Bell },
                {
                  key: 'bookmarks',
                  label: `${t('student.courseView.bookmarks')} (${bookmarkedSessionIds.size})`,
                  icon: Bookmark,
                },
                { key: 'qa', label: t('student.courseView.qa'), icon: MessageSquare },
                { key: 'leaderboard', label: t('student.courseView.leaderboardTab'), icon: Trophy, variant: 'accent' },
              ]}
            />
          </div>
        </div>

        {/* Progress Bar under Top Header (hidden when 0 modules) */}
        {modules.length > 0 && (
          <div className="sp-progress-track w-full bg-slate-100 dark:bg-slate-800 h-1">
            <div
              className="sp-progress-fill bg-brand-600 h-1"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Final Exam Status Banner (Shown ONLY if admin created exam for this course) */}
        {hasCourseExam && allSessionsDone && !isExamPassed && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
              <GraduationCap className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('student.courseView.unlockFinalExamBanner', { done: completedSessionsCount, total: totalSessionsCount })}</span>
            </div>
            <Link to="/student/examinations">
              <Button size="sm" variant="primary" leftIcon={<GraduationCap className="w-3.5 h-3.5" />} className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold shadow-xs">
                {t('student.courseView.finalExam')}
              </Button>
            </Link>
          </div>
        )}
        {hasCourseExam && allSessionsDone && isExamPassed && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('student.courseView.completedFinalExamBanner', { scoreText: examAttempt ? ` (${examAttempt.score}/${examAttempt.total_marks} — ${examAttempt.percentage}%)` : '' })}</span>
            </div>
            <Link to="/student/certificates">
              <Button size="sm" variant="primary" leftIcon={<Award className="w-3.5 h-3.5" />} className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-xs">
                {t('student.dashboard.viewCertificate')}
              </Button>
            </Link>
          </div>
        )}
      </header>

      {/* ======================================================== */}
      {/* 2. MAIN LEARNING ENVIRONMENT LAYOUT (100% Full Width Screen) */}
      {/* ======================================================== */}
      <main className="w-full px-4 sm:px-6 lg:px-8 pt-5">
        {/* Render Secondary Tabs (About, My Grade, Announcements, Bookmarks, QA) */}
        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <Card className="p-8 space-y-6">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {t('student.courseView.aboutHeading', { title: course.title })}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {course.description || t('student.courseView.aboutDefaultDesc')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold">{t('student.courses.durationLabel')}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">{formatLocalizedCourseDuration(course, '—', t)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">{t('role.instructor')}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">{course.instructor_name || t('role.instructor')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">{t('student.courseView.completionReq')}</span>
                  <span className="font-extrabold text-brand-600">{t('student.courseView.allModulesAssessments')}</span>
                </div>
              </div>
            </Card>
            <StudentMyGradeCard grade={myGrade} isLoading={loadingGrade} />
          </div>
        )}

        {activeTab === 'grade' && (
          <div className="max-w-4xl mx-auto">
            <StudentMyGradeCard grade={myGrade} isLoading={loadingGrade} />
          </div>
        )}

        {activeTab === 'announcements' && (
          <Card className="p-8 max-w-4xl mx-auto space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-brand-600" /> {t('student.courseView.announcementsHeading')}
            </h2>
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-2xl bg-brand-50/50 dark:bg-brand-950/20 border border-brand-200 dark:border-brand-900 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-brand-900 dark:text-brand-300">
                  <span>{t('student.courseView.welcomeTitle', { title: course.title })}</span>
                  <span className="text-[11px] text-slate-400 font-normal">{t('student.courseView.activeTerm')}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('student.courseView.welcomeBody')}
                </p>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'bookmarks' && (
          <Card className="p-8 max-w-4xl mx-auto space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-brand-600" /> {t('student.courseView.bookmarksHeading')}
            </h2>
            {bookmarkedSessionIds.size === 0 ? (
              <p className="text-xs text-slate-400 italic py-6 text-center">
                {t('student.courseView.noBookmarks')}
              </p>
            ) : (
              <div className="space-y-2">
                {allSessions
                  .filter((s) => bookmarkedSessionIds.has(s.id))
                  .map((s) => (
                    <div
                      key={s.id}
                      onClick={() => {
                        setActiveTab('curriculum');
                        handleSelectSession(s.module_id, s.id, false);
                      }}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{s.title}</span>
                      <Button variant="outline" size="sm">{t('student.courseView.openLecture')}</Button>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        )}

        {activeTab === 'qa' && (
          <Card className="p-8 max-w-4xl mx-auto space-y-6">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-brand-600" /> {t('student.courseView.qaHeading')}
            </h2>

            <div className="space-y-2">
              <textarea
                rows={3}
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder={t('student.courseView.qaPlaceholder')}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white"
              />
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!newQuestion.trim()}
                  onClick={() => {
                    setQaThreads((prev) => [
                      {
                        id: String(Date.now()),
                        user: `${user?.full_name || t('role.student')} (${t('shared.leaderboard.youBadge')})`,
                        text: newQuestion,
                        time: t('student.courseView.justNow'),
                        replies: 0,
                      },
                      ...prev,
                    ]);
                    setNewQuestion('');
                  }}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  {t('student.courseView.postQuestion')}
                </Button>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              {qaThreads.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  {t('student.courseView.noQuestions')}
                </p>
              ) : (
                qaThreads.map((thread) => (
                  <div key={thread.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 space-y-1 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                      <span>{thread.user}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{thread.time}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{thread.text}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        {/* PRIMARY SPLIT VIEW: CURRICULUM ACCORDION (LEFT) & CONTENT VIEWER (RIGHT) */}
        {activeTab === 'curriculum' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ======================================================== */}
            {/* LEFT COLUMN: CURRICULUM SYLLABUS DRAWER */}
            {/* ======================================================== */}
            <div className="order-2 lg:order-1 lg:col-span-4 xl:col-span-3 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden sticky top-20">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-brand-600" />
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                      {t('student.courseView.curriculumHeading')}
                    </h2>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {t('student.courseView.modulesDoneBadge', { done: courseCompletion.completedModulesCount, total: modules.length })}
                  </Badge>
                </div>

                {/* Modules & Sessions Tree */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[calc(100vh-220px)] overflow-y-auto">
                  {modules.map((mod, modIdx) => {
                    const isUnlocked = isModuleUnlocked(modIdx);
                    const sessions = sessionsMap[mod.id] || [];
                    const isExpanded = !!expandedModules[mod.id];
                    const modSummary = computeModuleCompletionSummary(mod, sessions, progressList, passedQuizzes);
                    const isModCompleted = modSummary.isCompleted;
                    const modDurationMins = sessions.reduce(
                      (sum, s) => sum + (Number(s.duration_minutes) || 0),
                      0
                    );
                    const modStatusText = isModCompleted
                      ? t('status.completed')
                      : modSummary.completedSessions > 0
                      ? t('status.in_progress')
                      : t('status.not_started');
                    const modStatusClasses = isModCompleted
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : modSummary.completedSessions > 0
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                    const modCtaLabel = isModCompleted
                      ? t('common.review')
                      : modSummary.completedSessions > 0
                      ? t('common.resume')
                      : t('common.start');

                    return (
                      <div key={mod.id}>
                        {/* Module Header Bar */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => toggleModuleAccordion(mod.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleModuleAccordion(mod.id);
                            }
                          }}
                          className={`hover-row group p-3.5 grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2.5 cursor-pointer select-none ${
                            !isUnlocked
                              ? 'bg-slate-100/50 dark:bg-slate-900/40 text-slate-400'
                              : activeModuleId === mod.id
                              ? 'bg-brand-50/60 dark:bg-brand-950/30 border-l-[3px] border-l-[#1B6B3A]'
                              : ''
                          }`}
                        >
                          {/* Column 1: Module Number / Lock / Complete */}
                          {!isUnlocked ? (
                            <div className="p-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-500 shrink-0 justify-self-center">
                              <Lock className="w-3.5 h-3.5" />
                            </div>
                          ) : isModCompleted ? (
                            <div className="p-1 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-600 shrink-0 justify-self-center">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                          ) : (
                            <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-extrabold text-[11px] shrink-0 justify-self-center">
                              {String(modIdx + 1).padStart(2, '0')}
                            </span>
                          )}

                          {/* Column 2: Semibold Module Title + Metadata */}
                          <div className="min-w-0">
                            <h3
                              className={`hover-row-title text-xs font-semibold leading-snug ${
                                !isUnlocked
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {mod.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px]">
                              <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                {modDurationMins > 0 ? `${modDurationMins}m` : `${sessions.length}`}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded-full font-semibold ${modStatusClasses}`}>
                                {!isUnlocked ? t('student.courseView.lockedPrevModule') : modStatusText}
                              </span>
                              {isUnlocked && (
                                <span className="hover-row-cta text-[10px] font-bold text-[#1B6B3A] dark:text-[#5FD396]">
                                  {modCtaLabel} →
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 text-slate-400">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </div>
                        </div>

                        {/* Module Sessions Accordion Content */}
                        {isExpanded && (
                          <div className="bg-slate-50/40 dark:bg-slate-900/60 divide-y divide-slate-100 dark:divide-slate-800/40 pl-2 sm:pl-3">
                            {sessions.length === 0 ? (
                              <div className="p-3 text-[11px] text-slate-400 italic">
                                {t('student.courseView.noModuleSessions')}
                              </div>
                            ) : (
                              sessions.map((sess, sIdx) => {
                                const isDone = isSessionDone(sess.id);
                                const isSelected = activeSessionId === sess.id && activeModuleId === mod.id;
                                const isQuiz =
                                  sess.session_type === 'quiz' ||
                                  (sess.description && sess.description.includes('"is_quiz":true'));
                                const isAsn = sess.session_type === 'assignment';
                                const isDoc =
                                  sess.session_type === 'document' ||
                                  (sess.session_type === 'reading' && !isQuiz);
                                const isVid =
                                  sess.session_type === 'video' ||
                                  sess.session_type === 'lecture' ||
                                  (!isQuiz && !isAsn && !isDoc);
                                const sessStatusText = isDone
                                  ? t('status.completed')
                                  : isSelected
                                  ? t('status.in_progress')
                                  : t('status.not_started');
                                const sessCta = isDone
                                  ? t('common.review')
                                  : isSelected
                                  ? t('common.resume')
                                  : t('common.start');

                                return (
                                  <div
                                    key={sess.id}
                                    role="button"
                                    tabIndex={isUnlocked ? 0 : -1}
                                    onClick={() => handleSelectSession(mod.id, sess.id, !isUnlocked)}
                                    onKeyDown={(e) => {
                                      if (isUnlocked && (e.key === 'Enter' || e.key === ' ')) {
                                        e.preventDefault();
                                        handleSelectSession(mod.id, sess.id, !isUnlocked);
                                      }
                                    }}
                                    className={`hover-row group py-2.5 px-3 grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 cursor-pointer text-xs ${
                                      isSelected
                                        ? 'bg-emerald-50/70 dark:bg-emerald-950/35 text-[#0F3D22] dark:text-white font-bold border-l-[3px] border-l-[#1B6B3A]'
                                        : 'text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {/* Status Icon */}
                                    <span className="shrink-0 justify-self-center">
                                      {!isUnlocked ? (
                                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                                      ) : isDone ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                      ) : isSelected ? (
                                        <PlayCircle className="w-4 h-4 text-[#1B6B3A]" />
                                      ) : (
                                        <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                                      )}
                                    </span>

                                    {/* Title + Type + Status */}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="shrink-0 text-slate-400">
                                          {isQuiz && <HelpCircle className="w-3.5 h-3.5 text-purple-600" />}
                                          {isAsn && <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />}
                                          {isDoc && <FileDown className="w-3.5 h-3.5 text-sky-600" />}
                                          {isVid && <Video className="w-3.5 h-3.5 text-brand-600" />}
                                        </span>
                                        <span className="hover-row-title text-xs font-semibold leading-snug">
                                          {sIdx + 1}. {sess.title}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px]">
                                        <span className="font-mono text-slate-400 tabular-nums">
                                          {sess.duration_minutes ? `${sess.duration_minutes}m` : '45m'}
                                        </span>
                                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                                          • {sessStatusText}
                                        </span>
                                        {isUnlocked && (
                                          <span className="hover-row-cta font-bold text-[#1B6B3A] dark:text-[#5FD396]">
                                            • {sessCta}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Bookmark indicator */}
                                    {bookmarkedSessionIds.has(sess.id) && (
                                      <Bookmark className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Final Exam Section in Sidebar (shown ONLY if admin created exam for this course) */}
                {hasCourseExam && (
                  <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                        <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                          {t('student.courseView.courseFinalExam')}
                        </span>
                      </div>
                      {isExamPassed && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {t('status.approved')}
                        </span>
                      )}
                    </div>

                    {allSessionsDone ? (
                      isExamPassed ? (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {t('student.courseView.finalExamCompletedLine', { score: examAttempt?.score ?? 0, total: examAttempt?.total_marks ?? 0, pct: examAttempt?.percentage ?? 0 })}
                          </p>
                          <Link to="/student/certificates" className="block">
                            <Button variant="primary" size="sm" className="w-full text-xs font-bold bg-emerald-600 hover:bg-emerald-700" leftIcon={<Award className="w-3.5 h-3.5" />}>
                              {t('student.dashboard.viewCertificate')}
                            </Button>
                          </Link>
                        </div>
                      ) : (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t('student.courseView.unlockFinalExamSide')}
                          </p>
                          <Link to="/student/examinations" className="block">
                            <Button variant="primary" size="sm" className="w-full text-xs font-bold" leftIcon={<GraduationCap className="w-3.5 h-3.5" />}>
                              {t('student.courseView.finalExam')}
                            </Button>
                          </Link>
                        </div>
                      )
                    ) : (
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('student.courseView.completeAllToUnlockExam', { total: totalSessionsCount })}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ======================================================== */}
            {/* RIGHT COLUMN: MAIN CONTENT VIEWER (Full Width Theater View) */}
            {/* ======================================================== */}
            <div className="order-1 lg:order-2 lg:col-span-8 xl:col-span-9 space-y-5">
              {/* If Current Module is LOCKED */}
              {isCurrentModuleLocked ? (
                <Card className="p-12 text-center space-y-4 border-2 border-dashed border-amber-300 dark:border-amber-900 bg-amber-50/30 dark:bg-amber-950/20">
                  <div className="h-14 w-14 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
                    <Lock className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {t('student.courseView.moduleLockedTitle')}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                    {t('student.courseView.moduleLockedBody')}
                  </p>
                  <div className="pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const prevModIdx = Math.max(0, activeModuleIndex - 1);
                        const prevMod = modules[prevModIdx];
                        const prevSessions = sessionsMap[prevMod.id] || [];
                        const prevQuiz = prevSessions.find(
                          (s) => s.session_type === 'quiz' || (s.description && s.description.includes('"is_quiz":true'))
                        );
                        if (prevQuiz) {
                          handleSelectSession(prevMod.id, prevQuiz.id, false);
                        } else if (prevSessions.length > 0) {
                          handleSelectSession(prevMod.id, prevSessions[0].id, false);
                        }
                      }}
                    >
                      {t('student.courseView.takePrevQuizBtn')}
                    </Button>
                  </div>
                </Card>
              ) : activeSession ? (
                (() => {
                  const isQuizSession =
                    activeSession.session_type === 'quiz' ||
                    Boolean(activeSession.description?.includes('"is_quiz":true'));

                  const isAssignmentSession =
                    activeSession.session_type === 'assignment' ||
                    Boolean(activeSession.title && activeSession.title.toLowerCase().includes('assignment')) ||
                    Boolean(activeSession.title && activeSession.title.toLowerCase().includes('project')) ||
                    Boolean(activeSession.title && activeSession.title.toUpperCase().includes('CREATE AN HTML'));

                  const isDocSession =
                    !isQuizSession &&
                    !isAssignmentSession &&
                    (activeSession.session_type === 'document' ||
                     activeSession.session_type === 'reading' ||
                     activeSession.session_type === 'lesson' ||
                     activeSession.session_type === 'link');

                  // STRICT: Only genuine video sessions can render lecture videos
                  const isVideoSession =
                    !isQuizSession &&
                    !isAssignmentSession &&
                    !isDocSession &&
                    (activeSession.session_type === 'video' ||
                     activeSession.session_type === 'lecture' ||
                     Boolean(activeSession.content_data?.video_links && activeSession.content_data.video_links.length > 0));

                  // ========================================================
                  // 1. PRIORITY 1: LECTURE VIDEOS (Strictly for video sessions)
                  // ========================================================
                  const allSessionVideos: Array<{ id: string; title: string; url: string; duration_minutes?: number }> = [];

                  if (isVideoSession) {
                    // From content_data.video_links
                    if (activeSession.content_data?.video_links && Array.isArray(activeSession.content_data.video_links)) {
                      activeSession.content_data.video_links.forEach((v: any, idx: number) => {
                        if (v && v.url && typeof v.url === 'string' && v.url.trim() && !allSessionVideos.some((x) => x.url === v.url.trim())) {
                          allSessionVideos.push({
                            id: v.id || `v-${idx}`,
                            title: v.title || `Part ${idx + 1}: Lecture Video`,
                            url: v.url.trim(),
                            duration_minutes: v.duration_minutes || activeSession.duration_minutes || 45,
                          });
                        }
                      });
                    }

                    // From video_lectures table rows
                    if (activeSession.video_lectures && Array.isArray(activeSession.video_lectures)) {
                      activeSession.video_lectures.forEach((vl: any, idx: number) => {
                        if (vl && vl.drive_url && vl.drive_url.trim() && !allSessionVideos.some((x) => x.url === vl.drive_url.trim())) {
                          allSessionVideos.push({
                            id: vl.id || `vl-${idx}`,
                            title: vl.title || `Part ${idx + 1}: Video Lecture`,
                            url: vl.drive_url.trim(),
                            duration_minutes: vl.duration_minutes || activeSession.duration_minutes || 45,
                          });
                        }
                      });
                    }

                    // From video_lecture primary object
                    if (activeSession.video_lecture?.drive_url && !allSessionVideos.some((x) => x.url === activeSession.video_lecture!.drive_url.trim())) {
                      allSessionVideos.push({
                        id: 'vl-primary',
                        title: activeSession.video_lecture.title || activeSession.title || 'Main Lecture Video',
                        url: activeSession.video_lecture.drive_url.trim(),
                        duration_minutes: activeSession.video_lecture.duration_minutes || activeSession.duration_minutes || 45,
                      });
                    }

                    // From drive_url
                    if (activeSession.drive_url && activeSession.drive_url.trim()) {
                      const u = activeSession.drive_url.trim();
                      if (!u.includes('/folders/') && !allSessionVideos.some((x) => x.url === u)) {
                        allSessionVideos.push({
                          id: 'primary-drive',
                          title: activeSession.title || 'Main Lecture Video',
                          url: u,
                          duration_minutes: activeSession.duration_minutes || 45,
                        });
                      }
                    }

                    // From description if JSON with video_links
                    if (activeSession.description && activeSession.description.startsWith('{')) {
                      try {
                        const parsed = JSON.parse(activeSession.description);
                        if (parsed.video_links && Array.isArray(parsed.video_links)) {
                          parsed.video_links.forEach((v: any, idx: number) => {
                            if (v.url && !allSessionVideos.some((x) => x.url === v.url.trim())) {
                              allSessionVideos.push({
                                id: v.id || `desc-v-${idx}`,
                                title: v.title || `Part ${idx + 1}: Video Lecture`,
                                url: v.url.trim(),
                                duration_minutes: v.duration_minutes || 45,
                              });
                            }
                          });
                        }
                      } catch {}
                    }
                  }

                  const hasVideos = allSessionVideos.length > 0;
                  const currentVideo = allSessionVideos[activeVideoIndex] || allSessionVideos[0];

                  // ========================================================
                  // 2. PRIORITY 2: LESSON NOTES & SYLLABUS CONTENT
                  // ========================================================
                  let sessionNotes = '';
                  if (activeSession.content_data?.notes && typeof activeSession.content_data.notes === 'string' && activeSession.content_data.notes.trim()) {
                    sessionNotes = activeSession.content_data.notes.trim();
                  } else if (activeSession.content_data?.content && typeof activeSession.content_data.content === 'string' && activeSession.content_data.content.trim()) {
                    sessionNotes = activeSession.content_data.content.trim();
                  } else if (
                    activeSession.description &&
                    typeof activeSession.description === 'string' &&
                    !activeSession.description.trim().startsWith('{') &&
                    !activeSession.description.includes('"is_quiz":true') &&
                    activeSession.description.trim()
                  ) {
                    sessionNotes = activeSession.description.trim();
                  }
                  const hasNotes = Boolean(sessionNotes);

                  // ========================================================
                  // 3. PRIORITY 3: DRIVE RESOURCES & HANDOUTS
                  // Strictly shown ONLY if a real resource guide was provided by the admin!
                  // Quizzes & Assignments NEVER show fake reference document cards.
                  // ========================================================
                  const resourceLinks: Array<{ id: string; title: string; url: string; description?: string }> = [];

                  // 1. Google Drive shared folder (only if valid folder link and NOT a quiz)
                  if (!isQuizSession && activeSession.drive_folder_url && activeSession.drive_folder_url.trim()) {
                    const fUrl = activeSession.drive_folder_url.trim();
                    if (fUrl.includes('/folders/') || fUrl.includes('drive.google.com')) {
                      resourceLinks.push({
                        id: 'folder-resource',
                        title: t('student.courseView.driveFolderTitle'),
                        url: fUrl,
                        description: t('student.courseView.driveFolderDesc'),
                      });
                    }
                  }

                  // 2. Real Document / Handout URL (ONLY if this is genuinely a document/reading session)
                  if (isDocSession && !isQuizSession && !isAssignmentSession && activeSession.drive_url && activeSession.drive_url.trim()) {
                    const u = activeSession.drive_url.trim();
                    const isUsedAsVideo = allSessionVideos.some((v) => v.url === u);
                    if (!isUsedAsVideo && u.length > 10) {
                      resourceLinks.push({
                        id: 'doc-drive-resource',
                        title: `${activeSession.title} ${t('student.courseView.docHandoutSuffix')}`,
                        url: u,
                        description: t('student.courseView.docHandoutDesc'),
                      });
                    }
                  }

                  // 3. Supplementary learning materials explicitly added by the admin
                  if (activeSession.learning_materials && Array.isArray(activeSession.learning_materials)) {
                    activeSession.learning_materials.forEach((mat: any, idx: number) => {
                      const u = mat.file_url || mat.external_link;
                      if (u && typeof u === 'string' && u.trim().length > 10 && !resourceLinks.some((r) => r.url === u.trim())) {
                        resourceLinks.push({
                          id: mat.id || `mat-${idx}`,
                          title: mat.title || `Resource Guide ${idx + 1}`,
                          url: u.trim(),
                          description: mat.description || 'Official learning resource guide provided by instructor',
                        });
                      }
                    });
                  }

                  const hasResources = resourceLinks.length > 0;

                  // ========================================================
                  // 4. ASSESSMENT & ASSIGNMENT FLAGS
                  // ========================================================
                  const hasQuiz =
                    isQuizSession ||
                    quizzes.some((q) => q.session_id === activeSession.id);
                  const hasAssignment = isAssignmentSession;

                  const hasAnyContent = hasVideos || hasNotes || hasResources || hasQuiz || hasAssignment;

                  return (
                    <div className="space-y-6">
                      {/* Session Header Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 shrink-0">
                            {hasQuiz ? (
                              <HelpCircle className="w-5 h-5" />
                            ) : hasAssignment ? (
                              <FileCheck2 className="w-5 h-5" />
                            ) : isDocSession ? (
                              <FileDown className="w-5 h-5" />
                            ) : (
                              <Video className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                                {t('student.courseView.moduleSessionLine', { mod: activeModuleIndex + 1, sess: activeSessions.findIndex((s) => s.id === activeSession.id) + 1 })}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">•</span>
                              <span className="text-[11px] text-slate-400 font-semibold">
                                {activeSession.duration_minutes || 45} Mins
                              </span>
                            </div>
                            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                              {activeSession.title}
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            onClick={() => toggleBookmark(activeSession.id)}
                            className={`p-2 rounded-xl transition-colors ${
                              bookmarkedSessionIds.has(activeSession.id)
                                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100'
                            }`}
                            title={bookmarkedSessionIds.has(activeSession.id) ? t('student.courseView.removeBookmark') : t('student.courseView.bookmarkSession')}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${bookmarkedSessionIds.has(activeSession.id) ? 'fill-amber-500' : ''}`}
                            />
                          </button>

                          {/* Read-Only Status Indicator */}
                          {isSessionDone(activeSession.id) ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-extrabold text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('student.courseView.completed')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs">
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                              {t('status.in_progress')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* ======================================================== */}
                      {/* PRIORITY 1: LECTURE VIDEOS (Stream in theater view) */}
                      {/* ======================================================== */}
                      {hasVideos && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                            <div className="flex items-center gap-2">
                              <Video className="w-4 h-4 text-brand-600" />
                              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                {t('student.courseView.lectureVideoHeading')} {allSessionVideos.length > 1 ? `(${allSessionVideos.length})` : ''}
                              </h3>
                            </div>
                            <span className="text-[11px] text-slate-400">{t('student.courseView.streamInTnv')}</span>
                          </div>

                          {allSessionVideos.length > 1 && (
                            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                <span className="flex items-center gap-1.5">
                                  <PlayCircle className="w-4 h-4 text-brand-600" />
                                  <span>{t('student.courseView.playlistTitle', { count: allSessionVideos.length })}</span>
                                </span>
                                <span className="text-[11px] text-slate-400 font-normal">
                                  {t('student.courseView.selectPartHint')}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {allSessionVideos.map((v, vIdx) => (
                                  <button
                                    key={v.id || vIdx}
                                    type="button"
                                    onClick={() => setActiveVideoIndex(vIdx)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                      activeVideoIndex === vIdx
                                        ? 'bg-brand-600 text-white shadow-sm'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    <span>{v.title}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {currentVideo && (
                            <RecordedSessionVideoPlayer
                              studentId={user?.id}
                              sessionId={activeSession.id}
                              videoUrl={currentVideo.url}
                              videoTitle={currentVideo.title}
                              durationMinutes={currentVideo.duration_minutes || activeSession.duration_minutes || 45}
                              existingProgress={
                                progressList.find((p) => p.session_id === activeSession.id) || null
                              }
                              onProgressSynced={(updatedRow) => {
                                setProgressList((prev) => {
                                  const exists = prev.some((p) => p.session_id === updatedRow.session_id);
                                  if (exists) {
                                    return prev.map((p) =>
                                      p.session_id === updatedRow.session_id ? updatedRow : p
                                    );
                                  }
                                  return [...prev, updatedRow];
                                });
                              }}
                            />
                          )}
                        </div>
                      )}

                      {/* ======================================================== */}
                      {/* PRIORITY 2: LESSON NOTES & SYLLABUS CONTENT (Markdown) */}
                      {/* ======================================================== */}
                      {hasNotes && (
                        <Card className="p-6 sm:p-8 border-slate-200 dark:border-slate-800 space-y-4 shadow-sm bg-white dark:bg-slate-900 rounded-2xl">
                          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-brand-600" />
                              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                {t('student.courseView.lessonNotesHeading')}
                              </h3>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {t('student.courseView.readingMaterial')}
                            </span>
                          </div>

                          <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line font-normal">
                            {sessionNotes}
                          </div>
                        </Card>
                      )}

                      {/* ======================================================== */}
                      {/* PRIORITY 3: DRIVE RESOURCES & HANDOUTS */}
                      {/* ======================================================== */}
                      {hasResources && (
                        <Card className="p-6 sm:p-8 border-slate-200 dark:border-slate-800 space-y-4 shadow-sm bg-white dark:bg-slate-900 rounded-2xl">
                          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div className="flex items-center gap-2">
                              <FileDown className="w-4 h-4 text-brand-600" />
                              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                {t('student.courseView.resourcesHeading', { count: resourceLinks.length })}
                              </h3>
                            </div>
                          </div>

                          <div className="space-y-3 pt-1">
                            {resourceLinks.map((res) => (
                              <div
                                key={res.id}
                                className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 shrink-0">
                                    <FileText className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">
                                      {res.title}
                                    </h4>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {res.description}
                                    </p>
                                  </div>
                                </div>
                                <a
                                  href={res.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-sm transition-all shrink-0"
                                >
                                  <span>{t('student.courseView.openResourceBtn')}</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </Card>
                      )}

                      {/* ======================================================== */}
                      {/* PRIORITY 4: GRADED ASSESSMENT (If session is a quiz) */}
                      {/* ======================================================== */}
                      {hasQuiz && (
                        (() => {
                          const quizData = getSessionQuizData(activeSession);
                          const passBenchmark = Number(quizData.passing_percentage) || 50;
                          const isAlreadyPassed =
                            passedQuizzes.has(activeModule.id) || passedQuizzes.has(activeSession.id);

                          return (
                            <div className="space-y-6">
                              {/* Quiz Banner */}
                              <Card className="p-6 sm:p-8 border-l-4 border-l-purple-600 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 rounded-2xl">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  <div>
                                    <Badge
                                      variant="brand"
                                      className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 mb-2"
                                    >
                                      {t('student.courseView.milestoneBadge')}
                                    </Badge>
                                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                                      {quizData.quiz_title}
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-1">
                                      {quizData.quiz_description}
                                    </p>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <div className="px-3.5 py-2 rounded-xl bg-purple-600 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5">
                                      <Award className="w-4 h-4" />
                                      <span>{t('student.courseView.requiredToPass', { pct: passBenchmark })}</span>
                                    </div>
                                    {isAlreadyPassed && (
                                      <div className="text-[11px] font-bold text-emerald-600 mt-1 flex items-center justify-end gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>{t('student.courseView.passedAndUnlocked')}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </Card>

                              {/* Quiz Questions List */}
                              <div className="space-y-4">
                                {quizData.questions.map((q: any, qIdx: number) => (
                                  <Card
                                    key={q.id || qIdx}
                                    className="p-6 border-slate-200 dark:border-slate-800 space-y-4 shadow-sm bg-white dark:bg-slate-900 rounded-2xl"
                                  >
                                    <div className="flex items-start gap-3">
                                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 font-extrabold text-xs shrink-0">
                                        {qIdx + 1}
                                      </span>
                                      <div className="flex-1">
                                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                                          {q.question_text}
                                        </h3>
                                        <span className="text-[11px] text-slate-400 font-semibold">
                                          {t('student.courseView.pointSingular', { marks: q.marks || 1 })}
                                        </span>
                                      </div>
                                    </div>

                                      {/* Answer Input by Question Type */}
                                      {q.question_type === 'short_answer' ? (
                                        <div className="space-y-1.5 pl-9">
                                          <input
                                            type="text"
                                            value={typeof quizAnswers[q.id] === 'string' ? (quizAnswers[q.id] as string) : ''}
                                            onChange={(e) =>
                                              setQuizAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                                            }
                                            placeholder={t('student.courseView.shortAnswerPlaceholder')}
                                            className="w-full text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white"
                                          />
                                          <p className="text-[11px] text-slate-400">
                                            {t('student.courseView.shortAnswerHint')}
                                          </p>
                                        </div>
                                      ) : q.question_type === 'checkboxes' ? (
                                        <div className="space-y-2.5 pl-9">
                                          <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                                            {t('student.courseView.checkboxHint')}
                                          </p>
                                          {(q.options || []).map((opt: string, optIdx: number) => {
                                            const selectedList = Array.isArray(quizAnswers[q.id])
                                              ? (quizAnswers[q.id] as number[])
                                              : [];
                                            const isChecked = selectedList.includes(optIdx);
                                            return (
                                              <label
                                                key={optIdx}
                                                onClick={() => toggleQuizCheckbox(q.id, optIdx)}
                                                className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                                                  isChecked
                                                    ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/30 text-purple-900 dark:text-purple-200 font-bold shadow-sm'
                                                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                                                }`}
                                              >
                                                <div
                                                  className={`flex h-4 w-4 rounded-md border-2 items-center justify-center transition-colors shrink-0 ${
                                                    isChecked
                                                      ? 'border-purple-600 bg-purple-600 text-white'
                                                      : 'border-slate-300 dark:border-slate-600'
                                                  }`}
                                                >
                                                  {isChecked && <Check className="w-3 h-3" />}
                                                </div>
                                                <span>{opt}</span>
                                              </label>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        /* Radio Options (Multiple Choice) */
                                        <div className="space-y-2.5 pl-9">
                                          {(q.options || []).map((opt: string, optIdx: number) => {
                                            const isChecked = quizAnswers[q.id] === optIdx;
                                            return (
                                              <label
                                                key={optIdx}
                                                onClick={() =>
                                                  setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                                }
                                                className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                                                  isChecked
                                                    ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/30 text-purple-900 dark:text-purple-200 font-bold shadow-sm'
                                                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                                                }`}
                                              >
                                                <div
                                                  className={`flex h-4 w-4 rounded-full border-2 items-center justify-center transition-colors ${
                                                    isChecked
                                                      ? 'border-purple-600 bg-purple-600'
                                                      : 'border-slate-300 dark:border-slate-600'
                                                  }`}
                                                >
                                                  {isChecked && (
                                                    <div className="h-1.5 w-1.5 rounded-full bg-white"></div>
                                                  )}
                                                </div>
                                                <span>{opt}</span>
                                              </label>
                                            );
                                          })}
                                        </div>
                                      )}
                                  </Card>
                                ))}
                              </div>

                              {/* Submit Quiz Action Button */}
                              <div className="flex justify-end pt-2">
                                <Button
                                  variant="primary"
                                  size="lg"
                                  onClick={() => handleQuizSubmit(activeSession, quizData)}
                                  disabled={isSubmittingQuiz}
                                  isLoading={isSubmittingQuiz}
                                  className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold px-8 shadow-md"
                                >
                                  {t('student.courseView.submitAssessmentBtn')}
                                </Button>
                              </div>
                            </div>
                          );
                        })()
                      )}

                      {/* ======================================================== */}
                      {/* PRIORITY 5: ASSIGNMENT WORKSPACE (If assignment) */}
                      {/* ======================================================== */}
                      {hasAssignment && (
                        <Card className="p-6 sm:p-8 border-slate-200 dark:border-slate-800 space-y-6 shadow-sm bg-white dark:bg-slate-900 rounded-2xl">
                          <div className="border-b border-slate-100 dark:border-slate-800 pb-4 space-y-2">
                            <Badge variant="success">{t('student.courseView.gradedAssignmentBadge')}</Badge>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                              {activeSession.title}
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                              {activeSession.description || t('student.courseView.defaultAssignmentDesc')}
                            </p>
                          </div>

                          {(activeSession.drive_url || activeSession.video_lecture?.drive_url) && (
                            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {t('student.courseView.starterTemplateLabel')}
                              </span>
                              <a
                                href={(activeSession.drive_url || activeSession.video_lecture?.drive_url)?.replace('/preview', '/view')}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:underline"
                              >
                                <span>{t('student.courseView.openDriveTemplate')}</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}

                          <div className="space-y-3">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              {t('student.courseView.submitSolutionLabel')}
                            </label>
                            <textarea
                              rows={4}
                              value={assignmentText}
                              onChange={(e) => setAssignmentText(e.target.value)}
                              placeholder={t('student.courseView.solutionPlaceholder')}
                              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white"
                            />
                            <div className="flex justify-between items-center">
                              {assignmentSubmitted && (
                                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                                  <CheckCircle2 className="w-4 h-4" /> {t('student.courseView.assignmentSubmittedMsg')}
                                </span>
                              )}
                              <Button
                                variant="primary"
                                size="md"
                                disabled={!assignmentText.trim() || assignmentSubmitted}
                                onClick={async () => {
                                  setAssignmentSubmitted(true);
                                  if (user?.id && activeSession?.id) {
                                    try {
                                      localStorage.setItem(
                                        `assignment_sub_${user.id}_${activeSession.id}`,
                                        JSON.stringify({
                                          session_id: activeSession.id,
                                          title: activeSession.title,
                                          text: assignmentText.trim(),
                                          submitted_at: new Date().toISOString(),
                                        })
                                      );
                                    } catch (e) {
                                      console.warn('Failed to cache assignment submission', e);
                                    }
                                    try {
                                      await dataProvider.submitAssignment(
                                        activeSession.id,
                                        user.id,
                                        assignmentText.trim()
                                      );
                                    } catch (e) {
                                      console.warn('Direct Supabase assignment submission note:', e);
                                    }
                                  }
                                  handleToggleCompleted(activeSession.id);
                                }}
                                className="ml-auto"
                              >
                                {assignmentSubmitted ? t('status.submitted') : t('student.courseView.submitAssignmentBtn')}
                              </Button>
                            </div>
                          </div>
                        </Card>
                      )}

                      {/* Fallback if session has completely no published materials */}
                      {!hasAnyContent && (
                        <Card className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl">
                          {t('student.courseView.noSessionMaterials')}
                        </Card>
                      )}

                      {/* Mark as Completed Action for Video/Lesson/Reading/Document Sessions */}
                      {!hasQuiz && !hasAssignment && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                          <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-xl ${isSessionDone(activeSession.id) ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' : 'bg-brand-50 dark:bg-brand-950 text-brand-600'}`}>
                              {isSessionDone(activeSession.id) ? <CheckCircle2 className="w-5 h-5" /> : <PlayCircle className="w-5 h-5" />}
                            </div>
                            <div>
                              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                {isSessionDone(activeSession.id) ? t('student.courseView.sessionCompletedTitle') : t('student.courseView.finishedSessionTitle')}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {isSessionDone(activeSession.id)
                                  ? t('student.courseView.sessionCompletedDesc')
                                  : t('student.courseView.markCompletedDesc')}
                              </p>
                            </div>
                          </div>

                          {isSessionDone(activeSession.id) ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled
                              className="bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-extrabold cursor-default opacity-100 shrink-0"
                              leftIcon={<CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                            >
                              {t('student.courseView.completed')}
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleMarkCompleted(activeSession.id)}
                              className="font-extrabold shadow-sm shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                              leftIcon={<CheckCircle2 className="w-4 h-4" />}
                            >
                              {t('student.courseView.markComplete')}
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Navigation Footer (Prev / Next) */}
                      {(() => {
                        const curSessIdx = activeSessions.findIndex((s) => s.id === activeSession.id);
                        const isFirstOverallSession = activeModuleIndex === 0 && curSessIdx === 0;
                        const isLastOverallSession =
                          activeModuleIndex === modules.length - 1 &&
                          curSessIdx === activeSessions.length - 1;

                        return (
                          <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            {!isFirstOverallSession ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleNavigatePrev}
                                leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                              >
                                {t('student.courseView.prevSessionBtn')}
                              </Button>
                            ) : (
                              <div />
                            )}

                            {!isLastOverallSession ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={handleNavigateNext}
                                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                              >
                                {t('student.courseView.nextSessionBtn')}
                              </Button>
                            ) : hasCourseExam && allSessionsDone ? (
                              isExamPassed ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                                    <CheckCircle2 className="w-4 h-4" /> {t('student.courseView.finalExamPassedInline', { pct: examAttempt?.percentage ?? 0 })}
                                  </span>
                                  <Link to="/student/certificates">
                                    <Button variant="primary" size="sm" className="bg-emerald-600 hover:bg-emerald-700 font-bold" leftIcon={<Award className="w-4 h-4" />}>
                                      {t('student.dashboard.viewCertificate')}
                                    </Button>
                                  </Link>
                                </div>
                              ) : (
                                <Link to="/student/examinations">
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    className="font-extrabold bg-brand-600 hover:bg-brand-700 shadow-md flex items-center gap-1.5"
                                    leftIcon={<GraduationCap className="w-4 h-4" />}
                                  >
                                    {t('student.courseView.finalExam')} →
                                  </Button>
                                </Link>
                              )
                            ) : null}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()
              ) : (
                <Card className="p-12 text-center text-xs text-slate-400">
                  {t('student.courseView.selectSessionPrompt')}
                </Card>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 3. SCORE VALIDATION POPUP MODAL (Dynamic Admin Pass Criteria) */}
      {/* ======================================================== */}
      {quizModalResult?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-in fade-in">
          <div className="relative w-full max-w-md rounded-[28px] sm:rounded-[32px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 text-center animate-in zoom-in-95 overflow-hidden">
            <div className="relative z-10 space-y-6">
            {quizModalResult.isPassed ? (
              /* PASSED MODAL (Score >= passBenchmark) */
              <div className="space-y-4">
                <div className="h-20 w-20 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-1">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-xs uppercase tracking-wider">
                    {t('student.courseView.assessmentPassedTag')}
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    {t('student.courseView.congratsTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('student.courseView.quizPassedDesc')}
                  </p>
                </div>

                {/* Score Pill */}
                <div className="p-5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-1">
                  <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                    {quizModalResult.percentage}%
                  </div>
                  <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {t('student.courseView.quizScoreSummary', { score: quizModalResult.score, total: quizModalResult.totalMarks, pass: quizModalResult.passBenchmark ?? 50 })}
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {quizModalResult.nextModuleTitle ? (
                    t('student.courseView.nextModuleUnlocked', { title: quizModalResult.nextModuleTitle })
                  ) : (
                    t('student.courseView.allModulesDoneMsg')
                  )}
                </p>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-lg"
                    onClick={() => {
                      setQuizModalResult(null);
                      if (quizModalResult.nextModuleId) {
                        const nextMod = modules.find((m) => m.id === quizModalResult.nextModuleId);
                        const nextSess = nextMod ? (sessionsMap[nextMod.id] || [])[0] : null;
                        if (nextMod && nextSess) {
                          handleSelectSession(nextMod.id, nextSess.id, false);
                        }
                      }
                    }}
                  >
                    {t('student.courseView.proceedNextModule')}
                  </Button>
                </div>
              </div>
            ) : (
              /* FAILED MODAL (Score < passBenchmark) */
              <div className="space-y-4">
                <div className="h-20 w-20 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
                  <AlertTriangle className="w-10 h-10" />
                </div>

                <div className="space-y-1">
                  <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-extrabold text-xs uppercase tracking-wider">
                    {t('student.courseView.retryRequiredTag')}
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                    {t('student.courseView.retryFailedTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('student.courseView.quizFailedDesc', { pass: quizModalResult.passBenchmark ?? 50 })}
                  </p>
                </div>

                {/* Score Pill */}
                <div className="p-5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-1">
                  <div className="text-3xl font-black text-rose-600 dark:text-rose-400">
                    {quizModalResult.percentage}%
                  </div>
                  <div className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                    {t('student.courseView.quizMinRequiredSummary', { score: quizModalResult.score, total: quizModalResult.totalMarks, pass: quizModalResult.passBenchmark ?? 50 })}
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('student.courseView.quizLockedFollowup')}
                </p>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold shadow-lg"
                    leftIcon={<RotateCcw className="w-4 h-4" />}
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizModalResult(null);
                    }}
                  >
                    {t('student.courseView.retryQuizBtn')}
                  </Button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      <CourseLeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
      />
    </div>
  );
};
