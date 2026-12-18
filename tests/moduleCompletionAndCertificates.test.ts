import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Certificate, CertificateTemplate, Session, SessionProgress } from '../src/types/database';
import {
  ALLOW_ANY_MODULE_ORDER,
  checkBulkCertificateCandidateEligibility,
  computeCourseCompletionStatus,
  enforceStrict100PercentCourseEligibility,
  isModuleUnlocked,
} from '../src/lib/moduleProgress.ts';
import { buildCertificateDataFromRecord } from '../src/lib/certificateGenerator.ts';
import { runBulkCertificateBatch, type BulkCandidateInput } from '../src/lib/bulkCertificateService.ts';

function makeSession(id: string, moduleId: string, title: string, type: Session['session_type'] = 'video'): Session {
  return {
    id,
    module_id: moduleId,
    title,
    session_type: type,
    order_index: 1,
    duration_minutes: 30,
    is_published: true,
    created_at: '2026-12-18T00:00:00Z',
  };
}

function makeProgress(sessionId: string): SessionProgress {
  return {
    id: `prog-${sessionId}`,
    student_id: 'stu-1',
    session_id: sessionId,
    is_completed: true,
    created_at: '2026-12-18T00:00:00Z',
  };
}

const modules = [
  { id: 'm1', title: 'Module 1: Fundamentals' },
  { id: 'm2', title: 'Module 2: Architecture' },
  { id: 'm3', title: 'Module 3: Deployment' },
];

const sessionsByModule: Record<string, Session[]> = {
  m1: [makeSession('s1a', 'm1', 'Intro Video'), makeSession('s1b', 'm1', 'Setup Guide')],
  m2: [makeSession('s2a', 'm2', 'Core Design'), makeSession('s2q', 'm2', 'Module 2 Quiz', 'quiz')],
  m3: [makeSession('s3a', 'm3', 'Production Deploy')],
};

describe('moduleProgress & certificate completion gates', () => {
  it('skipping modules: ALLOW_ANY_MODULE_ORDER unlocks every module for enrolled students while preserving sequential mode', () => {
    assert.equal(ALLOW_ANY_MODULE_ORDER, true);

    // Enrolled student with zero progress can jump directly to Module 3
    for (let idx = 0; idx < modules.length; idx++) {
      assert.equal(
        isModuleUnlocked({
          moduleIndex: idx,
          modules,
          sessionsByModule,
          progressList: [],
          isEnrolled: true,
        }),
        true
      );
    }

    // Unenrolled user is locked out
    assert.equal(
      isModuleUnlocked({
        moduleIndex: 0,
        modules,
        sessionsByModule,
        progressList: [],
        isEnrolled: false,
      }),
      false
    );

    // Sequential mode (when flag is false) still locks Module 2 & 3 until previous modules complete
    assert.equal(
      isModuleUnlocked({
        moduleIndex: 0,
        modules,
        sessionsByModule,
        progressList: [],
        isEnrolled: true,
        allowAnyModuleOrder: false,
      }),
      true
    );
    assert.equal(
      isModuleUnlocked({
        moduleIndex: 2,
        modules,
        sessionsByModule,
        progressList: [makeProgress('s1a'), makeProgress('s1b')],
        isEnrolled: true,
        allowAnyModuleOrder: false,
      }),
      false
    );
  });

  it('partial completion: denies certificate when only skipped later modules are done or exam is not passed', async () => {
    // Student skipped Module 1 & 2 and completed only Module 3
    const partialStatus = computeCourseCompletionStatus({
      modules,
      sessionsByModule,
      progressList: [makeProgress('s3a')],
      hasCourseExam: false,
      isExamPassed: false,
    });

    assert.equal(partialStatus.completedModulesCount, 1);
    assert.equal(partialStatus.moduleSummaries[0].isCompleted, false);
    assert.equal(partialStatus.moduleSummaries[1].isCompleted, false);
    assert.equal(partialStatus.moduleSummaries[2].isCompleted, true);
    assert.equal(partialStatus.allModulesCompleted, false);
    assert.equal(partialStatus.canEarnCertificate, false);

    // All modules done, but course exam not passed -> no certificate
    const allProg = [
      makeProgress('s1a'),
      makeProgress('s1b'),
      makeProgress('s2a'),
      makeProgress('s2q'),
      makeProgress('s3a'),
    ];
    const awaitingExamStatus = computeCourseCompletionStatus({
      modules,
      sessionsByModule,
      progressList: allProg,
      passedQuizzes: new Set(['m2', 's2q']),
      hasCourseExam: true,
      isExamPassed: false,
    });

    assert.equal(awaitingExamStatus.allModulesCompleted, true);
    assert.equal(awaitingExamStatus.canEarnCertificate, false);
    assert.equal(awaitingExamStatus.progressPercent, 80);

    // Bulk certificate service rejects partial completion candidates before calling issueCertificate
    let issueCalled = false;
    const partialCandidate: BulkCandidateInput = {
      key: 'stu-partial:c1',
      studentId: 'stu-partial',
      studentName: 'Partial Student',
      email: 'partial@example.edu',
      courseId: 'c1',
      courseTitle: 'Cloud Course',
      allModulesCompleted: false,
      progressPercentage: 40,
      hasCourseExam: true,
      isExamPassed: false,
      isForceIssued: false,
    };
    const report = await runBulkCertificateBatch({
      candidates: [partialCandidate],
      template: null as unknown as CertificateTemplate,
      sendEmails: false,
      action: 'generate',
      deps: {
        issueCertificate: async () => {
          issueCalled = true;
          throw new Error('Should not be invoked');
        },
        buildCertificatePayload: (cert, opts) => buildCertificateDataFromRecord(cert, opts),
        renderPdfBase64: async () => 'JVBERi0xLjQK' + 'A'.repeat(120),
        sendEmail: async () => ({ success: true }),
      },
    });
    assert.equal(issueCalled, false);
    assert.equal(report.failed, 1);
    assert.match(report.details[0].reason, /All required modules must be completed/i);
  });

  it('full completion (even completed out of order): marks every module completed and allows certificate issuance', async () => {
    // Student finished Module 3 first, then Module 1, then Module 2 (+ quiz) + passed course exam
    const completeProg = [
      makeProgress('s3a'),
      makeProgress('s1a'),
      makeProgress('s1b'),
      makeProgress('s2a'),
      makeProgress('s2q'),
    ];
    const fullStatus = computeCourseCompletionStatus({
      modules,
      sessionsByModule,
      progressList: completeProg,
      passedQuizzes: new Set(['m2', 's2q']),
      hasCourseExam: true,
      isExamPassed: true,
    });

    assert.equal(fullStatus.completedModulesCount, 3);
    assert.equal(fullStatus.totalModulesCount, 3);
    assert.ok(fullStatus.moduleSummaries.every((m) => m.isCompleted));
    assert.equal(fullStatus.allModulesCompleted, true);
    assert.equal(fullStatus.canEarnCertificate, true);
    assert.equal(fullStatus.progressPercent, 100);

    // Candidate eligibility guard passes and bulk generator issues certificate cleanly
    const check = checkBulkCertificateCandidateEligibility({
      allModulesCompleted: fullStatus.allModulesCompleted,
      progressPercentage: fullStatus.progressPercent,
      hasCourseExam: true,
      isExamPassed: true,
      isForceIssued: false,
    });
    assert.equal(check.eligible, true);

    let issuedCount = 0;
    const report = await runBulkCertificateBatch({
      candidates: [
        {
          key: 'stu-full:c1',
          studentId: 'stu-full',
          studentName: 'Full Completion Student',
          email: 'full@example.edu',
          courseId: 'c1',
          courseTitle: 'Cloud Course',
          allModulesCompleted: true,
          progressPercentage: 100,
          hasCourseExam: true,
          isExamPassed: true,
          isForceIssued: false,
        },
      ],
      template: null as unknown as CertificateTemplate,
      sendEmails: false,
      action: 'generate',
      deps: {
        issueCertificate: async (studentId, courseId): Promise<Certificate> => {
          issuedCount += 1;
          return {
            id: 'cert-full-1',
            certificate_number: 'TNV-2026-C999999',
            student_id: studentId,
            course_id: courseId,
            issue_date: '2026-12-18',
            status: 'issued',
            overall_score: 94,
            grade: 'A+',
            created_at: '2026-12-18T00:00:00Z',
          };
        },
        buildCertificatePayload: (cert, opts) => buildCertificateDataFromRecord(cert, opts),
        renderPdfBase64: async () => 'JVBERi0xLjQK' + 'A'.repeat(120),
        sendEmail: async () => ({ success: true }),
      },
    });

    assert.equal(issuedCount, 1);
    assert.equal(report.succeeded, 1);
    assert.equal(report.failed, 0);
  });

  it('ignores lower template Min Progress values and requires 100% completion of all required modules', () => {
    // Even if a template sets min_course_progress_percentage = 50 and legacy isCompleted = true at 85%, deny certificate
    const partialWithPermissiveTemplate = checkBulkCertificateCandidateEligibility({
      allModulesCompleted: false,
      progressPercentage: 85,
      isCompleted: true,
      templateMinProgressPercentage: 50,
      hasCourseExam: false,
    });
    assert.equal(partialWithPermissiveTemplate.eligible, false);
    assert.match(partialWithPermissiveTemplate.reason || '', /100%/i);

    const partialProgressOnly = checkBulkCertificateCandidateEligibility({
      progressPercentage: 85,
      isCompleted: true,
      templateMinProgressPercentage: 50,
    });
    assert.equal(partialProgressOnly.eligible, false);

    // Defense-in-depth normalization overrides permissive legacy backend RPC responses (< 100%)
    const normalizedPartial = enforceStrict100PercentCourseEligibility({
      is_eligible: true,
      progress_percentage: 85,
      completed_modules: 2,
      total_modules: 3,
      completed_sessions: 4,
      total_sessions: 5,
    });
    assert.equal(normalizedPartial.is_eligible, false);
    assert.equal(normalizedPartial.all_modules_completed, false);
    assert.match(normalizedPartial.reason || '', /100%/i);

    // Only 100% across all required modules & sessions passes
    const normalizedFull = enforceStrict100PercentCourseEligibility({
      is_eligible: true,
      all_modules_completed: true,
      progress_percentage: 100,
      completed_modules: 3,
      total_modules: 3,
      completed_sessions: 5,
      total_sessions: 5,
      assignments_satisfied: true,
      exams_satisfied: true,
    });
    assert.equal(normalizedFull.is_eligible, true);
    assert.equal(normalizedFull.all_modules_completed, true);
  });
});
