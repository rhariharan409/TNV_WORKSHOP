import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCertificateDataFromRecord,
  generateCertificatePDF,
  validateCertificateData,
  type CertificateLayout,
} from '../src/lib/certificateGenerator.ts';

describe('certificateGenerator (shared spec + PDF renderer)', () => {
  const logoBytes = fs.readFileSync(path.resolve(process.cwd(), 'public/tnv-logo.png'));
  const logoDataUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;

  it('generates valid A4 landscape PDFs across all 4 layout themes with real logo & watermark', () => {
    const layouts: CertificateLayout[] = ['classic', 'modern', 'executive', 'minimalist'];

    for (const layout of layouts) {
      const doc = generateCertificatePDF(
        {
          studentName: 'Aaravindhan Subramanian',
          collegeName: 'PSG College of Technology',
          department: 'Computer Science & Engineering',
          workshopTitle: 'Distributed Cloud Systems & Architecture',
          certificateNumber: `TNV-2026-C10000-${layout}`,
          completionDate: '2026-12-10',
          issueDate: '2026-12-13',
          overallScore: 94,
          grade: 'A+',
          layout,
          badgeTitle: 'Certificate of Industry Excellence & Completion',
          signatoryName: 'Dr. Kavitha Ramanathan',
          signatoryTitle: 'Dean of Technical Programs',
        },
        { logoDataUrl }
      );

      const output = doc.output('arraybuffer');
      assert.ok(output.byteLength > 5000, `Expected non-trivial PDF size for ${layout}`);
      const header = Buffer.from(output.slice(0, 8)).toString('ascii');
      assert.ok(header.startsWith('%PDF-'), `Expected valid %PDF header for ${layout}`);
    }
  });

  it('wraps and shrinks very long student, college, and course names without throwing', () => {
    const doc = generateCertificatePDF(
      {
        studentName:
          'Thirumalai Venkatasubramanian Narayanaswamy Balasubramaniam Rajagopalan',
        collegeName:
          'Government College of Engineering and Technology Autonomous Research Institute, Coimbatore Campus',
        department:
          'Department of Electronics, Telecommunication & Distributed Cloud Infrastructure Engineering',
        workshopTitle:
          'Enterprise Full Stack Web Engineering, Kubernetes Orchestration, Zero-Trust Security & Production Reliability Engineering',
        certificateNumber: 'TNV-2026-C999999',
        completionDate: '2026-12-10',
        issueDate: '2026-12-13',
        overallScore: 88,
        grade: 'A',
        layout: 'classic',
        badgeTitle:
          'Executive Certificate of Advanced Industry Excellence & Engineering Completion',
        signatoryName: 'Dr. Sundaresan Krishnamoorthy',
        signatoryTitle: 'Senior Academic Council Chair & Distinguished Faculty Advisor',
        isForceIssued: true,
      },
      { logoDataUrl }
    );

    assert.equal(doc.getNumberOfPages(), 1);
    const pdfBytes = doc.output('arraybuffer');
    assert.ok(pdfBytes.byteLength > 5000);
  });

  it('resolves course-selected template fields and real course name without hardcoded defaults', () => {
    const resolved = buildCertificateDataFromRecord(
      {
        id: 'cert-1',
        certificate_number: 'TNV-2026-C777111',
        student_id: 'stu-1',
        course_id: 'course-1',
        issue_date: '2026-12-13',
        completion_date: '2026-12-12',
        status: 'issued',
        overall_score: 91,
        grade: 'A+',
        created_at: '2026-12-13T00:00:00Z',
        student: {
          id: 'stu-1',
          email: 'ananya@example.edu',
          full_name: 'Ananya Sundaram',
          college_name: 'CEG Anna University',
          department: 'Information Technology',
          role: 'student',
          is_suspended: false,
          created_at: '2026-12-01T00:00:00Z',
        },
        course: {
          id: 'course-1',
          title: 'Applied Rust & Embedded Linux',
          slug: 'applied-rust',
          order_index: 1,
          is_published: true,
          certificate_template_id: 'tpl-exec-2',
          created_at: '2026-12-01T00:00:00Z',
        },
      },
      {
        templates: [
          {
            id: 'tpl-classic-1',
            template_name: 'Default Classic',
            signatory_name: 'Fallback Person',
            signatory_title: 'Director',
            badge_title: 'Classic Badge',
            min_course_progress_percentage: 80,
            require_all_assignments: true,
            require_project_approval: true,
            min_exam_percentage: 50,
            is_active: true,
            layout: 'classic',
          },
          {
            id: 'tpl-exec-2',
            template_name: 'Custom Executive',
            signatory_name: 'Dr. Meenakshi Sundaram',
            signatory_title: 'Head of Embedded Systems',
            signature_image_url: 'https://example.com/sig.png',
            badge_title: 'Distinguished Systems Fellowship',
            min_course_progress_percentage: 85,
            require_all_assignments: true,
            require_project_approval: true,
            min_exam_percentage: 60,
            is_active: true,
            layout: 'executive',
          },
        ],
      }
    );

    assert.equal(resolved.workshopTitle, 'Applied Rust & Embedded Linux');
    assert.equal(resolved.signatoryName, 'Dr. Meenakshi Sundaram');
    assert.equal(resolved.signatoryTitle, 'Head of Embedded Systems');
    assert.equal(resolved.signatureImageUrl, 'https://example.com/sig.png');
    assert.equal(resolved.badgeTitle, 'Distinguished Systems Fellowship');
    assert.equal(resolved.layout, 'executive');
    assert.equal(resolved.certificateNumber, 'TNV-2026-C777111');
  });

  it('rejects missing required fields via validateCertificateData', () => {
    const res = validateCertificateData({
      studentName: '',
      workshopTitle: '',
      certificateNumber: '',
      completionDate: '',
      issueDate: '',
    });
    assert.equal(res.valid, false);
    assert.ok(res.errors.length >= 4);
  });

  it('keeps missing score and grade as undefined/null instead of defaulting to 0 or A+', () => {
    const resolved = buildCertificateDataFromRecord({
      id: 'cert-null',
      certificate_number: 'TNV-2026-CNULL',
      student_id: 'stu-null',
      course_id: 'course-null',
      issue_date: '2026-12-13',
      completion_date: '2026-12-13',
      status: 'issued',
      overall_score: null,
      grade: null,
      created_at: '2026-12-13T00:00:00Z',
      student: {
        id: 'stu-null',
        email: 'nulltest@example.edu',
        full_name: 'Legacy Student',
        role: 'student',
        is_suspended: false,
        created_at: '2026-12-01T00:00:00Z',
      },
      course: {
        id: 'course-null',
        title: 'Legacy Workshop Course',
        slug: 'legacy-workshop',
        order_index: 1,
        is_published: true,
        created_at: '2026-12-01T00:00:00Z',
      },
    });

    assert.equal(resolved.overallScore, undefined);
    assert.equal(resolved.grade, undefined);

    const doc = generateCertificatePDF(resolved, { logoDataUrl });
    assert.equal(doc.getNumberOfPages(), 1);
  });
});
