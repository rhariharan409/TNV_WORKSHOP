import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Certificate, CertificateTemplate } from '../src/types/database';
import { buildCertificateDataFromRecord } from '../src/lib/certificateGenerator.ts';
import {
  resolveCertificateVerifyUrl,
  runBulkCertificateBatch,
  type BulkCandidateInput,
  type SendCertificateEmailParams,
} from '../src/lib/bulkCertificateService.ts';

const sharedTemplate: CertificateTemplate = {
  id: 'tpl-batch-exec',
  template_name: 'Batch Executive Gold',
  signatory_name: 'Dr. Kavitha Ramanathan',
  signatory_title: 'Director of Academic Affairs',
  badge_title: 'Distinguished Completion Certificate',
  layout: 'executive',
  min_course_progress_percentage: 80,
  require_all_assignments: true,
  require_project_approval: true,
  min_exam_percentage: 50,
  is_active: true,
};

function makeCert(studentId: string, courseId: string, idx: number): Certificate {
  return {
    id: `cert-${idx}`,
    certificate_number: `TNV-2026-C0000${idx}`,
    student_id: studentId,
    course_id: courseId,
    issue_date: '2026-12-13',
    completion_date: '2026-12-13',
    status: 'issued',
    overall_score: 92,
    grade: 'A+',
    created_at: '2026-12-13T00:00:00Z',
  };
}

describe('bulkCertificateService (batch generation, email, and retry-failed-only)', () => {
  it('continues batch on invalid email and simulated failure, uses same template, and retries only failed without duplicates', async () => {
    const issuedCalls: string[] = [];
    const emailCalls: SendCertificateEmailParams[] = [];
    const seenTemplateIds: Array<string | null | undefined> = [];

    const candidates: BulkCandidateInput[] = [
      {
        key: 's1:c1',
        studentId: 's1',
        studentName: 'Valid Student',
        email: 'valid@example.edu',
        courseId: 'c1',
        courseTitle: 'Distributed Cloud Systems',
        score: 95,
      },
      {
        key: 's2:c1',
        studentId: 's2',
        studentName: 'Bad Email Student',
        email: 'not-an-email',
        courseId: 'c1',
        courseTitle: 'Distributed Cloud Systems',
        score: 90,
      },
      {
        key: 's3:c1',
        studentId: 's3',
        studentName: 'Simulated Fail Student',
        email: 'simfail@example.edu',
        courseId: 'c1',
        courseTitle: 'Distributed Cloud Systems',
        score: 88,
      },
    ];

    let simShouldFail = true;

    const deps = {
      issueCertificate: async (studentId: string, courseId: string) => {
        issuedCalls.push(`${studentId}:${courseId}`);
        const idx = studentId === 's1' ? 1 : studentId === 's2' ? 2 : 3;
        return makeCert(studentId, courseId, idx);
      },
      buildCertificatePayload: (cert: Certificate, opts: any) =>
        buildCertificateDataFromRecord(cert, opts),
      renderPdfBase64: async (data: any) => {
        // Verify batch uses the SAME template signatory/layout/heading
        assert.equal(data.layout, 'executive');
        assert.equal(data.signatoryName, 'Dr. Kavitha Ramanathan');
        assert.equal(data.badgeTitle, 'Distinguished Completion Certificate');
        return 'JVBERi0xLjQK' + 'A'.repeat(120);
      },
      sendEmail: async (params: SendCertificateEmailParams) => {
        emailCalls.push(params);
        seenTemplateIds.push(params.templateId);
        if (simShouldFail && params.toEmail === 'simfail@example.edu') {
          return { success: false, error: 'Simulated SMTP / Resend failure' };
        }
        return { success: true, messageId: `msg-${params.studentId}` };
      },
      buildVerifyUrl: (num: string) => `https://tnv.example/verify-certificate/${num}`,
    };

    // Initial run: s1 succeeds, s2 fails (invalid email), s3 fails (simulated send failure)
    const report1 = await runBulkCertificateBatch({
      candidates,
      template: sharedTemplate,
      sendEmails: true,
      action: 'generate_and_email',
      batchKey: 'batch-qa-1',
      deps,
    });

    assert.equal(report1.total, 3);
    assert.equal(report1.succeeded, 1);
    assert.equal(report1.failed, 2);
    assert.equal(issuedCalls.length, 3, 'Certificates issued once for all 3');
    assert.equal(emailCalls.length, 2, 'Invalid email s2 skipped before sendEmail, s1 & s3 attempted');
    assert.ok(seenTemplateIds.every((id) => id === 'tpl-batch-exec'));

    const r1S1 = report1.details.find((d) => d.key === 's1:c1')!;
    const r1S2 = report1.details.find((d) => d.key === 's2:c1')!;
    const r1S3 = report1.details.find((d) => d.key === 's3:c1')!;
    assert.equal(r1S1.status, 'success');
    assert.equal(r1S2.status, 'failed');
    assert.match(r1S2.reason, /Invalid or missing email address/);
    assert.equal(r1S3.status, 'failed');
    assert.match(r1S3.reason, /Simulated SMTP/);

    // Fix s2 email & turn off simulated failure; Retry Failed Only
    simShouldFail = false;
    const retryCandidates: BulkCandidateInput[] = [
      candidates[0],
      { ...candidates[1], email: 'fixed-s2@example.edu' },
      candidates[2],
    ];

    const report2 = await runBulkCertificateBatch({
      candidates: retryCandidates,
      template: sharedTemplate,
      sendEmails: true,
      action: 'generate_and_email',
      batchKey: report1.batchKey,
      priorResults: report1.details,
      deps,
    });

    assert.equal(report2.batchKey, 'batch-qa-1');
    assert.equal(report2.total, 3);
    assert.equal(report2.succeeded, 3);
    assert.equal(report2.failed, 0);
    // CRITICAL CHECKS: zero duplicate certificate issuances, zero duplicate email to s1!
    assert.equal(issuedCalls.length, 3, 'No duplicate certificates issued on retry');
    assert.equal(emailCalls.length, 4, 'Only the 2 failed emails were retried (s2 & s3), NOT s1');
    assert.deepEqual(
      emailCalls.slice(2).map((c) => c.studentId),
      ['s2', 's3']
    );
  });

  it('rejects localhost and uses the deployed site URL for verification links', () => {
    assert.equal(
      resolveCertificateVerifyUrl('TNV-2026-001', {
        configuredSiteUrl: 'http://localhost:5173',
        windowOrigin: 'http://127.0.0.1:4173',
      }),
      undefined
    );

    assert.equal(
      resolveCertificateVerifyUrl('TNV-2026-001', {
        configuredSiteUrl: 'http://localhost:5173',
        windowOrigin: 'https://tnv-workshop.vercel.app/',
      }),
      'https://tnv-workshop.vercel.app/verify-certificate/TNV-2026-001'
    );
  });

  it('rejects students below 100% module completion even when template min_course_progress_percentage is 50', async () => {
    const lowThresholdTemplate: CertificateTemplate = {
      ...sharedTemplate,
      min_course_progress_percentage: 50,
    };

    const issuedIds: string[] = [];
    const report = await runBulkCertificateBatch({
      candidates: [
        {
          key: 's-partial:c1',
          studentId: 's-partial',
          studentName: 'Incomplete Student',
          email: 'partial@example.edu',
          courseId: 'c1',
          courseTitle: 'Distributed Cloud Systems',
          allModulesCompleted: false,
          progressPercentage: 85,
          isCompleted: true,
        },
        {
          key: 's-full:c1',
          studentId: 's-full',
          studentName: 'Complete Student',
          email: 'full@example.edu',
          courseId: 'c1',
          courseTitle: 'Distributed Cloud Systems',
          allModulesCompleted: true,
          progressPercentage: 100,
          isCompleted: true,
        },
      ],
      template: lowThresholdTemplate,
      sendEmails: false,
      action: 'generate',
      deps: {
        issueCertificate: async (studentId, courseId) => {
          issuedIds.push(studentId);
          return makeCert(studentId, courseId, issuedIds.length);
        },
        buildCertificatePayload: (cert, opts) => buildCertificateDataFromRecord(cert, opts),
        renderPdfBase64: async () => 'JVBERi0xLjQK' + 'A'.repeat(120),
        sendEmail: async () => ({ success: true }),
      },
    });

    assert.deepEqual(issuedIds, ['s-full']);
    assert.equal(report.total, 2);
    assert.equal(report.succeeded, 1);
    assert.equal(report.failed, 1);
    const rejected = report.details.find((d) => d.key === 's-partial:c1')!;
    assert.equal(rejected.status, 'failed');
    assert.match(rejected.reason, /100%/i);
  });
});
