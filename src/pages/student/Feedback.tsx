import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { localizeCourse } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course, Feedback } from '../../types/database';
import { formatDate } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Badge } from '../../components/ui/Badge';
import {
  MessageSquareWarning,
  Send,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Paperclip,
  X,
  FileText,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';

const ISSUE_CATEGORIES = [
  'Technical Issue',
  'Course Content',
  'Exam/Quiz',
  'Certificate',
  'Payment',
  'Account/Login',
  'Other',
] as const;

type IssueCategoryType = (typeof ISSUE_CATEGORIES)[number];

export const FeedbackPage: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const categoryLabels: Record<IssueCategoryType, string> = {
    'Technical Issue': t('student.feedback.catTechnical'),
    'Course Content': t('student.feedback.catCourseContent'),
    'Exam/Quiz': t('student.feedback.catExamQuiz'),
    'Certificate': t('student.feedback.catCertificate'),
    'Payment': t('student.feedback.catPayment'),
    'Account/Login': t('student.feedback.catAccount'),
    'Other': t('student.feedback.catOther'),
  };
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [category, setCategory] = useState<IssueCategoryType>('Technical Issue');
  const [subject, setSubject] = useState<string>('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const MAX_FILES = 3;
  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const [list, enrs, publishedCourses] = await Promise.all([
        dataProvider.getFeedbacks(user.id),
        dataProvider.getStudentCourseEnrollments(user.id).catch(() => []),
        dataProvider.getCourses({ publishedOnly: true }).catch(() => []),
      ]);
      setFeedbacks(list);
      const courseMap = new Map<string, Course>();
      for (const c of publishedCourses || []) {
        if (c?.id) courseMap.set(c.id, c);
      }
      for (const e of enrs || []) {
        const rawC = Array.isArray((e as any).course) ? (e as any).course[0] : (e as any).course;
        const cId = e.course_id || rawC?.id;
        if (cId && !courseMap.has(cId)) {
          courseMap.set(cId, {
            ...(rawC || {}),
            id: cId,
            title: rawC?.title || (e as any).course_title || 'Enrolled Course',
          } as Course);
        }
      }
      const merged = Array.from(courseMap.values()).sort((a, b) =>
        (a.title || '').localeCompare(b.title || '')
      );
      setAllCourses(merged);
    } catch (e) {
      console.warn('Error loading feedback data:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (selectedFiles.length + files.length > MAX_FILES) {
      setFileError(t('student.feedback.maxFilesError', { max: MAX_FILES }));
      return;
    }

    const validNewFiles: File[] = [];
    for (const f of files) {
      if (f.size > MAX_SIZE_BYTES) {
        setFileError(t('student.feedback.maxSizeError', { name: f.name }));
        return;
      }
      const isAllowedType =
        f.type.startsWith('image/') || f.type === 'application/pdf';
      if (!isAllowedType) {
        setFileError(t('student.feedback.unsupportedTypeError', { name: f.name }));
        return;
      }
      validNewFiles.push(f);
    }

    setSelectedFiles((prev) => [...prev, ...validNewFiles]);
    e.target.value = ''; // Reset input
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSubject = subject.trim();
    if (!user?.id || !finalSubject || !description.trim()) return;

    setIsSubmitting(true);
    setFileError('');
    try {
      // 1. Upload files to complaint-attachments storage bucket
      let uploadedUrls: string[] = [];
      if (selectedFiles.length > 0) {
        uploadedUrls = await Promise.all(
          selectedFiles.map((f) => dataProvider.uploadComplaintAttachment(f))
        );
      }

      // 2. Submit ticket with category, free-text subject, and optional course_id
      await dataProvider.submitFeedback(
        user.id,
        category,
        finalSubject,
        description.trim(),
        uploadedUrls,
        selectedCourseId || undefined
      );

      setSuccess(true);
      setSubject('');
      setSelectedCourseId('');
      setDescription('');
      setSelectedFiles([]);
      await loadData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setFileError(`Submission failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const localizedCourses = allCourses.map((c) => {
    const localized = localizeCourse(c, language);
    return { id: c.id, title: localized.title || c.title || 'Course' };
  });

  const isCourseRelatedCategory = ['Course Content', 'Exam/Quiz', 'Certificate'].includes(category);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Badge variant="brand">{t('student.feedback.badge')}</Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
          {t('student.feedback.title')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('student.feedback.subtitle')}
        </p>
      </div>

      {/* Ticket Submission Form */}
      <Card wavy className="p-6 sm:p-8 space-y-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquareWarning className="w-4 h-4 text-brand-600" />
          <span>{t('student.feedback.newTicketTitle')}</span>
        </h2>

        {success && (
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('student.feedback.successMsg')}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={`grid grid-cols-1 ${isCourseRelatedCategory ? 'sm:grid-cols-2' : ''} gap-4`}>
            <Select
              label={t('student.feedback.categoryLabel')}
              value={category}
              onChange={(e) => {
                const newCat = e.target.value as IssueCategoryType;
                setCategory(newCat);
                if (!['Course Content', 'Exam/Quiz', 'Certificate'].includes(newCat)) {
                  setSelectedCourseId('');
                }
              }}
              options={ISSUE_CATEGORIES.map((cat) => ({
                value: cat,
                label: categoryLabels[cat] || cat,
              }))}
            />

            {isCourseRelatedCategory && (
              <Select
                label={t('student.feedback.relatedCourseLabel')}
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                options={[
                  { value: '', label: t('student.feedback.generalNotCourseOpt') },
                  ...localizedCourses.map((c) => ({
                    value: c.id,
                    label: c.title,
                  })),
                ]}
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              {t('student.feedback.subjectLabel')}
            </label>
            <select
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#eef3f8] dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a] transition-all"
            >
              <option value="" disabled>
                {t('student.feedback.selectSubjectOpt')}
              </option>
              {localizedCourses.map((c) => (
                <option key={c.id} value={c.title}>
                  {c.title}
                </option>
              ))}
              <option value="General / Platform">{t('student.feedback.generalPlatformOpt')}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {t('student.feedback.detailsLabel')}
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('student.feedback.detailsPlaceholder')}
              className="w-full rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 p-3.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
              required
            ></textarea>
          </div>

          {/* Supporting Attachments Section */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-brand-600" />
                {t('student.feedback.attachmentsLabel')}
              </label>
              <span className="text-[11px] text-slate-400">
                {t('student.feedback.attachmentsLimit', { count: selectedFiles.length, max: MAX_FILES })}
              </span>
            </div>

            {selectedFiles.length < MAX_FILES && (
              <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/20 dark:hover:bg-brand-950/20 cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors">
                <Paperclip className="w-4 h-4 text-brand-600" />
                <span>{t('student.feedback.attachPrompt')}</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}

            {fileError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{fileError}</span>
              </div>
            )}

            {/* Selected files preview */}
            {selectedFiles.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {selectedFiles.map((file, idx) => {
                  const isImage = file.type.startsWith('image/');
                  const sizeKB = (file.size / 1024).toFixed(1);

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        {isImage ? (
                          <ImageIcon className="w-4 h-4 text-brand-600 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                        )}
                        <span className="font-semibold truncate text-slate-800 dark:text-slate-200">
                          {file.name}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          ({sizeKB} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ml-2 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            rightIcon={<Send className="w-4 h-4" />}
          >
            {t('student.feedback.submitBtn')}
          </Button>
        </form>
      </Card>

      {/* Ticket History */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          {t('student.feedback.historyTitle', { count: feedbacks.length })}
        </h3>

        {feedbacks.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">
            {t('student.feedback.historyEmpty')}
          </Card>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((fb) => (
              <Card key={fb.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {categoryLabels[fb.category as IssueCategoryType] || fb.category.replace('_', ' ')}
                    </Badge>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{fb.subject}</span>
                  </div>
                  <StatusBadge status={fb.status} />
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg">
                  {fb.description}
                </p>

                {/* Attachments preview */}
                {fb.attachments && fb.attachments.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                      {t('student.feedback.attachedFiles')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {fb.attachments.map((url, i) => (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-xs font-semibold text-brand-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700 hover:border-brand-500 transition-colors shadow-xs"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>{t('student.feedback.attachmentItem', { num: i + 1 })}</span>
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {fb.admin_response && (
                  <div className="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900/60 text-xs space-y-1">
                    <span className="font-bold text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> {t('student.feedback.adminResponseLabel')}
                    </span>
                    <p className="text-slate-700 dark:text-slate-300">{fb.admin_response}</p>
                  </div>
                )}

                <div className="text-[10px] text-slate-400">
                  {t('student.feedback.submittedOn', { date: formatDate(fb.created_at) })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
