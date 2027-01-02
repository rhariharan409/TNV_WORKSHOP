import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { CertificateTemplate } from '../../types/database';
import {
  renderCertificateOverlayToCanvas,
  validateTemplateUploadFile,
} from '../../lib/certificateOverlay';
import {
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  CERTIFICATE_THEMES,
  type CertificateLayout,
} from '../../lib/certificateGenerator';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import { CERT_ISSUER_NAME } from '../../config/brand';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { FORM_BUTTON_GROUP_CLASS } from '../../components/ui/formStyles';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const DEFAULT_TEMPLATE_ID = '__default__';

interface PendingTemplateUpload {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  mode: 'new' | 'replace';
  templateName: string;
}

const SAMPLE_SHORT = {
  studentName: 'Ananya Sundaram',
  workshopTitle: 'Distributed Cloud Systems & Architecture',
  certificateNumber: 'TNV-2026-C89123',
  issueDate: '2026-12-25',
  completionDate: '2026-12-25',
  grade: 'A+',
  place: 'Chennai, India',
};

const SAMPLE_LONG = {
  studentName: 'Thirumalai Venkatasubramanian Narayanaswamy Balasubramaniam Rajagopalan',
  workshopTitle:
    'Enterprise Full Stack Web Engineering, Kubernetes Orchestration & Production Reliability Engineering',
  certificateNumber: 'TNV-2026-C999999',
  issueDate: '2026-12-25',
  completionDate: '2026-12-25',
  grade: 'A+',
  place: 'Coimbatore Innovation Campus, Tamil Nadu',
};

export const AdminCertificateTemplates: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast: pushGlobalToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const savedPreviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const pendingPreviewCanvasRef = useRef<HTMLCanvasElement>(null);

  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(DEFAULT_TEMPLATE_ID);
  const [defaultLayout, setDefaultLayout] = useState<CertificateLayout>('classic');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [templateNameInput, setTemplateNameInput] = useState<string>('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [useLongSample, setUseLongSample] = useState(false);
  const [savedPreviewLoading, setSavedPreviewLoading] = useState(false);
  const [savedPreviewError, setSavedPreviewError] = useState<string | null>(null);

  // Sample preview before saving
  const [pendingUpload, setPendingUpload] = useState<PendingTemplateUpload | null>(null);
  const [pendingLongSample, setPendingLongSample] = useState(false);
  const [pendingPreviewLoading, setPendingPreviewLoading] = useState(false);
  const [pendingPreviewError, setPendingPreviewError] = useState<string | null>(null);
  const [isCommittingUpload, setIsCommittingUpload] = useState(false);

  // Delete confirmation modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isCheckingUsage, setIsCheckingUsage] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteUsage, setDeleteUsage] = useState<{
    courses: { id: string; title: string }[];
    certificatesCount: number;
  }>({ courses: [], certificatesCount: 0 });

  const uploadedTemplates = templates.filter((t) => Boolean(t.file_path));
  const isDefaultSelected = selectedTemplateId === DEFAULT_TEMPLATE_ID;
  const selectedTemplate = isDefaultSelected
    ? null
    : uploadedTemplates.find((t) => t.id === selectedTemplateId) || null;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (type === 'error') {
      setActionError(message);
    } else {
      setActionError(null);
    }
    pushGlobalToast(message, type, 5000);
  };

  const loadTemplates = async (preferId?: string) => {
    setIsLoading(true);
    try {
      const list = await dataProvider.getCertificateTemplates();
      setTemplates(list);
      const uploadedOnly = list.filter((t) => Boolean(t.file_path));
      const target =
        preferId === DEFAULT_TEMPLATE_ID
          ? null
          : (preferId && uploadedOnly.find((t) => t.id === preferId)) ||
            uploadedOnly[0] ||
            null;
      setSelectedTemplateId(target ? target.id : DEFAULT_TEMPLATE_ID);
      setTemplateNameInput(target?.template_name || '');
    } catch (err: any) {
      const msg = err?.message || 'Failed to load certificate templates.';
      setActionError(msg);
      pushGlobalToast(msg, 'error', 6000);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadTemplates();
  }, [user?.id]);

  // Revoke object URL when pending upload changes/unmounts
  useEffect(() => {
    return () => {
      if (pendingUpload?.previewUrl) {
        URL.revokeObjectURL(pendingUpload.previewUrl);
      }
    };
  }, [pendingUpload?.previewUrl]);

  // Render live PDF preview for the selected saved template
  useEffect(() => {
    if (!selectedTemplate?.file_path || !savedPreviewCanvasRef.current) {
      setSavedPreviewError(null);
      setSavedPreviewLoading(false);
      return;
    }

    let cancelled = false;
    setSavedPreviewLoading(true);
    setSavedPreviewError(null);
    const sample = useLongSample ? SAMPLE_LONG : SAMPLE_SHORT;

    renderCertificateOverlayToCanvas(
      {
        ...sample,
        templateFilePath: selectedTemplate.file_path,
      },
      savedPreviewCanvasRef.current
    )
      .catch((err: any) => {
        if (!cancelled) {
          setSavedPreviewError(err?.message || 'Failed to render uploaded template preview.');
        }
      })
      .finally(() => {
        if (!cancelled) setSavedPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTemplate?.id, selectedTemplate?.file_path, useLongSample]);

  // Render live PDF preview for pending upload BEFORE saving
  useEffect(() => {
    if (!pendingUpload?.previewUrl || !pendingPreviewCanvasRef.current) {
      setPendingPreviewError(null);
      setPendingPreviewLoading(false);
      return;
    }

    let cancelled = false;
    setPendingPreviewLoading(true);
    setPendingPreviewError(null);
    const sample = pendingLongSample ? SAMPLE_LONG : SAMPLE_SHORT;

    renderCertificateOverlayToCanvas(
      {
        ...sample,
        templateFilePath: pendingUpload.previewUrl,
      },
      pendingPreviewCanvasRef.current
    )
      .catch((err: any) => {
        if (!cancelled) {
          setPendingPreviewError(err?.message || 'Failed to generate sample preview.');
        }
      })
      .finally(() => {
        if (!cancelled) setPendingPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pendingUpload?.previewUrl, pendingLongSample]);

  const handleSelectTemplate = (tpl: CertificateTemplate) => {
    setSelectedTemplateId(tpl.id);
    setTemplateNameInput(tpl.template_name || '');
    setActionError(null);
  };

  const handlePickFileForUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'new' | 'replace'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setActionError(null);
    try {
      const validated = await validateTemplateUploadFile(file);
      if (pendingUpload?.previewUrl) {
        URL.revokeObjectURL(pendingUpload.previewUrl);
      }
      const cleanName =
        mode === 'replace' && selectedTemplate
          ? selectedTemplate.template_name
          : file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, ' ').trim() ||
            'Certificate Template';

      setPendingLongSample(false);
      setPendingUpload({
        file,
        previewUrl: validated.previewUrl,
        width: validated.width,
        height: validated.height,
        mode,
        templateName: cleanName,
      });
    } catch (err: any) {
      const msg = err?.message || t('admin.templates.errInvalidImage');
      showToast('error', msg);
    }
  };

  const handleCancelPendingUpload = () => {
    if (pendingUpload?.previewUrl) {
      URL.revokeObjectURL(pendingUpload.previewUrl);
    }
    setPendingUpload(null);
    setPendingPreviewError(null);
  };

  const handleConfirmUploadAndSave = async () => {
    if (!pendingUpload) return;
    if (pendingPreviewError) {
      showToast('error', pendingPreviewError);
      return;
    }

    const finalName = pendingUpload.templateName.trim() || 'Certificate Template';
    setIsCommittingUpload(true);
    setActionError(null);

    try {
      let saved: CertificateTemplate;
      if (pendingUpload.mode === 'replace' && selectedTemplate) {
        saved = await dataProvider.uploadCertificateTemplateFile(pendingUpload.file, {
          ...selectedTemplate,
          id: selectedTemplate.id,
          template_name: finalName,
          field_layout: null,
        });
      } else {
        saved = await dataProvider.uploadCertificateTemplateFile(pendingUpload.file);
        if (saved.template_name !== finalName) {
          saved = await dataProvider.saveCertificateTemplate({
            ...saved,
            id: saved.id,
            template_name: finalName,
            field_layout: null,
          });
        }
      }

      handleCancelPendingUpload();
      await loadTemplates(saved.id);
      showToast('success', t('admin.templates.toastSaved', { name: saved.template_name }));
    } catch (err: any) {
      const msg = err?.message || t('admin.templates.errSaveFailed');
      showToast('error', msg);
    } finally {
      setIsCommittingUpload(false);
    }
  };

  const handleRenameSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;
    const nextName = templateNameInput.trim();
    if (!nextName) {
      showToast('error', t('admin.templates.errNameRequired'));
      return;
    }

    setIsSaving(true);
    setActionError(null);
    try {
      const saved = await dataProvider.saveCertificateTemplate({
        ...selectedTemplate,
        id: selectedTemplate.id,
        template_name: nextName,
        field_layout: null,
      });
      await loadTemplates(saved.id);
      showToast('success', t('admin.templates.toastRenamed', { name: saved.template_name }));
    } catch (err: any) {
      const msg = err?.message || t('admin.templates.errSaveFailed');
      showToast('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestDelete = async () => {
    if (!selectedTemplate) return;
    setDeleteModalOpen(true);
    setIsCheckingUsage(true);
    try {
      const usage = await dataProvider.getCertificateTemplateUsage(selectedTemplate.id);
      setDeleteUsage(usage);
    } catch {
      setDeleteUsage({ courses: [], certificatesCount: 0 });
    } finally {
      setIsCheckingUsage(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedTemplate) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await dataProvider.deleteCertificateTemplate(selectedTemplate.id);
      setDeleteModalOpen(false);
      await loadTemplates();
      showToast('success', t('admin.templates.toastDeleted', { name: selectedTemplate.template_name }));
    } catch (err: any) {
      const msg = err?.message || t('admin.templates.errDeleteFailed');
      showToast('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const matchesDefaultTemplate =
    !q ||
    t('admin.certTemplates.defaultTemplateName').toLowerCase().includes(q) ||
    'default built-in classic'.includes(q);
  const filteredTemplates = q
    ? uploadedTemplates.filter((tpl) =>
        (tpl.template_name || '').toLowerCase().includes(q)
      )
    : uploadedTemplates;
  const totalTemplatesCount = uploadedTemplates.length + 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('admin.certTemplates.title')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.certTemplates.subtitle')}
          </p>
        </div>

        <div className={FORM_BUTTON_GROUP_CLASS}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => void handlePickFileForUpload(e, 'new')}
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            className="hidden"
          />
          <input
            type="file"
            ref={replaceFileInputRef}
            onChange={(e) => void handlePickFileForUpload(e, 'replace')}
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            className="hidden"
          />

          <Button
            variant="primary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="w-4 h-4" />}
            disabled={isCommittingUpload}
          >
            {t('admin.certTemplates.uploadBtn')}
          </Button>

          {selectedTemplate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => replaceFileInputRef.current?.click()}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              disabled={isCommittingUpload}
            >
              {t('admin.certTemplates.replaceBtn')}
            </Button>
          )}
        </div>
      </div>

      {/* Persistent Action Error Banner */}
      {actionError && (
        <div className="p-4 rounded-2xl border bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs opacity-60 hover:opacity-100 p-1 font-black"
          >
            ✕
          </button>
        </div>
      )}

      {toast && toast.type === 'success' && (
        <div className="p-4 rounded-2xl border bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs opacity-60 hover:opacity-100 p-1 font-black"
          >
            ✕
          </button>
        </div>
      )}

      {/* Search & Templates Selector */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {t('admin.certTemplates.templatesHeading', { count: totalTemplatesCount })}
            </span>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('admin.certTemplates.searchPlaceholder')}
              className="w-full h-9 pl-9 pr-8 rounded-xl border border-emerald-600/35 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <p className="text-xs text-slate-500 py-3">{t('admin.certTemplates.loading')}</p>
        ) : !matchesDefaultTemplate && filteredTemplates.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            {t('admin.certTemplates.noMatch', { query: searchQuery })}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {matchesDefaultTemplate && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTemplateId(DEFAULT_TEMPLATE_ID);
                  setTemplateNameInput('');
                  setActionError(null);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all inline-flex items-center gap-2 ${
                  isDefaultSelected
                    ? 'bg-[#1b6b3a] text-white border-[#1b6b3a] shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{t('admin.certTemplates.defaultTemplateName')}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    isDefaultSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-[#14532d] dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {t('admin.certTemplates.builtInBadge')}
                </span>
              </button>
            )}

            {filteredTemplates.map((tpl) => {
              const active = tpl.id === selectedTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#1b6b3a] text-white border-[#1b6b3a] shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                  }`}
                >
                  {tpl.template_name}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Default Built-In Template View */}
      {isDefaultSelected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-4 p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {t('admin.certTemplates.defaultTemplateName')}
                </h2>
              </div>
              <Badge variant="success" className="text-[10px] shrink-0">
                {t('admin.certTemplates.builtInBadge')}
              </Badge>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('admin.certTemplates.defaultTemplateDesc')}
            </p>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('admin.certTemplates.layoutStyleLabel')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(CERTIFICATE_THEMES) as CertificateLayout[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDefaultLayout(key)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all text-left ${
                      defaultLayout === key
                        ? 'bg-[#1b6b3a] text-white border-[#1b6b3a] shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                    }`}
                  >
                    {CERTIFICATE_THEMES[key].label}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-8 p-4 border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>{t('admin.certTemplates.samplePreviewTitle')}</span>
                <Badge variant="outline" className="text-[10px]">
                  {CERTIFICATE_THEMES[defaultLayout].label}
                </Badge>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useLongSample}
                  onChange={(e) => setUseLongSample(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('admin.certTemplates.testLongSample')}</span>
              </label>
            </div>

            <CertificateRenderer
              data={{
                ...(useLongSample ? SAMPLE_LONG : SAMPLE_SHORT),
                layout: defaultLayout,
                organizationName: CERT_ISSUER_NAME,
                badgeTitle: CERTIFICATE_DEFAULT_BADGE_TITLE,
                signatoryName: CERTIFICATE_DEFAULT_SIGNATORY_NAME,
                signatoryTitle: CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
              }}
            />
          </Card>
        </div>
      )}

      {/* Selected Template Details & Sample Preview */}
      {selectedTemplate && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Template Metadata & Delete */}
          <Card className="lg:col-span-4 p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <form onSubmit={(e) => void handleRenameSelected(e)} className="space-y-4">
              <Input
                label={t('admin.certTemplates.nameLabel')}
                required
                value={templateNameInput}
                onChange={(e) => setTemplateNameInput(e.target.value)}
                placeholder={t('admin.certTemplates.namePlaceholder')}
              />

              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t('admin.certTemplates.baseLayoutNote')}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => void handleRequestDelete()}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                >
                  {t('common.delete')}
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  disabled={isSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {t('admin.certTemplates.saveNameBtn')}
                </Button>
              </div>
            </form>
          </Card>

          {/* Right: Live Sample Preview of Saved Template */}
          <Card className="lg:col-span-8 p-4 border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>{t('admin.certTemplates.samplePreviewTitle')}</span>
                <Badge variant="outline" className="text-[10px]">
                  {t('admin.certTemplates.pdfRenderBadge')}
                </Badge>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useLongSample}
                  onChange={(e) => setUseLongSample(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('admin.certTemplates.testLongSample')}</span>
              </label>
            </div>

            {savedPreviewError ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-semibold">
                {savedPreviewError}
              </div>
            ) : (
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
                {savedPreviewLoading && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/80 text-xs font-semibold text-slate-500 gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>{t('admin.certTemplates.renderingPreview')}</span>
                  </div>
                )}
                <canvas ref={savedPreviewCanvasRef} className="w-full h-auto block" />
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Sample Preview Modal Before Saving New / Replaced Upload */}
      <Modal
        isOpen={Boolean(pendingUpload)}
        onClose={() => {
          if (!isCommittingUpload) handleCancelPendingUpload();
        }}
        title={
          pendingUpload?.mode === 'replace'
            ? t('admin.certTemplates.previewReplaceTitle')
            : t('admin.certTemplates.previewUploadTitle')
        }
        description={
          pendingUpload
            ? t('admin.certTemplates.previewModalDesc', {
                width: pendingUpload.width,
                height: pendingUpload.height,
              })
            : undefined
        }
        maxWidth="2xl"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isCommittingUpload}
              onClick={handleCancelPendingUpload}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              isLoading={isCommittingUpload}
              disabled={isCommittingUpload || pendingPreviewLoading || Boolean(pendingPreviewError)}
              onClick={() => void handleConfirmUploadAndSave()}
              leftIcon={<Save className="w-4 h-4" />}
            >
              {t('admin.certTemplates.confirmSaveBtn')}
            </Button>
          </>
        }
      >
        {pendingUpload && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <Input
                label={t('admin.certTemplates.nameLabel')}
                value={pendingUpload.templateName}
                onChange={(e) =>
                  setPendingUpload((prev) =>
                    prev ? { ...prev, templateName: e.target.value } : null
                  )
                }
              />

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={pendingLongSample}
                  onChange={(e) => setPendingLongSample(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('admin.certTemplates.testLongSample')}</span>
              </label>
            </div>

            {pendingPreviewError ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-semibold">
                {pendingPreviewError}
              </div>
            ) : (
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
                {pendingPreviewLoading && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/80 text-xs font-semibold text-slate-500 gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>{t('admin.certTemplates.renderingPreview')}</span>
                  </div>
                )}
                <canvas ref={pendingPreviewCanvasRef} className="w-full h-auto block" />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Safe Delete Confirm Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => {
          if (!isDeleting) setDeleteModalOpen(false);
        }}
        title={t('admin.certTemplates.deleteModalTitle')}
        description={t('admin.certTemplates.deleteModalDesc', {
          name: selectedTemplate?.template_name || '',
        })}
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
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              isLoading={isDeleting}
              disabled={isCheckingUsage || isDeleting}
              onClick={() => void handleConfirmDelete()}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              {t('admin.certTemplates.deleteTemplateBtn')}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {isCheckingUsage ? (
            <p className="text-slate-600 dark:text-slate-300 font-medium">
              {t('admin.certTemplates.checkingLinked')}
            </p>
          ) : (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-2">
              <p className="font-bold">
                {t('admin.certTemplates.deleteConfirmQ', {
                  name: selectedTemplate?.template_name || '',
                })}
              </p>
              {deleteUsage.courses.length > 0 && (
                <p>
                  {t('admin.certTemplates.linkedCoursesWarn', {
                    count: deleteUsage.courses.length,
                  })}
                </p>
              )}
              {deleteUsage.certificatesCount > 0 && (
                <p>
                  {t('admin.certTemplates.issuedCertsWarn', {
                    count: deleteUsage.certificatesCount,
                  })}
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
