import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Course } from '../src/types/database';
import {
  deriveCourseOutcomes,
  getCourseBookEnrollAction,
  sanitizeReturnToPath,
  sortCoursesForBook,
  truncateWords,
} from '../src/lib/courseBookUtils.ts';

function makeCourse(overrides: Partial<Course> & { id: string; title: string }): Course {
  return {
    workshop_id: 'w1',
    order_index: 1,
    is_published: true,
    status: 'published',
    created_at: '2026-01-01T00:00:00Z',
    enrolled_count: 0,
    ...overrides,
  };
}

describe('courseBookUtils — ordering, outcomes, and enroll redirect logic', () => {
  it('orders a course with 120 enrollments before a newer course with 0 enrollments and ties by newest date', () => {
    const courses: Course[] = [
      makeCourse({
        id: 'newer-zero',
        title: 'Brand New Course',
        enrolled_count: 0,
        published_at: '2026-12-20T00:00:00Z',
        created_at: '2026-12-20T00:00:00Z',
      }),
      makeCourse({
        id: 'older-popular-html',
        title: 'HTML Fundamentals',
        enrolled_count: 120,
        published_at: '2025-06-01T00:00:00Z',
        created_at: '2025-06-01T00:00:00Z',
      }),
      makeCourse({
        id: 'tie-older',
        title: 'Tie Older',
        enrolled_count: 25,
        published_at: '2026-01-10T00:00:00Z',
      }),
      makeCourse({
        id: 'tie-newer',
        title: 'Tie Newer',
        enrolled_count: 25,
        published_at: '2026-09-10T00:00:00Z',
      }),
    ];

    const res = sortCoursesForBook(courses);
    assert.deepEqual(
      res.featuredCourses.map((c) => c.id),
      ['older-popular-html', 'tie-newer', 'tie-older', 'newer-zero']
    );
  });

  it('prioritizes courses with more modules and sessions when enrollments tie, and caps at 8 spreads', () => {
    const courses: Course[] = [
      makeCourse({ id: 'draft-1', title: 'Draft Course', is_published: false, status: 'draft', enrolled_count: 500 }),
      makeCourse({ id: 'arch-1', title: 'Archived Course', is_published: true, status: 'archived', enrolled_count: 400 }),
      makeCourse({ id: 'test-published', title: 'Test Course', is_published: true, status: 'published', enrolled_count: 20, modules_count: 3, sessions_count: 9 }),
      makeCourse({ id: 'rich-zero', title: 'Rich Zero Course', enrolled_count: 0, modules_count: 4, sessions_count: 12, created_at: '2026-01-01T00:00:00Z' }),
      makeCourse({ id: 'empty-zero', title: 'Empty New Course', enrolled_count: 0, modules_count: 0, sessions_count: 0, created_at: '2026-12-01T00:00:00Z' }),
    ];

    for (let i = 1; i <= 7; i++) {
      courses.push(
        makeCourse({
          id: `c-${i}`,
          title: `Course ${i}`,
          enrolled_count: 15 - i,
          modules_count: 2,
          sessions_count: 6,
          created_at: `2026-05-${String(i).padStart(2, '0')}T00:00:00Z`,
        })
      );
    }

    const res = sortCoursesForBook(courses);

    assert.equal(res.allSorted.some((c) => c.id === 'draft-1'), false);
    assert.equal(res.allSorted.some((c) => c.id === 'arch-1'), false);
    assert.equal(res.allSorted.some((c) => c.id === 'test-published'), true);
    assert.equal(res.allSorted.length, 10);
    assert.equal(res.featuredCourses.length, 8);
    assert.equal(res.hasMoreCourses, true);
    assert.equal(res.featuredCourses[0].id, 'test-published');
    // Rich 0-enrollment course ranks ahead of newer empty 0-enrollment course
    assert.ok(
      res.allSorted.findIndex((c) => c.id === 'rich-zero') <
        res.allSorted.findIndex((c) => c.id === 'empty-zero')
    );

    const smallSet = sortCoursesForBook([
      makeCourse({ id: 'z1', title: 'Zero One', enrolled_count: 0 }),
    ]);
    assert.equal(smallSet.featuredCourses.length, 1);
    assert.equal(smallSet.hasMoreCourses, false);
  });

  it('resolves Enroll CTA cleanly for guest, student, instructor, and admin roles', () => {
    const guestAction = getCourseBookEnrollAction('course-123', {
      isAuthenticated: false,
      role: null,
    });
    assert.equal(guestAction.kind, 'login');
    assert.equal(guestAction.label, 'Enroll');
    assert.equal(
      guestAction.to,
      `/login?returnTo=${encodeURIComponent('/student/courses/course-123/enroll')}`
    );

    const studentAction = getCourseBookEnrollAction('course-123', {
      isAuthenticated: true,
      role: 'student',
    });
    assert.equal(studentAction.kind, 'enroll');
    assert.equal(studentAction.label, 'Enroll');
    assert.equal(studentAction.to, '/student/courses/course-123/enroll');

    for (const adminRole of ['admin', 'super_admin', 'master_admin']) {
      const adminAction = getCourseBookEnrollAction('course-123', {
        isAuthenticated: true,
        role: adminRole,
      });
      assert.equal(adminAction.kind, 'dashboard');
      assert.equal(adminAction.label, 'Open dashboard');
      assert.equal(adminAction.to, '/admin/dashboard');
    }

    const instructorAction = getCourseBookEnrollAction('course-123', {
      isAuthenticated: true,
      role: 'instructor',
    });
    assert.equal(instructorAction.kind, 'dashboard');
    assert.equal(instructorAction.label, 'Open dashboard');
    assert.equal(instructorAction.to, '/instructor/dashboard');
  });

  it('sanitizes returnTo paths and rejects unsafe redirects or auth loops', () => {
    assert.equal(
      sanitizeReturnToPath('/student/courses/abc/enroll'),
      '/student/courses/abc/enroll'
    );
    assert.equal(sanitizeReturnToPath('//evil.example/phish'), null);
    assert.equal(sanitizeReturnToPath('https://evil.example/phish'), null);
    assert.equal(sanitizeReturnToPath('/login'), null);
    assert.equal(sanitizeReturnToPath('/auth/callback?code=1'), null);
  });

  it('derives outcomes when what_you_will_learn is missing and caps description words', () => {
    const derived = deriveCourseOutcomes(
      {
        what_you_will_learn: [],
        description: 'Build production APIs. Deploy cloud containers with confidence.',
      },
      [
        { id: 'm1', course_id: 'c1', title: 'Foundations', order_index: 1, session_count: 3 },
        { id: 'm2', course_id: 'c1', title: 'Deployment', order_index: 2, session_count: 2 },
      ]
    );
    assert.equal(derived.length >= 3, true);
    assert.equal(derived[0], 'Master Foundations');

    const emptyOutcomes = deriveCourseOutcomes({ what_you_will_learn: [], description: '' }, []);
    assert.deepEqual(emptyOutcomes, []);

    const longText = Array.from({ length: 75 }, (_, i) => `word${i + 1}`).join(' ');
    const capped = truncateWords(longText, 60);
    assert.equal(capped.split(' ').length, 60);
    assert.equal(capped.endsWith('...'), true);
  });
});
