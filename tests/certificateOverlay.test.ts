import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import type { Certificate, CertificateTemplate } from '../src/types/database';
import {
  CERTIFICATE_BASE_DIMENSIONS,
  CERTIFICATE_BASE_POSITIONS,
  drawUploadedTemplateCertificateToPdfDoc,
  fitPdfSingleLineFontSize,
  formatCompletionDateOneLine,
  formatGradeAndPlaceLine,
  resolveCourseTemplateWithFallback,
  validatePdfRenderableCharacters,
  validateUploadedTemplateDimensions,
} from '../src/lib/certificateBaseLayout.js';
import {
  buildCertificateDataFromRecord,
  generateCertificatePDFAsync,
} from '../src/lib/certificateGenerator.ts';
import { runAutoCertificateTriggerIfEnabled } from '../src/lib/autoCertificateTrigger.ts';

const logoBytes = fs.readFileSync(path.resolve(process.cwd(), 'public/tnv-logo.png'));
const samplePngDataUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;

const uploadedTemplateA: CertificateTemplate = {
  id: 'tpl-uploaded-a',
  template_name: 'Cloud 3:2 Uploaded Template',
  signatory_name: 'Authorized Signatory',
  signatory_title: 'Program Director',
  badge_title: 'Certificate of Completion',
  min_course_progress_percentage: 100,
  require_all_assignments: true,
  require_project_approval: true,
  min_exam_percentage: 50,
  is_active: true,
  layout: 'classic',
  file_path: 'https://example.invalid/templates/cloud-3x2.png',
};

describe('certificateBaseLayout & auto-issue rules', () => {
  it('defines exact 1536x1024 (3:2) dimensions and required field percentage positions', () => {
    assert.equal(CERTIFICATE_BASE_DIMENSIONS.width, 1536);
    assert.equal(CERTIFICATE_BASE_DIMENSIONS.height, 1024);
    assert.equal(CERTIFICATE_BASE_DIMENSIONS.aspectRatio, 1.5);
    assert.deepEqual(
      {
        x: CERTIFICATE_BASE_POSITIONS.studentName.xPct,
        y: CERTIFICATE_BASE_POSITIONS.studentName.yPct,
        w: CERTIFICATE_BASE_POSITIONS.studentName.maxWidthPct,
        style: CERTIFICATE_BASE_POSITIONS.studentName.fontStyle,
      },
      { x: 50, y: 55.3, w: 72, style: 'bolditalic' }
    );
    assert.deepEqual(
      {
        x: CERTIFICATE_BASE_POSITIONS.courseName.xPct,
        y: CERTIFICATE_BASE_POSITIONS.courseName.yPct,
        w: CERTIFICATE_BASE_POSITIONS.courseName.maxWidthPct,
        style: CERTIFICATE_BASE_POSITIONS.courseName.fontStyle,
      },
      { x: 50, y: 72.7, w: 70, style: 'bold' }
    );
    assert.deepEqual(
      {
        x: CERTIFICATE_BASE_POSITIONS.completionDate.xPct,
        y: CERTIFICATE_BASE_POSITIONS.completionDate.yPct,
        w: CERTIFICATE_BASE_POSITIONS.completionDate.maxWidthPct,
      },
      { x: 55.7, y: 80.8, w: 13.5 }
    );
    assert.deepEqual(
      {
        x: CERTIFICATE_BASE_POSITIONS.gradeAndPlace.xPct,
        y: CERTIFICATE_BASE_POSITIONS.gradeAndPlace.yPct,
        w: CERTIFICATE_BASE_POSITIONS.gradeAndPlace.maxWidthPct,
      },
      { x: 50, y: 88.5, w: 60 }
    );
    assert.deepEqual(
      {
        x: CERTIFICATE_BASE_POSITIONS.certificateNumber.xPct,
        y: CERTIFICATE_BASE_POSITIONS.certificateNumber.yPct,
        w: CERTIFICATE_BASE_POSITIONS.certificateNumber.maxWidthPct,
      },
      { x: 50, y: 92.8, w: 50 }
    );
  });

  it('validates 3:2 image ratio within 2% and rejects non-matching aspect ratios', () => {
    assert.equal(validateUploadedTemplateDimensions(1536, 1024).valid, true);
    assert.equal(validateUploadedTemplateDimensions(1500, 1000).valid, true);
    assert.equal(validateUploadedTemplateDimensions(1520, 1000).valid, true); // 1.33% off
    const wide = validateUploadedTemplateDimensions(1920, 1080); // 16:9
    assert.equal(wide.valid, false);
    assert.match(wide.error || '', /3:2/);
    assert.equal(validateUploadedTemplateDimensions(1200, 900).valid, false); // 4:3
  });

  it('formats Grade & Place omitting empty parts cleanly and formats single-line completion dates', () => {
    assert.equal(formatGradeAndPlaceLine('A+', 'Chennai'), 'Grade: A+ | Place: Chennai');
    assert.equal(formatGradeAndPlaceLine('A+', ''), 'Grade: A+');
    assert.equal(formatGradeAndPlaceLine('', 'Coimbatore'), 'Place: Coimbatore');
    assert.equal(formatGradeAndPlaceLine(null, null), '');
    assert.equal(formatCompletionDateOneLine('2026-12-25'), '25-12-2026');
  });

  it('shrinks long names and course titles cleanly using shared uploaded-template PDF renderer', () => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [CERTIFICATE_BASE_DIMENSIONS.pageWidthMm, CERTIFICATE_BASE_DIMENSIONS.pageHeightMm],
    });

    const longStudent =
      'Thirumalai Venkatasubramanian Narayanaswamy Balasubramaniam Rajagopalan';
    const longCourse =
      'Enterprise Full Stack Web Engineering, Kubernetes Orchestration, Zero-Trust Security & Production Reliability Engineering';

    doc.setFont('times', 'bolditalic');
    const fittedStudentPt = fitPdfSingleLineFontSize(
      doc,
      longStudent,
      (72 / 100) * CERTIFICATE_BASE_DIMENSIONS.pageWidthMm,
      27,
      11
    );
    assert.ok(fittedStudentPt < 27);
    doc.setFontSize(fittedStudentPt);
    assert.ok(
      doc.getTextWidth(longStudent) <= (72 / 100) * CERTIFICATE_BASE_DIMENSIONS.pageWidthMm
    );

    drawUploadedTemplateCertificateToPdfDoc(
      doc,
      {
        studentName: longStudent,
        workshopTitle: longCourse,
        certificateNumber: 'TNV-2026-C999999',
        completionDate: '2026-12-25',
        issueDate: '2026-12-25',
        grade: 'A+',
        place: 'Chennai, India',
      },
      { dataOrBytes: samplePngDataUrl, format: 'PNG' }
    );

    const out = doc.output('arraybuffer');
    assert.ok(out.byteLength > 2000);
    assert.ok(Buffer.from(out.slice(0, 5)).toString('ascii') === '%PDF-');
  });

  it('rejects Tamil or other non-Latin characters unsupported by PDF fonts instead of generating a broken certificate', async () => {
    const tamilCheck = validatePdfRenderableCharacters({
      studentName: 'அருண் குமார்',
      workshopTitle: 'Cloud Architecture',
      certificateNumber: 'TNV-2026-C12345',
      issueDate: '2026-12-25',
    });
    assert.equal(tamilCheck.valid, false);
    assert.match(tamilCheck.message || '', /Tamil|non-Latin/i);

    await assert.rejects(
      () =>
        generateCertificatePDFAsync({
          studentName: 'அருண் குமார்',
          workshopTitle: 'Cloud Architecture',
          certificateNumber: 'TNV-2026-C12345',
          completionDate: '2026-12-25',
          issueDate: '2026-12-25',
        }),
      /non-Latin|Tamil/i
    );
  });

  it('keeps Default courses (null certificate_template_id) off uploaded templates and errors cleanly if a course template is missing', async () => {
    const baseCert: Certificate = {
      id: 'cert-1',
      certificate_number: 'TNV-2026-C00001',
      student_id: 'stu-1',
      course_id: 'course-1',
      issue_date: '2026-12-25',
      completion_date: '2026-12-25',
      status: 'issued',
      overall_score: 92,
      grade: 'A+',
      created_at: '2026-12-25T00:00:00Z',
      student: {
        id: 'stu-1',
        email: 'stu@example.edu',
        full_name: 'Ananya Sundaram',
        role: 'student',
        is_suspended: false,
        created_at: '2026-12-01T00:00:00Z',
      },
      course: {
        id: 'course-1',
        title: 'Cloud Course',
        slug: 'cloud-course',
        order_index: 1,
        is_published: true,
        place: 'Chennai',
        certificate_template_id: null,
        created_at: '2026-12-01T00:00:00Z',
      },
    };

    const defaultPayload = buildCertificateDataFromRecord(baseCert, {
      templates: [uploadedTemplateA],
    });
    assert.equal(defaultPayload.templateFilePath, null);
    assert.equal(defaultPayload.place, 'Chennai');

    const pickedDefault = resolveCourseTemplateWithFallback([uploadedTemplateA], null, null);
    assert.equal(pickedDefault, null);

    // Assigned template that was deleted / missing -> requestedTemplateError prevents silent Default fallback
    const missingTplCert: Certificate = {
      ...baseCert,
      course: {
        ...baseCert.course!,
        certificate_template_id: 'deleted-template-id',
      },
    };
    const brokenPayload = buildCertificateDataFromRecord(missingTplCert, {
      templates: [uploadedTemplateA],
    });
    assert.ok(brokenPayload.requestedTemplateError);

    await assert.rejects(() => generateCertificatePDFAsync(brokenPayload), /could not be found/i);
  });

  it('gates automatic server triggers when disabled and invokes once per eligible completion when enabled', async () => {
    const calls: string[] = [];

    const disabledRes = await runAutoCertificateTriggerIfEnabled({
      studentId: 's1',
      courseId: 'c1',
      source: 'exam_submission',
      enabled: false,
      checkEligibility: async () => ({ is_eligible: true }),
      invokeAutoIssueAndEmail: async (s, c) => {
        calls.push(`${s}:${c}`);
      },
    });
    assert.equal(disabledRes.triggered, false);
    assert.equal(calls.length, 0);

    const enabledRes = await runAutoCertificateTriggerIfEnabled({
      studentId: 's1',
      courseId: 'c1',
      source: 'meet_attendance_import',
      enabled: true,
      checkEligibility: async () => ({ is_eligible: true }),
      invokeAutoIssueAndEmail: async (s, c) => {
        calls.push(`${s}:${c}`);
      },
    });
    assert.equal(enabledRes.triggered, true);
    assert.deepEqual(calls, ['s1:c1']);
  });
});
