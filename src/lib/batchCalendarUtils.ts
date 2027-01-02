import { parseIcsEvents } from './batchIcs.js';
import type { BatchItemKind } from '../types/database';

export interface BatchScheduleWizardRow {
  tempId: string;
  kind: BatchItemKind;
  ref_id?: string | null;
  title: string;
  opens_at: string;
  closes_at?: string | null;
  credits_max: number;
  is_mandatory: boolean;
  meeting_link?: string | null;
  alreadyExists?: boolean;
}

export interface BatchAutoScheduleWizardInput {
  startsOnIso: string;
  endsOnIso?: string | null;
  weeksCount: number;
  classDays: string[];
  classStartTime24: string;
  liveDurationMinutes: number;
  modules: Array<{
    id: string;
    title: string;
    sessions?: Array<{ id: string; title: string }>;
  }>;
  lessonReleaseEveryDays: number;
  lessonReleaseTime24: string;
  liveCredits: number;
  assignmentAfterModule: boolean;
  assignmentDueDays: number;
  assignmentCredits: number;
  finalExamOpensIso?: string | null;
  finalExamClosesIso?: string | null;
  finalExamCredits: number;
  defaultMeetingLink?: string | null;
  existingItems?: Array<{
    kind: string;
    ref_id?: string | null;
    title: string;
    opens_at: string;
  }>;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function combineDateAndTime(baseDate: Date, time24: string): Date {
  const [h, m] = (time24 || '09:00').split(':').map((n) => parseInt(n, 10) || 0);
  const next = new Date(baseDate);
  next.setHours(h, m, 0, 0);
  return next;
}

function isDuplicateScheduleItem(
  candidate: { kind: string; ref_id?: string | null; title: string; opens_at: string },
  existing: Array<{ kind: string; ref_id?: string | null; title: string; opens_at: string }>
): boolean {
  const candMs = new Date(candidate.opens_at).getTime();
  return existing.some((ex) => {
    if (ex.kind !== candidate.kind) return false;
    if (new Date(ex.opens_at).getTime() !== candMs) return false;
    if (candidate.ref_id && ex.ref_id && candidate.ref_id === ex.ref_id) return true;
    return ex.title.trim().toLowerCase() === candidate.title.trim().toLowerCase();
  });
}

export function generateBatchWizardSchedulePreview(
  input: BatchAutoScheduleWizardInput
): BatchScheduleWizardRow[] {
  const start = new Date(input.startsOnIso);
  if (Number.isNaN(start.getTime())) return [];

  const existing = input.existingItems || [];
  const rows: BatchScheduleWizardRow[] = [];
  const pushRow = (row: Omit<BatchScheduleWizardRow, 'alreadyExists'>) => {
    rows.push({
      ...row,
      alreadyExists: isDuplicateScheduleItem(row, existing),
    });
  };

  // 1. Lesson releases (every N days at lessonReleaseTime24) & per-module assignments
  const intervalDays = Math.max(1, Number(input.lessonReleaseEveryDays || 7));
  input.modules.forEach((mod, modIdx) => {
    const releaseBase = new Date(start);
    releaseBase.setDate(releaseBase.getDate() + modIdx * intervalDays);
    const releaseOpen = combineDateAndTime(releaseBase, input.lessonReleaseTime24 || '09:00');
    const firstSession = mod.sessions?.[0];

    if (firstSession?.id) {
      pushRow({
        tempId: `wiz-lesson-${mod.id}`,
        kind: 'lesson',
        ref_id: firstSession.id,
        title: `${mod.title}: ${firstSession.title}`,
        opens_at: releaseOpen.toISOString(),
        closes_at: null,
        credits_max: 0,
        is_mandatory: false,
      });
    }

    if (input.assignmentAfterModule) {
      const dueDays = Math.max(1, Number(input.assignmentDueDays || 5));
      const asgDue = new Date(releaseOpen.getTime() + dueDays * 24 * 60 * 60 * 1000);
      pushRow({
        tempId: `wiz-asg-${mod.id}`,
        kind: 'assignment',
        title: `${mod.title} Assignment`,
        opens_at: releaseOpen.toISOString(),
        closes_at: asgDue.toISOString(),
        credits_max: Math.max(0, Number(input.assignmentCredits || 5)),
        is_mandatory: false,
      });
    }
  });

  // 2. Weekly live classes over weeksCount across selected classDays
  const weeks = Math.max(1, Number(input.weeksCount || 4));
  const totalDays = weeks * 7;
  const targetDays = new Set(
    (input.classDays.length > 0 ? input.classDays : ['Mon', 'Wed', 'Fri'])
      .map((d) => WEEKDAY_MAP[d])
      .filter((n) => n !== undefined)
  );
  const durationMs = Math.max(15, Number(input.liveDurationMinutes || 90)) * 60 * 1000;
  let liveNum = 1;

  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const dayDate = new Date(start);
    dayDate.setDate(dayDate.getDate() + dayOffset);
    if (!targetDays.has(dayDate.getDay())) continue;
    const liveOpen = combineDateAndTime(dayDate, input.classStartTime24 || '18:00');
    if (liveOpen < start) continue;
    const liveClose = new Date(liveOpen.getTime() + durationMs);

    pushRow({
      tempId: `wiz-live-${liveNum}`,
      kind: 'live_class',
      title: `Live Class ${liveNum}`,
      opens_at: liveOpen.toISOString(),
      closes_at: liveClose.toISOString(),
      credits_max: Math.max(0, Number(input.liveCredits || 2)),
      is_mandatory: false,
      meeting_link: input.defaultMeetingLink || null,
    });
    liveNum += 1;
  }

  // 3. Final Exam (when provided)
  if (input.finalExamOpensIso) {
    const examStart = new Date(input.finalExamOpensIso);
    if (!Number.isNaN(examStart.getTime())) {
      const examEnd =
        input.finalExamClosesIso && !Number.isNaN(new Date(input.finalExamClosesIso).getTime())
          ? new Date(input.finalExamClosesIso)
          : new Date(examStart.getTime() + 2 * 60 * 60 * 1000);
      pushRow({
        tempId: 'wiz-exam-final',
        kind: 'exam',
        title: 'Final Batch Examination',
        opens_at: examStart.toISOString(),
        closes_at: examEnd.toISOString(),
        credits_max: Math.max(0, Number(input.finalExamCredits || 20)),
        is_mandatory: true,
      });
    }
  }

  return rows.sort((a, b) => new Date(a.opens_at).getTime() - new Date(b.opens_at).getTime());
}

export interface CalendarUploadErrorRow {
  rowNumber: number;
  title: string;
  error: string;
}

export interface CalendarUploadValidatedRow {
  rowNumber: number;
  kind: BatchItemKind;
  ref_id?: string | null;
  title: string;
  opens_at: string;
  closes_at?: string | null;
  credits_max: number;
  is_mandatory: boolean;
  meeting_link?: string | null;
}

export interface CalendarUploadParseResult {
  validRows: CalendarUploadValidatedRow[];
  errors: CalendarUploadErrorRow[];
  totalRows: number;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export function buildBatchCalendarCSVTemplate(): string {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return [
    '# TNV Workshop Batch Schedule Import Template',
    '# type must be one of: lesson | live_class | assignment | exam. mandatory: yes or no.',
    'date,start_time,end_time,type,title,credits,mandatory,meeting_link,module',
    `${futureDate},18:00,19:30,live_class,Orientation & Setup Live Class,2,no,https://meet.google.com/new,`,
    `${futureDate},09:00,,lesson,Module 1 Introduction,0,no,,Module 1`,
    `${futureDate},10:00,23:59,assignment,Module 1 Practice Task,5,no,,`,
  ].join('\r\n');
}

export function generateCalendarUploadErrorsCSV(errors: CalendarUploadErrorRow[]): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Row', 'Title', 'Error Reason'].map(esc).join(','),
    ...errors.map((e) => [e.rowNumber, e.title, e.error].map(esc).join(',')),
  ];
  return lines.join('\r\n');
}

export function validateParsedScheduleMatrix(
  matrix: string[][],
  options: {
    modules: Array<{ id: string; title: string; sessions?: Array<{ id: string; title: string }> }>;
    existingItems?: Array<{ kind: string; opens_at: string; closes_at?: string | null }>;
    now?: Date;
  }
): CalendarUploadParseResult {
  const filtered = matrix.filter((r) => {
    const first = (r.find((c) => String(c).trim() !== '') || '').trim();
    return first !== '' && !first.startsWith('#') && !first.startsWith('//');
  });

  if (filtered.length < 2) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, title: '', error: 'File must contain a header row and at least one data row.' }],
      totalRows: 0,
    };
  }

  const header = filtered[0].map((h) => h.trim().toLowerCase());
  const idxOf = (name: string) => header.indexOf(name);
  const colDate = idxOf('date');
  const colStart = idxOf('start_time');
  const colEnd = idxOf('end_time');
  const colType = idxOf('type');
  const colTitle = idxOf('title');
  const colCredits = idxOf('credits');
  const colMandatory = idxOf('mandatory');
  const colLink = idxOf('meeting_link');
  const colModule = idxOf('module');

  if ([colDate, colStart, colType, colTitle].some((i) => i === -1)) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          title: '',
          error: 'Missing required CSV/Excel columns. Expected: date, start_time, type, title.',
        },
      ],
      totalRows: 0,
    };
  }

  const now = options.now ?? new Date();
  const validRows: CalendarUploadValidatedRow[] = [];
  const errors: CalendarUploadErrorRow[] = [];
  const liveIntervals: Array<{ startMs: number; endMs: number; title: string }> = (
    options.existingItems || []
  )
    .filter((i) => i.kind === 'live_class')
    .map((i) => ({
      startMs: new Date(i.opens_at).getTime(),
      endMs: new Date(i.closes_at || i.opens_at).getTime(),
      title: 'Existing Live Class',
    }));

  const dataRows = filtered.slice(1);
  dataRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const get = (col: number) => (col >= 0 && rawRow[col] !== undefined ? String(rawRow[col]).trim() : '');
    const dateStr = get(colDate);
    const startStr = get(colStart);
    const endStr = get(colEnd);
    const typeStr = get(colType).toLowerCase();
    const titleStr = get(colTitle);
    const creditsStr = get(colCredits);
    const mandatoryStr = get(colMandatory).toLowerCase();
    const linkStr = get(colLink);
    const moduleStr = get(colModule);

    if (!dateStr || !startStr || !typeStr || !titleStr) {
      errors.push({
        rowNumber,
        title: titleStr,
        error: 'Missing required field (date, start_time, type, or title).',
      });
      return;
    }

    if (!['lesson', 'live_class', 'assignment', 'exam'].includes(typeStr)) {
      errors.push({
        rowNumber,
        title: titleStr,
        error: `Invalid type "${typeStr}". Must be lesson, live_class, assignment, or exam.`,
      });
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(startStr)) {
      errors.push({
        rowNumber,
        title: titleStr,
        error: 'Date must be YYYY-MM-DD and start_time must be HH:MM.',
      });
      return;
    }

    const startDt = new Date(`${dateStr}T${startStr}:00`);
    if (Number.isNaN(startDt.getTime())) {
      errors.push({ rowNumber, title: titleStr, error: `Invalid start date/time "${dateStr} ${startStr}".` });
      return;
    }

    if (startDt.getTime() < now.getTime() - 60_000) {
      errors.push({ rowNumber, title: titleStr, error: 'Scheduled date/time cannot be in the past.' });
      return;
    }

    let endDt: Date | null = null;
    if (endStr) {
      if (!/^\d{2}:\d{2}$/.test(endStr)) {
        errors.push({ rowNumber, title: titleStr, error: 'end_time must be HH:MM.' });
        return;
      }
      endDt = new Date(`${dateStr}T${endStr}:00`);
      if (Number.isNaN(endDt.getTime()) || endDt <= startDt) {
        errors.push({ rowNumber, title: titleStr, error: 'end_time must be strictly after start_time.' });
        return;
      }
    }

    let refId: string | null = null;
    if (moduleStr) {
      const foundMod = options.modules.find(
        (m) => m.title.trim().toLowerCase() === moduleStr.toLowerCase()
      );
      if (!foundMod) {
        errors.push({ rowNumber, title: titleStr, error: `Unknown module "${moduleStr}".` });
        return;
      }
      refId = foundMod.sessions?.[0]?.id || null;
    }

    if (typeStr === 'live_class') {
      const sMs = startDt.getTime();
      const eMs = endDt ? endDt.getTime() : sMs + 90 * 60 * 1000;
      const overlap = liveIntervals.find((iv) => sMs < iv.endMs && eMs > iv.startMs);
      if (overlap) {
        errors.push({
          rowNumber,
          title: titleStr,
          error: `Live class time overlaps with "${overlap.title}".`,
        });
        return;
      }
      liveIntervals.push({ startMs: sMs, endMs: eMs, title: titleStr });
    }

    const creditsNum = creditsStr === '' ? 0 : Number(creditsStr);
    if (!Number.isFinite(creditsNum) || creditsNum < 0) {
      errors.push({ rowNumber, title: titleStr, error: 'Credits must be a non-negative number.' });
      return;
    }

    validRows.push({
      rowNumber,
      kind: typeStr as BatchItemKind,
      ref_id: refId,
      title: titleStr,
      opens_at: startDt.toISOString(),
      closes_at: endDt ? endDt.toISOString() : null,
      credits_max: creditsNum,
      is_mandatory: ['yes', 'true', '1'].includes(mandatoryStr),
      meeting_link: linkStr || null,
    });
  });

  return { validRows, errors, totalRows: dataRows.length };
}

export async function parseBatchCalendarUploadFile(
  file: File,
  options: {
    modules: Array<{ id: string; title: string; sessions?: Array<{ id: string; title: string }> }>;
    existingItems?: Array<{ kind: string; opens_at: string; closes_at?: string | null }>;
    now?: Date;
  }
): Promise<CalendarUploadParseResult> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const now = options.now ?? new Date();

  if (ext === 'ics') {
    const text = await file.text();
    const events = parseIcsEvents(text);
    const validRows: CalendarUploadValidatedRow[] = [];
    const errors: CalendarUploadErrorRow[] = [];
    if (events.length === 0) {
      return {
        validRows: [],
        errors: [{ rowNumber: 1, title: '', error: 'No VEVENT entries found in .ics file.' }],
        totalRows: 0,
      };
    }
    events.forEach((ev, idx) => {
      const rowNumber = idx + 1;
      if (!ev.title || !ev.opensAtIso) {
        errors.push({ rowNumber, title: ev.title, error: 'VEVENT missing SUMMARY or DTSTART.' });
        return;
      }
      if (new Date(ev.opensAtIso).getTime() < now.getTime() - 60_000) {
        errors.push({ rowNumber, title: ev.title, error: 'VEVENT starts in the past.' });
        return;
      }
      if (ev.closesAtIso && new Date(ev.closesAtIso) <= new Date(ev.opensAtIso)) {
        errors.push({ rowNumber, title: ev.title, error: 'VEVENT DTEND must be after DTSTART.' });
        return;
      }
      validRows.push({
        rowNumber,
        kind: ev.kind,
        title: ev.title,
        opens_at: ev.opensAtIso,
        closes_at: ev.closesAtIso,
        credits_max: ev.kind === 'live_class' ? 2 : 0,
        is_mandatory: ev.kind === 'exam',
        meeting_link: ev.url || null,
      });
    });
    return { validRows, errors, totalRows: events.length };
  }

  if (ext === 'xlsx') {
    const { readSheet } = await import('read-excel-file/browser');
    const rawRows = await readSheet(file);
    const headerNames = (rawRows[0] || []).map((c) => String(c ?? '').trim().toLowerCase());
    const matrix = rawRows.map((row, rIdx) =>
      row.map((cell, cIdx) => {
        if (cell instanceof Date) {
          const colName = headerNames[cIdx] || '';
          if (rIdx > 0 && (colName === 'start_time' || colName === 'end_time')) {
            return `${String(cell.getHours()).padStart(2, '0')}:${String(cell.getMinutes()).padStart(2, '0')}`;
          }
          return cell.toISOString().slice(0, 10);
        }
        return String(cell ?? '').trim();
      })
    );
    return validateParsedScheduleMatrix(matrix, options);
  }

  const text = await file.text();
  const matrix = parseCsvRows(text);
  return validateParsedScheduleMatrix(matrix, options);
}
