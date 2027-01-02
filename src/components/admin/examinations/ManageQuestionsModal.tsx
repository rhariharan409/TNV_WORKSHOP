import React, { useState, useEffect } from 'react';
import { Examination, ExamQuestion } from '../../../types/database';
import { dataProvider } from '../../../lib/dataProvider';
import { useLanguage } from '../../../context/LanguageContext';
import { LanguageSwitcher } from '../../common/LanguageSwitcher';
import {
  SupportedLanguage,
  TranslationMap,
  getAvailableTranslationLanguages,
  getLanguageMeta,
  localizeExamQuestion,
  setLocalizedFieldValue,
} from '../../../lib/localization';
import {
  isPlaceholderQuestion,
  ParsedQuestionRow,
} from '../../../lib/csvQuestionParser';
import { QuestionBatchUploadPanel } from './QuestionBatchUploadPanel';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import {
  HelpCircle,
  Plus,
  Trash2,
  FileEdit,
  ArrowUp,
  ArrowDown,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Copy,
  Check,
  FileSpreadsheet,
} from 'lucide-react';

interface ManageQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: Examination | null;
  attemptsCount: number;
  onQuestionsUpdated: () => void;
  onDuplicate: (examId: string) => void;
}

export const ManageQuestionsModal: React.FC<ManageQuestionsModalProps> = ({
  isOpen,
  onClose,
  exam,
  attemptsCount,
  onQuestionsUpdated,
  onDuplicate,
}) => {
  const { language: appLanguage, t } = useLanguage();
  const [authoringLanguage, setAuthoringLanguage] = useState<SupportedLanguage>(appLanguage);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'csv'>('list');

  // Form state
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [editingQTranslations, setEditingQTranslations] = useState<TranslationMap | null>(null);
  const [editingBaseQ, setEditingBaseQ] = useState<ExamQuestion | null>(null);
  const [qText, setQText] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState<number>(0);
  const [qMarks, setQMarks] = useState('2');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingQ, setIsSavingQ] = useState(false);

  // Batch Import state
  const [isImporting, setIsImporting] = useState(false);
  const [csvImportMode, setCsvImportMode] = useState<'replace' | 'append'>('replace');

  const isLocked = attemptsCount > 0;

  const placeholderQuestions = questions.filter(isPlaceholderQuestion);

  const handlePurgePlaceholders = async () => {
    if (isLocked) return;
    if (
      !confirm(
        `Are you sure you want to remove ${placeholderQuestions.length} placeholder question(s) with empty prompts?`
      )
    )
      return;
    for (const q of placeholderQuestions) {
      try {
        await dataProvider.deleteExamQuestion(q.id);
      } catch {}
    }
    await loadQuestions();
    onQuestionsUpdated();
  };

  const loadQuestions = async () => {
    if (!exam) return;
    setIsLoading(true);
    try {
      const list = await dataProvider.getExamQuestionsAdmin(exam.id);
      setQuestions(list);
    } catch (err) {
      console.error('Failed to load questions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && exam) {
      loadQuestions();
      resetForm();
      setActiveTab('list');
    }
  }, [isOpen, exam?.id]);

  const resetForm = () => {
    setEditingQId(null);
    setEditingQTranslations(null);
    setEditingBaseQ(null);
    setQText('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect(0);
    setQMarks('2');
    setFormError(null);
  };

  const loadQuestionIntoForm = (q: ExamQuestion, lang: SupportedLanguage) => {
    const localizedText =
      lang === 'en'
        ? q.question_text
        : ((q.translations?.[lang]?.question_text as string) ?? '');
    const localizedOpts =
      lang === 'en'
        ? q.options
        : Array.isArray(q.translations?.[lang]?.options)
        ? (q.translations![lang]!.options as string[])
        : [];
    setQText(localizedText);
    setQOptA(localizedOpts[0] || '');
    setQOptB(localizedOpts[1] || '');
    setQOptC(localizedOpts[2] || '');
    setQOptD(localizedOpts[3] || '');
  };

  const handleEditClick = (q: ExamQuestion) => {
    setEditingQId(q.id);
    setEditingQTranslations(q.translations || null);
    setEditingBaseQ(q);
    loadQuestionIntoForm(q, authoringLanguage);
    setQCorrect(q.correct_option_index ?? 0);
    setQMarks((q.marks || 2).toString());
    setActiveTab('add');
    setFormError(null);
  };

  const handleDeleteClick = async (qId: string) => {
    if (isLocked) return;
    if (!confirm(t('admin.manageQuestions.confirmDelete'))) return;
    try {
      await dataProvider.deleteExamQuestion(qId);
      await loadQuestions();
      onQuestionsUpdated();
    } catch (err: any) {
      alert(t('admin.manageQuestions.alertDeleteFailed', { error: err.message }));
    }
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    if (isLocked || !exam) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const newOrder = [...questions];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);

    setQuestions(newOrder);
    try {
      await dataProvider.reorderExamQuestions(
        exam.id,
        newOrder.map((q) => q.id)
      );
    } catch (err: any) {
      console.error('Failed to persist order:', err);
      loadQuestions();
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || !exam) return;
    setFormError(null);

    const txt = qText.trim();
    const optA = String(qOptA ?? '').trim();
    const optB = String(qOptB ?? '').trim();
    const optC = String(qOptC ?? '').trim();
    const optD = String(qOptD ?? '').trim();
    const marksNum = parseInt(qMarks, 10) || 2;

    if (!txt) {
      setFormError(t('admin.manageQuestions.errPromptRequired'));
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
      setFormError(t('admin.manageQuestions.errMinOptions'));
      return;
    }

    const options = nonBlankOpts.map((o) => o.text);
    const setOfOpts = new Set(options.map((o) => o.toLowerCase()));
    if (setOfOpts.size !== options.length) {
      setFormError(t('admin.manageQuestions.errDuplicateOptions'));
      return;
    }

    // Determine correct option index:
    const resolvedCorrectIdx = nonBlankOpts.findIndex((o) => o.origIdx === qCorrect);
    if (resolvedCorrectIdx === -1) {
      setFormError(t('admin.manageQuestions.errEmptyCorrectOption'));
      return;
    }

    setIsSavingQ(true);
    try {
      let nextTranslations = setLocalizedFieldValue(
        editingQTranslations,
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

      if (editingQId) {
        const updatePayload: Partial<ExamQuestion> = {
          correct_option_index: resolvedCorrectIdx,
          marks: marksNum,
          translations: nextTranslations,
          ...(authoringLanguage === 'en' || !editingBaseQ?.question_text?.trim()
            ? { question_text: txt, options }
            : {}),
        };
        await dataProvider.updateExamQuestion(editingQId, updatePayload);
      } else {
        await dataProvider.createExamQuestion({
          exam_id: exam.id,
          question_text: txt,
          options,
          correct_option_index: resolvedCorrectIdx,
          marks: marksNum,
          order_index: questions.length + 1,
          translations: nextTranslations,
        });
      }

      resetForm();
      setActiveTab('list');
      await loadQuestions();
      onQuestionsUpdated();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save question.');
    } finally {
      setIsSavingQ(false);
    }
  };

  const handleImportValidBatch = async (validRows: ParsedQuestionRow[]) => {
    if (!exam || isLocked) return;
    if (validRows.length === 0) {
      alert(t('admin.manageQuestions.alertNoValidImport'));
      return;
    }

    setIsImporting(true);
    try {
      const payload = validRows.map((r) => ({
        question_text: r.question,
        options: [r.option_a, r.option_b, r.option_c, r.option_d],
        correct_option_index: r.correct_option_index,
        marks: r.marks || 2,
      }));

      await dataProvider.importExamQuestionsCSV(exam.id, payload, csvImportMode === 'replace');
      alert(
        csvImportMode === 'replace'
          ? t('admin.manageQuestions.alertImportReplaced', { count: validRows.length })
          : t('admin.manageQuestions.alertImportAppended', { count: validRows.length })
      );
      setActiveTab('list');
      await loadQuestions();
      onQuestionsUpdated();
    } catch (err: any) {
      alert(t('admin.manageQuestions.alertImportFailed', { error: err.message }));
    } finally {
      setIsImporting(false);
    }
  };

  const qCount = questions.length;
  const isMinimumMet = qCount >= 10;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('admin.qModal.title', { title: exam?.title || t('admin.exams.title') })}
      description={t('admin.qModal.modalDesc')}
      maxWidth="3xl"
    >
      <div className="space-y-5">
        {/* Top Status Bar: Count & Lock State */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div
              className={`px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                isMinimumMet
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              {isMinimumMet ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>
                {t('admin.qModal.minQuestions', { count: qCount })}
              </span>
            </div>

            <span className="text-xs text-slate-500 font-semibold">
              {t('admin.qModal.totalMarks', { marks: questions.reduce((sum, q) => sum + (q.marks || 2), 0) })}
            </span>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'list'
                  ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {t('admin.exams.questionBank')} ({qCount})
            </button>
            <button
              disabled={isLocked}
              onClick={() => {
                resetForm();
                setActiveTab('add');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                activeTab === 'add'
                  ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Plus className="w-3.5 h-3.5" /> {t('admin.exams.addQuestionTab')}
            </button>
            <button
              disabled={isLocked}
              onClick={() => setActiveTab('csv')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                activeTab === 'csv'
                  ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Upload className="w-3.5 h-3.5" /> {t('admin.exams.csvImportTab')}
            </button>
          </div>
        </div>

        {/* Authoring Language Selector Bar */}
        <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#14532d] dark:text-emerald-300">
            {t('common.contentLanguage')}: {getLanguageMeta(authoringLanguage).nativeName}
          </span>
          <LanguageSwitcher
            variant="authoring"
            value={authoringLanguage}
            onChange={(nextLang) => {
              setAuthoringLanguage(nextLang);
              if (editingBaseQ) {
                loadQuestionIntoForm(editingBaseQ, nextLang);
              }
            }}
            availableLanguages={getAvailableTranslationLanguages(editingQTranslations)}
          />
        </div>

        {/* Lock Notice if attempts exist */}
        {isLocked && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold block">
                  {t('admin.qModal.lockedTitle', { count: attemptsCount })}
                </span>
                <span className="text-[11px] text-amber-800 dark:text-amber-300">
                  {t('admin.qModal.lockedDesc')}
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => exam && onDuplicate(exam.id)}
              leftIcon={<Copy className="w-3.5 h-3.5" />}
              className="shrink-0 font-bold border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-900"
            >
              {t('admin.qModal.duplicateBtn')}
            </Button>
          </div>
        )}

        {/* TAB 1: QUESTIONS LIST */}
        {activeTab === 'list' && (
          <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
            {placeholderQuestions.length > 0 && !isLocked && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-medium">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t('admin.qModal.incompleteFound', { count: placeholderQuestions.length })}</span>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={handlePurgePlaceholders}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  className="font-bold text-xs"
                >
                  {t('admin.qModal.removeIncompleteBtn')}
                </Button>
              </div>
            )}

            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">{t('admin.qModal.loading')}</div>
            ) : questions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
                <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-bold text-slate-700 dark:text-slate-300">{t('admin.qModal.noQuestionsTitle')}</p>
                <p className="text-[11px] text-slate-400">
                  {t('admin.qModal.noQuestionsDesc')}
                </p>
                {!isLocked && (
                  <div className="flex justify-center gap-2 pt-2">
                    <Button variant="primary" size="sm" onClick={() => setActiveTab('add')} leftIcon={<Plus className="w-4 h-4" />}>
                      {t('admin.exams.addQuestionTab')}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('csv')} leftIcon={<Upload className="w-4 h-4" />}>
                      {t('admin.exams.csvImportTab')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              questions.map((rawQ, idx) => {
                const q = localizeExamQuestion(rawQ, authoringLanguage);
                const savedLangs = getAvailableTranslationLanguages(rawQ.translations);
                return (
                <div
                  key={rawQ.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400">
                          Q{idx + 1}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">{t('admin.qModal.marksBadge', { marks: q.marks || 2 })}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{t('admin.qModal.orderBadge', { order: q.order_index })}</span>
                        {savedLangs.map((lc) => (
                          <span
                            key={lc}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          >
                            {getLanguageMeta(lc).shortLabel}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white pt-0.5">{q.question_text}</p>
                    </div>

                    {!isLocked && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveOrder(idx, 'up')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-colors"
                          title={t('admin.manageQuestions.titleMoveUp')}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === questions.length - 1}
                          onClick={() => handleMoveOrder(idx, 'down')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-colors"
                          title={t('admin.manageQuestions.titleMoveDown')}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditClick(rawQ)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                          title={t('admin.manageQuestions.titleEditQuestion')}
                        >
                          <FileEdit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(rawQ.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title={t('admin.manageQuestions.titleDeleteQuestion')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = (q.correct_option_index ?? 0) === oIdx;
                      return (
                        <div
                          key={oIdx}
                          className={`p-2 rounded-xl text-xs flex items-center justify-between border ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-extrabold mr-1.5">{String.fromCharCode(65 + oIdx)}.</span>
                            {opt}
                          </span>
                          {isCorrect && (
                            <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold uppercase">
                              <Check className="w-3 h-3" /> {t('admin.qModal.correctLabel')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: ADD / EDIT QUESTION FORM */}
        {activeTab === 'add' && (
          <form onSubmit={handleSaveQuestion} className="space-y-3.5 max-h-[55vh] overflow-y-auto pr-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                {editingQId ? t('admin.qModal.editQuestion') : t('admin.qModal.addQuestion')}
              </span>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setActiveTab('list');
                }}
                className="text-xs text-slate-500 hover:underline"
              >
                {t('common.cancel')}
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {t('admin.courseCreate.questionPromptLabel')} ({getLanguageMeta(authoringLanguage).nativeName}) *
              </label>
              <textarea
                rows={2}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder={t('admin.courseCreate.mcqPromptPlaceholder', {
                  lang: getLanguageMeta(authoringLanguage).englishName,
                })}
                className="w-full rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 p-3 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                required
              ></textarea>
              {editingBaseQ && authoringLanguage !== 'en' && editingBaseQ.question_text && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  English: {editingBaseQ.question_text}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                  <span>{t('admin.exams.optionA')} *</span>
                  <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 cursor-pointer">
                    <input
                      type="radio"
                      name="correctRadio"
                      checked={qCorrect === 0}
                      onChange={() => setQCorrect(0)}
                    />
                    {t('admin.qModal.correctOption')}
                  </label>
                </label>
                <input
                  type="text"
                  value={qOptA}
                  onChange={(e) => setQOptA(e.target.value)}
                  placeholder={t('admin.qModal.optPlaceholder', { letter: 'A' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                  <span>{t('admin.exams.optionB')} *</span>
                  <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 cursor-pointer">
                    <input
                      type="radio"
                      name="correctRadio"
                      checked={qCorrect === 1}
                      onChange={() => setQCorrect(1)}
                    />
                    {t('admin.qModal.correctOption')}
                  </label>
                </label>
                <input
                  type="text"
                  value={qOptB}
                  onChange={(e) => setQOptB(e.target.value)}
                  placeholder={t('admin.qModal.optPlaceholder', { letter: 'B' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                  <span>{t('admin.exams.optionC')} *</span>
                  <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 cursor-pointer">
                    <input
                      type="radio"
                      name="correctRadio"
                      checked={qCorrect === 2}
                      onChange={() => setQCorrect(2)}
                    />
                    {t('admin.qModal.correctOption')}
                  </label>
                </label>
                <input
                  type="text"
                  value={qOptC}
                  onChange={(e) => setQOptC(e.target.value)}
                  placeholder={t('admin.qModal.optPlaceholder', { letter: 'C' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                  <span>{t('admin.exams.optionD')} *</span>
                  <label className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 cursor-pointer">
                    <input
                      type="radio"
                      name="correctRadio"
                      checked={qCorrect === 3}
                      onChange={() => setQCorrect(3)}
                    />
                    {t('admin.qModal.correctOption')}
                  </label>
                </label>
                <input
                  type="text"
                  value={qOptD}
                  onChange={(e) => setQOptD(e.target.value)}
                  placeholder={t('admin.qModal.optPlaceholder', { letter: 'D' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t('admin.qModal.marksLabel')}</span>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={qMarks}
                  onChange={(e) => setQMarks(e.target.value)}
                  className="w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveTab('list')}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isSavingQ}>
                  {editingQId ? t('admin.qModal.updateQuestionBtn') : t('admin.exams.saveQuestion')}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3: EXCEL / CSV BATCH IMPORT */}
        {activeTab === 'csv' && (
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <QuestionBatchUploadPanel
              importMode={csvImportMode}
              onImportModeChange={setCsvImportMode}
              onImportValid={handleImportValidBatch}
              isImporting={isImporting}
              radioGroupName="modalCsvImportMode"
            />
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            {t('common.close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
