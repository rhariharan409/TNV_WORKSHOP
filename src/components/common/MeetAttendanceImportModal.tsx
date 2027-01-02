import React, { useState } from 'react';
import {
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Users,
  XCircle,
  Download,
} from 'lucide-react';
import { AttendanceStatus, LiveSession, Profile } from '../../types/database';
import {
  MatchedMeetAttendanceRow,
  MeetAttendanceParseResult,
  parseAndMatchMeetAttendanceFile,
  downloadMeetAttendanceCSVTemplate,
  downloadMeetAttendanceExcelTemplate,
} from '../../lib/meetAttendanceParser';
import { dataProvider } from '../../lib/dataProvider';
import { useLanguage } from '../../context/LanguageContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';

interface MeetAttendanceImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: LiveSession | null;
  enrolledStudents: Profile[];
  onImported: () => Promise<void> | void;
}

export const MeetAttendanceImportModal: React.FC<MeetAttendanceImportModalProps> = ({
  isOpen,
  onClose,
  session,
  enrolledStudents,
  onImported,
}) => {
  const { t } = useLanguage();
  const [fileName, setFileName] = useState<string>('');
  const [parseResult, setParseResult] = useState<MeetAttendanceParseResult | null>(null);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, AttendanceStatus>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const resetState = () => {
    setFileName('');
    setParseResult(null);
    setStatusOverrides({});
    setErrorMsg(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setIsParsing(true);
    setFileName(file.name);

    try {
      const result = await parseAndMatchMeetAttendanceFile(file, enrolledStudents, session);
      const initialOverrides: Record<string, AttendanceStatus> = {};
      result.matched.forEach((m) => {
        initialOverrides[m.student.id] = m.suggestedStatus;
      });
      setStatusOverrides(initialOverrides);
      setParseResult(result);
    } catch (err: any) {
      setParseResult(null);
      setErrorMsg(err?.message || 'Failed to parse Meet attendance file');
    } finally {
      setIsParsing(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (!session || !parseResult || parseResult.matched.length === 0) return;

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await dataProvider.importMeetAttendance(
        session.id,
        parseResult.matched.map((row: MatchedMeetAttendanceRow) => ({
          student_id: row.student.id,
          status: statusOverrides[row.student.id] || row.suggestedStatus,
          durationMinutes: row.durationMinutes,
          joinedTimeLabel: row.joinedTimeLabel,
        }))
      );
      await onImported();
      handleClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save imported attendance');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('shared.meetImport.modalTitle')}
      description={
        session
          ? t('shared.meetImport.modalDesc', { session: session.title })
          : t('shared.meetImport.selectSessionFirst')
      }
      maxWidth="xl"
    >
      <div className="space-y-4 text-xs">
        {/* Template Download & Formatting Instructions */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="text-[11px] text-slate-600 dark:text-slate-300">
            <span className="font-bold">{t('shared.meetImport.templateFormat')}</span> {t('shared.meetImport.requiredLabel')}{' '}
            <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700">Email</code>. {t('shared.meetImport.optionalLabel')}{' '}
            <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700">Participant Name</code>,{' '}
            <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700">Duration</code>,{' '}
            <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700">Time Joined</code>.
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => downloadMeetAttendanceCSVTemplate()}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              {t('shared.meetImport.downloadCsvTemplate')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => downloadMeetAttendanceExcelTemplate()}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              {t('shared.meetImport.downloadExcelTemplate')}
            </Button>
          </div>
        </div>

        {/* Upload Area */}
        <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[#1b6b3a] transition-colors cursor-pointer">
          <FileSpreadsheet className="w-8 h-8 text-[#1b6b3a] mb-2" />
          <span className="font-bold text-slate-800 dark:text-white">
            {isParsing
              ? t('shared.meetImport.parsing')
              : fileName
              ? t('shared.meetImport.loadedFile', { file: fileName })
              : t('shared.meetImport.uploadPrompt')}
          </span>
          <span className="text-[11px] text-slate-500 mt-1">
            {t('shared.meetImport.uploadHint')}
          </span>
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {parseResult && (
          <div className="space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  {t('shared.meetImport.totalParticipants')}
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-white">
                  {parseResult.totalRows}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                  {t('shared.meetImport.matchedStudents')}
                </span>
                <span className="text-lg font-black text-emerald-800 dark:text-emerald-300">
                  {parseResult.matched.length}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
                  {t('shared.meetImport.unmatchedRows')}
                </span>
                <span className="text-lg font-black text-amber-800 dark:text-amber-300">
                  {parseResult.unmatched.length}
                </span>
              </div>
            </div>

            {/* Matched Rows Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{t('shared.meetImport.matchedHeading', { count: parseResult.matched.length })}</span>
                </h4>
                <span className="text-[11px] text-slate-400">
                  {t('shared.meetImport.reviewAdjustHint')}
                </span>
              </div>

              {parseResult.matched.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 text-center">
                  {t('shared.meetImport.noneMatched')}
                </div>
              ) : (
                <div className="max-h-56 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-500 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">{t('common.student')}</th>
                        <th className="py-2 px-3">{t('shared.meetImport.colMeetEmail')}</th>
                        <th className="py-2 px-3">{t('shared.meetImport.colDurationJoined')}</th>
                        <th className="py-2 px-3 text-right">{t('shared.meetImport.colStatusToSave')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parseResult.matched.map((row) => {
                        const chosen = statusOverrides[row.student.id] || row.suggestedStatus;
                        return (
                          <tr key={row.student.id}>
                            <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">
                              {row.student.full_name || row.participantName}
                            </td>
                            <td className="py-2 px-3 text-slate-500">{row.email}</td>
                            <td className="py-2 px-3 text-slate-500">
                              {row.durationLabel || (row.durationMinutes !== null ? `${row.durationMinutes} min` : '—')}
                              {row.joinedTimeLabel ? ` (${row.joinedTimeLabel})` : ''}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <select
                                value={chosen}
                                onChange={(e) =>
                                  setStatusOverrides((prev) => ({
                                    ...prev,
                                    [row.student.id]: e.target.value as AttendanceStatus,
                                  }))
                                }
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-200"
                              >
                                <option value="present">{t('instructor.attendance.present')}</option>
                                <option value="late">{t('instructor.attendance.late')}</option>
                                <option value="absent">{t('instructor.attendance.absent')}</option>
                                <option value="excused">{t('instructor.attendance.excused')}</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Unmatched & Invalid Rows Preview (Row-wise Errors) */}
            {parseResult.unmatched.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>{t('shared.meetImport.unmatchedHeading', { count: parseResult.unmatched.length })}</span>
                </h4>
                <div className="max-h-40 overflow-auto rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-amber-100/60 dark:bg-amber-950/50 text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">{t('shared.meetImport.colRow')}</th>
                        <th className="py-2 px-3">{t('shared.meetImport.colName')}</th>
                        <th className="py-2 px-3">{t('shared.meetImport.colEmail')}</th>
                        <th className="py-2 px-3">{t('shared.meetImport.colReason')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-200/50 dark:divide-amber-900/40">
                      {parseResult.unmatched.map((u) => (
                        <tr key={`${u.rowNumber}-${u.email}`}>
                          <td className="py-1.5 px-3 text-slate-500">#{u.rowNumber}</td>
                          <td className="py-1.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {u.participantName}
                          </td>
                          <td className="py-1.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {u.email}
                          </td>
                          <td className="py-1.5 px-3 text-amber-700 dark:text-amber-300">{u.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Users className="w-3.5 h-3.5" />
            <span>{t('shared.meetImport.eligibleCount', { count: enrolledStudents.length })}</span>
            {parseResult && parseResult.matched.length > 0 && (
              <StatusBadge status="present" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!session || !parseResult || parseResult.matched.length === 0}
              isLoading={isSaving}
              onClick={handleSave}
              leftIcon={<Upload className="w-3.5 h-3.5" />}
            >
              {parseResult
                ? t('shared.meetImport.saveMatched', { count: parseResult.matched.length })
                : t('shared.meetImport.saveAttendance')}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
