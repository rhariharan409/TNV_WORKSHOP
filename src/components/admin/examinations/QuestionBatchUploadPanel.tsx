import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  Edit2,
  FileSpreadsheet,
  SkipForward,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { useLanguage } from '../../../context/LanguageContext';
import {
  ParsedQuestionRow,
  downloadQuestionCSVTemplate,
  downloadQuestionErrorsCSV,
  downloadQuestionExcelTemplate,
  parseQuestionsFile,
  validateQuestionRows,
} from '../../../lib/csvQuestionParser';

interface QuestionBatchUploadPanelProps {
  importMode: 'replace' | 'append';
  onImportModeChange: (mode: 'replace' | 'append') => void;
  onImportValid: (validRows: ParsedQuestionRow[]) => Promise<void> | void;
  isImporting: boolean;
  templatePrefix?: string;
  importButtonLabel?: string;
  radioGroupName?: string;
  onRowsChange?: (rows: ParsedQuestionRow[]) => void;
}

export const QuestionBatchUploadPanel: React.FC<QuestionBatchUploadPanelProps> = ({
  importMode,
  onImportModeChange,
  onImportValid,
  isImporting,
  templatePrefix = 'TNV_Exam_Questions_Template',
  importButtonLabel,
  radioGroupName = 'batchQuestionImportMode',
  onRowsChange,
}) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedQuestionRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'errors'>('all');

  // Inline row editor state
  const [editingRowNum, setEditingRowNum] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<{
    question: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_raw: string;
    marks: string;
  } | null>(null);

  const updateRows = (nextRows: ParsedQuestionRow[]) => {
    setRows(nextRows);
    onRowsChange?.(nextRows);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setEditingRowNum(null);
    setEditDraft(null);
    setFilterMode('all');
    setFileName(file.name);
    setIsParsing(true);

    try {
      const parsed = await parseQuestionsFile(file);
      if (parsed.length === 0) {
        setUploadError('The file appears to be empty or contains only the header row.');
        updateRows([]);
      } else {
        updateRows(parsed);
      }
    } catch (err: any) {
      setUploadError(err.message || 'Failed to parse uploaded file.');
      updateRows([]);
    } finally {
      setIsParsing(false);
      // Allow re-selecting the same file after fixing locally
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleStartEdit = (row: ParsedQuestionRow) => {
    setEditingRowNum(row.rowNum);
    setEditDraft({
      question: row.question,
      option_a: row.option_a,
      option_b: row.option_b,
      option_c: row.option_c,
      option_d: row.option_d,
      correct_raw: row.correct_raw,
      marks: String(row.marks || 2),
    });
  };

  const handleSaveEdit = (rowNum: number) => {
    if (!editDraft) return;
    const updated = rows.map((r) =>
      r.rowNum === rowNum
        ? {
            ...r,
            question: editDraft.question,
            option_a: editDraft.option_a,
            option_b: editDraft.option_b,
            option_c: editDraft.option_c,
            option_d: editDraft.option_d,
            correct_raw: editDraft.correct_raw,
            marks: parseInt(editDraft.marks, 10) || 2,
            skipped: false,
          }
        : r
    );
    updateRows(validateQuestionRows(updated));
    setEditingRowNum(null);
    setEditDraft(null);
  };

  const handleToggleSkip = (rowNum: number) => {
    const updated = rows.map((r) =>
      r.rowNum === rowNum ? { ...r, skipped: !r.skipped } : r
    );
    updateRows(updated);
  };

  const handleSkipAllInvalid = () => {
    const updated = rows.map((r) => (!r.isValid ? { ...r, skipped: true } : r));
    updateRows(updated);
  };

  const stats = useMemo(() => {
    const valid = rows.filter((r) => r.isValid && !r.skipped);
    const invalid = rows.filter((r) => !r.isValid);
    const skipped = rows.filter((r) => r.skipped);
    return { valid, invalid, skipped };
  }, [rows]);

  const displayedRows = useMemo(() => {
    if (filterMode === 'errors') {
      return rows.filter((r) => !r.isValid);
    }
    return rows;
  }, [rows, filterMode]);

  const handleImportClick = async () => {
    if (stats.valid.length === 0) return;
    await onImportValid(stats.valid);
    updateRows([]);
    setFileName('');
    setUploadError(null);
  };

  return (
    <div className="space-y-4">
      {/* Guidelines & Template Downloads */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400" />
              <span>{t('admin.qBatch.heading')}</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {t('admin.qBatch.columnsPrefix')}{' '}
              <code className="font-mono bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-[10px]">
                question, option_a, option_b, option_c, option_d, correct, marks
              </code>
            </p>
            <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
              {t('admin.qBatch.acceptHint')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => downloadQuestionCSVTemplate(`${templatePrefix}.csv`)}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              className="font-bold text-xs"
            >
              {t('admin.qBatch.downloadCsvBtn')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void downloadQuestionExcelTemplate(`${templatePrefix}.xlsx`)}
              leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
              className="font-bold text-xs"
            >
              {t('admin.qBatch.downloadExcelBtn')}
            </Button>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isParsing}
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<Upload className="w-3.5 h-3.5" />}
          >
            {t('admin.qBatch.selectFileBtn')}
          </Button>
          {fileName && !uploadError && (
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
              {t('admin.qBatch.rowsParsed', { file: fileName, count: rows.length })}
            </span>
          )}
        </div>

        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Import Mode: Replace vs Append */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <span className="font-bold text-slate-800 dark:text-slate-200">{t('admin.qBatch.importModeLabel')}</span>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-emerald-700 dark:text-emerald-400">
            <input
              type="radio"
              name={radioGroupName}
              checked={importMode === 'replace'}
              onChange={() => onImportModeChange('replace')}
              className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>{t('admin.qBatch.replaceMode')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600 dark:text-slate-400">
            <input
              type="radio"
              name={radioGroupName}
              checked={importMode === 'append'}
              onChange={() => onImportModeChange('append')}
              className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>{t('admin.qBatch.appendMode')}</span>
          </label>
        </div>
      </div>

      {/* Preview Table with Row-Level Validation, Fix, Skip & Error Download */}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {t('admin.qBatch.previewReady', { count: stats.valid.length })}
              </span>
              {stats.invalid.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                  {t('admin.qBatch.errorsCount', { count: stats.invalid.length })}
                </span>
              )}
              {stats.skipped.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                  {t('admin.qBatch.skippedCount', { count: stats.skipped.length })}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {stats.invalid.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setFilterMode(filterMode === 'all' ? 'errors' : 'all')}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {filterMode === 'all'
                      ? t('admin.qBatch.showErrorsOnly', { count: stats.invalid.length })
                      : t('admin.qBatch.showAllRows', { count: rows.length })}
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSkipAllInvalid}
                    className="text-[11px]"
                  >
                    {t('admin.qBatch.skipInvalidBtn')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadQuestionErrorsCSV(rows)}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    className="text-[11px] text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                  >
                    {t('admin.qBatch.downloadErrorsBtn')}
                  </Button>
                </>
              )}

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleImportClick}
                isLoading={isImporting}
                disabled={stats.valid.length === 0}
                leftIcon={<Check className="w-3.5 h-3.5" />}
              >
                {importButtonLabel || t('admin.qBatch.importValidBtn', { count: stats.valid.length })}
              </Button>
            </div>
          </div>

          <div className="max-h-72 border border-slate-200 dark:border-slate-700 rounded-xl overflow-auto text-xs">
            <table className="w-full text-left text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                <tr>
                  <th className="p-2">{t('admin.qBatch.colRow')}</th>
                  <th className="p-2">{t('admin.qBatch.colQuestion')}</th>
                  <th className="p-2">{t('admin.qBatch.colOptions')}</th>
                  <th className="p-2 text-center">{t('admin.qBatch.colCorrect')}</th>
                  <th className="p-2 text-center">{t('admin.qBatch.colMarks')}</th>
                  <th className="p-2">{t('admin.qBatch.colStatus')}</th>
                  <th className="p-2 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedRows.map((row) => {
                  const isEditingThis = editingRowNum === row.rowNum && editDraft !== null;
                  return (
                    <React.Fragment key={row.rowNum}>
                      <tr
                        className={
                          row.skipped
                            ? 'bg-slate-100/70 dark:bg-slate-800/40 opacity-60'
                            : row.isValid
                            ? ''
                            : 'bg-rose-50/60 dark:bg-rose-950/25'
                        }
                      >
                        <td className="p-2 font-mono font-bold text-slate-400">#{row.rowNum}</td>
                        <td className="p-2 font-semibold max-w-[180px] truncate" title={row.question}>
                          {row.question || <span className="italic text-rose-500">{t('admin.qBatch.missing')}</span>}
                        </td>
                        <td className="p-2 text-[11px] max-w-[200px] truncate text-slate-500">
                          A: {row.option_a || '—'} | B: {row.option_b || '—'} | C: {row.option_c || '—'} | D:{' '}
                          {row.option_d || '—'}
                        </td>
                        <td className="p-2 font-bold text-center whitespace-nowrap">
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {row.correct_raw || '—'}
                          </span>
                          {row.isValid && (
                            <span className="text-[10px] text-slate-400 font-normal ml-1">
                              ({String.fromCharCode(65 + row.correct_option_index)})
                            </span>
                          )}
                        </td>
                        <td className="p-2 text-center">{row.marks}</td>
                        <td className="p-2 max-w-[210px]">
                          {row.skipped ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                              {t('admin.qBatch.skipped')}
                            </span>
                          ) : row.isValid ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {t('admin.qBatch.valid')}
                            </span>
                          ) : (
                            <span
                              className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                              title={row.error}
                            >
                              {row.error || t('admin.qBatch.invalid')}
                            </span>
                          )}
                        </td>
                        <td className="p-2 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() =>
                              isEditingThis ? setEditingRowNum(null) : handleStartEdit(row)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                            title={t('admin.qBatch.titleFixInline')}
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{t('admin.qBatch.fixBtn')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleSkip(row.rowNum)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                            title={row.skipped ? t('admin.qBatch.includeBtn') : t('admin.qBatch.skipBtn')}
                          >
                            <SkipForward className="w-3 h-3" />
                            <span>{row.skipped ? t('admin.qBatch.includeBtn') : t('admin.qBatch.skipBtn')}</span>
                          </button>
                        </td>
                      </tr>

                      {isEditingThis && editDraft && (
                        <tr className="bg-amber-50/60 dark:bg-slate-900/90">
                          <td colSpan={7} className="p-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              <div className="sm:col-span-2 lg:col-span-4">
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.qBatch.colQuestion')}
                                </label>
                                <Input
                                  value={editDraft.question}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, question: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.exams.optionA')}
                                </label>
                                <Input
                                  value={editDraft.option_a}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, option_a: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.exams.optionB')}
                                </label>
                                <Input
                                  value={editDraft.option_b}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, option_b: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.exams.optionC')}
                                </label>
                                <Input
                                  value={editDraft.option_c}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, option_c: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.exams.optionD')}
                                </label>
                                <Input
                                  value={editDraft.option_d}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, option_d: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.qBatch.correctInputLabel')}
                                </label>
                                <Input
                                  value={editDraft.correct_raw}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, correct_raw: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold uppercase text-slate-500">
                                  {t('admin.qBatch.colMarks')}
                                </label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={editDraft.marks}
                                  onChange={(ev) =>
                                    setEditDraft({ ...editDraft, marks: ev.target.value })
                                  }
                                  className="text-xs h-8"
                                />
                              </div>
                              <div className="sm:col-span-2 flex items-end justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setEditingRowNum(null);
                                    setEditDraft(null);
                                  }}
                                  leftIcon={<X className="w-3.5 h-3.5" />}
                                >
                                  {t('common.cancel')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleSaveEdit(row.rowNum)}
                                  leftIcon={<Check className="w-3.5 h-3.5" />}
                                >
                                  {t('admin.qBatch.saveFixBtn')}
                                </Button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
