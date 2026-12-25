import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { CertificateTemplate } from '../../types/database';
import {
  renderCertificateOverlayToCanvas,
  validateTemplateUploadFile,
} from '../../lib/certificateOverlay';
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
  Image as ImageIcon,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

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
  const { showToast: pushGlobalToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const savedPreviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const pendingPreviewCanvasRef = useRef<HTMLCanvasElement>(null);

  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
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
  const selectedTemplate =
    uploadedTemplates.find((t) => t.id === selectedTemplateId) || null;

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
        (preferId && uploadedOnly.find((t) => t.id === preferId)) ||
        uploadedOnly[0] ||
        null;
      setSelectedTemplateId(target?.id || '');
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
      const msg = err?.message || 'Invalid certificate template image.';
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
      showToast('success', `Template "${saved.template_name}" saved successfully.`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to save certificate template.';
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
      showToast('error', 'Template name is required.');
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
      showToast('success', `Updated template name to "${saved.template_name}".`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to save template.';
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
      showToast('success', `Template "${selectedTemplate.template_name}" deleted.`);
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete template.';
      showToast('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTemplates = q
    ? uploadedTemplates.filter((t) =>
        (t.template_name || '').toLowerCase().includes(q)
      )
    : uploadedTemplates;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Certificate Templates
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Upload blank 3:2 PNG or JPG certificate designs. Courses can choose any uploaded template or keep the built-in Default certificate.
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
            Upload Template
          </Button>

          {selectedTemplate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => replaceFileInputRef.current?.click()}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              disabled={isCommittingUpload}
            >
              Replace File
            </Button>
          )}
        </div>
      </div>

      {/* Format Rule Banner */}
      <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Template format rule: <strong>PNG or JPG only</strong>, exact <strong>3:2 aspect ratio</strong> (recommended <strong>1536 × 1024 px</strong>, ±2% tolerance), blank background matching the fixed text positions.
          </span>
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

      {/* Search & Uploaded Templates Selector */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Uploaded Templates ({uploadedTemplates.length})
            </span>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search uploaded templates..."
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
          <p className="text-xs text-slate-500 py-3">Loading templates...</p>
        ) : filteredTemplates.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            {uploadedTemplates.length === 0
              ? 'No uploaded templates yet. Upload a 1536×1024 PNG/JPG certificate above, or leave courses on the Default built-in certificate.'
              : `No templates matched "${searchQuery}".`}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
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

      {/* Selected Template Details & Sample Preview */}
      {selectedTemplate && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Template Metadata & Delete */}
          <Card className="lg:col-span-4 p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <form onSubmit={(e) => void handleRenameSelected(e)} className="space-y-4">
              <Input
                label="Template Name *"
                required
                value={templateNameInput}
                onChange={(e) => setTemplateNameInput(e.target.value)}
                placeholder="e.g. Cloud Bootcamp 2026 Certificate"
              />

              <p className="text-xs text-slate-600 dark:text-slate-300">
                Upload a blank 1536x1024 template in the standard layout. Name, course, date, grade, place and certificate number are added automatically.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => void handleRequestDelete()}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                >
                  Delete
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  disabled={isSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Name
                </Button>
              </div>
            </form>
          </Card>

          {/* Right: Live Sample Preview of Saved Template */}
          <Card className="lg:col-span-8 p-4 border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>Sample Certificate Preview</span>
                <Badge variant="outline" className="text-[10px]">
                  PDF Render
                </Badge>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useLongSample}
                  onChange={(e) => setUseLongSample(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Test very long name &amp; course</span>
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
                    <span>Rendering PDF sample preview...</span>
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
            ? 'Preview Replacement Template Before Saving'
            : 'Preview Uploaded Template Before Saving'
        }
        description={
          pendingUpload
            ? `Validated ${pendingUpload.width} × ${pendingUpload.height} px (3:2 ratio). Review sample placement before saving.`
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
              Cancel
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
              Confirm &amp; Save Template
            </Button>
          </>
        }
      >
        {pendingUpload && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <Input
                label="Template Name *"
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
                <span>Test very long name &amp; course</span>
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
                    <span>Rendering PDF sample preview...</span>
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
        title="Delete Certificate Template"
        description={`Confirm removal of "${selectedTemplate?.template_name || 'this template'}"`}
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
              disabled={isCheckingUsage || isDeleting}
              onClick={() => void handleConfirmDelete()}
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
              Checking linked courses...
            </p>
          ) : (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-2">
              <p className="font-bold">
                Are you sure you want to delete &ldquo;{selectedTemplate?.template_name}&rdquo;?
              </p>
              {deleteUsage.courses.length > 0 && (
                <p>
                  {deleteUsage.courses.length} course(s) currently assign this template and will revert to the Default certificate design once deleted.
                </p>
              )}
              {deleteUsage.certificatesCount > 0 && (
                <p>
                  {deleteUsage.certificatesCount} issued certificate(s) exist for those courses.
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
