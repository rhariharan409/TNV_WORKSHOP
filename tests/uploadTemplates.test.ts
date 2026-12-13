import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Profile } from '../src/types/database';
import {
  generateQuestionCSVTemplate,
  parseQuestionsCSV,
} from '../src/lib/csvQuestionParser.ts';
import {
  generateMeetAttendanceCSVTemplate,
  parseMeetAttendanceCSVText,
} from '../src/lib/meetAttendanceParser.ts';

describe('Part 4 upload templates & row-wise validation', () => {
  it('exam question template downloads with instructions, re-uploads cleanly unchanged, and shows row-wise errors on malformed/invalid rows', () => {
    const csv = generateQuestionCSVTemplate();
    assert.ok(csv.includes('# FORMAT INSTRUCTIONS:'));
    assert.ok(csv.includes('question,option_a,option_b,option_c,option_d,correct,marks'));

    const parsed = parseQuestionsCSV(csv);
    assert.equal(parsed.length, 5, 'Should import all 5 sample rows and skip # instructions');
    assert.ok(parsed.every((r) => r.isValid), 'Every sample row in template must be valid');

    const badCsv =
      generateQuestionCSVTemplate() +
      '"","OptA","OptB","OptC","OptD","A",2\n' + // missing question
      '"Only one option question","OptA","","","","A",2\n' + // < 2 options
      '"Bad correct answer","A1","B1","C1","D1","Z",2\n' + // invalid correct
      '"Bad marks row","A1","B1","C1","D1","A","not-a-number"\n' + // invalid marks
      '"Unclosed quote row,A1,B1,C1,D1,A,2\n'; // malformed quotes

    const badParsed = parseQuestionsCSV(badCsv);
    const invalidRows = badParsed.filter((r) => !r.isValid);
    assert.equal(invalidRows.length, 5, 'Should flag all 5 invalid/malformed rows individually');
    assert.match(invalidRows[0].error || '', /Missing question/);
    assert.match(invalidRows[1].error || '', /Minimum 2/);
    assert.match(invalidRows[2].error || '', /Invalid correct answer/);
    assert.match(invalidRows[3].error || '', /Invalid marks/);
    assert.match(invalidRows[4].error || '', /Malformed CSV row/);
  });

  it('rejects completely malformed question CSV headers', () => {
    assert.throws(
      () => parseQuestionsCSV('badcol1,badcol2\nval1,val2\n'),
      /Invalid template headers/
    );
  });

  it('meet attendance template downloads with instructions, ignores # lines, and flags malformed/invalid rows row-wise', () => {
    const students: Profile[] = [
      {
        id: 'stu-1',
        email: 'arjun.kumar@example.com',
        full_name: 'Arjun Kumar',
        role: 'student',
        is_suspended: false,
        created_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'stu-2',
        email: 'priya.sharma@example.com',
        full_name: 'Priya Sharma',
        role: 'student',
        is_suspended: false,
        created_at: '2026-12-01T00:00:00Z',
      },
    ];

    const templateCsv = generateMeetAttendanceCSVTemplate();
    assert.ok(templateCsv.includes('# FORMAT INSTRUCTIONS:'));
    assert.ok(templateCsv.includes('"Email","Participant Name","Duration","Time Joined"'));

    const resUnchanged = parseMeetAttendanceCSVText(templateCsv, students);
    assert.equal(resUnchanged.matched.length, 2, 'Both sample students match cleanly');
    assert.equal(resUnchanged.unmatched.length, 0, 'Instruction lines are NOT treated as errors or data');

    const badMeetCsv =
      templateCsv +
      '\r\n"not-an-email","Broken Email","30 min","10:05 AM"\r\n' +
      '"arjun.kumar@example.com","Bad Duration","xyz-bad-duration","10:00 AM"\r\n' +
      '"unknown.person@example.com","Outsider","25 min","10:00 AM"\r\n';

    const badRes = parseMeetAttendanceCSVText(badMeetCsv, students);
    assert.equal(badRes.matched.length, 2);
    assert.equal(badRes.unmatched.length, 3);
    assert.match(badRes.unmatched[0].reason, /Invalid email format/);
    assert.match(badRes.unmatched[1].reason, /Malformed duration/);
    assert.match(badRes.unmatched[2].reason, /not matched/);
  });
});
