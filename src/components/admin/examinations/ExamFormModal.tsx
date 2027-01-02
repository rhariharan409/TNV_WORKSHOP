import React, { useState, useEffect } from 'react';
import { Examination, Course } from '../../../types/database';
import { dataProvider } from '../../../lib/dataProvider';
import { useLanguage } from '../../../context/LanguageContext';
import { LanguageSwitcher } from '../../common/LanguageSwitcher';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TranslationMap,
  getAvailableTranslationLanguages,
  getLanguageMeta,
  setLocalizedFieldValue,
} from '../../../lib/localization';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Textarea } from '../../ui/Textarea';
import { Button } from '../../ui/Button';
import { DateTimePicker } from '../../ui/DateTimePicker';
import { FORM_BUTTON_GROUP_CLASS } from '../../ui/formStyles';
import {
  isoToLocalDateTime,
  LocalDateTimeParts,
  validateExamScheduleWindow,
} from '../../../lib/examDateTime';
import { AlertCircle } from 'lucide-react';

interface ExamFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: Examination | null;
  courses: Course[];
  onSuccess: (newExam?: Examination) => void;
}

export const ExamFormModal: React.FC<ExamFormModalProps> = ({
  isOpen,
  onClose,
  exam,
  courses,
  onSuccess,
}) => {
  const { language: appLanguage, t } = useLanguage();
  const [authoringLanguage, setAuthoringLanguage] = useState<SupportedLanguage>(appLanguage);
  const [examTranslations, setExamTranslations] = useState<TranslationMap>({});
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [duration, setDuration] = useState('45');
  const [passingPercentage, setPassingPercentage] = useState('50');
  const [maxAttempts, setMaxAttempts] = useState('2');
  const [startWindow, setStartWindow] = useState<LocalDateTimeParts>({ date: '', time24: '' });
  const [endWindow, setEndWindow] = useState<LocalDateTimeParts>({ date: '', time24: '' });
  const [startWindowError, setStartWindowError] = useState<string | undefined>(undefined);
  const [endWindowError, setEndWindowError] = useState<string | undefined>(undefined);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [showAnswerReview, setShowAnswerReview] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const questionsCount = exam?.questions?.length ?? 0;

  useEffect(() => {
    if (exam) {
      setCourseId(exam.course_id || '');
      setTitle(exam.title || '');
      setDescription(exam.description || '');
      setInstructions(exam.instructions || '');
      setExamTranslations(exam.translations || {});
      setDuration(Math.max(5, exam.duration_minutes || 45).toString());
      setPassingPercentage((exam.passing_percentage ?? 50).toString());
      setMaxAttempts((exam.max_attempts ?? 2).toString());
      setStartWindow(isoToLocalDateTime(exam.start_time));
      setEndWindow(isoToLocalDateTime(exam.end_time));
      setShuffleQuestions(exam.shuffle_questions !== undefined ? exam.shuffle_questions : true);
      setShowAnswerReview(exam.show_answer_review !== undefined ? exam.show_answer_review : false);
      setIsPublished(Boolean(exam.is_published));
    } else {
      setCourseId(courses.length > 0 ? courses[0].id : '');
      setTitle('');
      setDescription('');
      setInstructions('');
      setExamTranslations({});
      setDuration('45');
      setPassingPercentage('50');
      setMaxAttempts('2');
      setStartWindow({ date: '', time24: '' });
      setEndWindow({ date: '', time24: '' });
      setShuffleQuestions(true);
      setShowAnswerReview(false);
      setIsPublished(false);
    }
    setStartWindowError(undefined);
    setEndWindowError(undefined);
    setErrorMsg(null);
  }, [exam, courses, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const dur = parseInt(duration, 10);
    if (isNaN(dur) || dur < 5) {
      setErrorMsg(t('admin.examForm.errDurationMin'));
      return;
    }

    const passPct = parseInt(passingPercentage, 10);
    if (isNaN(passPct) || passPct < 1 || passPct > 100) {
      setErrorMsg(t('admin.examForm.errPassPct'));
      return;
    }

    const maxAtt = parseInt(maxAttempts, 10);
    if (isNaN(maxAtt) || maxAtt < 1) {
      setErrorMsg(t('admin.examForm.errMaxAttempts'));
      return;
    }

    setStartWindowError(undefined);
    setEndWindowError(undefined);
    const windowValidation = validateExamScheduleWindow(startWindow, endWindow, {
      isEdit: Boolean(exam),
      initialStartIso: exam?.start_time || null,
      initialEndIso: exam?.end_time || null,
    });
    if (!windowValidation.valid) {
      setStartWindowError(windowValidation.startError);
      setEndWindowError(windowValidation.endError);
      setErrorMsg(windowValidation.generalError || t('admin.examForm.errInvalidSchedule'));
      return;
    }

    if (isPublished && questionsCount === 0) {
      setErrorMsg(t('admin.examForm.errAddQuestionsFirst'));
      return;
    }

    setIsSubmitting(true);
    try {
      const resolvedTitle =
        title.trim() ||
        SUPPORTED_LANGUAGES.map((l) => examTranslations?.[l.code]?.title)
          .find((v) => typeof v === 'string' && v.trim().length > 0)
          ?.trim() ||
        '';
      const payload: Partial<Examination> = {
        course_id: courseId,
        title: resolvedTitle,
        description: description.trim(),
        instructions: instructions.trim(),
        duration_minutes: dur,
        passing_percentage: passPct,
        max_attempts: maxAtt,
        start_time: windowValidation.startIso,
        end_time: windowValidation.endIso,
        shuffle_questions: shuffleQuestions,
        show_answer_review: showAnswerReview,
        is_published: questionsCount > 0 ? isPublished : false,
        translations: examTranslations,
      };

      let createdExam: Examination | null = null;
      if (exam) {
        await dataProvider.updateExamination(exam.id, payload);
      } else {
        // New exams are always created as Draft
        createdExam = await dataProvider.createExamination({
          ...payload,
          is_published: false,
        });
      }

      onSuccess(createdExam || undefined);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save examination.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={exam ? t('admin.examModal.editTitle') : t('admin.examModal.createTitle')}
      description={t('admin.examModal.modalDesc')}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#14532d] dark:text-emerald-300">
              {t('common.contentLanguage')} ({getLanguageMeta(authoringLanguage).nativeName})
            </span>
          </div>
          <LanguageSwitcher
            variant="authoring"
            value={authoringLanguage}
            onChange={setAuthoringLanguage}
            availableLanguages={getAvailableTranslationLanguages(examTranslations)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label={t('admin.examModal.targetCourseLabel')}
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
          />

          <Input
            label={t('admin.examModal.titleLabel', { lang: getLanguageMeta(authoringLanguage).nativeName })}
            placeholder={
              authoringLanguage !== 'en' && title.trim() ? title : t('admin.examModal.titlePlaceholder')
            }
            value={
              authoringLanguage === 'en'
                ? title
                : ((examTranslations?.[authoringLanguage]?.title as string) ?? '')
            }
            onChange={(e) => {
              const nextVal = e.target.value;
              setExamTranslations((prev) =>
                setLocalizedFieldValue(prev, authoringLanguage, 'title', nextVal)
              );
              if (authoringLanguage === 'en') setTitle(nextVal);
            }}
            required={authoringLanguage === 'en' && !Object.keys(examTranslations).length}
          />
        </div>

        <Textarea
          label={t('admin.examModal.descLabel', { lang: getLanguageMeta(authoringLanguage).nativeName })}
          rows={2}
          value={
            authoringLanguage === 'en'
              ? description
              : ((examTranslations?.[authoringLanguage]?.description as string) ?? '')
          }
          onChange={(e) => {
            const nextVal = e.target.value;
            setExamTranslations((prev) =>
              setLocalizedFieldValue(prev, authoringLanguage, 'description', nextVal)
            );
            if (authoringLanguage === 'en') setDescription(nextVal);
          }}
          placeholder={
            authoringLanguage !== 'en' && description.trim()
              ? description
              : t('admin.examModal.descPlaceholder')
          }
        />

        <Textarea
          label={t('admin.examModal.instructionsLabel', { lang: getLanguageMeta(authoringLanguage).nativeName })}
          rows={3}
          value={
            authoringLanguage === 'en'
              ? instructions
              : ((examTranslations?.[authoringLanguage]?.instructions as string) ?? '')
          }
          onChange={(e) => {
            const nextVal = e.target.value;
            setExamTranslations((prev) =>
              setLocalizedFieldValue(prev, authoringLanguage, 'instructions', nextVal)
            );
            if (authoringLanguage === 'en') setInstructions(nextVal);
          }}
          placeholder={
            authoringLanguage !== 'en' && instructions.trim()
              ? instructions
              : t('admin.examModal.instructionsPlaceholder')
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label={t('admin.examModal.durationLabel')}
            type="number"
            min="5"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            required
          />
          <Input
            label={t('admin.examModal.passPctLabel')}
            type="number"
            min="1"
            max="100"
            value={passingPercentage}
            onChange={(e) => setPassingPercentage(e.target.value)}
            required
          />
          <Input
            label={t('admin.examModal.maxAttemptsLabel')}
            type="number"
            min="1"
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <DateTimePicker
            label={t('admin.examModal.startDateLabel')}
            value={startWindow}
            onChange={(next) => {
              setStartWindow(next);
              setStartWindowError(undefined);
            }}
            error={startWindowError}
            placeholder={t('admin.examModal.startDatePlaceholder')}
          />
          <DateTimePicker
            label={t('admin.examModal.endDateLabel')}
            value={endWindow}
            minDate={startWindow.date || undefined}
            onChange={(next) => {
              setEndWindow(next);
              setEndWindowError(undefined);
            }}
            error={endWindowError}
            placeholder={t('admin.examModal.endDatePlaceholder')}
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {t('admin.examModal.rulesHeading')}
          </span>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            <span>{t('admin.examModal.shuffleLabel')}</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={showAnswerReview}
              onChange={(e) => setShowAnswerReview(e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            <span>{t('admin.examModal.showReviewLabel')}</span>
          </label>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
            {t('admin.examModal.publishHeading')}
          </span>

          <span
            title={questionsCount === 0 ? t('staff.exams.addQuestionsFirst') : undefined}
            className="inline-block"
          >
            <label
              className={`flex items-center gap-2.5 text-xs font-semibold ${
                questionsCount === 0
                  ? 'text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
                  : 'text-slate-700 dark:text-slate-300 cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                checked={isPublished}
                disabled={questionsCount === 0}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4 disabled:opacity-50"
              />
              <span>{t('admin.examModal.publishLabel')}</span>
            </label>
          </span>
          {questionsCount === 0 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              {t('admin.examModal.addQFirstNote')}
            </p>
          )}
        </div>

        <div className={`${FORM_BUTTON_GROUP_CLASS} justify-end pt-4 border-t border-slate-100 dark:border-slate-800`}>
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
            {exam ? t('admin.examModal.saveChangesBtn') : t('admin.examModal.createDraftBtn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
