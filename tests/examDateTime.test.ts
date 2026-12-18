import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isoToLocalDateTime,
  localDateTimeToIso,
  validateExamScheduleWindow,
} from '../src/lib/examDateTime.ts';

test('localDateTimeToIso and isoToLocalDateTime preserve date and time accurately in the same local timezone', () => {
  const originalDate = '2027-03-15';
  const originalTime = '18:30';

  const iso = localDateTimeToIso(originalDate, originalTime);
  assert.ok(iso, 'Expected valid ISO timestamp');

  const roundTrip = isoToLocalDateTime(iso);
  assert.equal(roundTrip.date, originalDate);
  assert.equal(roundTrip.time24, originalTime);
});

test('validateExamScheduleWindow rejects past dates and end times on or before start times', () => {
  const fixedNow = new Date(2026, 11, 18, 12, 0, 0).getTime();

  // Past start rejected on new exam
  const pastStart = validateExamScheduleWindow(
    { date: '2026-12-18', time24: '10:00' },
    { date: '2026-12-19', time24: '12:00' },
    { nowMs: fixedNow, isEdit: false }
  );
  assert.equal(pastStart.valid, false);
  assert.match(pastStart.startError || '', /past/i);

  // End before or equal to start rejected
  const invertedWindow = validateExamScheduleWindow(
    { date: '2026-12-20', time24: '14:00' },
    { date: '2026-12-20', time24: '14:00' },
    { nowMs: fixedNow, isEdit: false }
  );
  assert.equal(invertedWindow.valid, false);
  assert.match(invertedWindow.endError || '', /after/i);

  // Future start & strictly later end passes
  const validWindow = validateExamScheduleWindow(
    { date: '2026-12-20', time24: '09:00' },
    { date: '2026-12-20', time24: '11:30' },
    { nowMs: fixedNow, isEdit: false }
  );
  assert.equal(validWindow.valid, true);
  assert.ok(validWindow.startIso);
  assert.ok(validWindow.endIso);
});
