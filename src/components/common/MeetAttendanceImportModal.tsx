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
      title="Import Google Meet Attendance"
      description={
        session
          ? `Match Google Meet CSV or Excel report against students enrolled in "${session.title}".`
          : 'Select a live session first.'
      }
      maxWidth="xl"
    >
      <div className="space-y-4 text-xs">
        {/* Template Download & Formatting Instructions */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="text-[11px] text-slate-600 dark:text-slate-300">
            <span className="font-bold">Template Format:</span> Required:{' '}
            <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700">Email</code>. Optional:{' '}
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
              Download CSV Template
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => downloadMeetAttendanceExcelTemplate()}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download Excel Template
            </Button>
          </div>
        </div>

        {/* Upload Area */}
        <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[#1b6b3a] transition-colors cursor-pointer">
          <FileSpreadsheet className="w-8 h-8 text-[#1b6b3a] mb-2" />
          <span className="font-bold text-slate-800 dark:text-white">
            {isParsing
              ? 'Parsing Meet attendance report...'
              : fileName
              ? `Loaded: ${fileName} (click to replace)`
              : 'Upload Google Meet CSV or Excel (.xlsx)'}
          </span>
          <span className="text-[11px] text-slate-500 mt-1">
            Matches participants by Email against enrolled students (max 5 MB). Legacy .xls files should be saved as .xlsx.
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
                  Total Participants
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-white">
                  {parseResult.totalRows}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                  Matched Students
                </span>
                <span className="text-lg font-black text-emerald-800 dark:text-emerald-300">
                  {parseResult.matched.length}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
                  Row Errors &amp; Unmatched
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
                  <span>Matched Enrolled Students ({parseResult.matched.length})</span>
                </h4>
                <span className="text-[11px] text-slate-400">
                  Review or adjust status before saving
                </span>
              </div>

              {parseResult.matched.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 text-center">
                  No uploaded participant emails matched enrolled students in this course.
                </div>
              ) : (
                <div className="max-h-56 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-500 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Student</th>
                        <th className="py-2 px-3">Meet Email</th>
                        <th className="py-2 px-3">Duration / Joined</th>
                        <th className="py-2 px-3 text-right">Status to Save</th>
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
                                <option value="present">Present</option>
                                <option value="late">Late</option>
                                <option value="absent">Absent</option>
                                <option value="excused">Excused</option>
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
                  <span>Row-Wise Errors &amp; Unmatched Rows ({parseResult.unmatched.length} — skipped on save)</span>
                </h4>
                <div className="max-h-40 overflow-auto rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-amber-100/60 dark:bg-amber-950/50 text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Row</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Reason</th>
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
            <span>{enrolledStudents.length} enrolled students eligible for matching</span>
            {parseResult && parseResult.matched.length > 0 && (
              <StatusBadge status="present" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose}>
              Cancel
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
              Save {parseResult ? `${parseResult.matched.length} Matched` : 'Attendance'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
