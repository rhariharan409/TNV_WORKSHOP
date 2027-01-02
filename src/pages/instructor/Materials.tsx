import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dataProvider } from '../../lib/dataProvider';
import { Course, LearningMaterial } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import {
  FolderGit2,
  Plus,
  Trash2,
  ExternalLink,
  FileText,
  FileCode,
  Layers,
  BookOpen,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

interface InstructorMaterialsProps {
  courseId?: string;
}

export const InstructorMaterials: React.FC<InstructorMaterialsProps> = ({ courseId: propCourseId }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(propCourseId || '');
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<any>('pdf');
  const [url, setUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const assigned = await dataProvider.getInstructorCourses(user.id);
      const filtered = propCourseId ? assigned.filter((c) => c.id === propCourseId) : assigned;
      setCourses(filtered);

      const paramCourseId = propCourseId || searchParams.get('courseId');
      const initialCourseId =
        paramCourseId && filtered.some((c) => c.id === paramCourseId)
          ? paramCourseId
          : filtered[0]?.id || '';

      setSelectedCourseId(initialCourseId);

      if (initialCourseId) {
        const mats = await dataProvider.getLearningMaterials(initialCourseId);
        setMaterials(mats);
      }
    } catch (err) {
      console.error('Error loading materials:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, propCourseId]);

  const handleCourseChange = async (courseId: string) => {
    setSelectedCourseId(courseId);
    if (!courseId) {
      setMaterials([]);
      return;
    }
    setIsLoading(true);
    try {
      const mats = await dataProvider.getLearningMaterials(courseId);
      setMaterials(mats);
    } catch (err) {
      console.error('Error fetching materials for course:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveMaterial = async () => {
    if (!title.trim() || !url.trim() || !selectedCourseId) return;
    setIsSaving(true);
    try {
      await dataProvider.saveLearningMaterial({
        course_id: selectedCourseId,
        title: title.trim(),
        file_type: type,
        file_url: url.trim(),
        external_link: url.trim(),
        is_downloadable: true,
      });
      setIsModalOpen(false);
      setTitle('');
      setUrl('');
      const mats = await dataProvider.getLearningMaterials(selectedCourseId);
      setMaterials(mats);
    } catch (err: any) {
      alert(err.message || t('instructor.materials.errSaveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, matTitle: string) => {
    if (!confirm(t('instructor.materials.confirmDelete', { title: matTitle }))) return;
    try {
      await dataProvider.deleteLearningMaterial(id);
      setMaterials(materials.filter((m) => m.id !== id));
    } catch (err: any) {
      alert(err.message || t('instructor.materials.errDeleteFailed'));
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
            {t('instructor.materials.badge')}
          </span>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5 mt-1">
            <FolderGit2 className="w-7 h-7 text-[#1b6b3a]" />
            <span>{t('instructor.materials.title')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('instructor.materials.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={!selectedCourseId}
          onClick={() => setIsModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {t('instructor.materials.addBtn')}
        </Button>
      </div>

      {/* Course Selector Filter */}
      {!propCourseId && (
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
            {t('instructor.materials.filterCourse')}
          </label>
          <Select
            value={selectedCourseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="max-w-xs text-xs"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </div>
      )}

      {/* Materials List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500">
          {t('instructor.materials.noCourses')}
        </Card>
      ) : materials.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500 space-y-3">
          <FolderGit2 className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">
            {t('instructor.materials.emptyTitle')}
          </p>
          <p className="text-slate-400">
            {t('instructor.materials.emptyDesc')}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {materials.map((mat) => (
            <Card key={mat.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#1b6b3a] dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {mat.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                    <span className="uppercase font-mono font-bold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      {mat.file_type || 'Resource'}
                    </span>
                    {(mat.file_url || mat.external_link || mat.drive_url) && (
                      <a
                        href={mat.file_url || mat.external_link || mat.drive_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1b6b3a] hover:underline flex items-center gap-1"
                      >
                        <span>{t('instructor.materials.openLink')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDelete(mat.id, mat.title)}
                className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                title={t('instructor.materials.titleDelete')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}

      {/* ADD MATERIAL MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t('instructor.materials.modalTitle')}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.materials.titleLabel')}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('instructor.materials.titlePlaceholder')}
              className="text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.materials.formatLabel')}
            </label>
            <Select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="text-xs"
            >
              <option value="pdf">{t('instructor.materials.formatPdf')}</option>
              <option value="document">{t('instructor.materials.formatDoc')}</option>
              <option value="slide">{t('instructor.materials.formatSlide')}</option>
              <option value="code_repo">{t('instructor.materials.formatRepo')}</option>
              <option value="external_link">{t('instructor.materials.formatLink')}</option>
            </Select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.materials.urlLabel')}
            </label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.google.com/... or https://github.com/..."
              className="text-xs font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!title.trim() || !url.trim() || isSaving}
              onClick={handleSaveMaterial}
            >
              {isSaving ? t('admin.courseCreate.saving') : t('instructor.materials.addBtn')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
