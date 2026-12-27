import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TranslationMap,
  getAvailableTranslationLanguages,
  getLanguageMeta,
  localizeExamQuestion,
  localizeModule,
  localizeSession,
  setLocalizedFieldValue,
} from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course, Module, Session, CertificateTemplate, Examination, CourseCategory } from '../../types/database';
import { parseGoogleDriveLink, isValidGoogleDriveUrl } from '../../lib/utils';
import {
  DEFAULT_COURSE_CATEGORIES,
  findDuplicateCategory,
  formatCourseDurationDisplay,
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

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [authoringLanguage, setAuthoringLanguage] = useState<SupportedLanguage>(appLanguage);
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
          setThumbnailUrl(c.thumbnail_url && c.thumbnail_url !== '/tnv-logo.png' ? c.thumbnail_url : '');
          setWorkshopId(c.workshop_id || '');
          setIsPaid(Boolean(c.is_paid));
          setPrice(String(c.price || 0));
          setCourseCode(c.course_code || '');
          setPlace(c.place || '');
          setCourseTranslations(c.translations || {});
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
          setSaveErrorMsg('The requested course draft could not be found or you do not have access.');
        }
      })
      .catch((err: any) => {
        setSaveErrorMsg(err?.message || 'Could not load course details. Please try again.');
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
  const publishValidation = validateCourseForPublish({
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
          ? `Category "${result.category.name}" already exists. Selected it for you.`
          : `Added custom category "${result.category.name}".`,
      });
    } catch (err: any) {
      setCategoryFeedback({
        type: 'error',
        message: err?.message || 'Could not save category.',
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
      setThumbnailError(check.error || 'Invalid image file.');
      return;
    }

    setIsUploadingThumbnail(true);
    try {
      const uploadedUrl = await dataProvider.uploadCourseThumbnail(file, courseIdRef.current);
      setThumbnailUrl(uploadedUrl);
      showSuccessBanner('Course thumbnail uploaded successfully.');
    } catch (err: any) {
      setThumbnailError(err?.message || 'Thumbnail upload failed.');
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
    showSuccessBanner('Cleared all placeholder questions from examination.');
  };

  const handleClearAllQuestions = () => {
    if (!confirm('Are you sure you want to remove all questions from this examination?')) return;
    setExamQuestions([]);
    setExamTotalMarks('0');
    setExamPassingMarks('0');
    showSuccessBanner('Cleared all questions from examination.');
  };

  const handleImportValidBatchToExam = (validRows: ParsedQuestionRow[]) => {
    if (validRows.length === 0) {
      alert('No valid question rows found to import.');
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
      thumbnail_url: thumbnailUrl.trim() || '/tnv-logo.png',
      ...(workshopId ? { workshop_id: workshopId } : {}),
      ...(courseIdRef.current ? {} : { created_by: user?.id }),
      is_paid: isPaid,
      price: isPaid ? (parseFloat(price) || 0) : 0,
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

  const executePublishCourse = async () => {
    if (saveInFlightRef.current) return;
    if (!publishValidation.valid) {
      setPublishAttemptedOnFinalStep(true);
      const firstMissing = publishValidation.missingItems[0];
      setSaveErrorMsg(
        `Cannot publish yet — please complete all mandatory items (${publishValidation.missingItems.length} remaining).`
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

      setIsCoursePublished(true);
      setCourseStatus('published');
      showSuccessBanner('Course published.');
      setTimeout(() => {
        navigate('/admin/courses?tab=published');
      }, 1200);
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error while publishing course.';
      setSaveErrorMsg(`Publish failed: ${msg}`);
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
      setSaveErrorMsg('Please enter a Course Name before moving to Step 2.');
      return;
    }
    if (durationHours.trim() && !durationCheck.valid) {
      setSaveErrorMsg(durationCheck.error || 'Duration must be a positive whole number of hours.');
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
            ? 'Draft updated.'
            : 'Draft saved. You can finish the remaining details anytime before publishing.'
        );
      } else {
        showSuccessBanner(hadExistingId ? 'Course details updated.' : 'Draft created. Add modules and sessions next.');
        setStep(2);
      }
    } catch (err: any) {
      setSaveErrorMsg(`Error saving course: ${err?.message || 'Unknown database error.'}`);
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
      setIsCoursePublished(false);
      setCourseStatus('draft');
      showSuccessBanner('Draft saved.');
    } catch (err: any) {
      setSaveErrorMsg(`Error saving draft: ${err?.message || 'Unknown database error.'}`);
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
      showSuccessBanner(`Module "${created.title}" added to curriculum.`);
    } catch (err: any) {
      alert(`Error adding module: ${err.message}`);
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
      `Edit Module Title (${langMeta.nativeName}):`,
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
      showSuccessBanner(`Module renamed to "${nextTitle.trim()}".`);
    } catch (err: any) {
      alert(`Error renaming module: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm('Are you sure you want to delete this module and its sessions?')) return;
    setIsSaving(true);
    try {
      await dataProvider.deleteModule(moduleId);
      setModules((prev) => prev.filter((m) => m.id !== moduleId));
      showSuccessBanner('Module removed.');
    } catch (err: any) {
      alert(`Error deleting module: ${err.message}`);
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
      alert('Quiz must contain at least 1 question.');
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
          alert('A question must have at least 2 options.');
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
      alert('Please enter a session or assessment title.');
      return;
    }

    // Drive Link Validation: accept only URLs matching https://drive.google.com/file/d/<id>/..., https://drive.google.com/open?id=<id>, or https://docs.google.com/...
    if (activeContentType === 'document') {
      if (!newSessionDriveUrl.trim() || !isValidGoogleDriveUrl(newSessionDriveUrl)) {
        alert('Please enter a valid Google Drive link.');
        return;
      }
    } else if (newSessionDriveUrl.trim() && !isValidGoogleDriveUrl(newSessionDriveUrl)) {
      alert('Please enter a valid Google Drive link.');
      return;
    }

    if (activeContentType === 'video') {
      for (const v of videoLinks) {
        if (v && v.url && v.url.trim()) {
          const urlTrimmed = v.url.trim();
          if ((urlTrimmed.includes('drive.google.com') || urlTrimmed.includes('docs.google.com')) && !isValidGoogleDriveUrl(urlTrimmed)) {
            alert('Please enter a valid Google Drive link.');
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
              alert(`Question ${idx + 1} (Checkboxes) must have at least one option marked as correct.`);
              return;
            }
          }
          if (normalized.question_type === 'short_answer') {
            const validAnswers = (normalized.accepted_answers || []).map((a) => a.trim()).filter(Boolean);
            if (validAnswers.length === 0) {
              alert(`Question ${idx + 1} (Short answer) must have at least one accepted answer.`);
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
      showSuccessBanner(`Added ${activeContentType.toUpperCase()}: "${created.title}"`);
    } catch (err: any) {
      alert(`Error saving session: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSession = async (moduleId: string, sessionId: string) => {
    if (!confirm('Are you sure you want to delete this session?')) return;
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
      showSuccessBanner('Session deleted.');
    } catch (err: any) {
      alert(`Error deleting session: ${err.message}`);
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
        <p className="text-xs text-slate-500 font-semibold uppercase">Loading Course Data...</p>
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
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {editCourseId ? 'Edit Course & Curriculum' : 'Create Course Wizard'}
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
            1. Basic Details
          </button>
          <button
            onClick={() => (courseId ? setStep(2) : alert('Save basic details first.'))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 2
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            2. Content & Sessions
          </button>
          <button
            onClick={() => (courseId ? setStep(3) : alert('Save basic details first.'))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 3
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            3. Examination
          </button>
          <button
            onClick={() => (courseId ? setStep(4) : alert('Save basic details first.'))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 4
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            4. Certificate
          </button>
          <button
            onClick={() => (courseId ? setStep(5) : alert('Save basic details first.'))}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              step === 5
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            5. Review & Publish
          </button>
        </div>
      </div>

      {/* Content Authoring Language Selector Banner */}
      <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
            <h2 className="text-xs sm:text-sm font-extrabold text-[#0f3d22] dark:text-emerald-200">
              {t('admin.authoring.bannerTitle')}:{' '}
              <span className="text-[#1b6b3a] dark:text-emerald-300">
                {getLanguageMeta(authoringLanguage).nativeName}
                {authoringLanguage !== 'en' ? ` (${getLanguageMeta(authoringLanguage).englishName})` : ''}
              </span>
            </h2>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
            {t('admin.authoring.bannerDesc')}
          </p>
        </div>

        <LanguageSwitcher
          variant="authoring"
          value={authoringLanguage}
          onChange={(nextLang) => {
            setAuthoringLanguage(nextLang);
            handleResetQForm();
          }}
          availableLanguages={getAvailableTranslationLanguages(courseTranslations)}
        />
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
            aria-label="Dismiss error"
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
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Step 1: Basic Course Information
            </h2>
            <p className="text-xs text-slate-500">
              Set the course title, syllabus overview, category, and student target level.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <Input
                label={t('admin.courseCreate.courseTitleLabel')}
                placeholder={
                  authoringLanguage !== 'en' && title.trim()
                    ? `${title} (${getLanguageMeta(authoringLanguage).nativeName})`
                    : 'e.g. Distributed Cloud Architecture & Microservices'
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
                    : 'Describe what this course covers and what students will learn...'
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
                  Category *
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
                        {cat.name}
                      </option>
                    ))}
                    <option
                      value="__add_new__"
                      className="font-bold text-[#1b6b3a] bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      + Add New Category...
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
                      placeholder="New category name..."
                      className={getFieldControlClasses(false, 'flex-1 min-w-[180px] h-11 py-2.5')}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={isSavingCategory}
                      onClick={() => void handleAddCustomCategory()}
                    >
                      {isSavingCategory ? 'Saving...' : 'Add'}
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
                      Cancel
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
                label="Target Level *"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                onBlur={() => markTouched('level')}
                error={getVisibleFieldError('level', level)}
                options={[
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                  { value: 'all_levels', label: 'All Levels' },
                ]}
              />

              <Input
                label="Course Duration (Hours) *"
                type="text"
                inputMode="numeric"
                placeholder="Integer hours (e.g. 6, 24, 30)"
                value={durationHours}
                onChange={(e) => {
                  setDurationHours(e.target.value);
                  if (legacyDurationText) setLegacyDurationText(null);
                }}
                onBlur={() => markTouched('duration')}
                error={getVisibleFieldError('duration', durationHours)}
                helperText={
                  durationCheck.valid && durationCheck.hours
                    ? `Displays as: ${formatDuration(durationCheck.hours)}`
                    : legacyDurationText
                    ? `Legacy value: "${legacyDurationText}". Enter whole hours to standardize.`
                    : 'Whole hours only (e.g. 24 = 1 day, 30 = 1 day 6 hours).'
                }
              />
            </div>

            <div className="space-y-4">
              <Input
                label={`${t('admin.courseCreate.instructorLabel')} *`}
                placeholder={
                  authoringLanguage !== 'en' && instructorName.trim()
                    ? `${instructorName} (${getLanguageMeta(authoringLanguage).nativeName})`
                    : 'Instructor name'
                }
                value={getAuthoringCourseField('instructor_name', instructorName)}
                onChange={(e) =>
                  setAuthoringCourseField('instructor_name', e.target.value, setInstructorName)
                }
                onBlur={() => markTouched('instructorName')}
                error={getVisibleFieldError('instructorName', effectiveInstructorName)}
              />
              <Input
                label="Course Code (Optional, used in UPI reference)"
                placeholder="e.g. CLOUD101"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
              />
              <Input
                label={t('admin.courseCreate.placeLabel')}
                placeholder="e.g. Chennai, India"
                value={getAuthoringCourseField('place', place)}
                onChange={(e) => setAuthoringCourseField('place', e.target.value, setPlace)}
              />
            </div>

            {SHOW_WHAT_YOU_WILL_LEARN_SECTION && (
              <Textarea
                label="What You Will Learn (Optional, one learning point per line)"
                rows={3}
                placeholder="e.g.&#10;Design scalable distributed architectures&#10;Deploy production containers with zero downtime"
                value={whatYouWillLearnText}
                onChange={(e) => setWhatYouWillLearnText(e.target.value)}
              />
            )}

            {/* Thumbnail Upload + URL Fallback */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-brand-600" />
                  <span>Course Thumbnail (Optional)</span>
                </label>
                <span className="text-[11px] text-slate-500">
                  JPG, PNG, or WEBP • max 2 MB
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <div className="w-full sm:w-44 h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center p-2 shrink-0">
                  <img
                    src={thumbnailUrl.trim() || '/tnv-logo.png'}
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
                        ? 'Uploading...'
                        : thumbnailUrl.trim()
                        ? 'Replace Image'
                        : 'Upload Image'}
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
                        Remove
                      </Button>
                    )}
                  </div>

                  <Input
                    label="Or paste Thumbnail URL"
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
                Course Access & Fee Structure *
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
                  <span>Free Course (Open Enrollment)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="pricing_type"
                    checked={isPaid}
                    onChange={() => setIsPaid(true)}
                    className="text-[#1b6b3a] focus:ring-[#1b6b3a] h-4 w-4"
                  />
                  <span>Paid Course (Fee Required)</span>
                </label>
              </div>

              {isPaid && (
                <div className="pt-2 max-w-xs animate-in fade-in duration-200">
                  <Input
                    label="Course Price (INR ₹) *"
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
                    Enrolling students will be required to submit payment verification before course content unlocks.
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
              Save as Draft
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={isSaving}
              onClick={() => handleSaveStep1(true)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Next: Course Content
            </Button>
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
                  Step 2: Course Content & Drive Resources
                </h2>
                <p className="text-xs text-slate-500">
                  Organize your course into Modules and Sessions. Attach Google Drive videos and learning files.
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  Back: Basic Details
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  Next: Examination
                </Button>
              </div>
            </div>

            {/* Add Module Input */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1 w-full">
                  <Input
                    label="Module Title *"
                    placeholder="Enter new module title (e.g. Module 1: Cloud Foundation & IAM)..."
                    value={newModuleTitle}
                    onChange={(e) => setNewModuleTitle(e.target.value)}
                    helperText={
                      !courseId
                        ? 'Save Step 1 as Draft first before adding modules.'
                        : 'Organize curriculum into structured modules, then add sessions inside each module.'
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
                  Add Module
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
                No modules created yet. Add your first module using the form above.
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
                        title="Rename module"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <Badge variant="outline">{mod.sessions.length} Sessions</Badge>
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
                          Add Content
                        </Button>

                        {/* Dropdown Menu (Image 2 style) */}
                        {openMenuModuleId === mod.id && (
                          <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 py-2.5 animate-in fade-in zoom-in-95">
                            <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1">
                              Create New Content
                            </div>
                            {[
                              { type: 'lesson', label: 'Lesson', icon: FileText, desc: 'Rich lecture notes & Drive PDF' },
                              { type: 'quiz', label: 'Quiz', icon: HelpCircle, desc: 'Google Form interactive assessment' },
                              { type: 'assignment', label: 'Assignment', icon: FileCheck2, desc: 'Graded student problem set' },
                              { type: 'document', label: 'Document', icon: FileDown, desc: 'Drive study material / PDF' },
                              { type: 'video', label: 'Video', icon: Video, desc: 'Google Drive / YouTube lecture' },
                              { type: 'link', label: 'External Link', icon: ExternalLink, desc: 'Reference URL / Web link' },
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
                        title="Delete module"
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
                              New {activeContentType} in {mod.title}
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Configure session contents and interactive student materials.
                            </p>
                          </div>
                        </div>

                        {/* Quick Type Switcher */}
                        <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                          {(['video', 'lesson', 'quiz', 'assignment', 'document', 'link'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setActiveContentType(t)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all capitalize ${
                                activeContentType === t
                                  ? 'bg-white dark:bg-slate-900 text-brand-600 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {t}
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
                                  Assessment Title *
                                </label>
                                <input
                                  type="text"
                                  value={quizTitle}
                                  onChange={(e) => setQuizTitle(e.target.value)}
                                  placeholder="e.g. Module 1: Comprehensive Assessment"
                                  className={getFieldControlClasses(false, 'h-11 text-base sm:text-lg font-black py-2')}
                                />
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                                    Pass Benchmark (%)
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
                                    <span>% Required</span>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    Time Limit
                                  </label>
                                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs font-bold">
                                    <input
                                      type="number"
                                      value={quizTimeLimit}
                                      onChange={(e) => setQuizTimeLimit(Number(e.target.value))}
                                      className="w-12 text-center bg-transparent focus:outline-none"
                                    />
                                    <span className="text-slate-400">min</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <Textarea
                              label="Assessment Instructions / Description"
                              rows={2}
                              value={quizDescription}
                              onChange={(e) => setQuizDescription(e.target.value)}
                              placeholder="Instructions for students (e.g. Minimum 70% score unlocks the next module)..."
                            />
                          </div>

                          {/* Question Cards (Google Forms Style) */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <CheckSquare className="w-4 h-4 text-purple-600" />
                                <span>Questions ({quizQuestions.length})</span>
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleAddQuizQuestion}
                                leftIcon={<Plus className="w-3.5 h-3.5" />}
                                className="text-purple-600 border-purple-300 dark:border-purple-800 hover:bg-purple-50"
                              >
                                Add Question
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
                                      placeholder="Untitled Question..."
                                      className={getFieldControlClasses(false, 'flex-1 h-10 font-bold text-sm py-1.5')}
                                    />
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <select
                                      value={q.question_type}
                                      onChange={(e) => handleUpdateQuestion(qIdx, 'question_type', e.target.value)}
                                      className={getFieldControlClasses(false, 'h-10 py-1.5 w-auto')}
                                    >
                                      <option value="multiple_choice">Multiple choice</option>
                                      <option value="checkboxes">Checkboxes</option>
                                      <option value="short_answer">Short answer</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Question Type Body: Multiple Choice / Checkboxes / Short Answer */}
                                {q.question_type === 'short_answer' ? (
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                        Accepted Short Answers (Case &amp; extra spaces ignored)
                                      </div>
                                      <Badge variant="outline" className="text-[10px]">
                                        Student sees text input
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
                                            placeholder={`Accepted answer ${ansIdx + 1} (e.g. HTTPS)`}
                                            className={getFieldControlClasses(false, 'flex-1 h-10 py-2')}
                                          />
                                          {(q.accepted_answers?.length || 1) > 1 && (
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveAcceptedAnswer(qIdx, ansIdx)}
                                              className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                              title="Remove accepted answer"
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
                                        <Plus className="w-3 h-3" /> Add Accepted Answer
                                      </button>
                                      <span className="text-[11px] text-slate-400">
                                        Matches any accepted answer for full marks.
                                      </span>
                                    </div>
                                  </div>
                                ) : q.question_type === 'checkboxes' ? (
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                        Options &amp; Answer Key (Check all correct answers)
                                      </div>
                                      <span
                                        className={`text-[11px] font-semibold ${
                                          (q.correct_option_indices?.length || 0) === 0
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                      >
                                        {q.correct_option_indices?.length || 0} correct selected (exact match required)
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
                                            title={isChecked ? 'Marked as correct' : 'Click to mark as correct'}
                                            aria-pressed={isChecked}
                                          >
                                            {isChecked && <Check className="w-3 h-3" />}
                                          </button>

                                          <input
                                            type="text"
                                            value={opt}
                                            onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                                            placeholder={`Option ${optIdx + 1}`}
                                            className={getFieldControlClasses(
                                              false,
                                              `flex-1 h-10 py-1.5 ${isChecked ? 'border-[#1b6b3a] ring-1 ring-[#1b6b3a]/40 font-bold' : ''}`
                                            )}
                                          />

                                          {isChecked && (
                                            <Badge variant="success" className="text-[10px] shrink-0">
                                              ✓ Correct Key
                                            </Badge>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => handleRemoveOption(qIdx, optIdx)}
                                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                            title="Remove option"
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
                                      <Plus className="w-3 h-3" /> Add Option
                                    </button>
                                  </div>
                                ) : (
                                  /* Multiple Choice (default single-answer radio) */
                                  <div className="space-y-2.5 pl-2 sm:pl-8">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                      Options &amp; Answer Key (Select the single correct answer)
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
                                          title={q.correct_option_index === optIdx ? 'Correct Answer' : 'Click to set as correct answer'}
                                        >
                                          {q.correct_option_index === optIdx && (
                                            <div className="h-2 w-2 rounded-full bg-white"></div>
                                          )}
                                        </button>

                                        <input
                                          type="text"
                                          value={opt}
                                          onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                                          placeholder={`Option ${optIdx + 1}`}
                                          className={getFieldControlClasses(
                                            false,
                                            `flex-1 h-10 py-1.5 ${q.correct_option_index === optIdx ? 'border-[#1b6b3a] ring-1 ring-[#1b6b3a]/40 font-bold' : ''}`
                                          )}
                                        />

                                        {q.correct_option_index === optIdx && (
                                          <Badge variant="success" className="text-[10px] shrink-0">
                                            ✓ Correct Key
                                          </Badge>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => handleRemoveOption(qIdx, optIdx)}
                                          className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                          title="Remove option"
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
                                      <Plus className="w-3 h-3" /> Add Option
                                    </button>
                                  </div>
                                )}

                                {/* Question Card Footer */}
                                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700/60 text-xs text-slate-500">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-[11px]">Marks:</span>
                                    <input
                                      type="number"
                                      value={q.marks}
                                      onChange={(e) => handleUpdateQuestion(qIdx, 'marks', Number(e.target.value))}
                                      className={getFieldControlClasses(false, 'w-16 h-9 text-center px-2 py-0.5 font-bold')}
                                      min={1}
                                    />
                                    <span className="text-[11px]">Pt</span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicateQuestion(qIdx)}
                                      className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                      title="Duplicate Question"
                                    >
                                      <Copy className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteQuestion(qIdx)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                      title="Delete Question"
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
                              label="Lesson Title *"
                              placeholder="e.g. Session 1.1: Core Concepts & Principles"
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label="Estimated Duration (Minutes)"
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Textarea
                            label="Lesson Notes & Syllabus Content (Markdown / Text)"
                            rows={5}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder="Enter comprehensive lesson notes, syllabus explanations, key formulas, or code snippets..."
                            className="font-mono"
                          />

                          <Input
                            label="Google Drive URL (Handout / PDF / Reference Folder)"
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
                              label="Assignment Title *"
                              placeholder="e.g. Practical Lab 1: Cloud Architecture Deployment"
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label="Estimated Duration (Minutes)"
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Textarea
                            label="Problem Statement & Detailed Instructions"
                            rows={4}
                            value={assignmentInstructions}
                            onChange={(e) => setAssignmentInstructions(e.target.value)}
                            placeholder="Describe the task, deliverables, submission format, and grading rubric..."
                          />

                          <div className="space-y-4">
                            <Input
                              label="Starter Template / Drive Resource URL"
                              placeholder="https://drive.google.com/file/d/..."
                              value={newSessionDriveUrl}
                              onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                            />
                            <Input
                              label="Max Marks"
                              type="number"
                              value={assignmentMaxMarks}
                              onChange={(e) => setAssignmentMaxMarks(Number(e.target.value))}
                            />
                            <Input
                              label="Passing Marks"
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
                              label="Document Title *"
                              placeholder="e.g. Week 1 Lecture Slides & Reading Pack"
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label="Reading Time (Minutes)"
                              type="number"
                              value={newSessionDuration}
                              onChange={(e) => setNewSessionDuration(e.target.value)}
                            />
                          </div>

                          <Input
                            label="Google Drive Document / PDF URL *"
                            placeholder="https://drive.google.com/file/d/..."
                            value={newSessionDriveUrl}
                            onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                          />

                          <Textarea
                            label="Document Summary / Reading Notes"
                            rows={3}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder="Brief summary of what this document covers..."
                          />
                        </div>
                      )}

                      {/* 5. VIDEO BUILDER (Supports Multiple Videos with + Add button) */}
                      {activeContentType === 'video' && (
                        <div className="space-y-4">
                          <div className="space-y-4">
                            <Input
                              label="Session / Primary Video Title *"
                              placeholder="e.g. Lec 1: Introduction and Overview"
                              value={newSessionTitle}
                              onChange={(e) => setNewSessionTitle(e.target.value)}
                            />
                            <Input
                              label="Total Duration (Minutes)"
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
                                <span>Lecture Video Links ({videoLinks.length})</span>
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleAddVideoLink}
                                leftIcon={<Plus className="w-3.5 h-3.5" />}
                                className="text-xs font-bold text-brand-600 border-brand-300 hover:bg-brand-50"
                              >
                                + Add Video Link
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
                                      Video #{vIdx + 1}
                                    </span>
                                    {videoLinks.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveVideoLink(vIdx)}
                                        className="text-slate-400 hover:text-rose-500 p-1"
                                        title="Remove video link"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  <div className="space-y-2.5">
                                    <Input
                                      placeholder="Video Part Title (e.g. Part 1: Theory)"
                                      value={v.title}
                                      onChange={(e) => handleUpdateVideoLink(vIdx, 'title', e.target.value)}
                                    />
                                    <Input
                                      placeholder="Google Drive Video URL / YouTube URL *"
                                      value={v.url}
                                      onChange={(e) => handleUpdateVideoLink(vIdx, 'url', e.target.value)}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <Textarea
                            label="Lecture Summary & Key Concepts"
                            rows={3}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder="Core takeaways and topics covered in this lecture..."
                          />
                        </div>
                      )}

                      {/* 6. EXTERNAL LINK BUILDER */}
                      {activeContentType === 'link' && (
                        <div className="space-y-4">
                          <Input
                            label="Resource Title *"
                            placeholder="e.g. Official Documentation & Specifications"
                            value={newSessionTitle}
                            onChange={(e) => setNewSessionTitle(e.target.value)}
                          />
                          <Input
                            label="External URL *"
                            placeholder="https://..."
                            value={newSessionDriveUrl}
                            onChange={(e) => setNewSessionDriveUrl(e.target.value)}
                          />
                          <Textarea
                            label="Resource Description"
                            rows={2}
                            value={sessionNotes}
                            onChange={(e) => setSessionNotes(e.target.value)}
                            placeholder="Explain what students will find at this resource link..."
                          />
                        </div>
                      )}

                      {/* Drive Link Validation Feedback */}
                      {newSessionDriveUrl && (
                        <div className="text-[11px] flex items-center gap-2 font-medium">
                          {isValidGoogleDriveUrl(newSessionDriveUrl) ? (
                            <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Valid Google Drive link.
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Please enter a valid Google Drive link.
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
                          Cancel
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
                          {editingSessionId ? 'Update Session' : `Save ${activeContentType.toUpperCase()} Session`}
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
                          No sessions in this module yet. Click "Add Content" above to attach lessons, quizzes, or videos.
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
                            className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs hover:shadow-sm transition-all"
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
                                      Quiz • {sess.content_data?.passing_percentage ?? 50}% Pass Benchmark
                                    </Badge>
                                  )}
                                  {isAsn && (
                                    <Badge variant="success" className="text-[10px]">Assignment</Badge>
                                  )}
                                  {isVid && (
                                    <Badge variant="brand" className="text-[10px]">
                                      Video Lecture{sess.content_data?.video_links && sess.content_data.video_links.length > 1 ? ` (${sess.content_data.video_links.length} Videos)` : ''}
                                    </Badge>
                                  )}
                                  {isDoc && (
                                    <Badge variant="outline" className="text-[10px]">Document / Handout</Badge>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                                  <span>{sess.duration_minutes || 45} Mins</span>
                                  {sess.drive_url && (
                                    <>
                                      <span>•</span>
                                      <a
                                        href={sess.drive_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-brand-600 hover:underline flex items-center gap-1 font-medium"
                                      >
                                        <ExternalLink className="w-3 h-3" /> Drive Resource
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
                                title="Edit session"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteSession(mod.id, sess.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                                title="Delete session"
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
                Back: Basic Details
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
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Next: Examination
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
                  Step 3: Course Examination Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Configure the qualification examination and multiple-choice questions for course completion.
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  Back: Content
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
                  Next: Certificate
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
                      : 'e.g. Final Course Exam'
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
                label="Duration (Minutes) *"
                type="number"
                min="5"
                value={examDuration}
                onChange={(e) => setExamDuration(e.target.value)}
                required
              />
              <Input
                label="Total Marks *"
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
                label="Passing Percentage % *"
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
                label="Passing Marks"
                type="number"
                value={examPassingMarks}
                onChange={(e) => setExamPassingMarks(e.target.value)}
                required
              />
              <DateTimePicker
                label="Exam Start Date & Time (Optional)"
                value={examStartWindow}
                onChange={(next) => {
                  setExamStartWindow(next);
                  setExamStartError(undefined);
                }}
                error={examStartError}
                placeholder="No start restriction — open immediately"
              />
              <DateTimePicker
                label="Exam End Date & Time (Optional)"
                value={examEndWindow}
                onChange={(next) => {
                  setExamEndWindow(next);
                  setExamEndError(undefined);
                }}
                minDate={examStartWindow.date || undefined}
                error={examEndError}
                placeholder="No end restriction — open anytime"
              />
            </div>

            {/* Inline Question List & Form (reusing ManageQuestionsModal logic) */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-brand-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Question Bank ({examQuestions.length} Questions Added)
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Total: {examQuestions.reduce((sum, q) => sum + (q.marks || 2), 0)} Marks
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
                      title="Remove incomplete questions"
                    >
                      Remove Incomplete ({examQuestions.filter(isPlaceholderQuestion).length})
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
                      Clear All
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadQuestionCSVTemplate('TNV_Course_Questions_Template.csv')}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    Download CSV Template
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCsvModalOpen(true)}
                    leftIcon={<Upload className="w-3.5 h-3.5 text-[#1b6b3a]" />}
                    className="font-bold border-[#1b6b3a]/30 text-[#1b6b3a] hover:bg-[#1b6b3a]/5"
                  >
                    Upload Excel / CSV
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddSampleExamQuestion}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Sample Question
                  </Button>
                </div>
              </div>

              {/* Question Input Card */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center justify-between">
                  <span>
                    {editingQIndex !== null ? `Editing Question #${editingQIndex + 1}` : 'Add Multiple-Choice Question'}
                  </span>
                  {editingQIndex !== null && (
                    <button
                      type="button"
                      onClick={handleResetQForm}
                      className="text-xs text-slate-500 hover:text-slate-700 underline"
                    >
                      Cancel Edit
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
                  placeholder={`Enter multiple-choice question prompt in ${getLanguageMeta(authoringLanguage).englishName}...`}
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
                    Options & Correct Answer (Click radio button of the correct option) *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { label: 'Option A', val: qOptA, setVal: setQOptA, idx: 0 },
                      { label: 'Option B', val: qOptB, setVal: setQOptB, idx: 1 },
                      { label: 'Option C', val: qOptC, setVal: setQOptC, idx: 2 },
                      { label: 'Option D', val: qOptD, setVal: setQOptD, idx: 3 },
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
                          title="Mark as correct answer"
                        />
                        <div className="w-full">
                          <input
                            type="text"
                            placeholder={`${opt.label} text...`}
                            value={opt.val}
                            onChange={(e) => opt.setVal(e.target.value)}
                            className="w-full text-xs font-semibold bg-transparent border-none p-0 focus:outline-none text-slate-800 dark:text-white"
                          />
                        </div>
                        {qCorrect === opt.idx && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase shrink-0">
                            Correct
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="w-36">
                    <Input
                      label="Marks *"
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
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleSaveQuestion}
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      {editingQIndex !== null ? 'Update Question' : 'Add Question'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Added Questions List */}
              {examQuestions.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
                  <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                  <p className="text-xs font-semibold text-slate-500">
                    No examination questions added yet. Use the builder above, upload a CSV file, or click &quot;Add Sample Question&quot;.
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    * Paid courses require an examination with at least 1 question to publish.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddSampleExamQuestion}
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      Add Sample Question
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
                          title="Edit question"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExamQuestion(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete question"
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
                Back: Content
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
                  Save as Draft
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
                  Next: Certificate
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
                  Step 4: Certificate Template Selection
                </h2>
                <p className="text-xs text-slate-500">
                  Select the certificate design and accreditation template issued upon successful completion and exam pass.
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                >
                  Back: Examination
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep(5)}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  Next: Review & Publish
                </Button>
              </div>
            </div>

            {/* Top Toolbar: Search Bar & Inline Upload Button (redundant dropdown removed) */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1 max-w-md relative">
                <Input
                  label="Search Certificate Templates"
                  placeholder="Filter by template name, layout, signatory, or badge..."
                  value={templateSearchQuery}
                  onChange={(e) => setTemplateSearchQuery(e.target.value)}
                  className="pl-10 pr-9"
                />
                <Search className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 absolute left-3.5 bottom-3.5 pointer-events-none" />
                {templateSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setTemplateSearchQuery('')}
                    aria-label="Clear template search"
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
                  {isUploadingCertTemplate ? 'Uploading Template...' : 'Upload PNG/JPG Template (3:2)'}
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
                        <p className="font-bold">Assigned certificate template could not be found</p>
                        <p>
                          The template previously linked to this course was removed or missing from the database. Choose Default or select another uploaded template below.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCertificateTemplateId('')}
                        className="shrink-0 bg-white dark:bg-slate-900"
                      >
                        Switch to Default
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
                            1. Default — Built-in TNV Certificate
                          </h4>
                        </div>
                        <p className="text-xs text-slate-500">
                          Uses the standard built-in TNV certificate design (unchanged).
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
                          Preview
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
                      2. Choose Uploaded Template (PNG/JPG 3:2)
                    </div>

                    {uploadedTemplates.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center space-y-1">
                        <Award className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs text-slate-500 font-semibold">
                          No uploaded templates available yet. Upload a 3:2 PNG/JPG template above or under Certificate Templates.
                        </p>
                      </div>
                    ) : filteredTemplates.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                        <Search className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                          No uploaded templates matched &ldquo;{templateSearchQuery}&rdquo;.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setTemplateSearchQuery('')}
                        >
                          Clear Search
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
                                    Uploaded PNG/JPG (3:2 base layout)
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
                                    Preview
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
                Back: Examination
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
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setStep(5)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Next: Review & Publish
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
              Step 5: Review and Publish Course
            </h2>
            <p className="text-xs text-slate-500">
              Review your course details, curriculum structure, examination, and accreditation template before making it live to students.
            </p>
          </div>

          {/* Course Summary Card */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-5 items-start">
            <img
              src={thumbnailUrl.trim() || '/tnv-logo.png'}
              alt={title}
              className="w-full sm:w-48 h-32 rounded-xl object-contain shrink-0 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{category}</Badge>
                <Badge variant="outline">{level.toUpperCase()}</Badge>
                {isPaid || (parseFloat(price) || 0) > 0 ? (
                  <Badge variant="brand">₹{price} (PAID)</Badge>
                ) : (
                  <Badge variant="outline">FREE COURSE</Badge>
                )}
                <Badge variant={isCoursePublished ? 'success' : 'warning'}>
                  STATUS: {courseStatus.toUpperCase()}
                </Badge>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {title || 'Untitled Draft Course'}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {description || 'No description provided yet.'}
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
                <span>
                  Duration:{' '}
                  <strong>
                    {formatCourseDurationDisplay(
                      { duration_hours: durationCheck.hours, duration: legacyDurationText },
                      'Not set'
                    )}
                  </strong>
                </span>
                <span>Instructor: <strong>{instructorName}</strong></span>
                <span>Total Modules: <strong>{modules.length}</strong></span>
                <span>
                  Total Sessions:{' '}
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
                <span>Qualification Examination</span>
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {examTitle}
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-slate-500 pt-1">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  {examQuestions.length} Question{examQuestions.length !== 1 ? 's' : ''}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  {examDuration} Mins
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                  Pass: {examPassingMarks} / {examTotalMarks} ({examPassingPercentage}%)
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Certificate Accreditation</span>
              </div>
              {(() => {
                const tmpl = selectedCertificateTemplateId
                  ? certificateTemplates.find((t) => t.id === selectedCertificateTemplateId)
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
                        ? 'Missing / Deleted Template (select a template in Step 4)'
                        : tmpl
                        ? tmpl.template_name
                        : 'Default Built-in Certificate'}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500 pt-1">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                        {isOrphaned
                          ? 'Template Missing'
                          : tmpl?.file_path
                          ? 'Uploaded 3:2 Template'
                          : 'Default Built-in Layout'}
                      </span>
                      {place.trim() && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
                          Place: {place.trim()}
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
              Curriculum Specification Review
            </h4>

            <div className="space-y-3 border border-slate-100 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900">
              {modules.map((m, mIdx) => (
                <div key={m.id} className="space-y-2">
                  <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="h-5 w-5 rounded bg-brand-50 text-brand-600 flex items-center justify-center text-[10px]">
                      {mIdx + 1}
                    </span>
                    <span>{m.title}</span>
                    <span className="text-slate-400 font-normal">({m.sessions.length} Sessions)</span>
                  </div>

                  <div className="pl-7 space-y-1">
                    {m.sessions.map((s, sIdx) => (
                      <div key={s.id} className="text-xs text-slate-500 flex items-center justify-between py-1 border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                        <span>{mIdx + 1}.{sIdx + 1} {s.title} ({s.duration_minutes} Mins)</span>
                        {s.drive_url && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            Drive Resource Attached
                          </span>
                        )}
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
                Back to Certificate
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
                      showSuccessBanner('Draft saved.');
                      navigate('/admin/courses');
                    } catch (err: any) {
                      setSaveErrorMsg(`Error saving draft: ${err?.message || 'Unknown error.'}`);
                    } finally {
                      setIsSaving(false);
                      saveInFlightRef.current = false;
                    }
                  }}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save as Draft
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
                    Save &amp; Publish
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
        title="Upload Examination Questions (Excel / CSV)"
        description="Upload a .xlsx or .csv file containing questions, options (including numeric options like 2, 3, 44), correct answers, and marks."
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
              Cancel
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
            ? 'Preview: Default Built-in TNV Certificate'
            : previewTemplateTarget
            ? `Preview: ${previewTemplateTarget.template_name}`
            : 'Certificate Preview'
        }
        description="Sample preview showing how student details will appear on this template before assigning it to the course."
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
                Close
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
                Assign This Template
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
