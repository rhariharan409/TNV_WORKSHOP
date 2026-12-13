export type QuizQuestionType = 'multiple_choice' | 'checkboxes' | 'short_answer';

export interface QuizBuilderQuestion {
  id: string;
  question_text: string;
  question_type: QuizQuestionType;
  options: string[];
  correct_option_index: number;
  correct_option_indices?: number[];
  accepted_answers?: string[];
  expected_answer?: string;
  marks: number;
  required: boolean;
  explanation?: string;
}

export type StudentQuizAnswerValue = number | number[] | string;

export interface SerializedQuizAnswer {
  question_id: string;
  selected_option_index: number | null;
  selected_option_indices: number[] | null;
  answer_text: string | null;
}

export interface QuestionScoreResult {
  isCorrect: boolean;
  marksAwarded: number;
  maxMarks: number;
}

export function normalizeQuestionType(rawType: unknown): QuizQuestionType {
  if (rawType === 'checkboxes' || rawType === 'short_answer' || rawType === 'multiple_choice') {
    return rawType;
  }
  return 'multiple_choice';
}

/**
 * Normalizes short answer input for comparison:
 * - Trims leading/trailing whitespace
 * - Collapses consecutive internal spaces/tabs/newlines to a single space
 * - Converts to lowercase (ignores capital letters)
 */
export function normalizeShortAnswerText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function sanitizeOptionIndices(indices: unknown, optionCount?: number): number[] {
  if (!Array.isArray(indices)) return [];
  const unique = new Set<number>();
  for (const val of indices) {
    const n = Number(val);
    if (!Number.isInteger(n) || n < 0) continue;
    if (typeof optionCount === 'number' && optionCount > 0 && n >= optionCount) continue;
    unique.add(n);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function extractAcceptedAnswers(raw: {
  accepted_answers?: unknown;
  expected_answer?: unknown;
}): string[] {
  if (Array.isArray(raw?.accepted_answers)) {
    return raw.accepted_answers.map((item) => String(item ?? ''));
  }
  if (typeof raw?.expected_answer === 'string' && raw.expected_answer.trim().length > 0) {
    return raw.expected_answer
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Hydrates raw/legacy question JSON or DB row safely into a typed QuizBuilderQuestion.
 * Existing questions without `question_type` remain `multiple_choice`.
 */
export function normalizeQuizQuestion(raw: any, fallbackIdx = 0): QuizBuilderQuestion {
  const question_type = normalizeQuestionType(raw?.question_type);
  const options = Array.isArray(raw?.options)
    ? raw.options.map((opt: unknown) => String(opt ?? ''))
    : [];
  const safeOptions =
    question_type === 'short_answer'
      ? options
      : options.length >= 2
      ? options
      : ['Option 1', 'Option 2'];

  const rawSingleIdx = Number(raw?.correct_option_index);
  const validSingleIdx =
    Number.isInteger(rawSingleIdx) &&
    rawSingleIdx >= 0 &&
    (safeOptions.length === 0 || rawSingleIdx < safeOptions.length)
      ? rawSingleIdx
      : 0;

  let correct_option_indices: number[] = sanitizeOptionIndices(
    raw?.correct_option_indices,
    safeOptions.length > 0 ? safeOptions.length : undefined
  );
  if (question_type === 'checkboxes' && correct_option_indices.length === 0) {
    // Only backfill from legacy single index if caller never saved an explicit array
    if (!Array.isArray(raw?.correct_option_indices)) {
      correct_option_indices = [validSingleIdx];
    }
  } else if (question_type === 'multiple_choice' && correct_option_indices.length === 0) {
    correct_option_indices = [validSingleIdx];
  }

  const rawAccepted = extractAcceptedAnswers(raw || {});
  const accepted_answers =
    question_type === 'short_answer'
      ? rawAccepted.length > 0
        ? rawAccepted
        : ['']
      : rawAccepted;

  const expected_answer =
    typeof raw?.expected_answer === 'string' && raw.expected_answer.trim().length > 0
      ? raw.expected_answer
      : accepted_answers.filter((a) => a.trim().length > 0).join(', ');

  return {
    id: String(raw?.id || `q_${fallbackIdx + 1}`),
    question_text: String(raw?.question_text || ''),
    question_type,
    options: safeOptions,
    correct_option_index:
      question_type === 'checkboxes'
        ? (correct_option_indices[0] ?? 0)
        : validSingleIdx,
    correct_option_indices,
    accepted_answers,
    expected_answer,
    marks: Math.max(1, Number(raw?.marks) || 1),
    required: raw?.required !== undefined ? Boolean(raw.required) : true,
    explanation: raw?.explanation ? String(raw.explanation) : undefined,
  };
}

/**
 * Transitions a question cleanly between `multiple_choice`, `checkboxes`, and `short_answer`
 * while preserving question text, marks, options, and answer keys across switches.
 */
export function switchQuestionType(
  q: QuizBuilderQuestion,
  nextType: QuizQuestionType
): QuizBuilderQuestion {
  if (q.question_type === nextType) return q;

  const safeOptions =
    q.options && q.options.length >= 2
      ? q.options
      : ['Option 1', 'Option 2', 'Option 3', 'Option 4'];

  if (nextType === 'checkboxes') {
    const existingMulti = sanitizeOptionIndices(q.correct_option_indices, safeOptions.length);
    const fallbackSingle =
      Number.isInteger(q.correct_option_index) &&
      q.correct_option_index >= 0 &&
      q.correct_option_index < safeOptions.length
        ? q.correct_option_index
        : 0;
    const indices = existingMulti.length > 0 ? existingMulti : [fallbackSingle];
    return {
      ...q,
      question_type: 'checkboxes',
      options: safeOptions,
      correct_option_indices: indices,
      correct_option_index: indices[0] ?? 0,
    };
  }

  if (nextType === 'multiple_choice') {
    const firstFromCheckboxes = sanitizeOptionIndices(q.correct_option_indices, safeOptions.length)[0];
    const resolvedSingle =
      firstFromCheckboxes !== undefined
        ? firstFromCheckboxes
        : Number.isInteger(q.correct_option_index) &&
          q.correct_option_index >= 0 &&
          q.correct_option_index < safeOptions.length
        ? q.correct_option_index
        : 0;
    return {
      ...q,
      question_type: 'multiple_choice',
      options: safeOptions,
      correct_option_index: resolvedSingle,
      correct_option_indices: [resolvedSingle],
    };
  }

  // short_answer
  const existingAccepted = extractAcceptedAnswers(q);
  const accepted_answers = existingAccepted.length > 0 ? existingAccepted : [''];
  return {
    ...q,
    question_type: 'short_answer',
    accepted_answers,
    expected_answer:
      q.expected_answer && q.expected_answer.trim().length > 0
        ? q.expected_answer
        : accepted_answers.filter((a) => a.trim().length > 0).join(', '),
  };
}

/**
 * Scores a single question according to strict type rules:
 * - multiple_choice: full marks for the 1 correct option, else 0
 * - checkboxes: full marks only for exact match of all correct options (no partial/negative marks)
 * - short_answer: full marks if trimmed, whitespace-collapsed, case-insensitive match with any accepted answer, else 0
 */
export function scoreQuizQuestion(
  rawQuestion: any,
  studentAnswer: StudentQuizAnswerValue | undefined
): QuestionScoreResult {
  const maxMarks = Math.max(1, Number(rawQuestion?.marks) || 1);
  const qType = normalizeQuestionType(rawQuestion?.question_type);

  if (qType === 'checkboxes') {
    const correctIndices = sanitizeOptionIndices(
      Array.isArray(rawQuestion?.correct_option_indices)
        ? rawQuestion.correct_option_indices
        : rawQuestion?.correct_option_index !== undefined
        ? [rawQuestion.correct_option_index]
        : []
    );
    const selectedIndices = sanitizeOptionIndices(
      Array.isArray(studentAnswer)
        ? studentAnswer
        : typeof studentAnswer === 'number' && Number.isInteger(studentAnswer)
        ? [studentAnswer]
        : []
    );

    const isExactMatch =
      correctIndices.length > 0 &&
      selectedIndices.length === correctIndices.length &&
      selectedIndices.every((val, idx) => val === correctIndices[idx]);

    return {
      isCorrect: isExactMatch,
      marksAwarded: isExactMatch ? maxMarks : 0,
      maxMarks,
    };
  }

  if (qType === 'short_answer') {
    const studentText =
      typeof studentAnswer === 'string'
        ? normalizeShortAnswerText(studentAnswer)
        : '';
    if (!studentText) {
      return { isCorrect: false, marksAwarded: 0, maxMarks };
    }

    const acceptedNormalized = extractAcceptedAnswers(rawQuestion || {})
      .map((ans) => normalizeShortAnswerText(ans))
      .filter(Boolean);

    const isMatch = acceptedNormalized.includes(studentText);
    return {
      isCorrect: isMatch,
      marksAwarded: isMatch ? maxMarks : 0,
      maxMarks,
    };
  }

  // multiple_choice (including legacy questions without question_type)
  if (
    studentAnswer === undefined ||
    studentAnswer === null ||
    studentAnswer === '' ||
    Array.isArray(studentAnswer) ||
    typeof studentAnswer === 'boolean'
  ) {
    return { isCorrect: false, marksAwarded: 0, maxMarks };
  }
  const selectedNum = Number(studentAnswer);
  const correctNum = Number(rawQuestion?.correct_option_index);
  const isCorrect =
    Number.isInteger(selectedNum) &&
    Number.isInteger(correctNum) &&
    selectedNum >= 0 &&
    selectedNum === correctNum;

  return {
    isCorrect,
    marksAwarded: isCorrect ? maxMarks : 0,
    maxMarks,
  };
}

export function gradeQuizQuestions(
  questions: any[],
  answers: Record<string, StudentQuizAnswerValue | undefined>
): {
  score: number;
  totalMarks: number;
  percentage: number;
  results: Record<string, QuestionScoreResult>;
} {
  let score = 0;
  let totalMarks = 0;
  const results: Record<string, QuestionScoreResult> = {};

  for (const q of questions || []) {
    const res = scoreQuizQuestion(q, answers[q.id]);
    totalMarks += res.maxMarks;
    score += res.marksAwarded;
    results[q.id] = res;
  }

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 100;
  return { score, totalMarks, percentage, results };
}

export function serializeQuizAnswers(
  questions: any[],
  answers: Record<string, StudentQuizAnswerValue | undefined>
): SerializedQuizAnswer[] {
  return (questions || []).map((q) => {
    const qType = normalizeQuestionType(q?.question_type);
    const val = answers[q.id];

    if (qType === 'checkboxes') {
      const selected = sanitizeOptionIndices(Array.isArray(val) ? val : []);
      return {
        question_id: q.id,
        selected_option_index: selected[0] ?? null,
        selected_option_indices: selected,
        answer_text: null,
      };
    }

    if (qType === 'short_answer') {
      const text = typeof val === 'string' ? val.trim() : '';
      return {
        question_id: q.id,
        selected_option_index: null,
        selected_option_indices: null,
        answer_text: text,
      };
    }

    const idx =
      val !== undefined && val !== null && val !== '' && !Array.isArray(val) && Number.isInteger(Number(val))
        ? Number(val)
        : null;
    return {
      question_id: q.id,
      selected_option_index: idx,
      selected_option_indices: idx !== null ? [idx] : null,
      answer_text: null,
    };
  });
}
