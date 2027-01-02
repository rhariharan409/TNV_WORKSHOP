import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedCategoryLabel } from '../../lib/localization';
import { usePermissions } from '../../context/PermissionsContext';
import { dataProvider } from '../../lib/dataProvider';
import { Examination, Course, ExamAttempt } from '../../types/database';
import { formatDate, formatDateTime } from '../../lib/utils';
import { isPublishedExamWithQuestions } from '../../lib/moduleProgress';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ExamFormModal } from '../../components/admin/examinations/ExamFormModal';
import { ManageQuestionsModal } from '../../components/admin/examinations/ManageQuestionsModal';
import { ExamResultsModal } from '../../components/admin/examinations/ExamResultsModal';
import {
  GraduationCap,
  Plus,
  Clock,
  Award,
  Trash2,
  FileEdit,
  HelpCircle,
  BarChart2,
  AlertTriangle,
  Globe,
  EyeOff,
  Copy,
  Calendar,
  Layers,
  BookOpen,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminExaminations: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isRestrictedAdmin } = usePermissions();
  const adminId = isRestrictedAdmin ? user?.id : undefined;

  const [exams, setExams] = useState<Examination[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [selectedExamForForm, setSelectedExamForForm] = useState<Examination | null>(null);

  const [isQuestionsModalOpen, setIsQuestionsModalOpen] = useState(false);
  const [selectedExamForQuestions, setSelectedExamForQuestions] = useState<Examination | null>(null);

  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [selectedExamForResults, setSelectedExamForResults] = useState<Examination | null>(null);

  const [publishActionLoading, setPublishActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [eList, cList, aList] = await Promise.all([
        dataProvider.getExaminations(undefined, adminId, true),
        dataProvider.getCourses({ adminId, deliveryMode: 'all' }),
        dataProvider.getExamAttempts(undefined, adminId),
      ]);
      setExams(eList);
      setCourses(cList);
      setAttempts(aList);
    } catch (err) {
      console.error('Failed to load examinations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, isRestrictedAdmin]);

  // Publish / Unpublish Toggle
  const handleTogglePublish = async (exam: Examination) => {
    const questionsCount = exam.questions?.length ?? 0;
    if (!exam.is_published && questionsCount === 0) {
      alert(t('staff.exams.alertAddQuestionsFirst'));
      return;
    }

    setPublishActionLoading(exam.id);
    try {
      const newStatus = !exam.is_published;
      await dataProvider.publishExamination(exam.id, newStatus);
      await loadData();
    } catch (err: any) {
      alert(err.message || t('staff.exams.alertTogglePublishErr'));
    } finally {
      setPublishActionLoading(null);
    }
  };

  const handleExamFormSuccess = async (createdExam?: Examination) => {
    await loadData();
    if (createdExam) {
      setSelectedExamForQuestions(createdExam);
      setIsQuestionsModalOpen(true);
    }
  };

  // Delete Exam with confirmation and attempts check
  const handleDeleteExam = async (exam: Examination) => {
    const examAttempts = attempts.filter((a) => a.exam_id === exam.id);
    if (examAttempts.length > 0) {
      alert(
        t('staff.exams.alertCannotDeleteAttempts', { title: exam.title, count: examAttempts.length })
      );
      return;
    }

    if (!confirm(t('staff.exams.confirmDeleteExam', { title: exam.title }))) {
      return;
    }

    try {
      await dataProvider.deleteExamination(exam.id);
      await loadData();
    } catch (err: any) {
      alert(err.message || t('staff.exams.alertDeleteErr'));
    }
  };

  // Duplicate Exam
  const handleDuplicateExam = async (examId: string) => {
    try {
      const newExam = await dataProvider.duplicateExamination(examId);
      alert(t('staff.exams.alertDuplicateSuccess', { title: newExam.title }));
      setIsQuestionsModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(t('staff.exams.alertDuplicateFailed', { error: err.message }));
    }
  };

  // Group exams by course
  const coursesWithExams = courses.map((course) => {
    const courseExams = exams.filter((e) => e.course_id === course.id);
    const hasPublished = courseExams.some((e) => isPublishedExamWithQuestions(e));
    return {
      course,
      exams: courseExams,
      hasPublished,
    };
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <GraduationCap className="w-8 h-8 text-brand-600 dark:text-brand-400" />
            {t('staff.exams.title')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('staff.exams.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setSelectedExamForForm(null);
            setIsFormModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {t('staff.exams.createExamBtn')}
        </Button>
      </div>

      {/* Exam Cards Grouped by Course */}
      {isLoading ? (
        <div className="space-y-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500">
          {t('staff.exams.noCoursesEmpty')}
        </Card>
      ) : (
        <div className="space-y-8">
          {coursesWithExams.map(({ course, exams: courseExams, hasPublished }) => (
            <div key={course.id} className="space-y-3">
              {/* Course Group Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center font-bold">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      {course.title}
                      <span className="text-xs text-slate-400 font-normal">
                        ({courseExams.length})
                      </span>
                    </h2>
                    <span className="text-[10px] text-slate-500 block">
                      {t('staff.exams.categoryPrefix', { category: getLocalizedCategoryLabel(course.category, t) })}
                    </span>
                  </div>
                </div>

                <div>
                  {!hasPublished ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      {t('staff.exams.noPublishedExam')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Globe className="w-3.5 h-3.5" /> {t('staff.exams.publishedActive')}
                    </span>
                  )}
                </div>
              </div>

              {/* Course's Exams Cards List */}
              {courseExams.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 space-y-2">
                  <p>{t('staff.exams.noExamsForCourse', { course: course.title })}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedExamForForm(null);
                      setIsFormModalOpen(true);
                    }}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    {t('staff.exams.createForCourseBtn')}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {courseExams.map((exam) => {
                    const examAttempts = attempts.filter((a) => a.exam_id === exam.id);
                    const passedCount = examAttempts.filter((a) => a.is_passed).length;
                    const questionsCount = exam.questions?.length ?? 0;
                    const isDraft = !exam.is_published;

                    return (
                      <Card
                        key={exam.id}
                        className="p-5 sm:p-6 border-slate-200 dark:border-slate-800 shadow-sm space-y-4 hover:border-brand-500/40 transition-colors"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-2">
                            {/* Status Chip & Badges */}
                            <div className="flex flex-wrap items-center gap-2">
                              {isDraft ? (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                                  {t('status.draft')}
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs">
                                  {t('status.published')}
                                </span>
                              )}

                              {/* Question Counter */}
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold flex items-center gap-1 ${
                                  questionsCount > 0
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                }`}
                              >
                                <HelpCircle className="w-3 h-3" />
                                {questionsCount}
                              </span>

                              <Badge variant="outline">
                                <Clock className="w-3 h-3 mr-1" />
                                {t('staff.exams.durationMins', { mins: exam.duration_minutes })}
                              </Badge>

                              <Badge variant="outline">
                                {t('staff.exams.passRule', {
                                  pct: exam.passing_percentage ?? 50,
                                  pass: exam.passing_marks,
                                  total: exam.total_marks,
                                })}
                              </Badge>

                              <Badge variant="outline">
                                {t('staff.exams.maxAttempts', { max: exam.max_attempts ?? 2 })}
                              </Badge>
                            </div>

                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                              {exam.title}
                            </h3>

                            {exam.description && (
                              <p className="text-xs text-slate-500 max-w-2xl">{exam.description}</p>
                            )}

                            {/* Window Dates & Attempt stats */}
                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                              {(exam.start_time || exam.end_time) && (
                                <span className="flex items-center gap-1.5 font-medium">
                                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                  {t('staff.exams.windowLabel')}{' '}
                                  {exam.start_time ? formatDateTime(exam.start_time) : t('staff.exams.immediate')} →{' '}
                                  {exam.end_time ? formatDateTime(exam.end_time) : t('staff.exams.noDeadline')}
                                </span>
                              )}

                              <span className="font-semibold text-slate-600 dark:text-slate-300">
                                {t('staff.exams.attemptsSummary', { total: examAttempts.length, passed: passedCount })}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
                            {/* Manage Questions Button */}
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setSelectedExamForQuestions(exam);
                                setIsQuestionsModalOpen(true);
                              }}
                              leftIcon={<HelpCircle className="w-3.5 h-3.5" />}
                            >
                              {t('staff.exams.manageQuestionsBtn')}
                            </Button>

                            {/* Results Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedExamForResults(exam);
                                setIsResultsModalOpen(true);
                              }}
                              leftIcon={<BarChart2 className="w-3.5 h-3.5" />}
                            >
                              {t('staff.exams.resultsBtn', { count: examAttempts.length })}
                            </Button>

                            {/* Publish / Unpublish Button */}
                            <span
                              title={
                                !exam.is_published && questionsCount === 0
                                  ? t('staff.exams.addQuestionsFirst')
                                  : undefined
                              }
                            >
                              <Button
                                variant={exam.is_published ? 'outline' : 'secondary'}
                                size="sm"
                                disabled={!exam.is_published && questionsCount === 0}
                                isLoading={publishActionLoading === exam.id}
                                onClick={() => handleTogglePublish(exam)}
                                leftIcon={
                                  exam.is_published ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Globe className="w-3.5 h-3.5" />
                                  )
                                }
                              >
                                {exam.is_published ? t('staff.exams.unpublishBtn') : t('staff.exams.publishBtn')}
                              </Button>
                            </span>

                            {/* Edit Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedExamForForm(exam);
                                setIsFormModalOpen(true);
                              }}
                              leftIcon={<FileEdit className="w-3.5 h-3.5" />}
                            >
                              {t('staff.exams.editBtn')}
                            </Button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteExam(exam)}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title={t('staff.exams.titleDeleteExam')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: Create / Edit Form */}
      <ExamFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        exam={selectedExamForForm}
        courses={courses}
        onSuccess={handleExamFormSuccess}
      />

      {/* MODAL 2: Manage Questions Panel */}
      <ManageQuestionsModal
        isOpen={isQuestionsModalOpen}
        onClose={() => setIsQuestionsModalOpen(false)}
        exam={selectedExamForQuestions}
        attemptsCount={
          selectedExamForQuestions
            ? attempts.filter((a) => a.exam_id === selectedExamForQuestions.id).length
            : 0
        }
        onQuestionsUpdated={loadData}
        onDuplicate={handleDuplicateExam}
      />

      {/* MODAL 3: Exam Results Table & CSV */}
      <ExamResultsModal
        isOpen={isResultsModalOpen}
        onClose={() => setIsResultsModalOpen(false)}
        exam={selectedExamForResults}
      />
    </div>
  );
};
