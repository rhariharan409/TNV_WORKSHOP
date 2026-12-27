import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { dataProvider } from '../../lib/dataProvider';
import { exportToCSV } from '../../lib/csvExport';
import {
  isCourseGradeAwaitingFinalExam,
  isCourseGradeNotStarted,
} from '../../lib/gradingUtils.js';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  CourseStudentGrade,
  GradeBand,
  GradingConfig,
  GradingWeights,
} from '../../types/database';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  Award,
  CheckCircle2,
  Download,
  RotateCcw,
  Search,
  Sliders,
  Users,
  XCircle,
  Clock,
  TrendingUp,
} from 'lucide-react';

interface CourseGradesPanelProps {
  courseId: string;
  courseTitle?: string;
}

export const getGradeBadgeVariant = (
  letter: string,
  passed: boolean
): 'success' | 'brand' | 'warning' | 'destructive' | 'outline' => {
  if (letter === 'Not Started') return 'outline';
  if (letter === 'Attend Final Exam') return 'warning';
  if (!passed || letter === 'F') return 'destructive';
  if (letter === 'A+' || letter === 'A') return 'success';
  if (letter === 'B+' || letter === 'B') return 'brand';
  return 'warning';
};

export const CourseGradesPanel: React.FC<CourseGradesPanelProps> = ({
  courseId,
  courseTitle,
}) => {
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [grades, setGrades] = useState<CourseStudentGrade[]>([]);
  const [config, setConfig] = useState<GradingConfig>(() =>
    dataProvider.getDefaultGradingConfig(courseId)
  );
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'passed' | 'failed' | 'provisional' | 'final'
  >('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  // Grading Settings Modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [draftWeights, setDraftWeights] = useState<GradingWeights>({
    exams: 50,
    assignments: 30,
    quizzes: 10,
    attendance: 10,
  });
  const [draftBands, setDraftBands] = useState<GradeBand[]>([]);
  const [draftPassMark, setDraftPassMark] = useState<string>('50');
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const loadData = useCallback(async () => {
    if (!courseId) return;
    setIsLoading(true);
    try {
      const [cfg, gradeRows] = await Promise.all([
        dataProvider.getGradingConfig(courseId),
        dataProvider.getCourseStudentGrades(courseId),
      ]);
      setConfig(cfg);
      setGrades(gradeRows);
    } catch (err: any) {
      showToast(err.message || 'Failed to load course grades.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [courseId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openSettingsModal = () => {
    setDraftWeights({ ...config.weights });
    setDraftBands(config.bands.map((b) => ({ ...b })));
    setDraftPassMark(String(config.pass_mark ?? 50));
    setSettingsError(null);
    setIsSettingsOpen(true);
  };

  const handleResetDefaults = () => {
    const def = dataProvider.getDefaultGradingConfig(courseId);
    setDraftWeights({ ...def.weights });
    setDraftBands(def.bands.map((b) => ({ ...b })));
    setDraftPassMark(String(def.pass_mark));
    setSettingsError(null);
  };

  const weightTotal = useMemo(
    () =>
      Number(draftWeights.exams || 0) +
      Number(draftWeights.assignments || 0) +
      Number(draftWeights.quizzes || 0) +
      Number(draftWeights.attendance || 0),
    [draftWeights]
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);

    if (Math.round(weightTotal * 100) / 100 !== 100) {
      setSettingsError(`Component weights must total 100% (currently ${weightTotal}%).`);
      return;
    }

    const passMarkNum = Number(draftPassMark);
    if (isNaN(passMarkNum) || passMarkNum < 0 || passMarkNum > 100) {
      setSettingsError('Pass mark must be between 0 and 100.');
      return;
    }

    for (const band of draftBands) {
      if (!band.label.trim()) {
        setSettingsError('Every grade band must have a label (e.g. A+, A, F).');
        return;
      }
      if (isNaN(Number(band.min)) || Number(band.min) < 0 || Number(band.min) > 100) {
        setSettingsError(`Minimum score for "${band.label}" must be between 0 and 100.`);
        return;
      }
    }

    setIsSavingSettings(true);
    try {
      await dataProvider.saveGradingConfig(courseId, {
        weights: draftWeights,
        bands: draftBands,
        pass_mark: passMarkNum,
      });
      showToast('Grading settings saved and scores recalculated.', 'success');
      setIsSettingsOpen(false);
      await loadData();
    } catch (err: any) {
      setSettingsError(err.message || 'Failed to save grading settings.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const filteredGrades = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return grades.filter((g) => {
      if (
        q &&
        !g.student_name.toLowerCase().includes(q) &&
        !g.student_email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter === 'passed' && !g.passed) return false;
      if (
        statusFilter === 'failed' &&
        (g.passed || isCourseGradeNotStarted(g) || isCourseGradeAwaitingFinalExam(g))
      ) {
        return false;
      }
      if (statusFilter === 'provisional' && !g.is_provisional) return false;
      if (statusFilter === 'final' && g.is_provisional) return false;
      if (gradeFilter !== 'all' && g.grade_letter !== gradeFilter) return false;
      return true;
    });
  }, [grades, searchTerm, statusFilter, gradeFilter]);

  const summary = useMemo(() => {
    if (grades.length === 0) {
      return { avg: 0, passedCount: 0, finalCount: 0, passRate: 0 };
    }
    const avg =
      Math.round(
        (grades.reduce((sum, g) => sum + Number(g.final_score || 0), 0) / grades.length) * 10
      ) / 10;
    const passedCount = grades.filter((g) => g.passed).length;
    const finalCount = grades.filter((g) => !g.is_provisional).length;
    const passRate = Math.round((passedCount / grades.length) * 100);
    return { avg, passedCount, finalCount, passRate };
  }, [grades]);

  const handleExportCSV = () => {
    const rows = filteredGrades.map((g) => ({
      Student_Name: g.student_name,
      Student_Email: g.student_email,
      Progress_Pct: g.progress_percentage,
      Exam_Pct: g.exam_pct === null ? 'Not configured' : g.exam_pct,
      Assignment_Pct: g.assignment_pct === null ? 'Not configured' : g.assignment_pct,
      Quiz_Pct: g.quiz_pct === null ? 'Not configured' : g.quiz_pct,
      Attendance_Pct: g.attendance_pct === null ? 'Not yet counted' : g.attendance_pct,
      Final_Score: g.final_score,
      Grade_Letter: g.grade_letter,
      Passed: g.passed ? 'YES' : 'NO',
      Status: g.is_provisional ? 'Provisional' : 'Final',
    }));
    const safeCourse = (courseTitle || grades[0]?.course_title || 'Course').replace(/[^a-zA-Z0-9_-]/g, '_');
    exportToCSV(`TNV_Grades_${safeCourse}`, rows);
  };

  const uniqueLetters = useMemo(
    () => Array.from(new Set(config.bands.map((b) => b.label))),
    [config.bands]
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-[#1b6b3a] dark:text-emerald-400" />
            <span>{t('admin.grades.panelTitle')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('admin.grades.panelSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openSettingsModal}
            leftIcon={<Sliders className="w-3.5 h-3.5" />}
          >
            {t('admin.grades.gradingSettingsBtn')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={filteredGrades.length === 0}
            onClick={handleExportCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            {t('admin.paid.exportCsv')}
          </Button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 rounded-2xl border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>{t('admin.grades.kpiEnrolledStudents')}</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{grades.length}</div>
          <p className="text-[11px] text-slate-500">{t('admin.grades.finalizedCount', { count: summary.finalCount })}</p>
        </Card>

        <Card className="p-4 rounded-2xl border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>{t('admin.grades.kpiAverageScore')}</span>
            <TrendingUp className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-[#1b6b3a] dark:text-emerald-400">
            {summary.avg}%
          </div>
          <p className="text-[11px] text-slate-500">{t('admin.grades.weightedScore')}</p>
        </Card>

        <Card className="p-4 rounded-2xl border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>{t('admin.grades.kpiPassingRate')}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {summary.passRate}%
          </div>
          <p className="text-[11px] text-slate-500">
            {t('admin.grades.meetingPassMark', { count: summary.passedCount, passMark: config.pass_mark })}
          </p>
        </Card>

        <Card className="p-4 rounded-2xl border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
            <span>{t('admin.grades.kpiConfiguredWeights')}</span>
            <Sliders className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-snug pt-0.5">
            {t('admin.grades.weightsSummary', {
              exams: config.weights.exams,
              assignments: config.weights.assignments,
              quizzes: config.weights.quizzes,
              attendance: config.weights.attendance,
            })}
          </div>
          <p className="text-[11px] text-slate-500">{t('admin.grades.passMarkLabel', { passMark: config.pass_mark })}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('admin.grades.searchStudentPlaceholder')}
            className="pl-9 text-xs"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          options={[
            { value: 'all', label: t('admin.grades.allStatuses') },
            { value: 'passed', label: t('admin.grades.statusPassedOnly') },
            { value: 'failed', label: t('admin.grades.statusFailedOnly') },
            { value: 'provisional', label: t('admin.grades.statusProvisional') },
            { value: 'final', label: t('admin.grades.statusFinalized') },
          ]}
        />

        <Select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          options={[
            { value: 'all', label: t('admin.grades.allGradeLetters') },
            ...uniqueLetters.map((lbl) => ({ value: lbl, label: t('admin.grades.gradeOption', { letter: lbl }) })),
          ]}
        />
      </div>

      {/* Student Grades Table / Mobile Cards */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800 rounded-2xl">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-slate-500">{t('admin.grades.calculating')}</div>
        ) : filteredGrades.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
              {t('admin.grades.noMatchingTitle')}
            </p>
            <p className="text-xs text-slate-500">
              {t('admin.grades.noMatchingDesc')}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">{t('admin.dashboard.colStudent')}</th>
                    <th className="p-3.5 text-center">{t('admin.dashboard.colProgress')}</th>
                    <th className="p-3.5 text-center">{t('admin.grades.colExam')}</th>
                    <th className="p-3.5 text-center">{t('admin.dashboard.colAssignments')}</th>
                    <th className="p-3.5 text-center">{t('admin.grades.colQuizzes')}</th>
                    <th className="p-3.5 text-center">{t('admin.grades.colAttendance')}</th>
                    <th className="p-3.5 text-center">{t('admin.grades.colFinalScore')}</th>
                    <th className="p-3.5 text-center">{t('admin.grades.colGrade')}</th>
                    <th className="p-3.5 text-right">{t('admin.paid.colStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredGrades.map((row) => (
                    <tr
                      key={row.student_id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="p-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">{row.student_name}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {row.student_email}
                        </p>
                      </td>
                      <td className="p-3.5 text-center font-semibold text-slate-700 dark:text-slate-300">
                        {Math.round(row.progress_percentage)}%
                      </td>
                      <td className="p-3.5 text-center">
                        {row.exam_pct === null ? (
                          <span className="text-slate-400">—</span>
                        ) : isCourseGradeAwaitingFinalExam(row) ? (
                          <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold italic">
                            {t('admin.grades.notAttempted')}
                          </span>
                        ) : (
                          <span className="font-semibold">{row.exam_pct}%</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {row.assignment_pct === null ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <span className="font-semibold">{row.assignment_pct}%</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {row.quiz_pct === null ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <span className="font-semibold">{row.quiz_pct}%</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {row.attendance_pct === null ? (
                          <span className="text-[11px] text-slate-400 italic">{t('admin.grades.notCounted')}</span>
                        ) : (
                          <span className="font-semibold">{row.attendance_pct}%</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center font-black text-slate-900 dark:text-white">
                        {isCourseGradeAwaitingFinalExam(row) ? '—' : `${row.final_score}%`}
                      </td>
                      <td className="p-3.5 text-center">
                        {isCourseGradeAwaitingFinalExam(row) ? (
                          <Badge variant="warning">{t('admin.grades.attendFinalExam')}</Badge>
                        ) : isCourseGradeNotStarted(row) ? (
                          <Badge variant="outline">{t('status.not_started')}</Badge>
                        ) : (
                          <Badge variant={getGradeBadgeVariant(row.grade_letter, row.passed)}>
                            {row.grade_letter}
                          </Badge>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          {isCourseGradeAwaitingFinalExam(row) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Clock className="w-3 h-3" /> {t('admin.grades.finalExamPending')}
                            </span>
                          ) : isCourseGradeNotStarted(row) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              <Clock className="w-3 h-3" /> {t('status.not_started')}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                row.passed
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              }`}
                            >
                              {row.passed ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <XCircle className="w-3 h-3" />
                              )}
                              {row.passed ? t('status.passed') : t('status.failed')}
                            </span>
                          )}
                          {row.is_provisional && !isCourseGradeNotStarted(row) && !isCourseGradeAwaitingFinalExam(row) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Clock className="w-2.5 h-2.5" /> {t('admin.grades.provisional')}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredGrades.map((row) => (
                <div key={row.student_id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {row.student_name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{row.student_email}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCourseGradeAwaitingFinalExam(row) ? (
                        <Badge variant="warning">{t('admin.grades.attendFinalExam')}</Badge>
                      ) : isCourseGradeNotStarted(row) ? (
                        <Badge variant="outline">{t('status.not_started')}</Badge>
                      ) : (
                        <Badge variant={getGradeBadgeVariant(row.grade_letter, row.passed)}>
                          {row.grade_letter} ({row.final_score}%)
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                    <div>
                      <span className="text-slate-400">{t('admin.grades.colExam')}:</span>{' '}
                      <span className="font-bold">
                        {isCourseGradeAwaitingFinalExam(row)
                          ? t('status.pending')
                          : row.exam_pct === null
                          ? '—'
                          : `${row.exam_pct}%`}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">{t('admin.dashboard.colAssignments')}:</span>{' '}
                      <span className="font-bold">
                        {row.assignment_pct === null ? '—' : `${row.assignment_pct}%`}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">{t('admin.grades.colQuizzes')}:</span>{' '}
                      <span className="font-bold">{row.quiz_pct === null ? '—' : `${row.quiz_pct}%`}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">{t('admin.grades.colAttendance')}:</span>{' '}
                      <span className="font-bold">
                        {row.attendance_pct === null ? t('admin.grades.notCounted') : `${row.attendance_pct}%`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      {t('admin.dashboard.colProgress')}: <strong>{Math.round(row.progress_percentage)}%</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isCourseGradeAwaitingFinalExam(row) ? (
                        <Badge variant="warning">{t('admin.grades.finalExamPending')}</Badge>
                      ) : isCourseGradeNotStarted(row) ? (
                        <Badge variant="outline">{t('status.not_started')}</Badge>
                      ) : (
                        <>
                          {row.is_provisional && <Badge variant="warning">{t('admin.grades.provisional')}</Badge>}
                          <Badge variant={row.passed ? 'success' : 'destructive'}>
                            {row.passed ? t('status.passed') : t('status.failed')}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Grading Settings Modal */}
      <Modal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        title={t('admin.grades.modalTitle')}
        description={t('admin.grades.modalDesc')}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveSettings} className="space-y-5">
          {settingsError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
              {settingsError}
            </div>
          )}

          {/* Component Weights */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                {t('admin.grades.componentWeightsTitle')}
              </h4>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                  Math.round(weightTotal * 100) / 100 === 100
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {t('admin.grades.totalPercentLabel', { total: weightTotal })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  {t('admin.grades.examsPct')}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={draftWeights.exams}
                  onChange={(e) =>
                    setDraftWeights({ ...draftWeights, exams: Number(e.target.value) || 0 })
                  }
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  {t('admin.grades.assignmentsPct')}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={draftWeights.assignments}
                  onChange={(e) =>
                    setDraftWeights({ ...draftWeights, assignments: Number(e.target.value) || 0 })
                  }
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  {t('admin.grades.quizzesPct')}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={draftWeights.quizzes}
                  onChange={(e) =>
                    setDraftWeights({ ...draftWeights, quizzes: Number(e.target.value) || 0 })
                  }
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  {t('admin.grades.attendancePct')}
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={draftWeights.attendance}
                  onChange={(e) =>
                    setDraftWeights({ ...draftWeights, attendance: Number(e.target.value) || 0 })
                  }
                  className="text-xs mt-1"
                />
              </div>
            </div>
          </div>

          {/* Pass Mark */}
          <div className="max-w-xs">
            <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200 block mb-1">
              {t('admin.grades.passMarkLabel', { passMark: '%' }).replace('%', '').trim()}
            </label>
            <Input
              type="number"
              min={0}
              max={100}
              value={draftPassMark}
              onChange={(e) => setDraftPassMark(e.target.value)}
              className="text-xs"
            />
          </div>

          {/* Grade Bands */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              {t('admin.grades.gradeBandsTitle')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {draftBands.map((band, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50"
                >
                  <Input
                    value={band.label}
                    onChange={(e) => {
                      const next = [...draftBands];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setDraftBands(next);
                    }}
                    className="w-16 text-xs font-bold h-8"
                    aria-label={`Band ${idx + 1} label`}
                  />
                  <span className="text-[11px] text-slate-400">&ge;</span>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={band.min}
                    onChange={(e) => {
                      const next = [...draftBands];
                      next[idx] = { ...next[idx], min: Number(e.target.value) || 0 };
                      setDraftBands(next);
                    }}
                    className="text-xs h-8"
                    aria-label={`Band ${band.label} min score`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetDefaults}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              {t('admin.grades.resetDefaultsBtn')}
            </Button>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsSettingsOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSavingSettings}
                disabled={Math.round(weightTotal * 100) / 100 !== 100}
              >
                {t('admin.grades.saveSettingsBtn')}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
