import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyExistingEmailsToParsedRows,
  generateBulkStudentCSVTemplate,
  generateFailedStudentsCSV,
  parseAndValidateBulkStudentMatrix,
  parseStudentCsvMatrix,
} from '../src/lib/bulkStudentParser.ts';

test('generateBulkStudentCSVTemplate round-trips cleanly and skips # instruction comments', () => {
  const csv = generateBulkStudentCSVTemplate();
  const matrix = parseStudentCsvMatrix(csv);
  const parsed = parseAndValidateBulkStudentMatrix(matrix);

  assert.equal(parsed.totalRows, 2);
  assert.equal(parsed.validRows.length, 2);
  assert.equal(parsed.invalidRows.length, 0);
  assert.equal(parsed.validRows[0].fullName, 'Arjun Kumar');
  assert.equal(parsed.validRows[0].email, 'arjun.kumar@example.com');
});

test('parseAndValidateBulkStudentMatrix catches missing fields, invalid emails, duplicates in file, and existing emails', () => {
  const matrix = [
    ['Full Name', 'Email', 'Phone'],
    ['', 'missingname@example.com', '9999999999'],
    ['Bad Email Student', 'not-an-email', '9999999998'],
    ['Valid One', 'valid1@example.com', '9999999997'],
    ['Duplicate Email', 'VALID1@example.com', '9999999996'],
    ['Existing User', 'existing@example.com', '9999999995'],
    ['Valid Two', 'valid2@example.com', '9999999994'],
  ];

  const parsed = parseAndValidateBulkStudentMatrix(matrix, ['Existing@Example.com']);

  assert.equal(parsed.totalRows, 6);
  assert.equal(parsed.validRows.length, 2);
  assert.equal(parsed.invalidRows.length, 4);

  assert.match(parsed.rows[0].reason || '', /Full Name/);
  assert.match(parsed.rows[1].reason || '', /Invalid email/);
  assert.equal(parsed.rows[2].status, 'valid');
  assert.match(parsed.rows[3].reason || '', /Duplicate email/);
  assert.match(parsed.rows[4].reason || '', /already exists/i);
  assert.equal(parsed.rows[5].status, 'valid');

  // Re-applying late server check converts valid2 when server reports it exists
  const afterServerCheck = applyExistingEmailsToParsedRows(parsed, ['valid2@example.com']);
  assert.equal(afterServerCheck.validRows.length, 1);
  assert.equal(afterServerCheck.invalidRows.length, 5);
});

test('generateFailedStudentsCSV emits properly escaped header & reasons', () => {
  const csv = generateFailedStudentsCSV([
    {
      rowNumber: 4,
      fullName: 'Duplicate, Student',
      email: 'dup@example.com',
      reason: 'Account already exists',
    },
  ]);

  assert.ok(csv.includes('"Row Number","Full Name","Email"'));
  assert.ok(csv.includes('"4","Duplicate, Student","dup@example.com"'));
  assert.ok(csv.includes('"Account already exists"'));
});
