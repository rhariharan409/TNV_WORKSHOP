import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeQuizQuestion,
  normalizeShortAnswerText,
  switchQuestionType,
  scoreQuizQuestion,
  gradeQuizQuestions,
  serializeQuizAnswers,
} from '../src/lib/quizScoring.ts';

describe('quizScoring — Multiple choice, Checkboxes, and Short answer', () => {
  it('preserves legacy questions without question_type as multiple_choice and scores cleanly', () => {
    const legacy = normalizeQuizQuestion({
      id: 'q1',
      question_text: 'Legacy question?',
      options: ['Alpha', 'Beta', 'Gamma'],
      correct_option_index: 1,
      marks: 3,
    });

    assert.equal(legacy.question_type, 'multiple_choice');
    assert.deepEqual(scoreQuizQuestion(legacy, 1), {
      isCorrect: true,
      marksAwarded: 3,
      maxMarks: 3,
    });
    assert.deepEqual(scoreQuizQuestion(legacy, 0), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 3,
    });
    assert.deepEqual(scoreQuizQuestion(legacy, undefined), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 3,
    });
  });

  it('scores checkboxes with strict exact match (all correct, no extra, no partial/negative marks)', () => {
    const q = normalizeQuizQuestion({
      id: 'q2',
      question_text: 'Select all HTTP safe/idempotent methods:',
      question_type: 'checkboxes',
      options: ['GET', 'POST', 'HEAD', 'DELETE'],
      correct_option_indices: [2, 0],
      marks: 4,
    });

    assert.deepEqual(q.correct_option_indices, [0, 2]);
    // Exact match regardless of selection order
    assert.deepEqual(scoreQuizQuestion(q, [2, 0]), {
      isCorrect: true,
      marksAwarded: 4,
      maxMarks: 4,
    });
    // Partial match -> 0 marks (no partial marks)
    assert.deepEqual(scoreQuizQuestion(q, [0]), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 4,
    });
    // Extra wrong option selected -> 0 marks
    assert.deepEqual(scoreQuizQuestion(q, [0, 1, 2]), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 4,
    });
    // Nothing selected -> 0 marks
    assert.deepEqual(scoreQuizQuestion(q, []), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 4,
    });
  });

  it('scores short answer against several accepted answers ignoring case and extra spaces', () => {
    assert.equal(normalizeShortAnswerText('  HyperText   Transfer\t Protocol  '), 'hypertext transfer protocol');

    const q = normalizeQuizQuestion({
      id: 'q3',
      question_text: 'What protocol secures HTTP traffic?',
      question_type: 'short_answer',
      options: [],
      accepted_answers: ['HTTPS', 'HTTP Over TLS', 'Hypertext Transfer Protocol Secure'],
      marks: 2,
    });

    assert.deepEqual(scoreQuizQuestion(q, '  https  '), {
      isCorrect: true,
      marksAwarded: 2,
      maxMarks: 2,
    });
    assert.deepEqual(scoreQuizQuestion(q, 'http   over   tls'), {
      isCorrect: true,
      marksAwarded: 2,
      maxMarks: 2,
    });
    assert.deepEqual(scoreQuizQuestion(q, 'FTP'), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 2,
    });
    assert.deepEqual(scoreQuizQuestion(q, '   '), {
      isCorrect: false,
      marksAwarded: 0,
      maxMarks: 2,
    });
  });

  it('grades mixed quizzes accurately and preserves data across type switching', () => {
    const base = normalizeQuizQuestion({
      id: 'q_switch',
      question_text: 'Editable question',
      question_type: 'multiple_choice',
      options: ['A', 'B', 'C'],
      correct_option_index: 2,
      marks: 2,
    });

    const asCheckboxes = switchQuestionType(base, 'checkboxes');
    assert.equal(asCheckboxes.question_type, 'checkboxes');
    assert.deepEqual(asCheckboxes.correct_option_indices, [2]);

    const asShort = switchQuestionType(asCheckboxes, 'short_answer');
    assert.equal(asShort.question_type, 'short_answer');
    assert.ok(Array.isArray(asShort.accepted_answers) && asShort.accepted_answers.length >= 1);

    const backToMcq = switchQuestionType(asShort, 'multiple_choice');
    assert.equal(backToMcq.question_type, 'multiple_choice');
    assert.deepEqual(backToMcq.options, ['A', 'B', 'C']);

    const quizQuestions = [
      normalizeQuizQuestion({
        id: 'm1',
        question_type: 'multiple_choice',
        options: ['One', 'Two'],
        correct_option_index: 0,
        marks: 1,
      }),
      normalizeQuizQuestion({
        id: 'c1',
        question_type: 'checkboxes',
        options: ['A', 'B', 'C'],
        correct_option_indices: [0, 2],
        marks: 2,
      }),
      normalizeQuizQuestion({
        id: 's1',
        question_type: 'short_answer',
        accepted_answers: ['SQL', 'Structured Query Language'],
        marks: 2,
      }),
    ];

    const graded = gradeQuizQuestions(quizQuestions, {
      m1: 0,
      c1: [0, 2],
      s1: '  structured   query language ',
    });
    assert.equal(graded.score, 5);
    assert.equal(graded.totalMarks, 5);
    assert.equal(graded.percentage, 100);

    const serialized = serializeQuizAnswers(quizQuestions, {
      m1: 0,
      c1: [0, 2],
      s1: 'SQL',
    });
    assert.deepEqual(serialized, [
      { question_id: 'm1', selected_option_index: 0, selected_option_indices: [0], answer_text: null },
      { question_id: 'c1', selected_option_index: 0, selected_option_indices: [0, 2], answer_text: null },
      { question_id: 's1', selected_option_index: null, selected_option_indices: null, answer_text: 'SQL' },
    ]);
  });
});
