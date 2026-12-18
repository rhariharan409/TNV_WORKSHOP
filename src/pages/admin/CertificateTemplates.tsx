import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { CertificateTemplate } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { FORM_BUTTON_GROUP_CLASS, getFieldControlClasses } from '../../components/ui/formStyles';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import {
  Award,
  CheckCircle2,
  Save,
  Plus,
  Trash2,
  Eye,
  Sliders,
  Sparkles,
  ShieldCheck,
  FileCheck2,
  Printer,
  PenTool,
  RotateCcw,
  Upload,
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Search,
  RefreshCw,
  X,
} from 'lucide-react';

export const AdminCertificateTemplates: React.FC = () => {
  const { user } = useAuth();
  const { showToast: pushGlobalToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isReplacingFile, setIsReplacingFile] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [previewTab, setPreviewTab] = useState<'layout' | 'file'>('file');

  // Delete confirmation modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isCheckingUsage, setIsCheckingUsage] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteUsage, setDeleteUsage] = useState<{
    courses: { id: string; title: string }[];
    certificatesCount: number;
  }>({ courses: [], certificatesCount: 0 });
  const [formData, setFormData] = useState<Partial<CertificateTemplate>>({
    template_name: 'TNV Official Academy Certificate',
    layout: 'classic',
    badge_title: 'Certificate of Industry Excellence & Completion',
    signatory_name: 'Authorized Signatory',
    signatory_title: 'Program Director',
    signature_image_url: '',
    min_course_progress_percentage: 100,
    min_exam_percentage: 50,
    require_all_assignments: true,
    require_project_approval: true,
    is_active: true,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const list = await dataProvider.getCertificateTemplates();
      setTemplates(list);
      if (list.length > 0) {
        const initial = list[0];
        setSelectedTemplateId(initial.id);
        setFormData(initial);
      }
    } catch (err) {
      console.error('Failed to load certificate templates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id);
    const found = templates.find((t) => t.id === id);
    if (found) {
      setFormData(found);
    }
  };

  const handleCreateNew = () => {
    const newId = `temp-${Date.now()}`;
    const newTemplate: Partial<CertificateTemplate> = {
      id: newId,
      template_name: 'New Certificate Style',
      layout: 'modern',
      badge_title: 'Certificate of Technical Achievement',
      signatory_name: 'Authorized Signatory',
      signatory_title: 'Dean of Technology Programs',
      signature_image_url: '',
      min_course_progress_percentage: 100,
      min_exam_percentage: 50,
      require_all_assignments: true,
      require_project_approval: true,
      is_active: true,
    };
    setSelectedTemplateId(newId);
    setFormData(newTemplate);
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so selecting the same file again triggers change event
    e.target.value = '';

    const validExtensions = ['pdf', 'png', 'jpg', 'jpeg'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!validExtensions.includes(ext)) {
      showToast('error', 'Invalid file type. Only PDF, PNG, and JPG files are supported.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('error', 'File size exceeds 10MB limit. Please upload a smaller file.');
      return;
    }

    setIsUploading(true);
    try {
      const created = await dataProvider.uploadCertificateTemplateFile(file);
      await loadTemplates();
      setSelectedTemplateId(created.id);
      setFormData(created);
      setPreviewTab('file');
      showToast('success', `Certificate template "${created.template_name}" uploaded successfully!`);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to upload certificate template.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const saved = await dataProvider.saveCertificateTemplate({
        ...formData,
        id: selectedTemplateId.startsWith('temp-') ? undefined : selectedTemplateId,
      });
      setSaveSuccessNotice(true);
      setTimeout(() => setSaveSuccessNotice(false), 3000);
      await loadTemplates();
      setSelectedTemplateId(saved.id);
      setFormData(saved);
      showToast('success', `Template "${saved.template_name}" saved successfully!`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to save template.';
      showToast('error', msg);
      pushGlobalToast(msg, 'error', 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReplaceTemplateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!selectedTemplateId || selectedTemplateId.startsWith('temp-')) {
      showToast('error', 'Save the template first or use "New Template" to upload a file.');
      return;
    }

    const validExtensions = ['pdf', 'png', 'jpg', 'jpeg'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!validExtensions.includes(ext)) {
      showToast('error', 'Invalid file type. Only PDF, PNG, and JPG files are supported.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('error', 'File size exceeds 10MB limit. Please upload a smaller file.');
      return;
    }

    setIsReplacingFile(true);
    try {
      const updated = await dataProvider.uploadCertificateTemplateFile(file, {
        ...formData,
        id: selectedTemplateId,
      });
      await loadTemplates();
      setSelectedTemplateId(updated.id);
      setFormData(updated);
      setPreviewTab('file');
      showToast('success', `Updated file for "${updated.template_name}" cleanly!`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to replace template file.';
      showToast('error', msg);
      pushGlobalToast(msg, 'error', 5000);
    } finally {
      setIsReplacingFile(false);
    }
  };

  const handleRequestDelete = async () => {
    if (!selectedTemplateId || selectedTemplateId.startsWith('temp-')) {
      if (templates.length > 0) {
        handleSelectTemplate(templates[0].id);
      }
      return;
    }
    setDeleteModalOpen(true);
    setIsCheckingUsage(true);
    try {
      const usage = await dataProvider.getCertificateTemplateUsage(selectedTemplateId);
      setDeleteUsage(usage);
    } catch {
      setDeleteUsage({ courses: [], certificatesCount: 0 });
    } finally {
      setIsCheckingUsage(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedTemplateId || selectedTemplateId.startsWith('temp-')) return;
    if (deleteUsage.courses.length > 0 || deleteUsage.certificatesCount > 0) {
      return;
    }

    setIsDeleting(true);
    try {
      await dataProvider.deleteCertificateTemplate(selectedTemplateId);
      setDeleteModalOpen(false);
      showToast('success', 'Certificate template deleted.');
      await loadTemplates();
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete template.';
      showToast('error', msg);
      pushGlobalToast(msg, 'error', 5000);
    } finally {
      setIsDeleting(false);
    }
  };

  const layoutStyle = formData.layout || 'classic';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Certificate Templates
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Design certificate layouts, customize title typography, signatory credentials, and preview in real time.
          </p>
        </div>

        <div className={FORM_BUTTON_GROUP_CLASS}>
          {/* Hidden file inputs */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="hidden"
          />
          <input
            type="file"
            ref={replaceFileInputRef}
            onChange={handleReplaceTemplateFile}
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="hidden"
          />

          <Button
            variant="primary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={isUploading ? <Upload className="w-4 h-4 animate-bounce" /> : <Upload className="w-4 h-4" />}
            disabled={isUploading || isReplacingFile}
          >
            {isUploading ? 'Uploading...' : 'New Template'}
          </Button>

          {selectedTemplateId && !selectedTemplateId.startsWith('temp-') && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => replaceFileInputRef.current?.click()}
              leftIcon={isReplacingFile ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              disabled={isUploading || isReplacingFile}
            >
              {isReplacingFile ? 'Replacing File...' : 'Update / Replace File'}
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleCreateNew}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Design Layout
          </Button>
        </div>
      </div>

      {/* Upload & Action Toast Banner */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 shadow-md animate-in fade-in slide-in-from-top-2 duration-200 ${
            toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs opacity-60 hover:opacity-100 p-1 font-black"
          >
            ✕
          </button>
        </div>
      )}

      {/* Template Search & Selector Tabs */}
      {templates.length > 0 && (() => {
        const q = searchQuery.trim().toLowerCase();
        const filtered = q
          ? templates.filter((tpl) =>
              [tpl.template_name, tpl.layout, tpl.signatory_name, tpl.signatory_title, tpl.badge_title]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(q))
            )
          : templates;

        return (
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="relative max-w-md">
              <Input
                placeholder="Search templates by name, layout, signatory, or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-9"
              />
              <Search className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 absolute left-3.5 top-3.5 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear template search"
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <p className="text-xs text-slate-500 font-medium">
                No certificate templates match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {filtered.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                      selectedTemplateId === tpl.id
                        ? 'bg-[#1b6b3a] text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-[#1b6b3a]/30 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>{tpl.template_name}</span>
                    {tpl.file_path && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-extrabold uppercase">
                        {tpl.file_path.toLowerCase().includes('.pdf') ? 'PDF' : 'IMG'}
                      </span>
                    )}
                    {tpl.is_active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Main Grid: Left Editor + Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Template Form Editor (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 border-slate-200 dark:border-slate-800 shadow-sm">
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-brand-600" />
                  <span>Template Specifications</span>
                </h3>
                {selectedTemplateId && !selectedTemplateId.startsWith('temp-') && (
                  <button
                    type="button"
                    onClick={handleRequestDelete}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                    title="Delete Template"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Template Name */}
              <Input
                label="Template Name *"
                required
                value={formData.template_name || ''}
                onChange={(e) => setFormData({ ...formData, template_name: e.target.value })}
                placeholder="e.g. TNV Royal Academy Certificate"
              />

              {/* Layout Mode Selector */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Visual Layout Theme
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'classic', label: 'Classic Royal', desc: 'Wavy TNV corner seals & serif' },
                    { id: 'modern', label: 'Modern Emerald', desc: 'Gradient border & geometric accents' },
                    { id: 'executive', label: 'Executive Gold', desc: 'Luxury gold double border' },
                    { id: 'minimalist', label: 'Clean Tech', desc: 'Stark monochrome lines' },
                  ].map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, layout: l.id as any })}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        formData.layout === l.id
                          ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 text-brand-950 dark:text-brand-100 ring-2 ring-brand-500/20'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-extrabold text-xs">{l.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{l.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Badge / Certificate Title Text */}
              <Input
                label="Certificate Header Title Text *"
                required
                value={formData.badge_title || ''}
                onChange={(e) => setFormData({ ...formData, badge_title: e.target.value })}
                placeholder="e.g. Certificate of Industry Excellence & Completion"
              />

              {/* Signatory Name & Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Signatory Name *"
                  required
                  value={formData.signatory_name || ''}
                  onChange={(e) => setFormData({ ...formData, signatory_name: e.target.value })}
                  placeholder="e.g. Program Director Name"
                />

                <Input
                  label="Signatory Title *"
                  required
                  value={formData.signatory_title || ''}
                  onChange={(e) => setFormData({ ...formData, signatory_title: e.target.value })}
                  placeholder="e.g. Program Director"
                />
              </div>

              {/* Signature Image / Text */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center justify-between">
                  <span>Signatory Signature</span>
                  <span className="text-[10px] text-slate-400 font-normal">Cursive preview or image URL</span>
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={formData.signature_image_url || ''}
                    onChange={(e) => setFormData({ ...formData, signature_image_url: e.target.value })}
                    placeholder="Leave empty for cursive font signature or paste image URL"
                    className={getFieldControlClasses(false, 'h-11 py-2.5')}
                  />
                  <div className="p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Current Signature Preview:</span>
                    {formData.signature_image_url ? (
                      <img src={formData.signature_image_url} alt="Signature" className="h-6 object-contain" />
                    ) : (
                      <span className="font-serif italic font-black text-base text-slate-800 dark:text-slate-200">
                        {formData.signatory_name || 'Signature'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Eligibility Thresholds */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Input
                  label="Min Progress %"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.min_course_progress_percentage || 100}
                  onChange={(e) => setFormData({ ...formData, min_course_progress_percentage: Number(e.target.value) })}
                />

                <Input
                  label="Min Exam %"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.min_exam_percentage || 50}
                  onChange={(e) => setFormData({ ...formData, min_exam_percentage: Number(e.target.value) })}
                />
              </div>

              {/* Status Toggles */}
              <div className="flex items-center gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={formData.is_active ?? true}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Active Template</span>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => {
                    if (selectedTemplateId) handleSelectTemplate(selectedTemplateId);
                  }}
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  Reset
                </Button>

                <div className={FORM_BUTTON_GROUP_CLASS}>
                  {saveSuccessNotice && (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Saved
                    </span>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isSaving}
                    leftIcon={<Save className="w-4 h-4" />}
                  >
                    {isSaving ? 'Saving...' : 'Save Template'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Interactive Certificate Preview (7 cols) */}
        <div className="lg:col-span-7 space-y-3 sticky top-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-emerald-600" />
              <span>Live Certificate Preview</span>
            </h3>
            <div className="flex items-center gap-2">
              {formData.file_path && (
                <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('file')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
                      previewTab === 'file'
                        ? 'bg-[#1b6b3a] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {formData.file_path.toLowerCase().includes('.pdf') ? (
                      <FileText className="w-3.5 h-3.5" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>Uploaded File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('layout')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      previewTab === 'layout'
                        ? 'bg-[#1b6b3a] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Design Layout
                  </button>
                </div>
              )}
              <span className="text-[11px] text-slate-400 font-medium">
                ({layoutStyle.toUpperCase()})
              </span>
            </div>
          </div>

          {/* UPLOADED FILE PREVIEW (PDF OR IMAGE) */}
          {formData.file_path && previewTab === 'file' ? (
            <div className="w-full rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xl overflow-hidden space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2 truncate">
                  {formData.file_path.toLowerCase().includes('.pdf') ? (
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  <span className="font-extrabold text-slate-800 dark:text-slate-200 truncate">
                    {formData.template_name}
                  </span>
                  <Badge variant="outline" className="text-[10px] shrink-0 uppercase">
                    {formData.file_path.toLowerCase().includes('.pdf') ? 'PDF' : 'IMAGE'}
                  </Badge>
                </div>
                <a
                  href={formData.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Full Document</span>
                </a>
              </div>

              {formData.file_path.toLowerCase().includes('.pdf') ? (
                <iframe
                  src={formData.file_path}
                  title={formData.template_name || 'Certificate Preview'}
                  className="w-full h-[500px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 min-h-[380px]">
                  <img
                    src={formData.file_path}
                    alt={formData.template_name || 'Certificate Template'}
                    className="max-h-[480px] w-auto max-w-full rounded-xl object-contain shadow-md"
                  />
                </div>
              )}
            </div>
          ) : (
            <CertificateRenderer
              compact
              data={{
                studentName: 'Sample Enrolled Student',
                collegeName: 'PSG College of Technology',
                department: 'Department of Information Technology',
                workshopTitle: 'Full Stack Web Development & Cloud Architecture',
                certificateNumber: 'TNV-2026-C89123',
                completionDate: new Date().toISOString().split('T')[0],
                issueDate: new Date().toISOString().split('T')[0],
                overallScore: 92,
                grade: 'A+',
                layout: layoutStyle,
                badgeTitle: formData.badge_title || 'Certificate of Completion',
                signatoryName: formData.signatory_name || 'Authorized Signatory',
                signatoryTitle: formData.signatory_title || 'Program Director',
                signatureImageUrl: formData.signature_image_url || null,
              }}
            />
          )}
        </div>
      </div>

      {/* Safe Delete Confirm Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => {
          if (!isDeleting) setDeleteModalOpen(false);
        }}
        title="Delete Certificate Template"
        description={`Confirm removal of "${formData.template_name || 'this template'}"`}
        maxWidth="md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isDeleting}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              isLoading={isDeleting}
              disabled={
                isCheckingUsage ||
                isDeleting ||
                deleteUsage.courses.length > 0 ||
                deleteUsage.certificatesCount > 0
              }
              onClick={handleConfirmDelete}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              Delete Template
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {isCheckingUsage ? (
            <p className="text-slate-600 dark:text-slate-300 font-medium">
              Checking whether any courses or issued certificates reference this template...
            </p>
          ) : deleteUsage.courses.length > 0 || deleteUsage.certificatesCount > 0 ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2 text-amber-900 dark:text-amber-200">
              <div className="flex items-start gap-2 font-bold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>Deletion blocked: this template is currently in use.</span>
              </div>
              <p>
                Reassign all linked courses to another template first, or use{' '}
                <strong>Update / Replace File</strong> to modify this template without breaking
                existing records.
              </p>
              {deleteUsage.courses.length > 0 && (
                <div>
                  <span className="font-bold">
                    Used by {deleteUsage.courses.length} course(s):
                  </span>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    {deleteUsage.courses.map((c) => (
                      <li key={c.id}>{c.title}</li>
                    ))}
                  </ul>
                </div>
              )}
              {deleteUsage.certificatesCount > 0 && (
                <p className="font-bold">
                  Referenced by {deleteUsage.certificatesCount} issued certificate(s).
                </p>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-1.5">
              <p className="font-bold">
                Are you sure you want to permanently delete &ldquo;{formData.template_name}&rdquo;?
              </p>
              <p>
                No courses or issued certificates currently reference this template. This action cannot be undone.
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
