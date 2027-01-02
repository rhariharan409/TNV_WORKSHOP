import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatDuration,
  parseIntegerHoursInput,
  formatCourseDurationDisplay,
  findDuplicateCategory,
  validateThumbnailFile,
  validateCourseForPublish,
  isCourseDraft,
} from '../src/lib/courseUtils.ts';

describe('courseUtils (duration, categories, thumbnails, publish validation)', () => {
  it('formats integer hours into days and hours exactly as specified', () => {
    assert.equal(formatDuration(1), '1 hour');
    assert.equal(formatDuration(6), '6 hours');
    assert.equal(formatDuration(24), '1 day');
    assert.equal(formatDuration(25), '1 day 1 hour');
    assert.equal(formatDuration(30), '1 day 6 hours');
    assert.equal(formatDuration(48), '2 days');
    assert.equal(formatDuration(55), '2 days 7 hours');
  });

  it('rejects decimals, text, and non-positive duration values', () => {
    assert.deepEqual(parseIntegerHoursInput('30'), { valid: true, hours: 30 });
    assert.equal(parseIntegerHoursInput('6.5').valid, false);
    assert.equal(parseIntegerHoursInput('24 hours').valid, false);
    assert.equal(parseIntegerHoursInput('6 weeks').valid, false);
    assert.equal(parseIntegerHoursInput('0').valid, false);
    assert.equal(parseIntegerHoursInput('').valid, false);

    assert.equal(formatCourseDurationDisplay({ duration_hours: 30, duration: 'legacy' }), '1 day 6 hours');
    assert.equal(formatCourseDurationDisplay({ duration_hours: null, duration: '48' }), '2 days');
    assert.equal(formatCourseDurationDisplay({ duration_hours: null, duration: '6 Weeks (36 Hours)' }), '6 Weeks (36 Hours)');
  });

  it('detects duplicate categories case-insensitively with whitespace normalization', () => {
    const existing = ['Cloud Computing', 'AI & Machine Learning'];
    assert.equal(findDuplicateCategory(existing, '  cloud   computing '), 'Cloud Computing');
    assert.equal(findDuplicateCategory(existing, 'Cyber Security'), null);
  });

  it('validates thumbnail image type (jpg/png/webp) and 2 MB size limit', () => {
    assert.equal(validateThumbnailFile({ name: 'cover.jpg', type: 'image/jpeg', size: 500_000 }).valid, true);
    assert.equal(validateThumbnailFile({ name: 'cover.png', type: 'image/png', size: 1_500_000 }).valid, true);
    assert.equal(validateThumbnailFile({ name: 'cover.webp', type: 'image/webp', size: 2 * 1024 * 1024 }).valid, true);

    assert.equal(validateThumbnailFile({ name: 'doc.pdf', type: 'application/pdf', size: 100_000 }).valid, false);
    assert.equal(validateThumbnailFile({ name: 'anim.gif', type: 'image/gif', size: 100_000 }).valid, false);
    assert.equal(validateThumbnailFile({ name: 'big.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 + 1 }).valid, false);
  });

  it('enforces mandatory publish validation without depending on what_you_will_learn', () => {
    const incomplete = validateCourseForPublish({
      title: 'Draft Course',
      description: '',
      category: 'Cloud Computing',
      level: 'intermediate',
      durationHoursInput: '12.5',
      instructorName: '',
      isPaid: true,
      price: '0',
      modules: [],
      examTitle: 'Final Exam',
      examQuestionsCount: 0,
    });
    assert.equal(incomplete.valid, false);
    assert.ok(incomplete.fieldErrors.description);
    assert.ok(incomplete.fieldErrors.duration);
    assert.ok(incomplete.fieldErrors.instructorName);
    assert.ok(incomplete.fieldErrors.price);
    assert.ok(incomplete.fieldErrors.modules);
    assert.ok(incomplete.fieldErrors.exam);

    const completeFree = validateCourseForPublish({
      title: 'Valid Free Course',
      description: 'Full curriculum description.',
      category: 'Cloud Computing',
      level: 'beginner',
      durationHoursInput: '30',
      instructorName: 'Dr. T. N. Venkatesh',
      isPaid: false,
      price: '0',
      modules: [{ sessions: [{ id: 's1' }] }],
      examTitle: '',
      examQuestionsCount: 0,
    });
    assert.equal(completeFree.valid, true);
    assert.equal(completeFree.missingItems.length, 0);

    assert.equal(isCourseDraft({ is_published: false, status: 'draft' }), true);
    assert.equal(isCourseDraft({ is_published: true, status: 'draft' }), true);
    assert.equal(isCourseDraft({ is_published: true, status: 'published' }), false);
  });

  it('CourseCreate wizard hides Save & Publish and yellow warning box on Steps 1-4 and gates publish on Step 5', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/admin/CourseCreate.tsx'),
      'utf-8'
    );

    const step1Start = src.indexOf('{step === 1 && (');
    const step5Start = src.indexOf('{step === 5 && (');
    assert.ok(step1Start > -1 && step5Start > step1Start);

    const steps1To4Section = src.slice(step1Start, step5Start);
    const step5Section = src.slice(step5Start);

    // Earlier steps must have no Save & Publish button and no yellow warning banner
    assert.equal(steps1To4Section.includes('Save &amp; Publish'), false);
    assert.equal(steps1To4Section.includes('Save & Publish'), false);
    assert.equal(steps1To4Section.includes("t('common.saveAndPublish')"), false);
    assert.equal(steps1To4Section.includes('Save Draft is available anytime'), false);

    // Existing handlers and Step 5 Save as Draft + Save & Publish + red validation list remain intact
    assert.equal(src.includes('const handleSaveAndPublishStep1'), true);
    assert.equal(src.includes('const handlePublishCourse'), true);
    assert.equal(
      step5Section.includes('Save as Draft') || step5Section.includes("t('common.saveDraft')"),
      true
    );
    assert.equal(
      step5Section.includes('Save &amp; Publish') || step5Section.includes("t('common.saveAndPublish')"),
      true
    );
    assert.equal(step5Section.includes('text-rose-600'), true);
    assert.equal(step5Section.includes('disabled={isSaving || !publishValidation.valid}'), true);
  });
});
