import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TranslationMap,
  formatLocalizedCourseDuration,
  formatLocalizedDuration,
  getAvailableTranslationLanguages,
  getLanguageMeta,
  getLocalizedCategoryLabel,
  localizeExamQuestion,
  localizeModule,
  localizeSession,
  setLocalizedFieldValue,
} from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  generateDefaultBatchScheduleItems,
  normalizeBatchTimelineForDraft,
  validateBatchPublishConfig,
  type GeneratedBatchScheduleDraftItem,
} from '../../lib/batchUtils';
import { LOGO_MARK } from '../../config/brand';
import { Course, Module, Session, CertificateTemplate, Examination, CourseCategory } from '../../types/database';
import { parseGoogleDriveLink, isValidGoogleDriveUrl } from '../../lib/utils';
import {
  DEFAULT_COURSE_CATEGORIES,
  findDuplicateCategory,
  formatDuration,
  parseIntegerHoursInput,
  validateCourseForPublish,
  validateThumbnailFile,
} from '../../lib/courseUtils';
import {
  downloadQuestionCSVTemplate,
  isPlaceholderQuestion,
  ParsedQuestionRow,
} from '../../lib/csvQuestionParser';
import {
  CERTIFICATE_DEFAULT_ACADEMY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
} from '../../lib/certificateBaseLayout.js';
import type { CertificateData } from '../../lib/certificateGenerator';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { DateTimePicker } from '../../components/ui/DateTimePicker';
import {
  isoToLocalDateTime,
  localDateTimeToIso,
  validateExamScheduleWindow,
  type LocalDateTimeParts,
} from '../../lib/examDateTime';
import {
  QuizBuilderQuestion,
  QuizQuestionType,
  normalizeQuizQuestion,
  switchQuestionType,
} from '../../lib/quizScoring';
import { QuestionBatchUploadPanel } from '../../components/admin/examinations/QuestionBatchUploadPanel';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import {
  FORM_ACTIONS_FOOTER_CLASS,
  FORM_BUTTON_GROUP_CLASS,
  getFieldControlClasses,
} from '../../components/ui/formStyles';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FolderGit2,
  Layers,
  Plus,
  Trash2,
  Video,
  FileText,
  Save,
  Globe,
  ExternalLink,
  AlertTriangle,
  MoveUp,
  MoveDown,
  HelpCircle,
  FileCheck2,
  FileDown,
  Copy,
  Clock,
  Sparkles,
  BookOpen,
  ChevronDown,
  Award,
  CheckSquare,
  Settings2,
  Edit2,
  Pencil,
  GraduationCap,
  Upload,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  X,
  Search,
  Eye,
} from 'lucide-react';

// Feature flag: hide "What Will You Learn?" section without deleting its code/data
const SHOW_WHAT_YOU_WILL_LEARN_SECTION = false;

export const AdminCourseCreate: React.FC = () => {
  const { user } = useAuth();
  const { language: appLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const { courseId: routeCourseId } = useParams<{ courseId?: string }>();
  const [searchParams] = useSearchParams();
  const editCourseId = routeCourseId || searchParams.get('id');

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [deliveryMode, setDeliveryMode] = useState<'self_paced' | 'batch'>('self_paced');
  const [hasAdminPaymentDetails, setHasAdminPaymentDetails] = useState<boolean>(false);
  const [authoringLanguage, setAuthoringLanguage] = useState<SupportedLanguage>(appLanguage);
  useEffect(() => {
    setAuthoringLanguage(appLanguage);
  }, [appLanguage]);
  const [courseTranslations, setCourseTranslations] = useState<TranslationMap>({});
  const [examTranslations, setExamTranslations] = useState<TranslationMap>({});
  const [courseId, setCourseId] = useState<string | null>(editCourseId);
  const courseIdRef = useRef<string | null>(editCourseId);
  const loadedCourseIdRef = useRef<string | null>(null);
  const saveInFlightRef = useRef<boolean>(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [saveErrorMsg, setSaveErrorMsg] = useState('');
  const [isLoadingCourse, setIsLoadingCourse] = useState(false);
  const [isCoursePublished, setIsCoursePublished] = useState(false);
  const [courseStatus, setCourseStatus] = useState<'draft' | 'published' | 'archived'>('draft');
  const [publishAttemptedOnFinalStep, setPublishAttemptedOnFinalStep] = useState(false);

  // Step 1: Basic Course Details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Cloud Computing');
  const [categories, setCategories] = useState<CourseCategory[]>(() =>
    DEFAULT_COURSE_CATEGORIES.map((name, idx) => ({ id: `default-${idx}`, name }))
  );
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [categoryFeedback, setCategoryFeedback] = useState<{
    type: 'error' | 'info' | 'success';
    message: string;
  } | null>(null);

  const [level, setLevel] = useState('intermediate');
  const [durationHours, setDurationHours] = useState('');
  const [legacyDurationText, setLegacyDurationText] = useState<string | null>(null);
  const [instructorName, setInstructorName] = useState(user?.full_name || '');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [thumbnailError, setThumbnailError] = useState<string | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  const [workshopId, setWorkshopId] = useState<string>('');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState('0');
  const [courseCode, setCourseCode] = useState('');
  const [place, setPlace] = useState('');
  const [whatYouWillLearnText, setWhatYouWillLearnText] = useState('');

  // Batch Configuration State (used only when deliveryMode === 'batch')
  const [batchId, setBatchId] = useState<string | null>(null);
  const [batchName, setBatchName] = useState('Cohort Batch 1');
  const [batchSeatsTotal, setBatchSeatsTotal] = useState('40');
  const [batchEnrollOpens, setBatchEnrollOpens] = useState<LocalDateTimeParts>({ date: '', time24: '09:00' });
  const [batchEnrollCloses, setBatchEnrollCloses] = useState<LocalDateTimeParts>({ date: '', time24: '17:00' });
  const [batchStartsOn, setBatchStartsOn] = useState<LocalDateTimeParts>({ date: '', time24: '18:00' });
  const [batchEndsOn, setBatchEndsOn] = useState<LocalDateTimeParts>({ date: '', time24: '20:00' });
  const [batchClassDays, setBatchClassDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [batchClassStartTime, setBatchClassStartTime] = useState('18:00');
  const [batchClassEndTime, setBatchClassEndTime] = useState('19:30');
  const [batchTimezone, setBatchTimezone] = useState('Asia/Kolkata');
  const [batchMode, setBatchMode] = useState<'online' | 'in_person' | 'hybrid'>('online');
  const [batchMeetingLink, setBatchMeetingLink] = useState('');
  const [batchVenue, setBatchVenue] = useState('');
  const [batchWaitlistEnabled, setBatchWaitlistEnabled] = useState(true);
  const [batchSeatHoldHours, setBatchSeatHoldHours] = useState('48');
  const [batchRequiresApproval, setBatchRequiresApproval] = useState(false);
  const [batchLateAfterMinutes, setBatchLateAfterMinutes] = useState('10');
  const [batchLatePenaltyPct, setBatchLatePenaltyPct] = useState('20');
  const [batchLateCutoffDays, setBatchLateCutoffDays] = useState('3');
  const [batchLiveCredits, setBatchLiveCredits] = useState('2');
  const [batchAssignmentCredits, setBatchAssignmentCredits] = useState('5');
  const [batchExamCredits, setBatchExamCredits] = useState('20');
  const [batchPassCredits, setBatchPassCredits] = useState('25');
  const [batchMinAttendancePct, setBatchMinAttendancePct] = useState('');
  const [batchReleaseAfterFinalize, setBatchReleaseAfterFinalize] = useState(true);
  const [batchLeaderboardHideNames, setBatchLeaderboardHideNames] = useState(false);
  const [batchScheduledItems, setBatchScheduledItems] = useState<GeneratedBatchScheduleDraftItem[]>([]);
  const [newBatchItemTitle, setNewBatchItemTitle] = useState('');
  const [newBatchItemKind, setNewBatchItemKind] = useState<'live_class' | 'lesson' | 'assignment' | 'exam'>('live_class');
  const [newBatchItemOpens, setNewBatchItemOpens] = useState<LocalDateTimeParts>({ date: '', time24: '18:00' });
  const [newBatchItemCloses, setNewBatchItemCloses] = useState<LocalDateTimeParts>({ date: '', time24: '19:30' });
  const [newBatchItemCredits, setNewBatchItemCredits] = useState('2');
  const [newBatchItemMandatory, setNewBatchItemMandatory] = useState(false);

  // Step 3: Examination Configuration
  const [examTitle, setExamTitle] = useState('Final Certification Examination');
  const [examDuration, setExamDuration] = useState('45');
  const [examTotalMarks, setExamTotalMarks] = useState('50');
  const [examPassingPercentage, setExamPassingPercentage] = useState('50');
  const [examPassingMarks, setExamPassingMarks] = useState('25');
  const [examStartWindow, setExamStartWindow] = useState<LocalDateTimeParts>({ date: '', time24: '' });
  const [examEndWindow, setExamEndWindow] = useState<LocalDateTimeParts>({ date: '', time24: '' });
  const [initialExamStartIso, setInitialExamStartIso] = useState<string | null>(null);
  const [initialExamEndIso, setInitialExamEndIso] = useState<string | null>(null);
  const [examStartError, setExamStartError] = useState<string | undefined>(undefined);
  const [examEndError, setExamEndError] = useState<string | undefined>(undefined);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [examQuestions, setExamQuestions] = useState<
    Array<{
      id: string;
      question_text: string;
      options: string[];
      correct_option_index: number;
      marks: number;
      translations?: TranslationMap | null;
    }>
  >([]);

  // Question Form State (ManageQuestionsModal logic)
  const [editingQIndex, setEditingQIndex] = useState<number | null>(null);
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState<number>(0);
  const [qMarks, setQMarks] = useState('2');
  const [qError, setQError] = useState<string | null>(null);

  // Step 3: Excel / CSV Batch Question Import State
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isCsvImporting, setIsCsvImporting] = useState(false);
  const [csvImportMode, setCsvImportMode] = useState<'replace' | 'append'>('replace');
  const certTemplateInputRef = useRef<HTMLInputElement | null>(null);

  // Step 4: Certificate Template Selection
  const [certificateTemplates, setCertificateTemplates] = useState<CertificateTemplate[]>([]);
  const [selectedCertificateTemplateId, setSelectedCertificateTemplateId] = useState<string>('');
  const [templateSearchQuery, setTemplateSearchQuery] = useState<string>('');
  const [isUploadingCertTemplate, setIsUploadingCertTemplate] = useState<boolean>(false);
  const [previewTemplateTarget, setPreviewTemplateTarget] = useState<null | 'default' | CertificateTemplate>(null);

  // Step 2: Content Structure (Modules & Sessions)
  const [modules, setModules] = useState<
    Array<{
      id: string;
      title: string;
      description?: string;
      order_index: number;
      translations?: TranslationMap | null;
      sessions: Array<{
        id: string;
        title: string;
        description?: string;
        duration_minutes: number;
        session_type: 'lecture' | 'reading' | 'assignment' | 'quiz' | 'document' | 'video' | 'link' | 'lesson';
        order_index: number;
        translations?: TranslationMap | null;
        drive_url?: string;
        drive_file_id?: string;
        materials?: Array<{ id: string; title: string; file_url: string; file_type: string }>;
        content_data?: any;
      }>;
    }>
  >([]);

  // Modals / Input states for adding/editing module/session
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [activeModuleForSession, setActiveModuleForSession] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [openMenuModuleId, setOpenMenuModuleId] = useState<string | null>(null);
  const [activeContentType, setActiveContentType] = useState<'video' | 'lesson' | 'quiz' | 'assignment' | 'document' | 'link'>('video');

  // Generic Session Fields
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionDriveUrl, setNewSessionDriveUrl] = useState('');
  const [newSessionDuration, setNewSessionDuration] = useState('45');
  const [sessionNotes, setSessionNotes] = useState('');

  // Multiple Video Links Support
  const [videoLinks, setVideoLinks] = useState<
    Array<{ id: string; title: string; url: string; duration_minutes: number }>
  >([
    { id: 'v1', title: 'Part 1: Main Lecture', url: '', duration_minutes: 45 },
  ]);

  // Quiz Builder State (Google Forms style from Image 4)
  const createDefaultQuizQuestions = (): QuizBuilderQuestion[] => [
    {
      id: 'q1',
      question_text: 'What is the primary role of this module concept?',
      question_type: 'multiple_choice',
      options: ['Fundamental Core Architecture', 'Secondary Utility Function', 'Temporary Cache Storage', 'Optional Extension'],
      correct_option_index: 0,
      correct_option_indices: [0],
      accepted_answers: [],
      expected_answer: '',
      marks: 1,
      required: true,
    },
    {
      id: 'q2',
      question_text: 'Which of the following best describes the key standard?',
      question_type: 'multiple_choice',
      options: ['Industry Best Practice', 'Deprecated Standard', 'Experimental Feature', 'External Dependency'],
      correct_option_index: 0,
      correct_option_indices: [0],
      accepted_answers: [],
      expected_answer: '',
      marks: 1,
      required: true,
    },
  ];

  const [quizTitle, setQuizTitle] = useState('Module Assessment Quiz');
  const [quizDescription, setQuizDescription] = useState('Answer all questions to test your understanding.');
  const [quizPassingPercentage, setQuizPassingPercentage] = useState(50);
  const [quizTimeLimit, setQuizTimeLimit] = useState(15);
  const [quizQuestions, setQuizQuestions] = useState<QuizBuilderQuestion[]>(createDefaultQuizQuestions);

  // Assignment Builder State
  const [assignmentInstructions, setAssignmentInstructions] = useState('');
  const [assignmentMaxMarks, setAssignmentMaxMarks] = useState(100);
  const [assignmentPassingMarks, setAssignmentPassingMarks] = useState(50);

  // Load categories & certificate templates once
  useEffect(() => {
    dataProvider.getCourseCategories().then((cats) => {
      if (cats.length > 0) {
        setCategories(cats);
      }
    }).catch(() => {});

    dataProvider.getCertificateTemplates().then((templates) => {
      setCertificateTemplates(templates);
    });

    dataProvider
      .getAdminSettings()
      .then((s) => {
        setHasAdminPaymentDetails(Boolean(s?.payment_upi_id?.trim()));
      })
      .catch(() => {});
  }, [editCourseId]);

  // Load existing course once per editCourseId (never reset user edits on auth token refresh)
  useEffect(() => {
    if (!editCourseId) {
      courseIdRef.current = null;
      loadedCourseIdRef.current = null;
      return;
    }
    if (loadedCourseIdRef.current === editCourseId) {
      return;
    }
    loadedCourseIdRef.current = editCourseId;
    courseIdRef.current = editCourseId;
    setCourseId(editCourseId);
    setIsLoadingCourse(true);
    setSaveErrorMsg('');

    dataProvider
      .getCourseById(editCourseId)
      .then((c) => {
        if (c) {
          setCourseId(c.id);
          courseIdRef.current = c.id;
          setIsCoursePublished(Boolean(c.is_published));
          setCourseStatus((c.status as any) || (c.is_published ? 'published' : 'draft'));
          setTitle(c.title === 'Untitled Course' ? '' : c.title || '');
          setDescription(c.description || '');
          const loadedCat = (c.category || 'Cloud Computing').trim();
          setCategory(loadedCat);
          setCategories((prev) =>
            findDuplicateCategory(
              prev.map((p) => p.name),
              loadedCat
            )
              ? prev
              : [...prev, { id: `loaded-${loadedCat}`, name: loadedCat }]
          );
          setLevel(c.level || 'intermediate');

          if (c.duration_hours && Number.isInteger(Number(c.duration_hours)) && Number(c.duration_hours) > 0) {
            setDurationHours(String(c.duration_hours));
            setLegacyDurationText(null);
          } else if (c.duration && /^\d+$/.test(c.duration.trim())) {
            setDurationHours(c.duration.trim());
            setLegacyDurationText(null);
          } else {
            setDurationHours('');
            setLegacyDurationText(c.duration || null);
          }

          setInstructorName(c.instructor_name || user?.full_name || '');
          setThumbnailUrl(
            c.thumbnail_url && c.thumbnail_url !== '/tnv-logo.png' && c.thumbnail_url !== LOGO_MARK
              ? c.thumbnail_url
              : ''
          );
          setWorkshopId(c.workshop_id || '');
          setIsPaid(Boolean(c.is_paid));
          setPrice(String(c.price || 0));
          setCourseCode(c.course_code || '');
          setPlace(c.place || '');
          setDeliveryMode(c.delivery_mode === 'batch' ? 'batch' : 'self_paced');
          setCourseTranslations(c.translations || {});

          if (c.delivery_mode === 'batch') {
            dataProvider
              .getBatches({ courseId: c.id })
              .then(async (batchList) => {
                const activeBatch = batchList.find((b) => b.status !== 'archived') || batchList[0];
                if (activeBatch) {
                  setBatchId(activeBatch.id);
                  setBatchName(activeBatch.name || 'Cohort Batch 1');
                  setBatchSeatsTotal(String(activeBatch.seats_total || 40));
                  setBatchEnrollOpens(isoToLocalDateTime(activeBatch.enrollment_opens_at));
                  setBatchEnrollCloses(isoToLocalDateTime(activeBatch.enrollment_closes_at));
                  setBatchStartsOn(isoToLocalDateTime(activeBatch.starts_on));
                  setBatchEndsOn(isoToLocalDateTime(activeBatch.ends_on));
                  setBatchClassDays(activeBatch.class_days || ['Mon', 'Wed', 'Fri']);
                  setBatchClassStartTime(activeBatch.class_start_time || '18:00');
                  setBatchClassEndTime(activeBatch.class_end_time || '19:30');
                  setBatchTimezone(activeBatch.timezone || 'Asia/Kolkata');
                  setBatchMode(activeBatch.mode || 'online');
                  setBatchMeetingLink(activeBatch.meeting_link || '');
                  setBatchVenue(activeBatch.venue || '');
                  setBatchWaitlistEnabled(Boolean(activeBatch.waitlist_enabled ?? true));
                  setBatchSeatHoldHours(String(activeBatch.seat_hold_hours ?? 48));
                  setBatchRequiresApproval(Boolean(activeBatch.requires_approval));
                  setBatchLateAfterMinutes(String(activeBatch.late_after_minutes ?? 10));
                  setBatchLatePenaltyPct(String(activeBatch.late_penalty_percent_per_day ?? 20));
                  setBatchLateCutoffDays(String(activeBatch.late_cutoff_days ?? 3));
                  setBatchLiveCredits(String(activeBatch.default_live_credits ?? 2));
                  setBatchAssignmentCredits(String(activeBatch.default_assignment_credits ?? 5));
                  setBatchExamCredits(String(activeBatch.default_exam_credits ?? 20));
                  setBatchPassCredits(String(activeBatch.pass_credits ?? 25));
                  setBatchMinAttendancePct(
                    activeBatch.min_attendance_percent !== null && activeBatch.min_attendance_percent !== undefined
                      ? String(activeBatch.min_attendance_percent)
                      : ''
                  );
                  setBatchReleaseAfterFinalize(
                    activeBatch.release_certificates_after_finalize ?? true
                  );
                  setBatchLeaderboardHideNames(Boolean(activeBatch.leaderboard_hide_names));

                  if (isSupabaseConfigured()) {
                    const { data: biRows } = await supabase
                      .from('batch_items')
                      .select('*')
                      .eq('batch_id', activeBatch.id)
                      .order('sort_order', { ascending: true });
                    if (Array.isArray(biRows)) {
                      setBatchScheduledItems(
                        biRows.map((item: any) => ({
                          id: item.id,
                          kind: item.kind,
                          ref_id: item.ref_id,
                          title: item.title,
                          opens_at: item.opens_at,
                          closes_at: item.closes_at,
                          credits_max: Number(item.credits_max || 0),
                          is_mandatory: Boolean(item.is_mandatory),
                        }))
                      );
                    }
                  }
                }
              })
              .catch(() => {});

            if (searchParams.get('step') === 'batch') {
              setStep(6);
            }
          }
          setWhatYouWillLearnText(
            Array.isArray(c.what_you_will_learn) ? c.what_you_will_learn.join('\n') : ''
          );
          setSelectedCertificateTemplateId(c.certificate_template_id || '');

          if (c.modules) {
            setModules(
              c.modules.map((m) => ({
                id: m.id,
                title: m.title,
                description: m.description || '',
                order_index: m.order_index,
                translations: m.translations || null,
                sessions: (m.sessions || []).map((s) => ({
                  id: s.id,
                  title: s.title,
                  description: s.description || '',
                  duration_minutes: s.duration_minutes || 45,
                  session_type: s.session_type || 'lecture',
                  order_index: s.order_index,
                  translations: s.translations || null,
                  drive_url: s.video_lecture?.drive_url || s.drive_folder_url || '',
                  drive_file_id: s.video_lecture?.drive_file_id || s.drive_folder_id || '',
                  materials: (s.learning_materials || []).map((mat) => ({
                    id: mat.id,
                    title: mat.title,
                    file_url: mat.file_url || mat.external_link || '',
                    file_type: mat.file_type || 'pdf',
                  })),
                })),
              }))
            );
          }
        } else {
          setSaveErrorMsg(t('admin.courseCreate.errDraftNotFound'));
        }
      })
      .catch((err: any) => {
        setSaveErrorMsg(err?.message || t('admin.courseCreate.errLoadFailed'));
      })
      .finally(() => {
        setIsLoadingCourse(false);
      });

    // Load existing examination for this course if one exists
    dataProvider.getExaminations(editCourseId).then(async (eList) => {
        const ex = eList.find((e) => e.course_id === editCourseId);
        if (ex) {
          setExamTitle(ex.title);
          setExamTranslations(ex.translations || {});
          setExamDuration(String(ex.duration_minutes || 45));
          setExamTotalMarks(String(ex.total_marks || 50));
          setExamPassingPercentage(String(ex.passing_percentage || 50));
          setExamPassingMarks(String(ex.passing_marks || 25));
          setInitialExamStartIso(ex.start_time || null);
          setInitialExamEndIso(ex.end_time || null);
          setExamStartWindow(isoToLocalDateTime(ex.start_time));
          setExamEndWindow(isoToLocalDateTime(ex.end_time));
          setExamStartError(undefined);
          setExamEndError(undefined);
          try {
            const fullQuestions = await dataProvider.getExamQuestionsAdmin(ex.id);
            if (fullQuestions && fullQuestions.length > 0) {
              // Filter out any dummy placeholder questions
              const validLoaded = fullQuestions
                .filter((q) => !isPlaceholderQuestion(q))
                .map((q) => ({
                  id: q.id,
                  question_text: q.question_text,
                  options:
                    Array.isArray(q.options) && q.options.length > 0
                      ? q.options.map(String)
                      : [],
                  correct_option_index: q.correct_option_index ?? 0,
                  marks: q.marks || 2,
                  translations: q.translations || null,
                }));
              setExamQuestions(validLoaded);

              // Automatically purge placeholder questions from database so they never linger
              const placeholdersInDb = fullQuestions.filter(isPlaceholderQuestion);
              for (const pq of placeholdersInDb) {
                dataProvider.deleteExamQuestion(pq.id).catch(() => {});
              }
            } else {
              setExamQuestions([]);
            }
          } catch (err) {
            console.error('Failed to load full exam questions:', err);
            setExamQuestions([]);
          }
        }
      });
  }, [editCourseId]);

  const showSuccessBanner = (msg: string) => {
    setSaveErrorMsg('');
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(''), 4500);
  };

  const firstTranslatedValue = (map: TranslationMap, field: string): string => {
    for (const opt of SUPPORTED_LANGUAGES) {
      const val = map?.[opt.code]?.[field];
      if (typeof val === 'string' && val.trim().length > 0) return val.trim();
    }
    return '';
  };

  const getAuthoringCourseField = (field: string, baseVal: string): string => {
    if (authoringLanguage === 'en') return baseVal;
    const translated = courseTranslations?.[authoringLanguage]?.[field];
    return typeof translated === 'string' ? translated : '';
  };

  const setAuthoringCourseField = (
    field: string,
    nextVal: string,
    setBase: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setCourseTranslations((prev) => setLocalizedFieldValue(prev, authoringLanguage, field, nextVal));
    if (authoringLanguage === 'en') {
      setBase(nextVal);
    }
  };

  const activeExamTitleValue =
    authoringLanguage === 'en'
      ? examTitle
      : ((examTranslations?.[authoringLanguage]?.title as string) ?? '');

  const setActiveExamTitleValue = (nextVal: string) => {
    setExamTranslations((prev) => setLocalizedFieldValue(prev, authoringLanguage, 'title', nextVal));
    if (authoringLanguage === 'en') {
      setExamTitle(nextVal);
    }
  };

  const effectiveCourseTitle =
    title.trim() || firstTranslatedValue(courseTranslations, 'title');
  const effectiveCourseDesc =
    description.trim() || firstTranslatedValue(courseTranslations, 'description');
  const effectiveInstructorName =
    instructorName.trim() || firstTranslatedValue(courseTranslations, 'instructor_name');
  const effectiveExamTitle =
    examTitle.trim() || firstTranslatedValue(examTranslations, 'title');

  const durationCheck = parseIntegerHoursInput(durationHours);
  const basePublishValidation = validateCourseForPublish({
    title: effectiveCourseTitle,
    description: effectiveCourseDesc,
    category,
    level,
    durationHoursInput: durationHours,
    instructorName: effectiveInstructorName,
    isPaid,
    price,
    modules,
    examTitle: effectiveExamTitle,
    examQuestionsCount: examQuestions.length,
  });

  const batchValidation =
    deliveryMode === 'batch'
      ? validateBatchPublishConfig({
          batchName,
          seatsTotal: parseInt(batchSeatsTotal, 10) || 0,
          enrollmentOpensAt: localDateTimeToIso(batchEnrollOpens.date, batchEnrollOpens.time24),
          enrollmentClosesAt: localDateTimeToIso(batchEnrollCloses.date, batchEnrollCloses.time24),
          startsOn: localDateTimeToIso(batchStartsOn.date, batchStartsOn.time24),
          endsOn: localDateTimeToIso(batchEndsOn.date, batchEndsOn.time24),
          mode: batchMode,
          venue: batchVenue,
          meetingLink: batchMeetingLink,
          isPaid,
          price: parseFloat(price) || 0,
          hasPaymentDetails: hasAdminPaymentDetails,
          passCredits: parseFloat(batchPassCredits) || 0,
          scheduledItems: batchScheduledItems,
          isAlreadyPublished: isCoursePublished,
        })
      : { valid: true, errors: [] };

  const publishValidation = {
    valid: basePublishValidation.valid && batchValidation.valid,
    fieldErrors: basePublishValidation.fieldErrors,
    missingItems: [
      ...basePublishValidation.missingItems,
      ...batchValidation.errors.map((message, idx) => ({
        key: `batch_${idx}`,
        step: 6 as const,
        message,
      })),
    ],
  };

  const markTouched = (field: string) => {
    setTouchedFields((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const getVisibleFieldError = (
    field: keyof typeof publishValidation.fieldErrors,
    rawValue?: string
  ): string | undefined => {
    const err = publishValidation.fieldErrors[field];
    if (!err) return undefined;
    if (rawValue !== undefined && rawValue.trim().length > 0) {
      return err;
    }
    if (touchedFields[field] || publishAttemptedOnFinalStep) {
      return err;
    }
    return undefined;
  };

  const handleAddCustomCategory = async () => {
    const trimmed = newCategoryName.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      setCategoryFeedback({ type: 'error', message: 'Enter a category name first.' });
      return;
    }

    const existingMatch = findDuplicateCategory(
      categories.map((c) => c.name),
      trimmed
    );
    if (existingMatch) {
      setCategory(existingMatch);
      setIsAddingCategory(false);
      setNewCategoryName('');
      setCategoryFeedback({
        type: 'info',
        message: `Category "${existingMatch}" already exists (duplicate blocked). Selected it for you.`,
      });
      return;
    }

    setIsSavingCategory(true);
    setCategoryFeedback(null);
    try {
      const result = await dataProvider.createCourseCategory(trimmed);
      setCategories((prev) => {
        const exists = prev.some((c) => findDuplicateCategory([c.name], result.category.name) !== null);
        const next = exists ? prev : [...prev, result.category];
        return [...next].sort((a, b) => a.name.localeCompare(b.name));
      });
      setCategory(result.category.name);
      setIsAddingCategory(false);
      setNewCategoryName('');
      setCategoryFeedback({
        type: result.alreadyExisted ? 'info' : 'success',
        message: result.alreadyExisted
          ? t('admin.courseCreate.catExistsInfo', { name: result.category.name })
          : t('admin.courseCreate.catAddedSuccess', { name: result.category.name }),
      });
    } catch (err: any) {
      setCategoryFeedback({
        type: 'error',
        message: err?.message || t('admin.courseCreate.errSaveCategory'),
      });
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setThumbnailError(null);
    const check = validateThumbnailFile(file);
    if (!check.valid) {
      setThumbnailError(check.error || t('admin.courseCreate.errInvalidImageFile'));
      return;
    }

    setIsUploadingThumbnail(true);
    try {
      const uploadedUrl = await dataProvider.uploadCourseThumbnail(file, courseIdRef.current);
      setThumbnailUrl(uploadedUrl);
      showSuccessBanner(t('admin.courseCreate.toastThumbnailUploaded'));
    } catch (err: any) {
      setThumbnailError(err?.message || t('admin.courseCreate.errThumbnailFailed'));
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  // ----------------------------------------------------
  // STEP 3 EXAMINATION BUILDER HANDLERS
  // ----------------------------------------------------
  const handleResetQForm = () => {
    setEditingQIndex(null);
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect(0);
    setQMarks('2');
    setQError(null);
  };

  const handleEditQuestion = (index: number) => {
    const q = examQuestions[index];
    if (!q) return;
    setEditingQIndex(index);
    const localizedText =
      authoringLanguage === 'en'
        ? q.question_text
        : (q.translations?.[authoringLanguage]?.question_text as string) ?? '';
    const localizedOpts =
      authoringLanguage === 'en'
        ? q.options
        : Array.isArray(q.translations?.[authoringLanguage]?.options)
        ? (q.translations![authoringLanguage]!.options as string[])
        : [];
    setQText(localizedText);
    setQOptA(localizedOpts[0] || '');
    setQOptB(localizedOpts[1] || '');
    setQOptC(localizedOpts[2] || '');
    setQOptD(localizedOpts[3] || '');
    setQCorrect(q.correct_option_index ?? 0);
    setQMarks(String(q.marks || 2));
    setQError(null);
  };

  const handleDeleteExamQuestion = (index: number) => {
    const updated = examQuestions.filter((_, i) => i !== index);
    setExamQuestions(updated);
    if (editingQIndex === index) {
      handleResetQForm();
    }
    const sumMarks = updated.reduce((sum, q) => sum + (q.marks || 2), 0);
    if (sumMarks > 0) {
      setExamTotalMarks(String(sumMarks));
      const pct = parseInt(examPassingPercentage, 10) || 50;
      setExamPassingMarks(String(Math.ceil((sumMarks * pct) / 100)));
    }
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setQError(null);

    const txt = qText.trim();
    const optA = String(qOptA ?? '').trim();
    const optB = String(qOptB ?? '').trim();
    const optC = String(qOptC ?? '').trim();
    const optD = String(qOptD ?? '').trim();
    const marksNum = parseInt(qMarks, 10) || 2;

    if (!txt) {
      setQError('Question prompt is required.');
      return;
    }

    const rawOptions = [
      { text: optA, origIdx: 0 },
      { text: optB, origIdx: 1 },
      { text: optC, origIdx: 2 },
      { text: optD, origIdx: 3 },
    ];
    const nonBlankOpts = rawOptions.filter((o) => o.text.length > 0);

    if (nonBlankOpts.length < 2) {
      setQError('At least 2 options (e.g. Option A and Option B) are required.');
      return;
    }

    const options = nonBlankOpts.map((o) => o.text);
    const setOfOpts = new Set(options.map((o) => o.toLowerCase()));
    if (setOfOpts.size !== options.length) {
      setQError('Each option value must be distinct (no duplicate options).');
      return;
    }

    // Determine correct option index:
    const resolvedCorrectIdx = nonBlankOpts.findIndex((o) => o.origIdx === qCorrect);
    if (resolvedCorrectIdx === -1) {
      setQError('The option selected as "Correct" is empty. Please select a valid option or enter its text.');
      return;
    }

    let updatedQuestions: typeof examQuestions;
    if (editingQIndex !== null) {
      updatedQuestions = examQuestions.map((q, idx) => {
        if (idx !== editingQIndex) return q;
        let nextTranslations = setLocalizedFieldValue(
          q.translations,
          authoringLanguage,
          'question_text',
          txt
        );
        nextTranslations = setLocalizedFieldValue(
          nextTranslations,
          authoringLanguage,
          'options',
          options
        );
        return {
          ...q,
          question_text:
            authoringLanguage === 'en' || !q.question_text.trim() ? txt : q.question_text,
          options:
            authoringLanguage === 'en' || !Array.isArray(q.options) || q.options.length === 0
              ? options
              : q.options,
          correct_option_index: resolvedCorrectIdx,
          marks: marksNum,
          translations: nextTranslations,
        };
      });
      showSuccessBanner('Exam question updated.');
    } else {
      let newTranslations = setLocalizedFieldValue({}, authoringLanguage, 'question_text', txt);
      newTranslations = setLocalizedFieldValue(newTranslations, authoringLanguage, 'options', options);
      const newQ = {
        id: `temp_${Date.now()}`,
        question_text: txt,
        options,
        correct_option_index: resolvedCorrectIdx,
        marks: marksNum,
        translations: newTranslations,
      };
      updatedQuestions = [...examQuestions, newQ];
      showSuccessBanner('Exam question added to question bank.');
    }

    setExamQuestions(updatedQuestions);
    const sumMarks = updatedQuestions.reduce((sum, q) => sum + (q.marks || 2), 0);
    if (sumMarks > 0) {
      setExamTotalMarks(String(sumMarks));
      const pct = parseInt(examPassingPercentage, 10) || 50;
      setExamPassingMarks(String(Math.ceil((sumMarks * pct) / 100)));
    }
    handleResetQForm();
  };

  const handleAddSampleExamQuestion = () => {
    const num = examQuestions.length + 1;
    const sample = {
      id: `temp_${Date.now()}`,
      question_text: `What is the primary technical objective of Module ${num} in ${title || 'this course'}?`,
      options: [
        'Production grade implementation and high availability architecture',
        'Deprecated legacy protocol integration without fallback',
        'Unverified mock test harness',
        'Optional temporary cache file creation',
      ],
      correct_option_index: 0,
      marks: 2,
    };
    const updated = [...examQuestions, sample];
    setExamQuestions(updated);
    const sumMarks = updated.reduce((sum, q) => sum + (q.marks || 2), 0);
    if (sumMarks > 0) {
      setExamTotalMarks(String(sumMarks));
      const pct = parseInt(examPassingPercentage, 10) || 50;
      setExamPassingMarks(String(Math.ceil((sumMarks * pct) / 100)));
    }
  };

  const hasPlaceholders = examQuestions.some((q) => isPlaceholderQuestion(q));

  const handleClearPlaceholders = () => {
    const cleaned = examQuestions.filter((q) => !isPlaceholderQuestion(q));
    setExamQuestions(cleaned);
    const sumMarks = cleaned.reduce((sum, q) => sum + (q.marks || 2), 0);
    setExamTotalMarks(String(sumMarks > 0 ? sumMarks : 0));
    const pct = parseInt(examPassingPercentage, 10) || 50;
    setExamPassingMarks(String(Math.ceil((sumMarks * pct) / 100)));
    showSuccessBanner(t('admin.courseCreate.bannerClearedPlaceholders'));
  };

  const handleClearAllQuestions = () => {
    if (!confirm(t('admin.courseCreate.confirmClearAllQuestions'))) return;
    setExamQuestions([]);
    setExamTotalMarks('0');
    setExamPassingMarks('0');
    showSuccessBanner(t('admin.courseCreate.bannerClearedAllQuestions'));
  };

  const handleImportValidBatchToExam = (validRows: ParsedQuestionRow[]) => {
    if (validRows.length === 0) {
      alert(t('admin.courseCreate.alertNoValidImport'));
      return;
    }

    setIsCsvImporting(true);
    try {
      const newQuestions = validRows.map((r, i) => {
        const availableOptions = [r.option_a, r.option_b, r.option_c, r.option_d].filter(
          (o) => o && String(o).trim().length > 0
        );
        return {
          id: `temp_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
          question_text: r.question,
          options: availableOptions,
          correct_option_index: r.correct_option_index,
          marks: r.marks || 2,
        };
      });

      // Clean out any placeholders unconditionally so they never contaminate the question bank
      const cleanExisting = examQuestions.filter((q) => !isPlaceholderQuestion(q));

      let updated: typeof examQuestions;
      if (csvImportMode === 'replace') {
        // REPLACE ALL: Complete fresh import (all placeholders gone!)
        updated = newQuestions;
      } else {
        // APPEND: Keep real existing questions, append new questions
        updated = [...cleanExisting, ...newQuestions];
      }

      setExamQuestions(updated);

      const sumMarks = updated.reduce((sum, q) => sum + (q.marks || 2), 0);
      if (sumMarks > 0) {
        setExamTotalMarks(String(sumMarks));
        const pct = parseInt(examPassingPercentage, 10) || 50;
        setExamPassingMarks(String(Math.ceil((sumMarks * pct) / 100)));
      }

      showSuccessBanner(
        csvImportMode === 'replace'
          ? `Successfully replaced question bank with ${validRows.length} questions (all placeholders removed)!`
          : `Successfully imported ${validRows.length} questions to examination (placeholders removed)!`
      );
      setIsCsvModalOpen(false);
    } finally {
      setIsCsvImporting(false);
    }
  };

  const handleUploadNewTemplate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsUploadingCertTemplate(true);
    try {
      const { validateTemplateUploadFile } = await import('../../lib/certificateOverlay');
      await validateTemplateUploadFile(file);
      const uploaded = await dataProvider.uploadCertificateTemplateFile(file);
      setCertificateTemplates((prev) => [uploaded, ...prev.filter((t) => t.id !== uploaded.id)]);
      setSelectedCertificateTemplateId(uploaded.id);
      showSuccessBanner(`Template "${uploaded.template_name}" uploaded and selected!`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload certificate template.';
      setSaveErrorMsg(msg);
      alert(msg);
    } finally {
      setIsUploadingCertTemplate(false);
    }
  };

  const handleSaveExamForCourse = async (targetCourseId: string) => {
    const hasScheduleInput = Boolean(
      examStartWindow.date ||
        examStartWindow.time24 ||
        examEndWindow.date ||
        examEndWindow.time24
    );

    // 1. Check if an examination already exists for this course
    let existingExams = await dataProvider.getExaminations(targetCourseId);
    let examRecord = existingExams.find((e) => e.course_id === targetCourseId);

    setExamStartError(undefined);
    setExamEndError(undefined);
    const windowValidation = validateExamScheduleWindow(examStartWindow, examEndWindow, {
      isEdit: Boolean(examRecord),
      initialStartIso: initialExamStartIso,
      initialEndIso: initialExamEndIso,
    });
    if (!windowValidation.valid) {
      setExamStartError(windowValidation.startError);
      setExamEndError(windowValidation.endError);
      throw new Error(windowValidation.generalError || 'Invalid examination date/time window.');
    }

    if (!examTitle.trim() && examQuestions.length === 0 && !hasScheduleInput && !examRecord) {
      return;
    }

    const totalMarksNum =
      parseInt(examTotalMarks, 10) ||
      examQuestions.reduce((sum, q) => sum + (q.marks || 2), 0) ||
      50;
    const passPct = parseInt(examPassingPercentage, 10) || 50;
    const passMarksNum =
      parseInt(examPassingMarks, 10) || Math.ceil((totalMarksNum * passPct) / 100);

    const examPayload: Partial<Examination> = {
      course_id: targetCourseId,
      title: effectiveExamTitle || `${effectiveCourseTitle} Final Examination`,
      duration_minutes: parseInt(examDuration, 10) || 45,
      total_marks: totalMarksNum,
      passing_marks: passMarksNum,
      passing_percentage: passPct,
      start_time: windowValidation.startIso,
      end_time: windowValidation.endIso,
      max_attempts: 2,
      shuffle_questions: true,
      show_answer_review: false,
      is_published: false,
      translations: examTranslations,
    };

    let savedExamId: string;
    if (examRecord) {
      const updated = await dataProvider.updateExamination(examRecord.id, examPayload);
      savedExamId = updated.id;
    } else {
      const created = await dataProvider.createExamination(examPayload);
      savedExamId = created.id;
    }

    // 2. Save questions
    const dbQuestions = await dataProvider.getExamQuestionsAdmin(savedExamId);
    const activeDbIds = new Set<string>();

    // Delete any placeholder questions from DB right away
    for (const dbQ of dbQuestions) {
      if (isPlaceholderQuestion(dbQ)) {
        try {
          await dataProvider.deleteExamQuestion(dbQ.id);
        } catch (delErr) {
          console.warn('Notice removing placeholder question from DB:', delErr);
        }
      }
    }

    if (examQuestions.length > 0) {
      for (let idx = 0; idx < examQuestions.length; idx++) {
        const q = examQuestions[idx];
        const existingDbId =
          q.id && !q.id.startsWith('temp_')
            ? q.id
            : dbQuestions.find(
                (dbQ) => dbQ.question_text.trim().toLowerCase() === q.question_text.trim().toLowerCase()
              )?.id;

        if (existingDbId && dbQuestions.some((dbQ) => dbQ.id === existingDbId)) {
          activeDbIds.add(existingDbId);
          await dataProvider.updateExamQuestion(existingDbId, {
            question_text: q.question_text,
            options: q.options,
            correct_option_index: q.correct_option_index,
            marks: q.marks,
            order_index: idx + 1,
            translations: q.translations || {},
          });
        } else {
          const created = await dataProvider.createExamQuestion({
            exam_id: savedExamId,
            question_text: q.question_text,
            options: q.options,
            correct_option_index: q.correct_option_index,
            marks: q.marks,
            order_index: idx + 1,
            translations: q.translations || {},
          });
          activeDbIds.add(created.id);
        }
      }
    }

    // Delete any old questions in DB that are no longer in examQuestions (e.g. replaced placeholders)
    for (const dbQ of dbQuestions) {
      if (!activeDbIds.has(dbQ.id)) {
        try {
          await dataProvider.deleteExamQuestion(dbQ.id);
        } catch (delErr) {
          console.warn('Notice removing old exam question:', delErr);
        }
      }
    }

    // Publish examination now that questions exist
    if (examQuestions.length > 0) {
      try {
        await dataProvider.publishExamination(savedExamId, true);
      } catch (e) {
        console.warn('Auto-publish examination notice:', e);
        await dataProvider.updateExamination(savedExamId, { is_published: true }).catch(() => {});
      }
    }

    // 3. Save certificate template mapping (null = Default built-in certificate)
    try {
      await dataProvider.updateCourse(targetCourseId, {
        certificate_template_id: selectedCertificateTemplateId || null,
      });
    } catch (tmplErr: any) {
      throw new Error(
        `Failed to save certificate template assignment on course: ${tmplErr?.message || 'Unknown database error'}`
      );
    }
  };

  // ----------------------------------------------------
  // SHARED COURSE SAVE & DRAFT-SAFE PERSISTENCE
  // ----------------------------------------------------
  const buildCoursePayload = (mode: 'draft' | 'next' | 'publish'): Partial<Course> => {
    const parsedDur = parseIntegerHoursInput(durationHours);
    const validHours = parsedDur.valid ? parsedDur.hours : null;
    const formattedDuration = validHours ? formatDuration(validHours) : legacyDurationText || '';

    const payload: Partial<Course> = {
      title: effectiveCourseTitle || 'Untitled Draft Course',
      description: effectiveCourseDesc,
      category: category.trim() || 'Cloud Computing',
      level: level || 'intermediate',
      duration_hours: validHours,
      duration: formattedDuration,
      instructor_name: effectiveInstructorName || user?.full_name || 'Course Instructor',
      thumbnail_url: thumbnailUrl.trim() || LOGO_MARK,
      ...(workshopId ? { workshop_id: workshopId } : {}),
      ...(courseIdRef.current ? {} : { created_by: user?.id }),
      is_paid: isPaid,
      price: isPaid ? (parseFloat(price) || 0) : 0,
      delivery_mode: deliveryMode,
      course_code: courseCode.trim() || null,
      place: place.trim() || firstTranslatedValue(courseTranslations, 'place') || null,
      what_you_will_learn: whatYouWillLearnText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      certificate_template_id: selectedCertificateTemplateId || null,
      translations: courseTranslations,
    };

    if (mode === 'draft') {
      payload.is_published = false;
      payload.status = 'draft';
    } else if (mode === 'next' && !courseIdRef.current) {
      payload.is_published = false;
      payload.status = 'draft';
    }

    return payload;
  };

  const upsertCourseRecord = async (payload: Partial<Course>): Promise<string> => {
    const existingId = courseIdRef.current;
    if (existingId) {
      const updated = await dataProvider.updateCourse(existingId, payload);
      return updated.id || existingId;
    }

    const created = await dataProvider.createCourse(payload);
    courseIdRef.current = created.id;
    loadedCourseIdRef.current = created.id;
    setCourseId(created.id);
    if (!editCourseId) {
      navigate(`/admin/courses/create?id=${created.id}`, { replace: true });
    }
    return created.id;
  };

  const persistBatchConfig = async (
    targetCourseId: string,
    targetStatus: 'draft' | 'open'
  ) => {
    if (deliveryMode !== 'batch') return;

    const rawOpenIso = localDateTimeToIso(batchEnrollOpens.date, batchEnrollOpens.time24);
    const rawCloseIso = localDateTimeToIso(batchEnrollCloses.date, batchEnrollCloses.time24);
    const rawStartIso = localDateTimeToIso(batchStartsOn.date, batchStartsOn.time24);
    const rawEndIso = localDateTimeToIso(batchEndsOn.date, batchEndsOn.time24);

    let enrollOpensIso: string;
    let enrollClosesIso: string;
    let startsOnIso: string;
    let endsOnIso: string;

    if (targetStatus === 'open') {
      if (!rawOpenIso || !rawCloseIso || !rawStartIso || !rawEndIso) {
        throw new Error('Set Enrollment Opens, Enrollment Closes, Batch Starts On, and Batch Ends On before publishing.');
      }
      const openMs = new Date(rawOpenIso).getTime();
      const closeMs = new Date(rawCloseIso).getTime();
      const startMs = new Date(rawStartIso).getTime();
      const endMs = new Date(rawEndIso).getTime();
      if (openMs > closeMs) {
        throw new Error('Enrollment Closes must be on or after Enrollment Opens (check both date and time).');
      }
      if (closeMs > startMs) {
        throw new Error('Enrollment Closes must be on or before Batch Starts On (if using the same day, set Enrollment Closes time earlier than Batch Starts On time).');
      }
      if (startMs >= endMs) {
        throw new Error('Batch Ends On must be strictly after Batch Starts On.');
      }
      enrollOpensIso = rawOpenIso;
      enrollClosesIso = rawCloseIso;
      startsOnIso = rawStartIso;
      endsOnIso = rawEndIso;
    } else {
      const normalized = normalizeBatchTimelineForDraft({
        enrollmentOpensAt: rawOpenIso,
        enrollmentClosesAt: rawCloseIso,
        startsOn: rawStartIso,
        endsOn: rawEndIso,
      });
      enrollOpensIso = normalized.enrollmentOpensAt;
      enrollClosesIso = normalized.enrollmentClosesAt;
      startsOnIso = normalized.startsOn;
      endsOnIso = normalized.endsOn;
    }

    const savedBatch = await dataProvider.adminUpsertBatch(
      {
        ...(batchId ? { id: batchId } : {}),
        course_id: targetCourseId,
        name: batchName.trim() || 'Cohort Batch 1',
        status: targetStatus,
        seats_total: Math.max(1, parseInt(batchSeatsTotal, 10) || 40),
        enrollment_opens_at: enrollOpensIso,
        enrollment_closes_at: enrollClosesIso,
        starts_on: startsOnIso,
        ends_on: endsOnIso,
        timezone: batchTimezone || 'Asia/Kolkata',
        mode: batchMode,
        venue: batchVenue.trim() || null,
        meeting_link: batchMeetingLink.trim() || null,
        is_paid: isPaid,
        price: isPaid ? parseFloat(price) || 0 : 0,
        waitlist_enabled: batchWaitlistEnabled,
        seat_hold_hours: Math.max(1, parseInt(batchSeatHoldHours, 10) || 48),
        requires_approval: batchRequiresApproval,
        late_after_minutes: Math.max(0, parseInt(batchLateAfterMinutes, 10) || 10),
        late_penalty_percent_per_day: Math.min(100, Math.max(0, parseFloat(batchLatePenaltyPct) || 20)),
        late_cutoff_days: Math.max(0, parseInt(batchLateCutoffDays, 10) || 3),
        pass_credits: Math.max(0, parseFloat(batchPassCredits) || 0),
        min_attendance_percent: batchMinAttendancePct.trim()
          ? Math.min(100, Math.max(0, parseFloat(batchMinAttendancePct) || 0))
          : null,
        class_days: batchClassDays,
        class_start_time: batchClassStartTime,
        class_end_time: batchClassEndTime,
        default_live_credits: Math.max(0, parseFloat(batchLiveCredits) || 2),
        default_assignment_credits: Math.max(0, parseFloat(batchAssignmentCredits) || 5),
        default_exam_credits: Math.max(0, parseFloat(batchExamCredits) || 20),
        release_certificates_after_finalize: batchReleaseAfterFinalize,
        leaderboard_hide_names: batchLeaderboardHideNames,
      },
      batchScheduledItems.map((it) => ({
        kind: it.kind,
        ref_id: it.ref_id || null,
        title: it.title,
        opens_at: it.opens_at,
        closes_at: it.closes_at || null,
        credits_max: it.credits_max,
        is_mandatory: it.is_mandatory,
      }))
    );
    if (savedBatch?.id) {
      setBatchId(savedBatch.id);
      if (Boolean(savedBatch.leaderboard_hide_names) !== batchLeaderboardHideNames) {
        await dataProvider
          .adminSetBatchLeaderboardVisibility(savedBatch.id, batchLeaderboardHideNames)
          .catch(() => {});
      }
    }
  };

  const executePublishCourse = async () => {
    if (saveInFlightRef.current) return;
    if (!publishValidation.valid) {
      setPublishAttemptedOnFinalStep(true);
      const firstMissing = publishValidation.missingItems[0];
      setSaveErrorMsg(
        t('admin.courseCreate.errPublishBlocked', { count: publishValidation.missingItems.length })
      );
      if (firstMissing && firstMissing.step !== step) {
        setStep(firstMissing.step);
      }
      return;
    }

    saveInFlightRef.current = true;
    setIsSaving(true);
    setSaveErrorMsg('');
    try {
      const payload = buildCoursePayload('publish');
      // Always keep/update row metadata before flipping publish status so failed exam save never leaves partial live course
      if (!courseIdRef.current) {
        payload.is_published = false;
        payload.status = 'draft';
      }

      const activeId = await upsertCourseRecord(payload);
      await handleSaveExamForCourse(activeId);
      await dataProvider.publishCourse(activeId, user?.id);
      if (deliveryMode === 'batch') {
        await persistBatchConfig(activeId, 'open');
      }

      setIsCoursePublished(true);
      setCourseStatus('published');
      showSuccessBanner(t('admin.courseCreate.bannerPublished'));
      setTimeout(() => {
        navigate('/admin/courses?tab=published');
      }, 1200);
    } catch (err: any) {
      const msg = err?.message || t('admin.courseCreate.errLoadFailed');
      setSaveErrorMsg(t('admin.courseCreate.errPublishFailed', { error: msg }));
    } finally {
      setIsSaving(false);
      saveInFlightRef.current = false;
    }
  };

  // ----------------------------------------------------
  // STEP 1 ACTIONS: Save Basic Details Draft & Proceed
  // ----------------------------------------------------
  const handleSaveStep1 = async (proceedToNext: boolean = false) => {
    if (saveInFlightRef.current) return;

    // Incomplete drafts are allowed cleanly; require Course Name only if completely empty on Step Next
    if (proceedToNext && !effectiveCourseTitle) {
      markTouched('title');
      setSaveErrorMsg(t('admin.courseCreate.errCourseNameStep1'));
      return;
    }
    if (durationHours.trim() && !durationCheck.valid) {
      setSaveErrorMsg(durationCheck.error || t('admin.courseCreate.errDurationInt'));
      return;
    }

    saveInFlightRef.current = true;
    setIsSaving(true);
    setSaveErrorMsg('');
    try {
      const hadExistingId = Boolean(courseIdRef.current);
      const mode = proceedToNext ? 'next' : 'draft';
      const payload = buildCoursePayload(mode);
      await upsertCourseRecord(payload);

      if (mode === 'draft') {
        setIsCoursePublished(false);
        setCourseStatus('draft');
        showSuccessBanner(
          hadExistingId
            ? t('admin.courseCreate.bannerDraftUpdated')
            : t('admin.courseCreate.bannerDraftSavedFirst')
        );
      } else {
        showSuccessBanner(
          hadExistingId
            ? t('admin.courseCreate.bannerDetailsUpdated')
            : t('admin.courseCreate.bannerDraftCreated')
        );
        setStep(deliveryMode === 'batch' ? 6 : 2);
      }
    } catch (err: any) {
      setSaveErrorMsg(t('admin.courseCreate.errSaveCourse', { error: err?.message || t('common.error') }));
    } finally {
      setIsSaving(false);
      saveInFlightRef.current = false;
    }
  };

  const handleSaveAndPublishStep1 = async () => {
    await executePublishCourse();
  };

  // Shared Save Draft handler for Steps 2-4 without modifying existing draft/publish data flow
  const handleSaveDraftFromWizard = async () => {
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    setIsSaving(true);
    setSaveErrorMsg('');
    try {
      const activeId = await upsertCourseRecord(buildCoursePayload('draft'));
      await handleSaveExamForCourse(activeId);
      if (deliveryMode === 'batch') {
        await persistBatchConfig(activeId, 'draft');
      }
      setIsCoursePublished(false);
      setCourseStatus('draft');
      showSuccessBanner(t('admin.courseCreate.bannerDraftSavedSimple'));
    } catch (err: any) {
      setSaveErrorMsg(t('admin.courseCreate.errSaveDraft', { error: err?.message || t('common.error') }));
    } finally {
      setIsSaving(false);
      saveInFlightRef.current = false;
    }
  };

  // ----------------------------------------------------
  // STEP 2 ACTIONS: Manage Modules, Sessions, Drive Links
  // ----------------------------------------------------
  const handleAddModule = async () => {
    if (!newModuleTitle.trim() || !courseId) return;
    setIsSaving(true);
    try {
      const newOrder = modules.length + 1;
      const modTranslations = setLocalizedFieldValue({}, authoringLanguage, 'title', newModuleTitle.trim());
      const created = await dataProvider.createModule(
        courseId,
        newModuleTitle.trim(),
        '',
        newOrder,
        modTranslations
      );
      setModules((prev) => [
        ...prev,
        {
          id: created.id,
          title: created.title,
          description: '',
          order_index: newOrder,
          translations: created.translations || modTranslations,
          sessions: [],
        },
      ]);
      setNewModuleTitle('');
      showSuccessBanner(t('admin.courseCreate.bannerModuleAdded', { title: created.title }));
    } catch (err: any) {
      alert(t('admin.courseCreate.errAddModule', { error: err.message }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRenameModule = async (moduleId: string, currentTitle: string) => {
    const existingMod = modules.find((m) => m.id === moduleId);
    const activeCurrent = existingMod
      ? localizeModule(existingMod, authoringLanguage).title
      : currentTitle;
    const langMeta = getLanguageMeta(authoringLanguage);
    const nextTitle = window.prompt(
      t('admin.courseCreate.promptRenameModule', { lang: langMeta.nativeName }),
      activeCurrent
    );
    if (nextTitle === null || !nextTitle.trim() || nextTitle.trim() === activeCurrent.trim()) return;
    setIsSaving(true);
    try {
      const updatedTranslations = setLocalizedFieldValue(
        existingMod?.translations,
        authoringLanguage,
        'title',
        nextTitle.trim()
      );
      const moduleUpdates: Partial<Module> = {
        translations: updatedTranslations,
        ...(authoringLanguage === 'en' || !existingMod?.title?.trim()
          ? { title: nextTitle.trim() }
          : {}),
      };
      await dataProvider.updateModule(moduleId, moduleUpdates);
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? {
                ...m,
                ...(moduleUpdates.title ? { title: moduleUpdates.title } : {}),
                translations: updatedTranslations,
              }
            : m
        )
      );
      showSuccessBanner(t('admin.courseCreate.bannerModuleRenamed', { title: nextTitle.trim() }));
    } catch (err: any) {
      alert(t('admin.courseCreate.errRenameModule', { error: err.message }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm(t('admin.courseCreate.confirmDeleteModule'))) return;
    setIsSaving(true);
    try {
      await dataProvider.deleteModule(moduleId);
      setModules((prev) => prev.filter((m) => m.id !== moduleId));
      showSuccessBanner(t('admin.courseCreate.bannerModuleDeleted'));
    } catch (err: any) {
      alert(t('admin.courseCreate.errDeleteModule', { error: err.message }));
    } finally {
      setIsSaving(false);
    }
  };

  // ----------------------------------------------------
  // QUIZ BUILDER HANDLERS (Google Forms style)
  // ----------------------------------------------------
  const handleAddQuizQuestion = () => {
    setQuizQuestions((prev) => [
      ...prev,
      {
        id: `q_${Date.now()}`,
        question_text: `Untitled Question ${prev.length + 1}`,
        question_type: 'multiple_choice',
        options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
        correct_option_index: 0,
        correct_option_indices: [0],
        accepted_answers: [],
        expected_answer: '',
        marks: 1,
        required: true,
      },
    ]);
  };

  const handleDuplicateQuestion = (idx: number) => {
    setQuizQuestions((prev) => {
      const q = prev[idx];
      const copy: QuizBuilderQuestion = {
        ...q,
        id: `q_${Date.now()}`,
        question_text: `${q.question_text} (Copy)`,
        options: [...(q.options || [])],
        correct_option_indices: [...(q.correct_option_indices || [])],
        accepted_answers: [...(q.accepted_answers || [])],
      };
      const updated = [...prev];
      updated.splice(idx + 1, 0, copy);
      return updated;
    });
  };

  const handleDeleteQuestion = (idx: number) => {
    if (quizQuestions.length <= 1) {
      alert(t('admin.courseCreate.alertQuizMinQuestion'));
      return;
    }
    setQuizQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateQuestion = (idx: number, field: string, value: any) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        if (field === 'question_type') {
          return switchQuestionType(q, value as QuizQuestionType);
        }
        if (field === 'correct_option_index') {
          const singleIdx = Number(value) || 0;
          return {
            ...q,
            correct_option_index: singleIdx,
            correct_option_indices: [singleIdx],
          };
        }
        return { ...q, [field]: value };
      })
    );
  };

  const handleToggleCorrectCheckbox = (qIdx: number, optIdx: number) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const current = Array.isArray(q.correct_option_indices) ? q.correct_option_indices : [];
        const exists = current.includes(optIdx);
        const next = exists
          ? current.filter((v) => v !== optIdx)
          : [...current, optIdx].sort((a, b) => a - b);
        return {
          ...q,
          correct_option_indices: next,
          correct_option_index: next[0] ?? 0,
        };
      })
    );
  };

  const handleAddAcceptedAnswer = (qIdx: number) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextAnswers = [...(q.accepted_answers || []), ''];
        return {
          ...q,
          accepted_answers: nextAnswers,
        };
      })
    );
  };

  const handleUpdateAcceptedAnswer = (qIdx: number, ansIdx: number, val: string) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextAnswers = [...(q.accepted_answers || [''])];
        nextAnswers[ansIdx] = val;
        return {
          ...q,
          accepted_answers: nextAnswers,
          expected_answer: nextAnswers.map((a) => a.trim()).filter(Boolean).join(', '),
        };
      })
    );
  };

  const handleRemoveAcceptedAnswer = (qIdx: number, ansIdx: number) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const current = q.accepted_answers || [''];
        if (current.length <= 1) {
          return { ...q, accepted_answers: [''], expected_answer: '' };
        }
        const nextAnswers = current.filter((_, ai) => ai !== ansIdx);
        return {
          ...q,
          accepted_answers: nextAnswers,
          expected_answer: nextAnswers.map((a) => a.trim()).filter(Boolean).join(', '),
        };
      })
    );
  };

  const handleAddOption = (qIdx: number) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, options: [...q.options, `Option ${q.options.length + 1}`] } : q
      )
    );
  };

  const handleRemoveOption = (qIdx: number, optIdx: number) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        if (q.options.length <= 2) {
          alert(t('admin.courseCreate.alertQuestionMinOptions'));
          return q;
        }
        const newOpts = q.options.filter((_, oi) => oi !== optIdx);
        const remappedMulti = (q.correct_option_indices || [])
          .filter((ci) => ci !== optIdx)
          .map((ci) => (ci > optIdx ? ci - 1 : ci));
        const remappedSingle =
          q.correct_option_index === optIdx
            ? 0
            : q.correct_option_index > optIdx
            ? q.correct_option_index - 1
            : q.correct_option_index;
        const newCorrect = remappedSingle >= newOpts.length ? 0 : remappedSingle;
        return {
          ...q,
          options: newOpts,
          correct_option_index: q.question_type === 'checkboxes' ? (remappedMulti[0] ?? 0) : newCorrect,
          correct_option_indices:
            q.question_type === 'checkboxes' ? remappedMulti : [newCorrect],
        };
      })
    );
  };

  const handleUpdateOption = (qIdx: number, optIdx: number, val: string) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const newOpts = [...q.options];
        newOpts[optIdx] = val;
        return { ...q, options: newOpts };
      })
    );
  };

  // ----------------------------------------------------
  // MULTIPLE VIDEO LINKS HANDLERS
  // ----------------------------------------------------
  const handleAddVideoLink = () => {
    setVideoLinks((prev) => [
      ...prev,
      {
        id: `v_${Date.now()}`,
        title: `Part ${prev.length + 1}: Video Lecture`,
        url: '',
        duration_minutes: 45,
      },
    ]);
  };

  const handleRemoveVideoLink = (idx: number) => {
    if (videoLinks.length <= 1) return;
    setVideoLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateVideoLink = (idx: number, field: string, value: any) => {
    setVideoLinks((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    );
  };

  // ----------------------------------------------------
  // START EDITING SESSION HANDLER
  // ----------------------------------------------------
  const handleStartEditSession = (moduleId: string, sess: any) => {
    setActiveModuleForSession(moduleId);
    setEditingSessionId(sess.id);
    setOpenMenuModuleId(null);

    // Determine content type
    let cType: 'video' | 'lesson' | 'quiz' | 'assignment' | 'document' | 'link' = 'video';
    if (sess.session_type === 'quiz' || sess.content_data?.is_quiz || sess.description?.includes('"is_quiz":true')) {
      cType = 'quiz';
    } else if (sess.session_type === 'assignment') {
      cType = 'assignment';
    } else if (sess.session_type === 'document') {
      cType = 'document';
    } else if (sess.session_type === 'lesson') {
      cType = 'lesson';
    } else if (sess.session_type === 'link') {
      cType = 'link';
    } else {
      cType = 'video';
    }
    setActiveContentType(cType);

    setNewSessionTitle(sess.title || '');
    setNewSessionDriveUrl(sess.drive_url || sess.video_lecture?.drive_url || '');
    setNewSessionDuration(String(sess.duration_minutes || 45));
    setSessionNotes(sess.description || '');

    // Load multiple video links if present
    if (sess.content_data?.video_links && sess.content_data.video_links.length > 0) {
      setVideoLinks(sess.content_data.video_links);
    } else if (sess.video_lectures && sess.video_lectures.length > 0) {
      setVideoLinks(
        sess.video_lectures.map((vl: any, idx: number) => ({
          id: vl.id || `v-${idx}`,
          title: vl.title || `Part ${idx + 1}: Video Lecture`,
          url: vl.drive_url,
          duration_minutes: vl.duration_minutes || 45,
        }))
      );
    } else if (sess.video_lecture?.drive_url || sess.drive_url) {
      const u = sess.video_lecture?.drive_url || sess.drive_url;
      setVideoLinks([
        {
          id: 'v1',
          title: sess.video_lecture?.title || sess.title || 'Part 1: Video Lecture',
          url: u,
          duration_minutes: sess.video_lecture?.duration_minutes || sess.duration_minutes || 45,
        },
      ]);
    } else {
      setVideoLinks([
        {
          id: 'v1',
          title: sess.title || 'Part 1: Video Lecture',
          url: '',
          duration_minutes: 45,
        },
      ]);
    }

    // Load quiz data if quiz
    if (cType === 'quiz') {
      let qData = sess.content_data;
      if (!qData && sess.description && sess.description.includes('"is_quiz":true')) {
        try {
          qData = JSON.parse(sess.description);
        } catch {}
      }
      if (qData) {
        setQuizTitle(qData.quiz_title || sess.title);
        setQuizDescription(qData.quiz_description || '');
        setQuizPassingPercentage(qData.passing_percentage ?? 50);
        setQuizTimeLimit(qData.time_limit_minutes || 15);
        if (qData.questions && qData.questions.length > 0) {
          setQuizQuestions(qData.questions.map((q: any, idx: number) => normalizeQuizQuestion(q, idx)));
        } else {
          setQuizQuestions(createDefaultQuizQuestions());
        }
      }
    }
  };

  // ----------------------------------------------------
  // ADD / UPDATE SESSION WITH DIVERSE CONTENT TYPES
  // ----------------------------------------------------
  const handleAddSession = async (moduleId: string) => {
    const sessionTitleToUse =
      newSessionTitle.trim() ||
      (activeContentType === 'quiz' ? quizTitle : 'Untitled Session');

    if (!sessionTitleToUse.trim()) {
      alert(t('admin.courseCreate.alertEnterSessionTitle'));
      return;
    }

    // Drive Link Validation: accept only URLs matching https://drive.google.com/file/d/<id>/..., https://drive.google.com/open?id=<id>, or https://docs.google.com/...
    if (activeContentType === 'document') {
      if (!newSessionDriveUrl.trim() || !isValidGoogleDriveUrl(newSessionDriveUrl)) {
        alert(t('admin.courseCreate.alertInvalidDriveLink'));
        return;
      }
    } else if (newSessionDriveUrl.trim() && !isValidGoogleDriveUrl(newSessionDriveUrl)) {
      alert(t('admin.courseCreate.alertInvalidDriveLink'));
      return;
    }

    if (activeContentType === 'video') {
      for (const v of videoLinks) {
        if (v && v.url && v.url.trim()) {
          const urlTrimmed = v.url.trim();
          if ((urlTrimmed.includes('drive.google.com') || urlTrimmed.includes('docs.google.com')) && !isValidGoogleDriveUrl(urlTrimmed)) {
            alert(t('admin.courseCreate.alertInvalidDriveLink'));
            return;
          }
        }
      }
    }

    setIsSaving(true);
    try {
      const mod = modules.find((m) => m.id === moduleId);
      const newOrder = (mod?.sessions.length || 0) + 1;

      // Map content type to database session_type
      let dbSessionType: 'lecture' | 'reading' | 'assignment' | 'quiz' = 'lecture';
      if (activeContentType === 'video') dbSessionType = 'lecture';
      else if (activeContentType === 'lesson' || activeContentType === 'document' || activeContentType === 'link') dbSessionType = 'reading';
      else if (activeContentType === 'assignment') dbSessionType = 'assignment';
      else if (activeContentType === 'quiz') dbSessionType = 'quiz';

      // Extract valid video links and primary URL
      const validVideoLinks = videoLinks.filter((v) => v && v.url && v.url.trim().length > 0);
      const primaryUrl =
        validVideoLinks.length > 0
          ? validVideoLinks[0].url.trim()
          : newSessionDriveUrl.trim();

      const driveParsed = parseGoogleDriveLink(primaryUrl);

      // Package Quiz Metadata for 100% resilient storage
      let sessionDescription = sessionNotes;
      let quizData: any = null;
      let preparedQuizQuestions: QuizBuilderQuestion[] = [];
      if (activeContentType === 'quiz') {
        for (let idx = 0; idx < quizQuestions.length; idx += 1) {
          const rawQ = quizQuestions[idx];
          const normalized = normalizeQuizQuestion(rawQ, idx);
          if (normalized.question_type === 'checkboxes') {
            if (!normalized.correct_option_indices || normalized.correct_option_indices.length === 0) {
              alert(t('admin.courseCreate.alertCheckboxNeedOne', { n: idx + 1 }));
              return;
            }
          }
          if (normalized.question_type === 'short_answer') {
            const validAnswers = (normalized.accepted_answers || []).map((a) => a.trim()).filter(Boolean);
            if (validAnswers.length === 0) {
              alert(t('admin.courseCreate.alertShortAnswerNeedOne', { n: idx + 1 }));
              return;
            }
            normalized.accepted_answers = validAnswers;
            normalized.expected_answer = validAnswers.join(', ');
            normalized.options = [];
          }
          preparedQuizQuestions.push(normalized);
        }

        quizData = {
          is_quiz: true,
          quiz_title: quizTitle || sessionTitleToUse,
          quiz_description: quizDescription,
          passing_percentage: quizPassingPercentage || 50,
          time_limit_minutes: Number(quizTimeLimit) || 15,
          questions: preparedQuizQuestions,
        };
        sessionDescription = JSON.stringify(quizData);
      }

      // ----------------------------------------------------
      // CASE 1: EDIT / UPDATE EXISTING SESSION
      // ----------------------------------------------------
      if (editingSessionId) {
        await dataProvider.updateSession(editingSessionId, {
          title: sessionTitleToUse,
          description: sessionDescription,
          session_type: dbSessionType,
          duration_minutes: Number(newSessionDuration) || 45,
          drive_folder_url: driveParsed.type === 'folder' ? primaryUrl : null,
        });

        // Only save video lectures if this is a video session
        if (validVideoLinks.length > 0) {
          await dataProvider.saveVideoLectures(editingSessionId, validVideoLinks);
        } else if (primaryUrl && activeContentType === 'video') {
          await dataProvider.saveVideoLecture(
            editingSessionId,
            sessionTitleToUse,
            primaryUrl,
            driveParsed.id || undefined,
            Number(newSessionDuration) || 45
          );
        }

        setModules((prev) =>
          prev.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  sessions: m.sessions.map((s) =>
                    s.id === editingSessionId
                      ? {
                          ...s,
                          title: sessionTitleToUse,
                          description: sessionDescription,
                          duration_minutes: Number(newSessionDuration) || 45,
                          session_type: activeContentType,
                          drive_url: primaryUrl,
                          drive_file_id: driveParsed.id || undefined,
                          content_data: {
                            ...s.content_data,
                            video_links: validVideoLinks.length > 0 ? validVideoLinks : s.content_data?.video_links,
                            ...(quizData || {}),
                          },
                        }
                      : s
                  ),
                }
              : m
          )
        );

        setActiveModuleForSession(null);
        setEditingSessionId(null);
        setOpenMenuModuleId(null);
        setNewSessionTitle('');
        setNewSessionDriveUrl('');
        setSessionNotes('');
        setAssignmentInstructions('');
        setNewSessionDuration('45');
        showSuccessBanner(`Session "${sessionTitleToUse}" updated successfully!`);
        return;
      }

      // ----------------------------------------------------
      // CASE 2: CREATE NEW SESSION
      // ----------------------------------------------------
      const created = await dataProvider.createSession(moduleId, {
        title: sessionTitleToUse,
        description: sessionDescription,
        session_type: dbSessionType,
        duration_minutes: Number(newSessionDuration) || (activeContentType === 'quiz' ? Number(quizTimeLimit) || 15 : 45),
        order_index: newOrder,
        drive_folder_url: driveParsed.type === 'folder' ? primaryUrl : null,
      });

      // 1. If Video lecture links provided, save all to video_lectures table
      if (validVideoLinks.length > 0) {
        await dataProvider.saveVideoLectures(created.id, validVideoLinks);
      } else if (primaryUrl && activeContentType === 'video') {
        await dataProvider.saveVideoLecture(
          created.id,
          sessionTitleToUse,
          primaryUrl,
          driveParsed.id || undefined,
          Number(newSessionDuration) || 45
        );
      }

      // 2. If Quiz, create in quizzes table too
      if (activeContentType === 'quiz' && courseId) {
        try {
          await dataProvider.createQuiz({
            course_id: courseId,
            module_id: moduleId,
            session_id: created.id,
            title: quizTitle || sessionTitleToUse,
            description: quizDescription,
            time_limit_minutes: Number(quizTimeLimit) || 15,
            passing_percentage: quizPassingPercentage || 50,
            questions: preparedQuizQuestions,
          });
        } catch (quizErr) {
          console.warn('Quiz created with session fallback:', quizErr);
        }
      }

      // 3. If Assignment, create in assignments table
      if (activeContentType === 'assignment' && courseId) {
        try {
          await dataProvider.createAssignment({
            course_id: courseId,
            module_id: moduleId,
            session_id: created.id,
            title: sessionTitleToUse,
            description: sessionNotes || 'Module Practical Assignment',
            instructions: assignmentInstructions,
            max_marks: assignmentMaxMarks || 100,
            passing_marks: assignmentPassingMarks || 50,
          });
        } catch (asnErr) {
          console.warn('Assignment created with session fallback:', asnErr);
        }
      }

      // 4. If Document or Lesson with file link
      if (
        (activeContentType === 'document' || activeContentType === 'lesson' || activeContentType === 'link') &&
        primaryUrl &&
        courseId
      ) {
        try {
          await dataProvider.saveLearningMaterial({
            course_id: courseId,
            module_id: moduleId,
            session_id: created.id,
            title: sessionTitleToUse,
            description: sessionNotes,
            drive_url: activeContentType !== 'link' ? primaryUrl : undefined,
            external_link: activeContentType === 'link' ? primaryUrl : undefined,
          });
        } catch (matErr) {
          console.warn('Material created with session fallback:', matErr);
        }
      }

      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? {
                ...m,
                sessions: [
                  ...m.sessions,
                  {
                    id: created.id,
                    title: created.title,
                    description: sessionDescription,
                    duration_minutes: Number(newSessionDuration) || 45,
                    session_type: activeContentType,
                    order_index: newOrder,
                    drive_url: primaryUrl,
                    drive_file_id: driveParsed.id || undefined,
                    content_data: {
                      video_links: videoLinks,
                      ...(quizData || {}),
                    },
                  },
                ],
              }
            : m
        )
      );

      setActiveModuleForSession(null);
      setEditingSessionId(null);
      setOpenMenuModuleId(null);
      setNewSessionTitle('');
      setNewSessionDriveUrl('');
      setSessionNotes('');
      setAssignmentInstructions('');
      setNewSessionDuration('45');
      showSuccessBanner(
        t('admin.courseCreate.bannerAddedContent', {
          type: activeContentType.toUpperCase(),
          title: created.title,
        })
      );
    } catch (err: any) {
      alert(t('admin.courseCreate.errSaveSession', { error: err.message }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSession = async (moduleId: string, sessionId: string) => {
    if (!confirm(t('admin.courseCreate.confirmDeleteSession'))) return;
    setIsSaving(true);
    try {
      await dataProvider.deleteSession(sessionId);
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? { ...m, sessions: m.sessions.filter((s) => s.id !== sessionId) }
            : m
        )
      );
      showSuccessBanner(t('admin.courseCreate.bannerSessionDeleted'));
    } catch (err: any) {
      alert(t('admin.courseCreate.errDeleteSession', { error: err.message }));
    } finally {
      setIsSaving(false);
    }
  };

  // ----------------------------------------------------
  // STEP 3/5 ACTIONS: Publish Course
  // ----------------------------------------------------
  const handlePublishCourse = async () => {
    await executePublishCourse();
  };

  if (isLoadingCourse) {
    return (
      <div className="py-20 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-600 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs text-slate-500 font-semibold uppercase">{t('admin.courseCreate.loadingCourse')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header and Step Indicators */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <Link
            to="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t('admin.courseCreate.backToCourses')}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {editCourseId ? t('admin.courseCreate.editTitle') : t('admin.courseCreate.createTitle')}
          </h1>
        </div>

        {/* Step Indicator Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button
            onClick={() => setStep(1)}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 1
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {t('admin.courseCreate.step1')}
          </button>
          {deliveryMode === 'batch' && (
            <button
              onClick={() => (courseId ? setStep(6) : alert(t('admin.courseCreate.saveBasicFirst')))}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                step === 6
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              Batch Details
            </button>
          )}
          <button
            onClick={() => (courseId ? setStep(2) : alert(t('admin.courseCreate.saveBasicFirst')))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 2
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {t('admin.courseCreate.step2')}
          </button>
          <button
            onClick={() => (courseId ? setStep(3) : alert(t('admin.courseCreate.saveBasicFirst')))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 3
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {t('admin.courseCreate.step3')}
          </button>
          <button
            onClick={() => (courseId ? setStep(4) : alert(t('admin.courseCreate.saveBasicFirst')))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 4
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {t('admin.courseCreate.step4')}
          </button>
          <button
            onClick={() => (courseId ? setStep(5) : alert(t('admin.courseCreate.saveBasicFirst')))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 5
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {t('admin.courseCreate.step5')}
          </button>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {saveErrorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-xs font-semibold flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{saveErrorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveErrorMsg('')}
            className="text-rose-500 hover:text-rose-700 p-0.5"
            aria-label={t('admin.courseCreate.ariaDismissError')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* STEP 1: BASIC COURSE DETAILS */}
      {/* ======================================================== */}
      {step === 1 && (
        <Card className="p-6 sm:p-8 space-y-6 border-slate-200 dark:border-slate-800 shadow-sm">
          {/* Delivery Type Choice */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Delivery type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  deliveryMode === 'self_paced'
                    ? 'border-[#1b6b3a] bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <input
                  type="radio"
                  name="delivery_mode"
                  checked={deliveryMode === 'self_paced'}
                  onChange={() => setDeliveryMode('self_paced')}
                  className="mt-0.5 text-[#1b6b3a] focus:ring-[#1b6b3a]"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 dark:text-white block">
                    Self-paced (default)
                  </span>
                  <span className="text-slate-500">
                    Students enroll anytime and finish lessons at their own pace.
                  </span>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  deliveryMode === 'batch'
                    ? 'border-[#1b6b3a] bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <input
                  type="radio"
                  name="delivery_mode"
                  checked={deliveryMode === 'batch'}
                  onChange={() => setDeliveryMode('batch')}
                  className="mt-0.5 text-[#1b6b3a] focus:ring-[#1b6b3a]"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 dark:text-white block">
                    Batch-based cohort
                  </span>
                  <span className="text-slate-500">
                    Fixed enrollment window, live class schedule, seat cap, waitlist, and credits.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('admin.courseCreate.step1Title')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('admin.courseCreate.step1Subtitle')}
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <Input
                label={t('admin.courseCreate.courseTitleLabel')}
                placeholder={
                  authoringLanguage !== 'en' && title.trim()
                    ? `${title} (${getLanguageMeta(authoringLanguage).nativeName})`
                    : t('admin.courseCreate.titlePlaceholder')
                }
                value={getAuthoringCourseField('title', title)}
                onChange={(e) => setAuthoringCourseField('title', e.target.value, setTitle)}
                onBlur={() => markTouched('title')}
                error={getVisibleFieldError('title', effectiveCourseTitle)}
                required
              />
              {authoringLanguage !== 'en' && title.trim() && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-1">
                  English: {title}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Textarea
                label={t('admin.courseCreate.courseDescLabel')}
                rows={4}
                placeholder={
                  authoringLanguage !== 'en' && description.trim()
                    ? `${description.slice(0, 90)}...`
                    : t('admin.courseCreate.descPlaceholder')
                }
                value={getAuthoringCourseField('description', description)}
                onChange={(e) => setAuthoringCourseField('description', e.target.value, setDescription)}
                onBlur={() => markTouched('description')}
                error={getVisibleFieldError('description', effectiveCourseDesc)}
                required
              />
              {authoringLanguage !== 'en' && description.trim() && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-1 line-clamp-2">
                  English: {description}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                  {t('admin.courseCreate.categoryLabel')}
                </label>

                {!isAddingCategory ? (
                  <select
                    value={category}
                    onBlur={() => markTouched('category')}
                    onChange={(e) => {
                      if (e.target.value === '__add_new__') {
                        setIsAddingCategory(true);
                        setCategoryFeedback(null);
                      } else {
                        setCategory(e.target.value);
                      }
                    }}
                    className={getFieldControlClasses(
                      Boolean(getVisibleFieldError('category', category)),
                      'h-11 py-2'
                    )}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {getLocalizedCategoryLabel(cat.name, t)}
                      </option>
                    ))}
                    <option
                      value="__add_new__"
                      className="font-bold text-[#1b6b3a] bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      {t('admin.courseCreate.addNewCategoryOpt')}
                    </option>
                  </select>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddCustomCategory();
                        }
                      }}
                      placeholder={t('admin.courseCreate.newCategoryPlaceholder')}
                      className={getFieldControlClasses(false, 'flex-1 min-w-[180px] h-11 py-2.5')}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={isSavingCategory}
                      onClick={() => void handleAddCustomCategory()}
                    >
                      {isSavingCategory ? t('admin.courseCreate.saving') : t('admin.courseCreate.addBtn')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsAddingCategory(false);
                        setNewCategoryName('');
                        setCategoryFeedback(null);
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                )}

                {categoryFeedback && (
                  <p
                    className={`text-[11px] font-medium ${
                      categoryFeedback.type === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : categoryFeedback.type === 'info'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {categoryFeedback.message}
                  </p>
                )}
                {getVisibleFieldError('category', category) && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {getVisibleFieldError('category', category)}
                  </p>
                )}
              </div>

              <Select
                label={t('admin.courseCreate.targetLevelLabel')}
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                onBlur={() => markTouched('level')}
                error={getVisibleFieldError('level', level)}
                options={[
                  { value: 'beginner', label: t('admin.courseCreate.levelBeginner') },
                  { value: 'intermediate', label: t('admin.courseCreate.levelIntermediate') },
                  { value: 'advanced', label: t('admin.courseCreate.levelAdvanced') },
                  { value: 'all_levels', label: t('admin.courseCreate.levelAllLevels') },
                ]}
              />

              <Input
                label={t('admin.courseCreate.durationHoursLabel')}
                type="text"
                inputMode="numeric"
                placeholder={t('admin.courseCreate.durationPlaceholder')}
                value={durationHours}
                onChange={(e) => {
                  setDurationHours(e.target.value);
                  if (legacyDurationText) setLegacyDurationText(null);
                }}
                onBlur={() => markTouched('duration')}
                error={getVisibleFieldError('duration', durationHours)}
                helperText={
                  durationCheck.valid && durationCheck.hours
                    ? t('admin.courseCreate.durationDisplaysAs', {
                        duration: formatLocalizedDuration(durationCheck.hours, t),
                      })
                    : legacyDurationText
                    ? t('admin.courseCreate.durationLegacy', { legacy: legacyDurationText })
                    : t('admin.courseCreate.durationDefaultHelp')
                }
              />
            </div>

            <div className="space-y-4">
              <Input
                label={`${t('admin.courseCreate.instructorLabel')} *`}
                placeholder={
                  authoringLanguage !== 'en' && instructorName.trim()
                    ? `${instructorName} (${getLanguageMeta(authoringLanguage).nativeName})`
                    : t('admin.courseCreate.instructorPlaceholder')
                }
                value={getAuthoringCourseField('instructor_name', instructorName)}
                onChange={(e) =>
                  setAuthoringCourseField('instructor_name', e.target.value, setInstructorName)
                }
                onBlur={() => markTouched('instructorName')}
                error={getVisibleFieldError('instructorName', effectiveInstructorName)}
              />
              <Input
                label={t('admin.courseCreate.courseCodeLabel')}
                placeholder={t('admin.courseCreate.courseCodePlaceholder')}
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
              />
              <Input
                label={t('admin.courseCreate.placeLabel')}
                placeholder={t('admin.courseCreate.placePlaceholder')}
                value={getAuthoringCourseField('place', place)}
                onChange={(e) => setAuthoringCourseField('place', e.target.value, setPlace)}
              />
            </div>

            {SHOW_WHAT_YOU_WILL_LEARN_SECTION && (
              <Textarea
                label={t('admin.courseCreate.whatYouLearnLabel')}
                rows={3}
                placeholder={t('admin.courseCreate.placeholderWhatYouLearn')}
                value={whatYouWillLearnText}
                onChange={(e) => setWhatYouWillLearnText(e.target.value)}
              />
            )}

            {/* Thumbnail Upload + URL Fallback */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-brand-600" />
                  <span>{t('admin.courseCreate.thumbnailTitle')}</span>
                </label>
                <span className="text-[11px] text-slate-500">
                  {t('admin.courseCreate.thumbnailRule')}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <div className="w-full sm:w-44 h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center p-2 shrink-0">
                  <img
                    src={thumbnailUrl.trim() || LOGO_MARK}
                    alt={title || 'Course thumbnail preview'}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handleThumbnailUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingThumbnail}
                      onClick={() => thumbnailInputRef.current?.click()}
                      leftIcon={<Upload className="w-3.5 h-3.5" />}
                    >
                      {isUploadingThumbnail
                        ? t('admin.courseCreate.uploading')
                        : thumbnailUrl.trim()
                        ? t('admin.courseCreate.replaceImage')
                        : t('admin.courseCreate.uploadImage')}
                    </Button>
                    {thumbnailUrl.trim() && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setThumbnailUrl('');
                          setThumbnailError(null);
                        }}
                        leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                      >
                        {t('admin.courseCreate.removeBtn')}
                      </Button>
                    )}
                  </div>

                  <Input
                    label={t('admin.courseCreate.thumbnailUrlLabel')}
                    placeholder="https://..."
                    value={thumbnailUrl}
                    onChange={(e) => {
                      setThumbnailUrl(e.target.value);
                      setThumbnailError(null);
                    }}
                  />

                  {thumbnailError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      {thumbnailError}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Course Access & Pricing Selector */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                {t('admin.courseCreate.accessPricingTitle')}
              </label>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="pricing_type"
                    checked={!isPaid}
                    onChange={() => setIsPaid(false)}
                    className="text-[#1b6b3a] focus:ring-[#1b6b3a] h-4 w-4"
                  />
                  <span>{t('admin.courseCreate.freeCourseOption')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="pricing_type"
                    checked={isPaid}
                    onChange={() => setIsPaid(true)}
                    className="text-[#1b6b3a] focus:ring-[#1b6b3a] h-4 w-4"
                  />
                  <span>{t('admin.courseCreate.paidCourseOption')}</span>
                </label>
              </div>

              {isPaid && (
                <div className="pt-2 max-w-xs animate-in fade-in duration-200">
                  <Input
                    label={t('admin.courseCreate.priceInrLabel')}
                    type="number"
                    min="1"
                    placeholder="e.g. 1999"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    onBlur={() => markTouched('price')}
                    error={getVisibleFieldError('price', price)}
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t('admin.courseCreate.priceInrHint')}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className={FORM_ACTIONS_FOOTER_CLASS}>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isSaving}
              onClick={() => handleSaveStep1(false)}
              leftIcon={<Save className="w-4 h-4" />}
            >
              {t('common.saveDraft')}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={isSaving}
              onClick={() => handleSaveStep1(true)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {deliveryMode === 'batch'
                ? 'Next: Batch Details'
                : t('admin.courseCreate.nextContentBtn')}
            </Button>
          </div>
        </Card>
      )}

      {/* ======================================================== */}
      {/* BATCH DETAILS STEP (Step 6 when deliveryMode === 'batch') */}
      {/* ======================================================== */}
      {step === 6 && deliveryMode === 'batch' && (
        <Card className="p-6 sm:p-8 space-y-6 border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Batch Details & Rules
              </h2>
              <p className="text-xs text-slate-500">
                Set cohort dates, seats, class schedule, late rules, credits, and certificate release.
              </p>
            </div>
            <Badge variant={isPaid ? 'warning' : 'success'}>
              {isPaid
                ? `Paid · ₹${(parseFloat(price) || 0).toLocaleString('en-IN')}`
                : 'Free Batch'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Batch Name"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="e.g. June 2026 Evening Cohort"
              required
            />
            <Input
              label="Total Seats"
              type="number"
              min="1"
              value={batchSeatsTotal}
              onChange={(e) => setBatchSeatsTotal(e.target.value)}
              required
            />
          </div>

          {/* Enrollment & Cohort Window (Custom DateTimePicker only) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DateTimePicker
              label="Enrollment Opens"
              value={batchEnrollOpens}
              onChange={setBatchEnrollOpens}
              minDate={isCoursePublished ? '2020-01-01' : undefined}
            />
            <DateTimePicker
              label="Enrollment Closes"
              value={batchEnrollCloses}
              onChange={setBatchEnrollCloses}
              minDate={batchEnrollOpens.date || (isCoursePublished ? '2020-01-01' : undefined)}
            />
            <DateTimePicker
              label="Batch Starts On"
              value={batchStartsOn}
              onChange={setBatchStartsOn}
              minDate={batchEnrollCloses.date || (isCoursePublished ? '2020-01-01' : undefined)}
            />
            <DateTimePicker
              label="Batch Ends On"
              value={batchEndsOn}
              onChange={setBatchEndsOn}
              minDate={batchStartsOn.date || (isCoursePublished ? '2020-01-01' : undefined)}
            />
          </div>

          {(() => {
            const o = localDateTimeToIso(batchEnrollOpens.date, batchEnrollOpens.time24);
            const c = localDateTimeToIso(batchEnrollCloses.date, batchEnrollCloses.time24);
            const s = localDateTimeToIso(batchStartsOn.date, batchStartsOn.time24);
            const e = localDateTimeToIso(batchEndsOn.date, batchEndsOn.time24);
            const timelineErr =
              (o && c && new Date(o).getTime() > new Date(c).getTime()
                ? 'Enrollment Closes must be on or after Enrollment Opens.'
                : null) ||
              (c && s && new Date(c).getTime() > new Date(s).getTime()
                ? 'Enrollment Closes must be on or before Batch Starts On (including the time of day).'
                : null) ||
              (s && e && new Date(s).getTime() >= new Date(e).getTime()
                ? 'Batch Ends On must be strictly after Batch Starts On.'
                : null);
            return timelineErr ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {timelineErr}
              </p>
            ) : null;
          })()}

          {/* Class Days, Timings & Timezone */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                Class Days
              </label>
              <div className="flex flex-wrap gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                  const selected = batchClassDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setBatchClassDays((prev) =>
                          prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        selected
                          ? 'bg-[#1b6b3a] text-white border-[#1b6b3a]'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Class Start Time (HH:mm)"
                value={batchClassStartTime}
                onChange={(e) => setBatchClassStartTime(e.target.value)}
                placeholder="18:00"
              />
              <Input
                label="Class End Time (HH:mm)"
                value={batchClassEndTime}
                onChange={(e) => setBatchClassEndTime(e.target.value)}
                placeholder="19:30"
              />
              <Select
                label="Timezone"
                value={batchTimezone}
                onChange={(e) => setBatchTimezone(e.target.value)}
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
              </Select>
            </div>
          </div>

          {/* Delivery Mode & Pricing Reuse */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <Select
                label="Session Mode"
                value={batchMode}
                onChange={(e) => setBatchMode(e.target.value as any)}
              >
                <option value="online">Online (Live meeting link)</option>
                <option value="in_person">In-person (Venue)</option>
                <option value="hybrid">Hybrid (Link + Venue)</option>
              </Select>

              {(batchMode === 'online' || batchMode === 'hybrid') && (
                <Input
                  label="Meeting Link"
                  value={batchMeetingLink}
                  onChange={(e) => setBatchMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                />
              )}

              {(batchMode === 'in_person' || batchMode === 'hybrid') && (
                <Input
                  label="Venue Address"
                  value={batchVenue}
                  onChange={(e) => setBatchVenue(e.target.value)}
                  placeholder="TNV Training Center, Chennai"
                />
              )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                Batch Fee (shared with course pricing & UPI settings)
              </label>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="batch_pricing_type"
                    checked={!isPaid}
                    onChange={() => setIsPaid(false)}
                  />
                  <span>Free</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="batch_pricing_type"
                    checked={isPaid}
                    onChange={() => setIsPaid(true)}
                  />
                  <span>Paid</span>
                </label>
              </div>

              {isPaid && (
                <div className="space-y-2">
                  <Input
                    label="Price (INR)"
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                  {!hasAdminPaymentDetails && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      UPI / bank payment details are not set in Platform Settings yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Seat Hold, Waitlist, Approval & Late Rules */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Seat Hold, Waitlist & Late Rules
            </h3>
            <div className="flex flex-wrap gap-6 text-xs font-bold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchWaitlistEnabled}
                  onChange={(e) => setBatchWaitlistEnabled(e.target.checked)}
                />
                <span>Enable waitlist when full</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchRequiresApproval}
                  onChange={(e) => setBatchRequiresApproval(e.target.checked)}
                />
                <span>Require manual approval for enrollments</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input
                label="Unpaid Seat Hold (hours)"
                type="number"
                min="1"
                value={batchSeatHoldHours}
                onChange={(e) => setBatchSeatHoldHours(e.target.value)}
              />
              <Input
                label="Late Join After (minutes)"
                type="number"
                min="0"
                value={batchLateAfterMinutes}
                onChange={(e) => setBatchLateAfterMinutes(e.target.value)}
              />
              <Input
                label="Late Penalty (% per day)"
                type="number"
                min="0"
                max="100"
                value={batchLatePenaltyPct}
                onChange={(e) => setBatchLatePenaltyPct(e.target.value)}
              />
              <Input
                label="Late Cutoff (days)"
                type="number"
                min="0"
                value={batchLateCutoffDays}
                onChange={(e) => setBatchLateCutoffDays(e.target.value)}
              />
            </div>
          </div>

          {/* Credit Settings & Schedule Items */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Credit Rules & Pass Mark
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const sIso = localDateTimeToIso(batchStartsOn.date, batchStartsOn.time24);
                  const eIso = localDateTimeToIso(batchEndsOn.date, batchEndsOn.time24);
                  if (!sIso || !eIso) {
                    setSaveErrorMsg('Pick Batch Starts On and Ends On dates before generating schedule items.');
                    return;
                  }
                  const generated = generateDefaultBatchScheduleItems({
                    startsOnIso: sIso,
                    endsOnIso: eIso,
                    classDays: batchClassDays,
                    startTime24: batchClassStartTime,
                    endTime24: batchClassEndTime,
                    liveCreditsEach: parseFloat(batchLiveCredits) || 2,
                    assignmentCreditsEach: parseFloat(batchAssignmentCredits) || 5,
                    examCredits: parseFloat(batchExamCredits) || 20,
                  });
                  setBatchScheduledItems(generated);
                  const totalMax = generated.reduce((sum, item) => sum + item.credits_max, 0);
                  setBatchPassCredits(String(Math.round(totalMax * 0.6)));
                  showSuccessBanner(`Generated ${generated.length} schedule items (${totalMax} total credits).`);
                }}
              >
                Auto-generate schedule items
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <Input
                label="Live Class Credits"
                type="number"
                min="0"
                value={batchLiveCredits}
                onChange={(e) => setBatchLiveCredits(e.target.value)}
              />
              <Input
                label="Assignment Credits"
                type="number"
                min="0"
                value={batchAssignmentCredits}
                onChange={(e) => setBatchAssignmentCredits(e.target.value)}
              />
              <Input
                label="Final Exam Credits"
                type="number"
                min="0"
                value={batchExamCredits}
                onChange={(e) => setBatchExamCredits(e.target.value)}
              />
              <Input
                label="Pass Credits"
                type="number"
                min="0"
                value={batchPassCredits}
                onChange={(e) => setBatchPassCredits(e.target.value)}
              />
              <Input
                label="Min Attendance % (opt)"
                type="number"
                min="0"
                max="100"
                placeholder="e.g. 75"
                value={batchMinAttendancePct}
                onChange={(e) => setBatchMinAttendancePct(e.target.value)}
              />
            </div>

            {/* Quick Add Single Schedule Item */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
                <Select
                  label="Item Type"
                  value={newBatchItemKind}
                  onChange={(e) => {
                    const nextKind = e.target.value as any;
                    setNewBatchItemKind(nextKind);
                    setNewBatchItemMandatory(nextKind === 'exam');
                    setNewBatchItemCredits(
                      nextKind === 'exam'
                        ? batchExamCredits
                        : nextKind === 'assignment'
                        ? batchAssignmentCredits
                        : nextKind === 'live_class'
                        ? batchLiveCredits
                        : '0'
                    );
                  }}
                >
                  <option value="live_class">Live Class</option>
                  <option value="lesson">Lesson</option>
                  <option value="assignment">Assignment</option>
                  <option value="exam">Final Exam</option>
                </Select>
                <Input
                  label="Title"
                  value={newBatchItemTitle}
                  onChange={(e) => setNewBatchItemTitle(e.target.value)}
                  placeholder="Session title"
                />
                <DateTimePicker
                  label="Opens At"
                  value={newBatchItemOpens}
                  onChange={setNewBatchItemOpens}
                  minDate={isCoursePublished ? '2020-01-01' : undefined}
                />
                <DateTimePicker
                  label="Closes / Due At"
                  value={newBatchItemCloses}
                  onChange={setNewBatchItemCloses}
                  minDate={newBatchItemOpens.date || (isCoursePublished ? '2020-01-01' : undefined)}
                />
                <div className="flex items-center gap-2">
                  <Input
                    label="Credits"
                    type="number"
                    min="0"
                    value={newBatchItemCredits}
                    onChange={(e) => setNewBatchItemCredits(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    className="mt-5 shrink-0"
                    onClick={() => {
                      const opensIso = localDateTimeToIso(newBatchItemOpens.date, newBatchItemOpens.time24);
                      if (!newBatchItemTitle.trim() || !opensIso) {
                        setSaveErrorMsg('Enter an item title and Opens At date/time.');
                        return;
                      }
                      const closesIso = localDateTimeToIso(newBatchItemCloses.date, newBatchItemCloses.time24);
                      setBatchScheduledItems((prev) => [
                        ...prev,
                        {
                          id: `custom-${Date.now()}`,
                          kind: newBatchItemKind,
                          title: newBatchItemTitle.trim(),
                          opens_at: opensIso,
                          closes_at: closesIso,
                          credits_max: Math.max(0, parseFloat(newBatchItemCredits) || 0),
                          is_mandatory: newBatchItemMandatory,
                        },
                      ]);
                      setNewBatchItemTitle('');
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>

            {batchScheduledItems.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                {batchScheduledItems.map((it) => (
                  <div
                    key={it.id}
                    className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {it.kind.replace('_', ' ')}
                      </Badge>
                      <span className="font-bold text-slate-900 dark:text-white">{it.title}</span>
                      <span className="text-slate-500">
                        {new Date(it.opens_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1 cursor-pointer text-[11px]">
                        <input
                          type="checkbox"
                          checked={it.is_mandatory}
                          onChange={(e) =>
                            setBatchScheduledItems((prev) =>
                              prev.map((row) =>
                                row.id === it.id ? { ...row, is_mandatory: e.target.checked } : row
                              )
                            )
                          }
                        />
                        <span>Mandatory</span>
                      </label>
                      <span className="font-semibold">{it.credits_max} cr</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBatchScheduledItems((prev) => prev.filter((row) => row.id !== it.id))
                        }
                        className="text-rose-500 hover:text-rose-700"
                        title="Remove scheduled item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Certificate Rule Summary & Finalize Flag */}
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 text-xs">
              <p className="font-bold text-emerald-900 dark:text-emerald-200">
                Certificate Rule Summary
              </p>
              <p className="text-emerald-800 dark:text-emerald-300">
                Attendance {batchLiveCredits || 2} credits per live class, assignments{' '}
                {batchAssignmentCredits || 5} each, final exam {batchExamCredits || 20}. Pass mark{' '}
                {batchPassCredits || 0} of{' '}
                {batchScheduledItems.reduce((sum, i) => sum + Number(i.credits_max || 0), 0)} total
                scheduled credits.
              </p>
              <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-white pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchReleaseAfterFinalize}
                  onChange={(e) => setBatchReleaseAfterFinalize(e.target.checked)}
                />
                <span>Release certificates: after I finalize the batch</span>
              </label>
              <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchLeaderboardHideNames}
                  onChange={(e) => setBatchLeaderboardHideNames(e.target.checked)}
                />
                <span>Hide student names on batch leaderboard (show initials only)</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setStep(1)}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Back to Basic Details
            </Button>

            <div className={FORM_BUTTON_GROUP_CLASS}>
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={isSaving}
                onClick={handleSaveDraftFromWizard}
                leftIcon={<Save className="w-4 h-4" />}
              >
                {t('common.saveDraft')}
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={isSaving}
                onClick={async () => {
                  setSaveErrorMsg('');
                  try {
                    if (courseId) {
                      await persistBatchConfig(courseId, isCoursePublished ? 'open' : 'draft');
                    }
                    setStep(2);
                  } catch (err: any) {
                    setSaveErrorMsg(err?.message || 'Failed to save batch timeline.');
                  }
                }}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {t('admin.courseCreate.nextContentBtn')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ======================================================== */}
      {/* STEP 2: COURSE CONTENT AND GOOGLE DRIVE LINKS */}
      {/* ======================================================== */}
      {step === 2 && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8 space-y-5 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {t('admin.courseCreate.step2Title')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('admin.courseCreate.step2Subtitle')}
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(deliveryMode === 'batch' ? 6 : 1)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  {deliveryMode === 'batch' ? 'Back: Batch Details' : t('admin.courseCreate.backBasicBtn')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('admin.courseCreate.nextExamBtn')}
                </Button>
              </div>
            </div>

            {/* Add Module Input */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1 w-full">
                  <Input
                    label={t('admin.courseCreate.moduleTitleLabel')}
                    placeholder={t('admin.courseCreate.modulePlaceholder')}
                    value={newModuleTitle}
                    onChange={(e) => setNewModuleTitle(e.target.value)}
                    helperText={
                      !courseId
                        ? t('admin.courseCreate.saveStep1First')
                        : t('admin.courseCreate.moduleHelper')
                    }
                  />
                </div>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleAddModule}
                  disabled={!newModuleTitle.trim() || !courseId || isSaving}
                  className="shrink-0 sm:mb-6"
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  {t('admin.courseCreate.addModuleBtn')}
                </Button>
              </div>
              {publishValidation.fieldErrors.modules && (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                  {publishValidation.fieldErrors.modules}
                </p>
              )}
            </div>
          </Card>

          {/* Module & Session Tree */}
          <div className="space-y-4">
            {modules.length === 0 ? (
              <Card className="p-10 text-center text-xs text-slate-500 border-dashed border-2">
                {t('admin.courseCreate.noModulesYet')}
              </Card>
            ) : (
              modules.map((mod, modIdx) => (
                <Card key={mod.id} className="p-6 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-600 font-bold text-xs flex items-center justify-center">
                        {modIdx + 1}
                      </span>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        {localizeModule(mod, authoringLanguage).title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleRenameModule(mod.id, mod.title)}
                        className="p-1 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-slate-800 transition-colors"
                        title={t('admin.courseCreate.renameModuleTitle')}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <Badge variant="outline">{t('admin.courseCreate.sessionsCount', { count: mod.sessions.length })}</Badge>
                    </div>

                    <div className="flex items-center gap-2 relative">
                      <div className="relative">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setOpenMenuModuleId(openMenuModuleId === mod.id ? null : mod.id)}
                          leftIcon={<Plus className="w-3.5 h-3.5" />}
                          rightIcon={<ChevronDown className="w-3.5 h-3.5" />}
                          className="bg-brand-600 hover:bg-brand-700 text-white font-bold"
                        >
                          {t('admin.courseCreate.addContentBtn')}
                        </Button>

                        {/* Dropdown Menu (Image 2 style) */}
                        {openMenuModuleId === mod.id && (
                          <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 py-2.5 animate-in fade-in zoom-in-95">
                            <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1">
                              {t('admin.courseCreate.createContentHeading')}
                            </div>
                            {[
                              { type: 'lesson', label: t('admin.courseCreate.typeLesson'), icon: FileText, desc: t('admin.courseCreate.typeLessonDesc') },
                              { type: 'quiz', label: t('admin.courseCreate.typeQuiz'), icon: HelpCircle, desc: t('admin.courseCreate.typeQuizDesc') },
                              { type: 'assignment', label: t('admin.courseCreate.typeAssignment'), icon: FileCheck2, desc: t('admin.courseCreate.typeAssignmentDesc') },
                              { type: 'document', label: t('admin.courseCreate.typeDocument'), icon: FileDown, desc: t('admin.courseCreate.typeDocumentDesc') },
                              { type: 'video', label: t('admin.courseCreate.typeVideo'), icon: Video, desc: t('admin.courseCreate.typeVideoDesc') },
                              { type: 'link', label: t('admin.courseCreate.typeLink'), icon: ExternalLink, desc: t('admin.courseCreate.typeLinkDesc') },
                            ].map((item) => (
                              <button
                                key={item.type}
                                type="button"
                                onClick={() => {
                                  setEditingSessionId(null);
                                  setActiveModuleForSession(mod.id);
                                  setActiveContentType(item.type as any);
                                  setOpenMenuModuleId(null);
                                  setNewSessionTitle('');
                                  setNewSessionDriveUrl('');
                                  setSessionNotes('');
                                  if (item.type === 'quiz') {
                                    setQuizTitle(`${mod.title} Assessment`);
                                    setQuizDescription('Answer all questions to test your understanding.');
                                    setQuizPassingPercentage(50);
                                    setQuizTimeLimit(15);
                                    setQuizQuestions(createDefaultQuizQuestions());
                                  }
                                }}
                                className="w-full text-left px-3.5 py-2.5 hover:bg-brand-50/70 dark:hover:bg-slate-800 flex items-center gap-3 transition-colors group"
                              >
                                <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors">
                                  <item.icon className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors">
                                    {item.label}
                                  </div>
                                  <div className="text-[10px] text-slate-400">{item.desc}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteModule(mod.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                        title={t('admin.courseCreate.titleDeleteModule')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Add Content Form / Modal for this Module */}
                  {activeModuleForSession === mod.id && (
                    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-brand-500/80 shadow-lg space-y-5 animate-in fade-in">
                      {/* Sub-header & Type Switcher Pills */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-600">
                            {activeContentType === 'video' && <Video className="w-4 h-4" />}
                            {activeContentType === 'lesson' && <FileText className="w-4 h-4" />}
                            {activeContentType === 'quiz' && <HelpCircle className="w-4 h-4" />}
                            {activeContentType === 'assignment' && <FileCheck2 className="w-4 h-4" />}
                            {activeContentType === 'document' && <FileDown className="w-4 h-4" />}
                            {activeContentType === 'link' && <ExternalLink className="w-4 h-4" />}
                          </span>
                          <div>
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                              {t('admin.courseCreate.newContentInModule', { type: activeContentType, module: mod.title })}
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              {t('admin.courseCreate.configureMaterials')}
                            </p>
                          </div>
                        </div>

                        {/* Quick Type Switcher */}
                        <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                          {(['video', 'lesson', 'quiz', 'assignment', 'document', 'link'] as const).map((ct) => (
                            <button
                              key={ct}
                              type="button"
                              onClick={() => setActiveContentType(ct)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all capitalize ${
                                activeContentType === ct
                                  ? 'bg-white dark:bg-slate-900 text-brand-600 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {ct}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 1. QUIZ BUILDER (Google Forms style from Image 4!) */}
                      {activeContentType === 'quiz' && (
                        <div className="space-y-5">
                          {/* Quiz Form Header Card */}
                          <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50/40 dark:from-purple-950/20 dark:to-indigo-950/20 border-l-4 border-l-purple-600 border border-purple-200/80 dark:border-purple-900/60 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex-1 space-y-1">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                                  {t('admin.courseCreate.quizTitleLabel')}
                                </label>
                                <input
                                  type="text"
                                  value={quizTitle}
                                  onChange={(e) => setQuizTitle(e.target.value)}
                                  placeholder={t('admin.courseCreate.quizTitlePlaceholder')}
                                  className={getFieldControlClasses(false, 'h-11 text-base sm:text-lg font-black py-2')}
                                />
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                                    {t('admin.courseCreate.passBenchmarkLabel')}
                                  </label>
                                  <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-xl px-2.5 py-1 text-xs font-bold text-purple-700 dark:text-purple-300 shadow-sm">
                                    <Award className="w-3.5 h-3.5 text-purple-600" />
                                    <input
                                      type="number"
                                      min={1}
                                      max={100}
                                      value={quizPassingPercentage}
                                      onChange={(e) => setQuizPassingPercentage(Math.max(1, Math.min(100, Number(e.target.value) || 50)))}
                                      className="w-12 text-center bg-transparent focus:outline-none font-black text-purple-700 dark:text-purple-300"
                                    />
                                    <span>{t('admin.courseCreate.pctRequired')}</span>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    {t('admin.courseCreate.timeLimitLabel')}
                                  </label>
                                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs font-bold">
                                    <input
                                      type="number"
                                      value={quizTimeLimit}
                                      onChange={(e) => setQuizTimeLimit(Number(e.target.value))}
                                      className="w-12 text-center bg-transparent focus:outline-none"
                                    />
                                    <span className="text-slate-400">{t('admin.courseCreate.minUnit')}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <Textarea
                              label={t('admin.courseCreate.quizInstructionsLabel')}
                              rows={2}
                              value={quizDescription}
                              onChange={(e) => setQuizDescription(e.target.value)}
                              placeholder={t('admin.courseCreate.quizInstructionsPlaceholder')}
                            />
                          </div>

                          {/* Question Cards (Google Forms Style) */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <CheckSquare className="w-4 h-4 text-purple-600" />
                                <span>{t('admin.courseCreate.questionsCount', { count: quizQuestions.length })}</span>
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleAddQuizQuestion}
                                leftIcon={<Plus className="w-3.5 h-3.5" />}
                                className="text-purple-600 border-purple-300 dark:border-purple-800 hover:bg-purple-50"
                              >
                                {t('admin.courseCreate.addQuestion')}
                              </Button>
                            </div>

                            {quizQuestions.map((q, qIdx) => (
                              <div
                                key={q.id}
                                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4 hover:border-purple-400 dark:hover:border-purple-600 transition-colors"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-center gap-2 flex-1">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 font-extrabold text-xs">
                                      {qIdx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      value={q.question_text}
                                      onChange={(e) => handleUpdateQuestion(qIdx, 'question_text', e.target.value)}
                                      placeholder={t('admin.courseCreate.untitledQuestion')}
                                      className={getFieldControlClasses(false, 'flex-1 h-10 font-bold text-sm py-1.5')}
                                    />
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <select
                                      value={q.question_type}
                                      onChange={(e) => handleUpdateQuestion(qIdx, 'question_type', e.target.value)}
                                      className={getFieldControlClasses(false, 'h-10 py-1.5 w-auto')}
                                    >
                                      <option value="multiple_choice">{t('admin.courseCreate.qTypeMcq')}</option>
                                      <option value="checkboxes">{t('admin.courseCreate.qTypeCheckboxes')}</option>
                                      <option value="short_answer">{t('admin.courseCreate.qTypeShortAnswer')}</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Question Type Body: Multiple Choice / Checkboxes / Short Answer */}
                                {q.question_type === 'short_answer' ? (
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                        {t('admin.courseCreate.acceptedShortAnswersLabel')}
                                      </div>
                                      <Badge variant="outline" className="text-[10px]">
                                        {t('admin.courseCreate.shortAnswerInputBadge')}
                                      </Badge>
                                    </div>

                                    {(q.accepted_answers && q.accepted_answers.length > 0 ? q.accepted_answers : ['']).map(
                                      (ans, ansIdx) => (
                                        <div key={ansIdx} className="flex items-center gap-2.5">
                                          <span className="text-[11px] font-bold text-slate-400 w-5 text-right shrink-0">
                                            #{ansIdx + 1}
                                          </span>
                                          <input
                                            type="text"
                                            value={ans}
                                            onChange={(e) => handleUpdateAcceptedAnswer(qIdx, ansIdx, e.target.value)}
                                            placeholder={t('admin.courseCreate.acceptedAnswerPlaceholder', { n: ansIdx + 1 })}
                                            className={getFieldControlClasses(false, 'flex-1 h-10 py-2')}
                                          />
                                          {(q.accepted_answers?.length || 1) > 1 && (
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveAcceptedAnswer(qIdx, ansIdx)}
                                              className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                              title={t('admin.courseCreate.titleRemoveAcceptedAnswer')}
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      )
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAddAcceptedAnswer(qIdx)}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                                      >
                                        <Plus className="w-3 h-3" /> {t('admin.courseCreate.addAcceptedAnswer')}
                                      </button>
                                      <span className="text-[11px] text-slate-400">
                                        {t('admin.courseCreate.shortAnswerHint')}
                                      </span>
                                    </div>
                                  </div>
                                ) : q.question_type === 'checkboxes' ? (
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                        {t('admin.courseCreate.checkboxOptionsHint')}
                                      </div>
                                      <span
                                        className={`text-[11px] font-semibold ${
                                          (q.correct_option_indices?.length || 0) === 0
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                      >
                                        {t('admin.courseCreate.checkboxSelectedCount', { count: q.correct_option_indices?.length || 0 })}
                                      </span>
                                    </div>

                                    {q.options.map((opt, optIdx) => {
                                      const isChecked = (q.correct_option_indices || []).includes(optIdx);
                                      return (
                                        <div key={optIdx} className="flex items-center gap-3">
                                          <button
                                            type="button"
                                            onClick={() => handleToggleCorrectCheckbox(qIdx, optIdx)}
                                            className={`flex h-5 w-5 rounded-md border-2 items-center justify-center transition-all ${
                                              isChecked
                                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                                : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                                            }`}
                                            title={isChecked ? t('admin.courseCreate.titleMarkCorrect') : t('admin.courseCreate.titleClickMarkCorrect')}
                                            aria-pressed={isChecked}
                                          >
                                            {isChecked && <Check className="w-3 h-3" />}
                                          </button>

                                          <input
                                            type="text"
                                            value={opt}
                                            onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                                            placeholder={t('admin.courseCreate.optionNPlaceholder', { n: optIdx + 1 })}
                                            className={getFieldControlClasses(
                                              false,
                                              `flex-1 h-10 py-1.5 ${isChecked ? 'border-[#1b6b3a] ring-1 ring-[#1b6b3a]/40 font-bold' : ''}`
                                            )}
                                          />

                                          {isChecked && (
                                            <Badge variant="success" className="text-[10px] shrink-0">
                                              {t('admin.courseCreate.correctKeyBadge')}
                                            </Badge>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => handleRemoveOption(qIdx, optIdx)}
                                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                            title={t('admin.courseCreate.titleRemoveOption')}
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      );
                                    })}

                                    <button
                                      type="button"
                                      onClick={() => handleAddOption(qIdx)}
                                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline pt-1"
                                    >
                                      <Plus className="w-3 h-3" /> {t('admin.courseCreate.addOptionBtn')}
                                    </button>
                                  </div>
                                ) : (
                                  /* Multiple Choice (default single-answer radio) */
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                      {t('admin.courseCreate.mcqOptionsHint')}
                                    </div>

                                    {q.options.map((opt, optIdx) => (
                                      <div key={optIdx} className="flex items-center gap-3">
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateQuestion(qIdx, 'correct_option_index', optIdx)}
                                          className={`flex h-5 w-5 rounded-full border-2 items-center justify-center transition-all ${
                                            q.correct_option_index === optIdx
                                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                              : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                                          }`}
                                          title={q.correct_option_index === optIdx ? t('admin.courseCreate.titleMarkCorrect') : t('admin.courseCreate.titleClickSetCorrect')}
                                        >
                                          {q.correct_option_index === optIdx && (
                                            <div className="h-2 w-2 rounded-full bg-white"></div>
                                          )}
                                        </button>

                                        <input
                                          type="text"
                                          value={opt}
                                          onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                                          placeholder={t('admin.courseCreate.optionNPlaceholder', { n: optIdx + 1 })}
                                          className={getFieldControlClasses(
                                            false,
                                            `flex-1 h-10 py-1.5 ${q.correct_option_index === optIdx ? 'border-[#1b6b3a] ring-1 ring-[#1b6b3a]/40 font-bold' : ''}`
                                          )}
                                        />

                                        {q.correct_option_index === optIdx && (
                                          <Badge variant="success" className="text-[10px] shrink-0">
                                            {t('admin.courseCreate.correctKeyBadge')}
                                          </Badge>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => handleRemoveOption(qIdx, optIdx)}
                                          className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                          title={t('admin.courseCreate.titleRemoveOption')}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ))}

                                    <button
                                      type="button"
                                      onClick={() => handleAddOption(qIdx)}
                                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline pt-1"
                                    >
                                      <Plus className="w-3 h-3" /> {t('admin.courseCreate.addOptionBtn')}
                                    </button>
                                  </div>
                                )}

                                {/* Question Card Footer */}
                                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700/60 text-xs text-slate-500">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-[11px]">{t('admin.courseCreate.marksColon')}</span>
                                    <input
                                      type="number"
                                      value={q.marks}
                                      onChange={(e) => handleUpdateQuestion(qIdx, 'marks', Number(e.target.value))}
                                      className={getFieldControlClasses(false, 'w-16 h-9 text-center px-2 py-0.5 font-bold')}
                                      min={1}
                                    />
                                    <span className="text-[11px]">{t('admin.courseCreate.ptUnit')}</span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicateQuestion(qIdx)}
                                      className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                      title={t('admin.courseCreate.duplicateQ')}
                                    >
                                      <Copy className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteQuestion(qIdx)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                      title={t('admin.courseCreate.deleteQ')}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. LESSON BUILDER */}
                      {activeContentType === 'lesson' && (
                        <div className="space-y-4">
                          <div className="space-y-4">
                            <Input
                              label={t('admin.courseCreate.lessonTitleLabel')}
                              placeholder={t('admin.courseCreate.lessonTitlePlaceholder')}
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label={t('admin.courseCreate.estDurationMins')}
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Textarea
                            label={t('admin.courseCreate.lessonNotesLabel')}
                            rows={5}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder={t('admin.courseCreate.lessonNotesPlaceholder')}
                            className="font-mono"
                          />

                          <Input
                            label={t('admin.courseCreate.lessonDriveUrlLabel')}
                            placeholder="https://drive.google.com/file/d/..."
                            value={newSessionDriveUrl}
                            onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                          />
                        </div>
                      )}

                      {/* 3. ASSIGNMENT BUILDER */}
                      {activeContentType === 'assignment' && (
                        <div className="space-y-4">
                          <div className="space-y-4">
                            <Input
                              label={t('admin.courseCreate.assignmentTitleLabel')}
                              placeholder={t('admin.courseCreate.assignmentTitlePlaceholder')}
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label={t('admin.courseCreate.estDurationMins')}
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Textarea
                            label={t('admin.courseCreate.problemStatementLabel')}
                            rows={4}
                            value={assignmentInstructions}
                            onChange={(e) => setAssignmentInstructions(e.target.value)}
                            placeholder={t('admin.courseCreate.problemStatementPlaceholder')}
                          />

                          <div className="space-y-4">
                            <Input
                              label={t('admin.courseCreate.starterUrlLabel')}
                              placeholder="https://drive.google.com/file/d/..."
                              value={newSessionDriveUrl}
                              onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                            />
                            <Input
                              label={t('admin.courseCreate.maxMarksLabel')}
                              type="number"
                              value={assignmentMaxMarks}
                              onChange={(e) => setAssignmentMaxMarks(Number(e.target.value))}
                            />
                            <Input
                              label={t('admin.courseCreate.passingMarksLabel')}
                              type="number"
                              value={assignmentPassingMarks}
                              onChange={(e) => setAssignmentPassingMarks(Number(e.target.value))}
                            />
                          </div>
                        </div>
                      )}

                      {/* 4. DOCUMENT BUILDER */}
                      {activeContentType === 'document' && (
                        <div className="space-y-4">
                          <div className="space-y-4">
                            <Input
                              label={t('admin.courseCreate.documentTitleLabel')}
                              placeholder={t('admin.courseCreate.documentTitlePlaceholder')}
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label={t('admin.courseCreate.readingTimeMins')}
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Input
                            label={t('admin.courseCreate.docDriveUrlLabel')}
                            placeholder="https://drive.google.com/file/d/..."
                            value={newSessionDriveUrl}
                            onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                          />

                          <Textarea
                            label={t('admin.courseCreate.docSummaryLabel')}
                            rows={3}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder={t('admin.courseCreate.docSummaryPlaceholder')}
                          />
                        </div>
                      )}

                      {/* 5. VIDEO BUILDER (Supports Multiple Videos with + Add button) */}
                      {activeContentType === 'video' && (
                        <div className="space-y-4">
                          <div className="space-y-4">
                            <Input
                              label={t('admin.courseCreate.videoTitleLabel')}
                              placeholder={t('admin.courseCreate.videoTitlePlaceholder')}
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label={t('admin.courseCreate.totalDurationMins')}
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          {/* Multiple Video Links List */}
                          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <Video className="w-4 h-4 text-brand-600" />
                                <span>{t('admin.courseCreate.lectureVideosCount', { count: videoLinks.length })}</span>
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleAddVideoLink}
                                leftIcon={<Plus className="w-3.5 h-3.5" />}
                                className="text-xs font-bold text-brand-600 border-brand-300 hover:bg-brand-50"
                              >
                                {t('admin.courseCreate.addVideoLinkBtn')}
                              </Button>
                            </div>

                            <div className="space-y-2.5">
                              {videoLinks.map((v, vIdx) => (
                                <div
                                  key={v.id}
                                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400">
                                      {t('admin.courseCreate.videoN', { n: vIdx + 1 })}
                                    </span>
                                    {videoLinks.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveVideoLink(vIdx)}
                                        className="text-slate-400 hover:text-rose-500 p-1"
                                        title={t('admin.courseCreate.titleRemoveVideoLink')}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  <div className="space-y-2.5">
                                    <Input
                                      placeholder={t('admin.courseCreate.videoPartPlaceholder')}
                                      value={v.title}
                                      onChange={(e) => handleUpdateVideoLink(vIdx, 'title', e.target.value)}
                                    />
                                    <Input
                                      placeholder={t('admin.courseCreate.videoUrlPlaceholder')}
                                      value={v.url}
                                      onChange={(e) => handleUpdateVideoLink(vIdx, 'url', e.target.value)}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <Textarea
                            label={t('admin.courseCreate.lectureSummaryLabel')}
                            rows={3}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder={t('admin.courseCreate.lectureSummaryPlaceholder')}
                          />
                        </div>
                      )}

                      {/* 6. EXTERNAL LINK BUILDER */}
                      {activeContentType === 'link' && (
                        <div className="space-y-4">
                          <Input
                            label={t('admin.courseCreate.resourceTitleLabel')}
                            placeholder={t('admin.courseCreate.resourceTitlePlaceholder')}
                            value={newSessionTitle}
                            onChange={(e) => setNewSessionTitle(e.target.value)}
                          />
                          <Input
                            label={t('admin.courseCreate.externalUrlLabel')}
                            placeholder="https://..."
                            value={newSessionDriveUrl}
                            onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                          />
                          <Textarea
                            label={t('admin.courseCreate.resourceDescLabel')}
                            rows={2}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder={t('admin.courseCreate.resourceDescPlaceholder')}
                          />
                        </div>
                      )}

                      {/* Drive Link Validation Feedback */}
                      {newSessionDriveUrl && (
                        <div className="text-[11px] flex items-center gap-2 font-medium">
                          {isValidGoogleDriveUrl(newSessionDriveUrl) ? (
                            <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('admin.courseCreate.validDriveLink')}
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {t('admin.courseCreate.invalidDriveLink')}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() => {
                            setActiveModuleForSession(null);
                            setEditingSessionId(null);
                            setNewSessionTitle('');
                            setNewSessionDriveUrl('');
                            setSessionNotes('');
                          }}
                        >
                          {t('common.cancel')}
                        </Button>
                        <Button
                          variant="primary"
                          size="md"
                          onClick={() => handleAddSession(mod.id)}
                          disabled={
                            (activeContentType !== 'quiz' && !newSessionTitle.trim()) ||
                            (activeContentType === 'quiz' && !quizTitle.trim()) ||
                            isSaving
                          }
                        >
                          {editingSessionId
                            ? t('admin.courseCreate.updateSessionBtn')
                            : t('admin.courseCreate.saveSessionBtn', { type: activeContentType.toUpperCase() })}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Sessions List (Quizzes always positioned at the very end of module) */}
                  <div className="space-y-2.5 pt-1">
                    {(() => {
                      const nonQuiz: typeof mod.sessions = [];
                      const quizzes: typeof mod.sessions = [];
                      mod.sessions.forEach((s) => {
                        const isQuiz =
                          s.session_type === 'quiz' ||
                          s.content_data?.is_quiz ||
                          Boolean(s.description?.includes('"is_quiz":true')) ||
                          s.title?.toLowerCase().includes('assessment') ||
                          s.title?.toLowerCase().includes('quiz');
                        if (isQuiz) quizzes.push(s);
                        else nonQuiz.push(s);
                      });
                      const sortedSessions = [...nonQuiz, ...quizzes];

                      return sortedSessions.length === 0 ? (
                        <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                          {t('admin.courseCreate.noSessionsInModule')}
                        </div>
                      ) : (
                        sortedSessions.map((sess, sIdx) => {
                        const isQuiz = sess.session_type === 'quiz' || sess.content_data?.is_quiz;
                        const isAsn = sess.session_type === 'assignment';
                        const isDoc = sess.session_type === 'document' || (sess.session_type === 'reading' && !sess.description?.includes('is_quiz'));
                        const isVid = sess.session_type === 'video' || sess.session_type === 'lecture';
                        const isLnk = sess.session_type === 'link';

                        return (
                          <div
                            key={sess.id}
                            className="hover-row p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-slate-400 font-bold text-xs">{modIdx + 1}.{sIdx + 1}</span>

                              {/* Content Type Icon */}
                              <div className={`p-2 rounded-xl shrink-0 ${
                                isQuiz ? 'bg-purple-100 dark:bg-purple-950 text-purple-600' :
                                isAsn ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600' :
                                isDoc ? 'bg-sky-100 dark:bg-sky-950 text-sky-600' :
                                isVid ? 'bg-brand-100 dark:bg-brand-950 text-brand-600' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-600'
                              }`}>
                                {isQuiz && <HelpCircle className="w-4 h-4" />}
                                {isAsn && <FileCheck2 className="w-4 h-4" />}
                                {isDoc && <FileDown className="w-4 h-4" />}
                                {isVid && <Video className="w-4 h-4" />}
                                {isLnk && <ExternalLink className="w-4 h-4" />}
                              </div>

                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <p className="font-extrabold text-slate-900 dark:text-white">{sess.title}</p>
                                  {isQuiz && (
                                    <Badge variant="brand" className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 text-[10px]">
                                      {t('admin.courseCreate.badgeQuizBenchmark', {
                                        pct: sess.content_data?.passing_percentage ?? 50,
                                      })}
                                    </Badge>
                                  )}
                                  {isAsn && (
                                    <Badge variant="success" className="text-[10px]">
                                      {t('admin.courseCreate.badgeAssignment')}
                                    </Badge>
                                  )}
                                  {isVid && (
                                    <Badge variant="brand" className="text-[10px]">
                                      {t('admin.courseCreate.badgeVideoLecture')}
                                      {sess.content_data?.video_links && sess.content_data.video_links.length > 1
                                        ? ` (${t('admin.courseCreate.badgeVideosCount', {
                                            count: sess.content_data.video_links.length,
                                          })})`
                                        : ''}
                                    </Badge>
                                  )}
                                  {isDoc && (
                                    <Badge variant="outline" className="text-[10px]">
                                      {t('admin.courseCreate.badgeDocumentHandout')}
                                    </Badge>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                                  <span>{sess.duration_minutes || 45} {t('admin.courseCreate.minsUnit')}</span>
                                  {sess.drive_url && (
                                    <>
                                      <span>•</span>
                                      <a
                                        href={sess.drive_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-brand-600 hover:underline flex items-center gap-1 font-medium"
                                      >
                                        <ExternalLink className="w-3 h-3" /> {t('admin.courseCreate.driveResource')}
                                      </a>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleStartEditSession(mod.id, sess)}
                                className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/30 rounded-lg transition-colors"
                                title={t('admin.courseCreate.titleEditSession')}
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteSession(mod.id, sess.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                                title={t('admin.courseCreate.titleDeleteSession')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    );
                  })()}
                  </div>
                </Card>
              ))
            )}

            {/* Bottom Step 2 Navigation */}
            <div className={FORM_ACTIONS_FOOTER_CLASS}>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStep(1)}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                {t('admin.courseCreate.backBasicBtn')}
              </Button>
              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSaving}
                  onClick={handleSaveDraftFromWizard}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {t('common.saveDraft')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {t('admin.courseCreate.nextExamBtn')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* STEP 3: EXAMINATION CONFIGURATION */}
      {/* ======================================================== */}
      {step === 3 && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8 space-y-6 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-brand-600" />
                  {t('admin.courseCreate.step3Title')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('admin.courseCreate.step3Subtitle')}
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  {t('admin.courseCreate.backContentBtn')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    setSaveErrorMsg('');
                    try {
                      if (courseId) {
                        await handleSaveExamForCourse(courseId);
                      }
                      setStep(4);
                    } catch (err: any) {
                      setSaveErrorMsg(err?.message || 'Please fix examination errors before proceeding.');
                    }
                  }}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('admin.courseCreate.nextCertificateBtn')}
                </Button>
              </div>
            </div>

            {/* Exam Details Inputs */}
            <div className="space-y-4">
              <div className="space-y-1">
                <Input
                  label={`${t('admin.courseCreate.examTitleLabel')} *`}
                  placeholder={
                    authoringLanguage !== 'en' && examTitle.trim()
                      ? `${examTitle} (${getLanguageMeta(authoringLanguage).nativeName})`
                      : t('admin.courseCreate.examTitlePlaceholder')
                  }
                  value={activeExamTitleValue}
                  onChange={(e) => setActiveExamTitleValue(e.target.value)}
                  required
                />
                {authoringLanguage !== 'en' && examTitle.trim() && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-1">
                    English: {examTitle}
                  </p>
                )}
              </div>
              <Input
                label={t('admin.courseCreate.durationMinsReq')}
                type="number"
                min="5"
                value={examDuration}
                onChange={(e) => setExamDuration(e.target.value)}
                required
              />
              <Input
                label={t('admin.courseCreate.totalMarksReq')}
                type="number"
                min="1"
                value={examTotalMarks}
                onChange={(e) => {
                  setExamTotalMarks(e.target.value);
                  const tot = parseInt(e.target.value, 10) || 50;
                  const pct = parseInt(examPassingPercentage, 10) || 50;
                  setExamPassingMarks(String(Math.ceil((tot * pct) / 100)));
                }}
                required
              />
              <Input
                label={t('admin.courseCreate.passPctReq')}
                type="number"
                min="1"
                max="100"
                value={examPassingPercentage}
                onChange={(e) => {
                  setExamPassingPercentage(e.target.value);
                  const pct = parseInt(e.target.value, 10) || 50;
                  const tot = parseInt(examTotalMarks, 10) || 50;
                  setExamPassingMarks(String(Math.ceil((tot * pct) / 100)));
                }}
                required
              />
              <Input
                label={t('admin.courseCreate.passingMarksLabel')}
                type="number"
                value={examPassingMarks}
                onChange={(e) => setExamPassingMarks(e.target.value)}
                required
              />
              <DateTimePicker
                label={t('admin.courseCreate.examStartLabel')}
                value={examStartWindow}
                onChange={(next) => {
                  setExamStartWindow(next);
                  setExamStartError(undefined);
                }}
                error={examStartError}
                placeholder={t('admin.courseCreate.examStartPlaceholder')}
              />
              <DateTimePicker
                label={t('admin.courseCreate.examEndLabel')}
                value={examEndWindow}
                onChange={(next) => {
                  setExamEndWindow(next);
                  setExamEndError(undefined);
                }}
                minDate={examStartWindow.date || undefined}
                error={examEndError}
                placeholder={t('admin.courseCreate.examEndPlaceholder')}
              />
            </div>

            {/* Inline Question List & Form (reusing ManageQuestionsModal logic) */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-brand-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    {t('admin.courseCreate.questionBankHeading', { count: examQuestions.length })}
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {t('admin.courseCreate.totalMarksBadge', { marks: examQuestions.reduce((sum, q) => sum + (q.marks || 2), 0) })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasPlaceholders && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={handleClearPlaceholders}
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                      className="font-bold text-xs"
                      title={t('admin.courseCreate.titleRemoveIncomplete')}
                    >
                      {t('admin.courseCreate.removeIncompleteBtn', { count: examQuestions.filter(isPlaceholderQuestion).length })}
                    </Button>
                  )}

                  {examQuestions.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleClearAllQuestions}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-800"
                    >
                      {t('admin.courseCreate.clearAllBtn')}
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadQuestionCSVTemplate('TNV_Course_Questions_Template.csv')}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    {t('admin.courseCreate.downloadCsvTplBtn')}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCsvModalOpen(true)}
                    leftIcon={<Upload className="w-3.5 h-3.5 text-[#1b6b3a]" />}
                    className="font-bold border-[#1b6b3a]/30 text-[#1b6b3a] hover:bg-[#1b6b3a]/5"
                  >
                    {t('admin.courseCreate.uploadExcelCsvBtn')}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddSampleExamQuestion}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    {t('admin.courseCreate.addSampleQBtn')}
                  </Button>
                </div>
              </div>

              {/* Question Input Card */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center justify-between">
                  <span>
                    {editingQIndex !== null
                      ? t('admin.courseCreate.editingQuestionN', { n: editingQIndex + 1 })
                      : t('admin.courseCreate.addMcqHeading')}
                  </span>
                  {editingQIndex !== null && (
                    <button
                      type="button"
                      onClick={handleResetQForm}
                      className="text-xs text-slate-500 hover:text-slate-700 underline"
                    >
                      {t('admin.courseCreate.cancelEditBtn')}
                    </button>
                  )}
                </h4>

                {qError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{qError}</span>
                  </div>
                )}

                <Textarea
                  label={`${t('admin.courseCreate.questionPromptLabel')} (${getLanguageMeta(authoringLanguage).nativeName}) *`}
                  rows={2}
                  placeholder={t('admin.courseCreate.mcqPromptPlaceholder', { lang: getLanguageMeta(authoringLanguage).englishName })}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                />
                {editingQIndex !== null &&
                  authoringLanguage !== 'en' &&
                  examQuestions[editingQIndex]?.question_text && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-2">
                      English: {examQuestions[editingQIndex].question_text}
                    </p>
                  )}

                {/* 4 Options with Radio selection for correct option */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                    {t('admin.courseCreate.mcqOptionsHelp')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { label: t('admin.exams.optionA'), val: qOptA, setVal: setQOptA, idx: 0 },
                      { label: t('admin.exams.optionB'), val: qOptB, setVal: setQOptB, idx: 1 },
                      { label: t('admin.exams.optionC'), val: qOptC, setVal: setQOptC, idx: 2 },
                      { label: t('admin.exams.optionD'), val: qOptD, setVal: setQOptD, idx: 3 },
                    ].map((opt) => (
                      <div
                        key={opt.idx}
                        className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                          qCorrect === opt.idx
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="correctOptionRadio"
                          checked={qCorrect === opt.idx}
                          onChange={() => setQCorrect(opt.idx)}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          title={t('admin.courseCreate.titleMarkCorrectRadio')}
                        />
                        <div className="w-full">
                          <input
                            type="text"
                            placeholder={`${opt.label}...`}
                            value={opt.val}
                            onChange={(e) => opt.setVal(e.target.value)}
                            className="w-full text-xs font-semibold bg-transparent border-none p-0 focus:outline-none text-slate-800 dark:text-white"
                          />
                        </div>
                        {qCorrect === opt.idx && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase shrink-0">
                            {t('admin.courseCreate.correctLabel')}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="w-36">
                    <Input
                      label={t('admin.courseCreate.marksReqLabel')}
                      type="number"
                      min="1"
                      value={qMarks}
                      onChange={(e) => setQMarks(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    {editingQIndex !== null && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleResetQForm}
                      >
                        {t('common.cancel')}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleSaveQuestion}
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      {editingQIndex !== null ? t('admin.courseCreate.updateQuestion') : t('admin.courseCreate.addQuestion')}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Added Questions List */}
              {examQuestions.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
                  <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                  <p className="text-xs font-semibold text-slate-500">
                    {t('admin.courseCreate.noExamQuestionsYet')}
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    {t('admin.courseCreate.paidExamReqHint')}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddSampleExamQuestion}
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      {t('admin.courseCreate.addSampleQBtn')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {examQuestions.map((rawQ, idx) => {
                    const q = localizeExamQuestion(rawQ, authoringLanguage);
                    const savedLangs = getAvailableTranslationLanguages(rawQ.translations);
                    return (
                    <div
                      key={q.id || idx}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                            {q.question_text}
                          </h5>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {q.marks} Marks
                          </span>
                          {savedLangs.map((lc) => (
                            <span
                              key={lc}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            >
                              {getLanguageMeta(lc).shortLabel}
                            </span>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={`text-xs p-2 rounded-lg flex items-center gap-2 ${
                                q.correct_option_index === oIdx
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-bold border border-emerald-300 dark:border-emerald-700'
                                  : 'bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 font-medium'
                              }`}
                            >
                              <span className="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold bg-white dark:bg-slate-800 shrink-0">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="truncate">{opt}</span>
                              {q.correct_option_index === oIdx && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ml-auto shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditQuestion(idx)}
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 rounded-lg transition-colors"
                          title={t('admin.manageQuestions.titleEditQuestion')}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExamQuestion(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title={t('admin.manageQuestions.titleDeleteQuestion')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>

            {/* Step 3 Navigation Footer */}
            <div className={FORM_ACTIONS_FOOTER_CLASS}>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStep(2)}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                {t('admin.courseCreate.backContentBtn')}
              </Button>
              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSaving}
                  onClick={handleSaveDraftFromWizard}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {t('common.saveDraft')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={async () => {
                    if (courseId) {
                      await handleSaveExamForCourse(courseId);
                    }
                    setStep(4);
                  }}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {t('admin.courseCreate.nextCertificateBtn')}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ======================================================== */}
      {/* STEP 4: CERTIFICATE TEMPLATE SELECTION */}
      {/* ======================================================== */}
      {step === 4 && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8 space-y-6 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  {t('admin.courseCreate.step4Title')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('admin.courseCreate.step4Subtitle')}
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  {t('admin.courseCreate.backExamBtn')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep(5)}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('admin.courseCreate.nextReviewBtn')}
                </Button>
              </div>
            </div>

            {/* Top Toolbar: Search Bar & Inline Upload Button (redundant dropdown removed) */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1 max-w-md relative">
                <Input
                  label={t('admin.courseCreate.searchTemplatesLabel')}
                  placeholder={t('admin.courseCreate.searchTemplatesPlaceholder')}
                  value={templateSearchQuery}
                  onChange={(e) => setTemplateSearchQuery(e.target.value)}
                  className="pl-10 pr-9"
                />
                <Search className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 absolute left-3.5 bottom-3.5 pointer-events-none" />
                {templateSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setTemplateSearchQuery('')}
                    aria-label={t('admin.courseCreate.ariaClearTemplateSearch')}
                    className="absolute right-3 bottom-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className={`${FORM_BUTTON_GROUP_CLASS} pt-1 sm:pt-0`}>
                <input
                  type="file"
                  ref={certTemplateInputRef}
                  onChange={handleUploadNewTemplate}
                  accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => certTemplateInputRef.current?.click()}
                  leftIcon={isUploadingCertTemplate ? <Clock className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-emerald-600" />}
                  className="font-bold border-emerald-600/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                  disabled={isUploadingCertTemplate}
                >
                  {isUploadingCertTemplate ? t('admin.courseCreate.uploadingTemplate') : t('admin.courseCreate.uploadTemplateBtn')}
                </Button>
              </div>
            </div>

            {/* Per-course Two Options Only: Default vs Uploaded Template */}
            {(() => {
              const uploadedTemplates = certificateTemplates.filter((tpl) => Boolean(tpl.file_path));
              const q = templateSearchQuery.trim().toLowerCase();
              const filteredTemplates = q
                ? uploadedTemplates.filter((tpl) =>
                    (tpl.template_name || '').toLowerCase().includes(q)
                  )
                : uploadedTemplates;
              const isOrphanedTemplate = Boolean(
                selectedCertificateTemplateId &&
                certificateTemplates.length > 0 &&
                !certificateTemplates.some((tpl) => tpl.id === selectedCertificateTemplateId)
              );
              const isDefaultSelected = !selectedCertificateTemplateId;

              return (
                <div className="space-y-4">
                  {isOrphanedTemplate && (
                    <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                      <div className="space-y-0.5">
                        <p className="font-bold">{t('admin.courseCreate.orphanedTitle')}</p>
                        <p>
                          {t('admin.courseCreate.orphanedDesc')}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCertificateTemplateId('')}
                        className="shrink-0 bg-white dark:bg-slate-900"
                      >
                        {t('admin.courseCreate.switchToDefaultBtn')}
                      </Button>
                    </div>
                  )}
                  {/* Option 1: Default Built-in Certificate */}
                  <div
                    onClick={() => setSelectedCertificateTemplateId('')}
                    className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                      isDefaultSelected
                        ? 'border-brand-600 bg-brand-50/30 dark:bg-brand-950/20 ring-2 ring-brand-500 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1b6b3a]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-brand-600" />
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {t('admin.courseCreate.defaultTplTitle')}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-500">
                          {t('admin.courseCreate.defaultTplDesc')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewTemplateTarget('default');
                          }}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          {t('common.preview')}
                        </Button>
                        <input
                          type="radio"
                          name="certTemplateRadio"
                          checked={isDefaultSelected}
                          onChange={() => setSelectedCertificateTemplateId('')}
                          className="w-4 h-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Option 2: Choose an Uploaded Template */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      {t('admin.courseCreate.chooseUploadedHeading')}
                    </div>

                    {uploadedTemplates.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center space-y-1">
                        <Award className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs text-slate-500 font-semibold">
                          {t('admin.courseCreate.noUploadedTemplates')}
                        </p>
                      </div>
                    ) : filteredTemplates.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                        <Search className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                          {t('admin.courseCreate.noMatchedTemplates', { query: templateSearchQuery })}
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setTemplateSearchQuery('')}
                        >
                          {t('admin.courseCreate.clearSearchBtn')}
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredTemplates.map((template) => {
                          const isSelected = selectedCertificateTemplateId === template.id;
                          return (
                            <div
                              key={template.id}
                              onClick={() => setSelectedCertificateTemplateId(template.id)}
                              className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                                isSelected
                                  ? 'border-brand-600 bg-brand-50/30 dark:bg-brand-950/20 ring-2 ring-brand-500 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1b6b3a]/50'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <Award className="w-4 h-4 text-brand-600 shrink-0" />
                                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                      {template.template_name}
                                    </h4>
                                  </div>
                                  <p className="text-[11px] text-slate-500">
                                    {t('admin.courseCreate.uploadedLayoutTag')}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewTemplateTarget(template);
                                    }}
                                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                                  >
                                    {t('common.preview')}
                                  </Button>
                                  <input
                                    type="radio"
                                    name="certTemplateRadio"
                                    checked={isSelected}
                                    onChange={() => setSelectedCertificateTemplateId(template.id)}
                                    className="w-4 h-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Step 4 Navigation Footer */}
            <div className={FORM_ACTIONS_FOOTER_CLASS}>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStep(3)}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                {t('admin.courseCreate.backExamBtn')}
              </Button>
              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSaving}
                  onClick={handleSaveDraftFromWizard}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {t('common.saveDraft')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setStep(5)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {t('admin.courseCreate.nextReviewBtn')}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ======================================================== */}
      {/* STEP 5: REVIEW AND PUBLISH */}
      {/* ======================================================== */}
      {step === 5 && (
        <Card className="p-6 sm:p-8 space-y-6 border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('admin.courseCreate.step5Title')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('admin.courseCreate.step5Subtitle')}
            </p>
          </div>

          {/* Course Summary Card */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-5 items-start">
            <img
              src={thumbnailUrl.trim() || LOGO_MARK}
              alt={title}
              className="w-full sm:w-48 h-32 rounded-xl object-contain shrink-0 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{category}</Badge>
                <Badge variant="outline">{level.toUpperCase()}</Badge>
                {isPaid || (parseFloat(price) || 0) > 0 ? (
                  <Badge variant="brand">₹{price} ({t('admin.courseCreate.paidTag')})</Badge>
                ) : (
                  <Badge variant="outline">{t('admin.courseCreate.freeCourseTag')}</Badge>
                )}
                <Badge variant={isCoursePublished ? 'success' : 'warning'}>
                  {t('admin.courseCreate.statusTag', { status: courseStatus.toUpperCase() })}
                </Badge>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {title || t('admin.courseCreate.untitledDraft')}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {description || t('admin.courseCreate.noDescYet')}
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
                <span>
                  {t('admin.courseCreate.durationLabel')}{' '}
                  <strong>
                    {formatLocalizedCourseDuration(
                      { duration_hours: durationCheck.hours, duration: legacyDurationText },
                      t('admin.courseCreate.notSet'),
                      t
                    )}
                  </strong>
                </span>
                <span>{t('admin.courseCreate.instructorLabel')}: <strong>{instructorName}</strong></span>
                <span>{t('admin.courseCreate.totalModulesLabel')} <strong>{modules.length}</strong></span>
                <span>
                  {t('admin.courseCreate.totalSessionsLabel')}{' '}
                  <strong>{modules.reduce((sum, m) => sum + m.sessions.length, 0)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Examination & Certificate Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                <GraduationCap className="w-4 h-4 text-brand-600" />
                <span>{t('admin.courseCreate.qualExamHeading')}</span>
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {examTitle}
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-slate-500 pt-1">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  {t('admin.courseCreate.questionsCountWord', { count: examQuestions.length })}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  {examDuration} {t('admin.courseCreate.minsUnit')}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  {t('admin.courseCreate.passSummaryLine', { pass: examPassingMarks, total: examTotalMarks, pct: examPassingPercentage })}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                <Award className="w-4 h-4 text-amber-500" />
                <span>{t('admin.courseCreate.certAccredHeading')}</span>
              </div>
              {(() => {
                const tmpl = selectedCertificateTemplateId
                  ? certificateTemplates.find((tpl) => tpl.id === selectedCertificateTemplateId)
                  : null;
                const isOrphaned = Boolean(
                  selectedCertificateTemplateId &&
                  certificateTemplates.length > 0 &&
                  !tmpl
                );
                return (
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {isOrphaned
                        ? t('admin.courseCreate.missingTemplateName')
                        : tmpl
                        ? tmpl.template_name
                        : t('admin.courseCreate.defaultCertName')}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500 pt-1">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                        {isOrphaned
                          ? t('admin.courseCreate.templateMissingTag')
                          : tmpl?.file_path
                          ? t('admin.courseCreate.uploaded32Tag')
                          : t('admin.courseCreate.defaultLayoutTag')}
                      </span>
                      {place.trim() && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                          {t('admin.courseCreate.placeLabel')}: {place.trim()}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Curriculum Tree Review */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t('admin.courseCreate.curriculumReviewHeading')}
            </h4>

            <div className="space-y-3 border border-slate-100 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900">
              {modules.map((m, mIdx) => (
                <div key={m.id} className="space-y-2">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="h-5 w-5 rounded bg-brand-50 text-brand-600 flex items-center justify-center text-[10px]">
                      {mIdx + 1}
                    </span>
                    <span>{m.title}</span>
                    <span className="text-slate-400 font-normal">({t('admin.courseCreate.sessionsCount', { count: m.sessions.length })})</span>
                  </div>

                  <div className="pl-7 space-y-1">
                    {m.sessions.map((s, sIdx) => (
                      <div key={s.id} className="hover-row px-2.5 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                        <span className="hover-row-title font-semibold min-w-0">{mIdx + 1}.{sIdx + 1} {s.title}</span>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">{s.duration_minutes} {t('admin.courseCreate.minsUnit')}</span>
                        {s.drive_url ? (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                            {t('admin.courseCreate.driveAttached')}
                          </span>
                        ) : <span />}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Publication Actions (Only rendered on Final Step 5) */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {!publishValidation.valid && (
              <div className="flex justify-end">
                <ul
                  aria-live="polite"
                  className={`text-xs text-rose-600 dark:text-rose-400 font-medium space-y-0.5 text-right ${
                    publishAttemptedOnFinalStep ? 'font-semibold' : ''
                  }`}
                >
                  {publishValidation.missingItems.map((item) => (
                    <li key={item.key}>• {item.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStep(4)}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                {t('admin.courseCreate.backCertBtn')}
              </Button>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSaving}
                  onClick={async () => {
                    if (saveInFlightRef.current) return;
                    saveInFlightRef.current = true;
                    setIsSaving(true);
                    setSaveErrorMsg('');
                    try {
                      const activeId = await upsertCourseRecord(buildCoursePayload('draft'));
                      await handleSaveExamForCourse(activeId);
                      if (deliveryMode === 'batch') {
                        await persistBatchConfig(activeId, 'draft');
                      }
                      showSuccessBanner(t('admin.courseCreate.bannerDraftSavedSimple'));
                      navigate('/admin/courses');
                    } catch (err: any) {
                      setSaveErrorMsg(t('admin.courseCreate.errSaveDraft', { error: err?.message || t('common.error') }));
                    } finally {
                      setIsSaving(false);
                      saveInFlightRef.current = false;
                    }
                  }}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {t('common.saveDraft')}
                </Button>

                <span
                  onClick={() => {
                    if (!publishValidation.valid) {
                      setPublishAttemptedOnFinalStep(true);
                    }
                  }}
                  title={
                    !publishValidation.valid
                      ? publishValidation.missingItems.map((i) => i.message).join(' ')
                      : undefined
                  }
                  className={!publishValidation.valid ? 'cursor-not-allowed inline-flex' : 'inline-flex'}
                >
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    disabled={isSaving || !publishValidation.valid}
                    onClick={() => {
                      setPublishAttemptedOnFinalStep(true);
                      void handlePublishCourse();
                    }}
                    leftIcon={<Globe className="w-4 h-4" />}
                  >
                    {t('common.saveAndPublish')}
                  </Button>
                </span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Excel / CSV Batch Question Import Modal */}
      <Modal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        title={t('admin.courseCreate.csvModalTitle')}
        description={t('admin.courseCreate.csvModalDesc')}
        maxWidth="3xl"
      >
        <div className="space-y-4">
          <div className="max-h-[65vh] overflow-y-auto pr-1">
            <QuestionBatchUploadPanel
              importMode={csvImportMode}
              onImportModeChange={setCsvImportMode}
              onImportValid={handleImportValidBatchToExam}
              isImporting={isCsvImporting}
              templatePrefix="TNV_Course_Questions_Template"
              radioGroupName="csvImportMode"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCsvModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Step 4 Certificate Template Preview Modal */}
      <Modal
        isOpen={Boolean(previewTemplateTarget)}
        onClose={() => setPreviewTemplateTarget(null)}
        title={
          previewTemplateTarget === 'default'
            ? t('admin.courseCreate.previewDefaultTitle')
            : previewTemplateTarget
            ? t('admin.courseCreate.previewCustomTitle', { name: previewTemplateTarget.template_name })
            : t('common.preview')
        }
        description={t('admin.courseCreate.previewModalDesc')}
        maxWidth="3xl"
      >
        {previewTemplateTarget && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
              <CertificateRenderer
                compact
                data={
                  (() => {
                    const tpl = previewTemplateTarget === 'default' ? null : previewTemplateTarget;
                    const sampleDateIso = new Date().toISOString().split('T')[0];
                    const certPreviewData: CertificateData = {
                      studentName: 'Arun Kumar S',
                      workshopTitle: title.trim() || 'Sample Technical Workshop Course',
                      certificateNumber: 'TNV-2026-SAMPLE',
                      completionDate: sampleDateIso,
                      issueDate: sampleDateIso,
                      place: place.trim() || 'Chennai, Tamil Nadu',
                      signatoryName: tpl?.signatory_name || CERTIFICATE_DEFAULT_SIGNATORY_NAME,
                      signatoryTitle: tpl?.signatory_title || CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
                      signatureImageUrl: tpl?.signature_image_url || undefined,
                      badgeTitle: tpl?.badge_title || undefined,
                      layout: tpl?.layout || 'classic',
                      overallScore: 92,
                      grade: 'A',
                      organizationName: CERTIFICATE_DEFAULT_ACADEMY_NAME,
                      templateFilePath: tpl?.file_path || null,
                    };
                    return certPreviewData;
                  })()
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewTemplateTarget(null)}
              >
                {t('common.close')}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setSelectedCertificateTemplateId(
                    previewTemplateTarget === 'default' ? '' : previewTemplateTarget.id
                  );
                  setPreviewTemplateTarget(null);
                }}
              >
                {t('admin.courseCreate.assignThisTemplateBtn')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
