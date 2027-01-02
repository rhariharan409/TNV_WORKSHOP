import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  applyExistingEmailsToParsedRows,
  BulkStudentExecutionResultItem,
  BulkStudentParseResult,
  downloadBulkStudentCSVTemplate,
  downloadBulkStudentExcelTemplate,
  downloadFailedStudentsCSV,
  parseAndValidateBulkStudentMatrix,
  readBulkStudentFileToMatrix,
} from '../../../lib/bulkStudentParser';
import { dataProvider } from '../../../lib/dataProvider';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { FORM_BUTTON_GROUP_CLASS } from '../../ui/formStyles';

interface BulkAddStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: () => Promise<void> | void;
}

type PreviewFilter = 'all' | 'valid' | 'invalid';

export const BulkAddStudentsModal: React.FC<BulkAddStudentsModalProps> = ({
  isOpen,
  onClose,
  onCompleted,
}) => {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string>('');
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<BulkStudentParseResult | null>(null);
  const [previewFilter, setPreviewFilter] = useState<PreviewFilter>('all');

  const [executionSummary, setExecutionSummary] = useState<{
    added: BulkStudentExecutionResultItem[];
    failed: BulkStudentExecutionResultItem[];
  } | null>(null);

  const resetModalState = () => {
    setFileName('');
    setParseError(null);
    setParsedResult(null);
    setPreviewFilter('all');
    setExecutionSummary(null);
    setIsParsing(false);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetModalState();
    onClose();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFileName(file.name);
    setParseError(null);
    setParsedResult(null);
    setExecutionSummary(null);
    setIsParsing(true);

    try {
      const matrix = await readBulkStudentFileToMatrix(file);
      const initialParsed = parseAndValidateBulkStudentMatrix(matrix);

      // Verify which valid emails already exist in Auth / Profiles (never overwrite)
      const emailsToCheck = initialParsed.validRows.map((r) => r.email);
      const existingEmails =
        emailsToCheck.length > 0 ? await dataProvider.checkExistingStudentEmails(emailsToCheck) : [];

      const finalized = applyExistingEmailsToParsedRows(initialParsed, existingEmails);
      setParsedResult(finalized);
    } catch (err: any) {
      const msg = err?.message || 'Failed to parse student file.';
      setParseError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsParsing(false);
    }
  };

  const filteredPreviewRows = useMemo(() => {
    if (!parsedResult) return [];
    if (previewFilter === 'valid') return parsedResult.validRows;
    if (previewFilter === 'invalid') return parsedResult.invalidRows;
    return parsedResult.rows;
  }, [parsedResult, previewFilter]);

  const handleProcessValidRows = async () => {
    if (!parsedResult || parsedResult.validRows.length === 0) return;
    setIsSubmitting(true);
    setParseError(null);

    try {
      const serverRes = await dataProvider.bulkCreateStudentsViaEdgeFunction(
        parsedResult.validRows.map((r) => ({
          rowNumber: r.rowNumber,
          fullName: r.fullName,
          email: r.email,
          phone: r.phone,
          collegeName: r.collegeName,
          department: r.department,
          yearOfStudy: r.yearOfStudy,
        }))
      );

      // Combine pre-validation failures + any server-side failures for complete auditability
      const preValidationFailed: BulkStudentExecutionResultItem[] = parsedResult.invalidRows.map(
        (r) => ({
          rowNumber: r.rowNumber,
          fullName: r.fullName,
          email: r.email,
          phone: r.phone,
          collegeName: r.collegeName,
          department: r.department,
          yearOfStudy: r.yearOfStudy,
          status: 'failed',
          reason: r.reason || t('admin.bulkAdd.reasonFallback'),
        })
      );

      const combinedFailed = [...preValidationFailed, ...serverRes.failed].sort(
        (a, b) => a.rowNumber - b.rowNumber
      );

      setExecutionSummary({
        added: serverRes.added,
        failed: combinedFailed,
      });

      if (serverRes.addedCount > 0 && combinedFailed.length === 0) {
        showToast(t('admin.bulkAdd.toastAllSuccess', { count: serverRes.addedCount }), 'success', 5000);
      } else if (serverRes.addedCount > 0) {
        showToast(
          t('admin.bulkAdd.toastPartialSuccess', { added: serverRes.addedCount, failed: combinedFailed.length }),
          'warning',
          6000
        );
      } else {
        showToast(
          t('admin.bulkAdd.toastNoneAdded', { failed: combinedFailed.length }),
          'warning',
          6000
        );
      }

      if (serverRes.addedCount > 0 && onCompleted) {
        await onCompleted();
      }
    } catch (err: any) {
      const msg = err?.message || t('admin.bulkAdd.toastFailed');
      setParseError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('admin.bulkStudents.title')}
      description={t('admin.bulkStudents.desc')}
      maxWidth="4xl"
      footer={
        <div className={`${FORM_BUTTON_GROUP_CLASS} w-full justify-between`}>
          <div>
            {(parsedResult || executionSummary) && (
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={isSubmitting}
                onClick={resetModalState}
                leftIcon={<RotateCcw className="w-4 h-4" />}
              >
                {t('admin.bulkStudents.uploadAnother')}
              </Button>
            )}
          </div>

          <div className={FORM_BUTTON_GROUP_CLASS}>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isSubmitting}
              onClick={handleClose}
            >
              {t('common.close')}
            </Button>

            {parsedResult && !executionSummary && (
              <Button
                type="button"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                disabled={parsedResult.validRows.length === 0 || isSubmitting}
                onClick={handleProcessValidRows}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                {t('admin.bulkStudents.createBtn', { count: parsedResult.validRows.length })}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        {/* Step 1: Download Template & Upload Roster */}
        {!executionSummary && (
          <div className="p-4 rounded-2xl border border-[#1b6b3a]/25 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-800/60 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400" />
                  <span>{t('admin.bulkStudents.step1Title')}</span>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {t('admin.bulkStudents.step1Desc')}
                </p>
              </div>

              <div className={FORM_BUTTON_GROUP_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadBulkStudentCSVTemplate()}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  {t('admin.bulkStudents.downloadCsv')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void downloadBulkStudentExcelTemplate()}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  {t('admin.bulkStudents.downloadExcel')}
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#1b6b3a]/15 dark:border-emerald-800/40">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                {fileName ? (
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {t('admin.bulkStudents.selectedFile', { name: fileName })}
                  </span>
                ) : (
                  <span>{t('admin.bulkStudents.supportedFormats')}</span>
                )}
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  isLoading={isParsing}
                  disabled={isParsing || isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<Upload className="w-4 h-4" />}
                >
                  {isParsing
                    ? t('admin.bulkStudents.validating')
                    : fileName
                    ? t('admin.bulkStudents.chooseDifferent')
                    : t('admin.bulkStudents.uploadFile')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {parseError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-start gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Step 2: Validation Preview Table */}
        {parsedResult && !executionSummary && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  {t('admin.bulkStudents.totalParsed')}
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  {parsedResult.totalRows}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                  {t('admin.bulkStudents.validReady')}
                </span>
                <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                  {parsedResult.validRows.length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                  {t('admin.bulkStudents.invalidExists')}
                </span>
                <span className="text-xl font-black text-rose-700 dark:text-rose-300">
                  {parsedResult.invalidRows.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t('admin.bulkStudents.step2Title')}
              </span>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: t('admin.bulkStudents.tabAll', { count: parsedResult.totalRows }) },
                    { key: 'valid', label: t('admin.bulkStudents.tabReady', { count: parsedResult.validRows.length }) },
                    { key: 'invalid', label: t('admin.bulkStudents.tabIssues', { count: parsedResult.invalidRows.length }) },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPreviewFilter(tab.key)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-colors ${
                      previewFilter === tab.key
                        ? 'bg-[#1b6b3a] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold text-[10px] uppercase sticky top-0 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">{t('admin.bulkStudents.colRow')}</th>
                    <th className="py-2.5 px-3">{t('admin.bulkStudents.colFullName')}</th>
                    <th className="py-2.5 px-3">{t('admin.bulkStudents.colEmail')}</th>
                    <th className="py-2.5 px-3">{t('admin.bulkStudents.colCollegeDept')}</th>
                    <th className="py-2.5 px-3">{t('admin.bulkStudents.colValidation')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPreviewRows.map((r) => (
                    <tr
                      key={`${r.rowNumber}-${r.email}`}
                      className={
                        r.status === 'invalid'
                          ? 'bg-rose-50/40 dark:bg-rose-950/15'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="py-2 px-3 font-mono text-slate-500">#{r.rowNumber}</td>
                      <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">
                        {r.fullName || <span className="text-rose-500 italic">{t('admin.bulkStudents.missing')}</span>}
                      </td>
                      <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                        {r.email || <span className="text-rose-500 italic">{t('admin.bulkStudents.missing')}</span>}
                      </td>
                      <td className="py-2 px-3 text-slate-500 truncate max-w-[160px]">
                        {[r.collegeName, r.department].filter(Boolean).join(' • ') || '—'}
                      </td>
                      <td className="py-2 px-3">
                        {r.status === 'valid' ? (
                          <Badge variant="success" className="text-[10px]">
                            {t('admin.bulkStudents.ready')}
                          </Badge>
                        ) : (
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            {r.reason}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Step 3: Post-Processing Execution Summary + Failed CSV Download */}
        {executionSummary && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                    {t('admin.bulkStudents.studentsAdded')}
                  </span>
                  <span className="text-2xl font-black text-emerald-700 dark:text-emerald-200">
                    {executionSummary.added.length}
                  </span>
                </div>
                <CheckCircle2 className="w-8 h-8 text-emerald-600 opacity-80" />
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                    {t('admin.bulkStudents.failedSkipped')}
                  </span>
                  <span className="text-2xl font-black text-rose-700 dark:text-rose-200">
                    {executionSummary.failed.length}
                  </span>
                </div>
                {executionSummary.failed.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadFailedStudentsCSV(executionSummary.failed)}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    className="border-rose-300 text-rose-700 hover:bg-rose-100"
                  >
                    {t('admin.bulkStudents.downloadFailedCsv')}
                  </Button>
                )}
              </div>
            </div>

            {executionSummary.added.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                  {t('admin.bulkStudents.addedAccounts', { count: executionSummary.added.length })}
                </h5>
                <div className="border border-emerald-200 dark:border-emerald-900 rounded-xl max-h-40 overflow-y-auto divide-y divide-emerald-100 dark:divide-emerald-900/50 bg-white dark:bg-slate-900">
                  {executionSummary.added.map((row) => (
                    <div key={row.userId || row.email} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        #{row.rowNumber} {row.fullName}
                      </span>
                      <span className="text-slate-500">{row.email}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {executionSummary.failed.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="font-bold text-rose-700 dark:text-rose-400 text-xs">
                  {t('admin.bulkStudents.failedRowsTitle', { count: executionSummary.failed.length })}
                </h5>
                <div className="border border-rose-200 dark:border-rose-900 rounded-xl max-h-48 overflow-y-auto divide-y divide-rose-100 dark:divide-rose-900/50 bg-white dark:bg-slate-900">
                  {executionSummary.failed.map((row, idx) => (
                    <div key={`${row.rowNumber}-${idx}`} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {t('admin.bulkStudents.colRow')} #{row.rowNumber}: {row.fullName || '—'}
                        </span>{' '}
                        <span className="text-slate-500">({row.email || t('admin.bulkStudents.missing')})</span>
                      </div>
                      <span className="text-rose-700 dark:text-rose-300 font-semibold">
                        {row.reason}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
