/**
 * Utility for parsing and validating Multiple-Choice Examination Questions from CSV and Excel (.xlsx) files.
 * Supports options containing numbers (e.g. 2, 3, 44, 200) and flexible correct-answer indicators.
 */
import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';

export const MAX_QUESTION_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_QUESTION_UPLOAD_ROWS = 1000;

export interface ParsedQuestionRow {
  rowNum: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_raw: string;
  correct_option_index: number;
  marks: number;
  marks_raw?: string;
  error?: string;
  isValid: boolean;
  skipped?: boolean;
}

export function isInstructionOrCommentCell(val: unknown): boolean {
  const s = String(val ?? '').trim();
  if (!s) return false;
  const upper = s.toUpperCase();
  return (
    s.startsWith('#') ||
    s.startsWith('//') ||
    upper.startsWith('FORMAT INSTRUCTIONS') ||
    upper.startsWith('[NOTE]')
  );
}

/**
 * Detects whether an exam question is a dummy placeholder or auto-generated sample
 * that should not be presented to students or kept when importing real questions.
 */
export function isPlaceholderQuestion(q: {
  question_text?: string | null;
  options?: any[] | null;
}): boolean {
  if (!q) return true;
  const prompt = String(q.question_text ?? '').trim().toLowerCase();

  // If question text is empty or blank, it's definitely a placeholder
  if (!prompt) return true;

  // Known placeholder prompt patterns
  if (
    prompt.startsWith('what is the primary technical objective of module') ||
    prompt.startsWith('sample question') ||
    prompt === 'question prompt' ||
    prompt.startsWith('enter question') ||
    prompt === 'new question' ||
    prompt === 'sample multiple-choice question' ||
    prompt === 'sample' ||
    prompt === 'test question'
  ) {
    return true;
  }

  // Check default/template options (e.g. "Option A", "Option B", "Option C", "Option D" or "op 1", "op 2", ...)
  const opts = Array.isArray(q.options)
    ? q.options.map((o) => String(o ?? '').trim().toLowerCase())
    : [];

  if (opts.length === 0) return true;

  // If all options are placeholder labels like "option a", "option b", or "option 1", "op 1", etc.
  const isDefaultABCD =
    opts.length === 4 &&
    opts[0] === 'option a' &&
    opts[1] === 'option b' &&
    opts[2] === 'option c' &&
    opts[3] === 'option d';

  const isDefaultOp1234 =
    opts.length === 4 &&
    (opts[0] === 'op 1' || opts[0] === 'op1' || opts[0] === 'option 1') &&
    (opts[1] === 'op 2' || opts[1] === 'op2' || opts[1] === 'option 2') &&
    (opts[2] === 'op 3' || opts[2] === 'op3' || opts[2] === 'option 3') &&
    (opts[3] === 'op 4' || opts[3] === 'op4' || opts[3] === 'option 4');

  if (isDefaultABCD || isDefaultOp1234) {
    return true;
  }

  return false;
}

/**
 * Resolves the correct option index (0..3) from user input or CSV column value.
 * Handles:
 * 1. Exact text/numeric match with one of the options (e.g. "44", "2", "3", "HTML")
 * 2. Letter representation: "A", "B", "C", "D" (or "Option A", "Opt B", "(c)", "D.")
 * 3. 1-based number index: "1" -> 0, "2" -> 1, "3" -> 2, "4" -> 3 (when not matching literal option text)
 * 4. 0-based number index: "0" -> 0
 */
export function resolveCorrectOptionIndex(
  correctRaw: string | number | undefined | null,
  options: string[]
): number | null {
  if (correctRaw === undefined || correctRaw === null) return null;
  const rawStr = String(correctRaw).trim();
  if (!rawStr) return null;

  const normalizedOpts = options.map((opt) => String(opt ?? '').trim().toLowerCase());

  // 1. Direct text/value match with one of the options (case-insensitive)
  // Handles numeric options like "2", "3", "44", "200" or text options like "HyperText Markup Language"
  const textMatchIdx = normalizedOpts.findIndex((opt) => opt === rawStr.toLowerCase());
  if (textMatchIdx !== -1) {
    return textMatchIdx;
  }

  // 2. Letter match: A, B, C, D (handles "A", "b", "Option A", "Opt B", "(c)", "D.")
  const cleanLetter = rawStr
    .toUpperCase()
    .replace(/^(OPTION|OPT)\s*/i, '')
    .replace(/[\.\(\)\:\s]/g, '')
    .trim();

  const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  if (cleanLetter in letterMap) {
    const idx = letterMap[cleanLetter];
    if (idx < options.length) {
      return idx;
    }
  }

  // 3. 1-based index (1..4) or 0-based index (0..3)
  const num = parseInt(cleanLetter, 10);
  if (!isNaN(num)) {
    if (num >= 1 && num <= options.length) {
      return num - 1;
    }
    if (num === 0 && options.length > 0) {
      return 0;
    }
  }

  return null;
}

/**
 * Parses a single CSV line respecting quotes, escaped quotes (""), and commas.
 */
export function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let inQuotes = false;
  let current = '';

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, ''));
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^"|"$/g, ''));
  return result;
}

interface ColumnMap {
  qCol: number;
  aCol: number;
  bCol: number;
  cCol: number;
  dCol: number;
  correctCol: number;
  marksCol: number;
}

function hasUnbalancedQuotes(line: string): boolean {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') count++;
  }
  return count % 2 !== 0;
}

function detectQuestionColumns(headerRow: unknown[]): ColumnMap {
  const headerCols = headerRow.map((h) =>
    String(h ?? '')
      .toLowerCase()
      .replace(/[\s_-]+/g, '')
  );

  if (headerCols.length < 3) {
    throw new Error(
      'Invalid template headers. Expected columns: question, option_a, option_b, option_c, option_d, correct, marks'
    );
  }

  let qCol = headerCols.findIndex((h) => h.includes('question') || h.includes('prompt') || h.includes('title'));
  let aCol = headerCols.findIndex((h) => h.includes('optiona') || h.includes('opta') || h === 'a' || h === 'option1');
  let bCol = headerCols.findIndex((h) => h.includes('optionb') || h.includes('optb') || h === 'b' || h === 'option2');
  let cCol = headerCols.findIndex((h) => h.includes('optionc') || h.includes('optc') || h === 'c' || h === 'option3');
  let dCol = headerCols.findIndex((h) => h.includes('optiond') || h.includes('optd') || h === 'd' || h === 'option4');
  let correctCol = headerCols.findIndex(
    (h) => h.includes('correct') || h.includes('answer') || h === 'ans' || h === 'key'
  );
  let marksCol = headerCols.findIndex(
    (h) => h.includes('mark') || h.includes('point') || h.includes('score')
  );

  const hasRecognizedHeader = qCol !== -1 || aCol !== -1 || correctCol !== -1;
  if (!hasRecognizedHeader) {
    throw new Error(
      'Unrecognized column headers. Expected: question, option_a, option_b, option_c, option_d, correct, marks'
    );
  }

  if (qCol === -1) qCol = 0;
  if (aCol === -1) aCol = 1;
  if (bCol === -1) bCol = 2;
  if (cCol === -1) cCol = 3;
  if (dCol === -1) dCol = 4;
  if (correctCol === -1) correctCol = 5;
  if (marksCol === -1) marksCol = 6;

  return { qCol, aCol, bCol, cCol, dCol, correctCol, marksCol };
}

/**
 * Validates and re-evaluates parsed question rows, including duplicate question detection.
 */
export function validateQuestionRows(rows: ParsedQuestionRow[]): ParsedQuestionRow[] {
  const seenQuestions = new Map<string, number>();

  return rows.map((row) => {
    const question = String(row.question ?? '').trim();
    const optA = String(row.option_a ?? '').trim();
    const optB = String(row.option_b ?? '').trim();
    const optC = String(row.option_c ?? '').trim();
    const optD = String(row.option_d ?? '').trim();
    const correctRaw = String(row.correct_raw ?? '').trim();
    const marksRaw = row.marks_raw !== undefined ? String(row.marks_raw).trim() : '';
    const marksParsed = Number(marksRaw !== '' ? marksRaw : row.marks);
    const hasMalformedMarks =
      marksRaw !== '' && (!Number.isFinite(marksParsed) || marksParsed <= 0);
    const marks = !isNaN(marksParsed) && marksParsed > 0 ? Math.round(marksParsed) : 2;

    let errorMsg: string | undefined = row.error && row.isValid === false ? row.error : undefined;
    let isValid = errorMsg ? false : true;
    let resolvedIndex = 0;

    const availableOpts = [optA, optB, optC, optD].filter((o) => o.length > 0);
    const normalizedQuestion = question.toLowerCase();

    if (errorMsg) {
      // Preserve pre-flagged CSV syntax/malformed row errors
    } else if (!question) {
      errorMsg = 'Missing question text.';
      isValid = false;
    } else if (availableOpts.length < 2) {
      errorMsg = 'Minimum 2 required options (e.g. Option A and Option B).';
      isValid = false;
    } else {
      const setOfOpts = new Set(availableOpts.map((o) => o.toLowerCase()));
      if (setOfOpts.size !== availableOpts.length) {
        errorMsg = 'Duplicate options within row (option values must be distinct).';
        isValid = false;
      } else {
        const foundIdx = resolveCorrectOptionIndex(correctRaw, availableOpts);
        if (foundIdx === null) {
          errorMsg = `Invalid correct answer '${correctRaw}'. Must match one of the options or letter (A, B, C, D).`;
          isValid = false;
        } else {
          resolvedIndex = foundIdx;
        }
      }
    }

    if (hasMalformedMarks) {
      const marksErr = `Invalid marks '${marksRaw}' (must be a positive whole number).`;
      errorMsg = errorMsg ? `${errorMsg} ${marksErr}` : marksErr;
      isValid = false;
    }

    if (normalizedQuestion) {
      if (seenQuestions.has(normalizedQuestion)) {
        const firstRow = seenQuestions.get(normalizedQuestion)!;
        const dupMsg = `Duplicate question (already appears at row #${firstRow}).`;
        errorMsg = errorMsg ? `${errorMsg} ${dupMsg}` : dupMsg;
        isValid = false;
      } else {
        seenQuestions.set(normalizedQuestion, row.rowNum);
      }
    }

    return {
      ...row,
      question,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      correct_raw: correctRaw,
      correct_option_index: resolvedIndex,
      marks,
      error: errorMsg,
      isValid,
    };
  });
}

function buildRowsFromNumberedMatrix(
  entries: Array<{ rowNum: number; cols: unknown[]; preError?: string }>,
  colMap: ColumnMap
): ParsedQuestionRow[] {
  const rawRows: ParsedQuestionRow[] = [];

  for (const entry of entries) {
    const normalizedCols = (entry.cols || []).map((c) =>
      c === undefined || c === null ? '' : String(c).trim()
    );
    if (normalizedCols.length === 0 || normalizedCols.every((c) => c === '')) continue;
    if (!entry.preError && isInstructionOrCommentCell(normalizedCols[0])) continue;

    const question = normalizedCols[colMap.qCol] ?? '';
    const optA = normalizedCols[colMap.aCol] ?? '';
    const optB = normalizedCols[colMap.bCol] ?? '';
    const optC = normalizedCols[colMap.cCol] ?? '';
    const optD = normalizedCols[colMap.dCol] ?? '';
    const correctRaw = normalizedCols[colMap.correctCol] ?? '';
    const marksRaw = normalizedCols[colMap.marksCol] ?? '';
    const marksParsed = marksRaw ? Number(marksRaw) : 2;
    const marks = !isNaN(marksParsed) && marksParsed > 0 ? Math.round(marksParsed) : 2;

    rawRows.push({
      rowNum: entry.rowNum,
      question,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      correct_raw: correctRaw,
      correct_option_index: 0,
      marks,
      marks_raw: marksRaw,
      error: entry.preError,
      isValid: !entry.preError,
    });
  }

  return validateQuestionRows(rawRows);
}

/**
 * Parses full CSV text into validated exam question rows.
 * Ignores blank lines and instruction/comment rows starting with # or //.
 */
export function parseQuestionsCSV(text: string): ParsedQuestionRow[] {
  const rawLines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line, index) => ({ rowNum: index + 1, line: line.trimEnd() }))
    .filter((item) => item.line.trim().length > 0)
    .filter((item) => !isInstructionOrCommentCell(item.line.trim().replace(/^"|"$/g, '')));

  if (rawLines.length <= 1) {
    return [];
  }

  const colMap = detectQuestionColumns(parseCSVLine(rawLines[0].line));
  const dataEntries = rawLines.slice(1).map((item) => ({
    rowNum: item.rowNum,
    cols: parseCSVLine(item.line),
    preError: hasUnbalancedQuotes(item.line)
      ? 'Malformed CSV row (unclosed quotation mark).'
      : undefined,
  }));

  return buildRowsFromNumberedMatrix(dataEntries, colMap);
}

/**
 * Parses an Excel (.xlsx) File into validated exam question rows.
 */
export async function parseQuestionsExcel(file: File): Promise<ParsedQuestionRow[]> {
  const sheetData = await readSheet(file);
  const nonEmptyEntries = sheetData
    .map((row, idx) => ({ rowNum: idx + 1, row }))
    .filter(
      ({ row }) =>
        Array.isArray(row) &&
        row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '')
    )
    .filter(({ row }) => !isInstructionOrCommentCell(row[0]));

  if (nonEmptyEntries.length <= 1) {
    return [];
  }

  const colMap = detectQuestionColumns(nonEmptyEntries[0].row);
  const dataEntries = nonEmptyEntries.slice(1).map(({ rowNum, row }) => ({
    rowNum,
    cols: row,
  }));

  if (dataEntries.length > MAX_QUESTION_UPLOAD_ROWS) {
    throw new Error(
      `File exceeds the ${MAX_QUESTION_UPLOAD_ROWS.toLocaleString()} row limit (${dataEntries.length.toLocaleString()} rows found). Please split into smaller batches.`
    );
  }

  return buildRowsFromNumberedMatrix(dataEntries, colMap);
}

/**
 * Validates file type (.xlsx or .csv), size (<= 5 MB), and row limit (<= 1,000 rows), then parses questions.
 */
export async function parseQuestionsFile(file: File): Promise<ParsedQuestionRow[]> {
  const name = (file.name || '').toLowerCase().trim();

  if (name.endsWith('.xls')) {
    throw new Error('Legacy .xls files are not supported. Please open the file in Excel and save it as .xlsx or .csv.');
  }

  const isCsv = name.endsWith('.csv');
  const isXlsx = name.endsWith('.xlsx');

  if (!isCsv && !isXlsx) {
    throw new Error('Unsupported file format. Please upload a .xlsx or .csv file.');
  }

  if (file.size > MAX_QUESTION_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`File size (${sizeMb} MB) exceeds the 5 MB limit.`);
  }

  if (isCsv) {
    const text = await file.text();
    const rows = parseQuestionsCSV(text);
    if (rows.length > MAX_QUESTION_UPLOAD_ROWS) {
      throw new Error(
        `File exceeds the ${MAX_QUESTION_UPLOAD_ROWS.toLocaleString()} row limit (${rows.length.toLocaleString()} rows found). Please split into smaller batches.`
      );
    }
    return rows;
  }

  return parseQuestionsExcel(file);
}

/**
 * Returns a template CSV containing sample multiple-choice questions with text,
 * numbers (e.g. 2, 3, 44), and status code options.
 */
export function generateQuestionCSVTemplate(): string {
  return (
    '"# FORMAT INSTRUCTIONS: Keep header row unchanged. Lines starting with # are instructions and will not be imported as questions."\n' +
    '"# Valid correct answers: option letter (A, B, C, D) or exact option text. Marks must be a positive number (defaults to 2 if blank)."\n' +
    'question,option_a,option_b,option_c,option_d,correct,marks\n' +
    '"What is 22 multiplied by 2?",2,3,44,88,44,2\n' +
    '"Which HTTP status code signifies Not Found?",200,301,404,500,404,2\n' +
    '"What does HTML stand for?","HyperText Markup Language","High Tech Modern Language","Hyperlink Text Mode Linux","Home Tool Markup Language","A",2\n' +
    '"What is the default port for HTTPS?",80,443,22,8080,443,2\n' +
    '"Which data structure follows First-In-First-Out (FIFO)?","Stack","Queue","Tree","Graph","B",2\n'
  );
}

/**
 * Triggers a browser download of the sample questions CSV template.
 */
export function downloadQuestionCSVTemplate(filename = 'TNV_Exam_Questions_Template.csv'): void {
  const content = generateQuestionCSVTemplate();
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Triggers a browser download of the sample questions Excel (.xlsx) template.
 */
export async function downloadQuestionExcelTemplate(
  filename = 'TNV_Exam_Questions_Template.xlsx'
): Promise<void> {
  const sheetData: SheetData = [
    ['# FORMAT INSTRUCTIONS: Keep the header row below unchanged. Rows starting with # are ignored on upload.'],
    ["# 'correct' accepts A/B/C/D or exact option text; 'marks' must be a positive number (default 2 if blank)."],
    [
      { value: 'question', fontWeight: 'bold' },
      { value: 'option_a', fontWeight: 'bold' },
      { value: 'option_b', fontWeight: 'bold' },
      { value: 'option_c', fontWeight: 'bold' },
      { value: 'option_d', fontWeight: 'bold' },
      { value: 'correct', fontWeight: 'bold' },
      { value: 'marks', fontWeight: 'bold' },
    ],
    ['What is 22 multiplied by 2?', 2, 3, 44, 88, 44, 2],
    ['Which HTTP status code signifies Not Found?', 200, 301, 404, 500, 404, 2],
    [
      'What does HTML stand for?',
      'HyperText Markup Language',
      'High Tech Modern Language',
      'Hyperlink Text Mode Linux',
      'Home Tool Markup Language',
      'A',
      2,
    ],
    ['What is the default port for HTTPS?', 80, 443, 22, 8080, 443, 2],
    [
      'Which data structure follows First-In-First-Out (FIFO)?',
      'Stack',
      'Queue',
      'Tree',
      'Graph',
      'B',
      2,
    ],
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Questions',
    columns: [
      { width: 46 },
      { width: 24 },
      { width: 24 },
      { width: 24 },
      { width: 24 },
      { width: 14 },
      { width: 10 },
    ],
  }).toFile(filename);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Exports all invalid rows and their validation errors as a downloadable CSV report.
 */
export function downloadQuestionErrorsCSV(
  rows: ParsedQuestionRow[],
  filename = 'Question_Upload_Errors.csv'
): void {
  const badRows = rows.filter((r) => !r.isValid);
  if (badRows.length === 0) return;

  const header = ['row', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct', 'marks', 'error'];
  const lines = [
    header.join(','),
    ...badRows.map((r) =>
      [
        r.rowNum,
        escapeCsvCell(r.question),
        escapeCsvCell(r.option_a),
        escapeCsvCell(r.option_b),
        escapeCsvCell(r.option_c),
        escapeCsvCell(r.option_d),
        escapeCsvCell(r.correct_raw),
        r.marks,
        escapeCsvCell(r.error || 'Invalid row'),
      ].join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
