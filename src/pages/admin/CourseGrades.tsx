import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, BookOpen, ShieldAlert } from 'lucide-react';
import { dataProvider } from '../../lib/dataProvider';
import { usePermissions } from '../../context/PermissionsContext';
import { Course } from '../../types/database';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { CourseGradesPanel } from '../../components/common/CourseGradesPanel';

export const AdminCourseGrades: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { canAccessCourse, isLoading: permLoading } = usePermissions();
  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    setIsLoading(true);
    dataProvider
      .getCourseById(courseId)
      .then((c) => setCourse(c))
      .catch(() => setCourse(null))
      .finally(() => setIsLoading(false));
  }, [courseId]);

  if (!courseId) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>No course selected.</p>
        <Link to="/admin/courses">
          <Button variant="outline" size="sm" className="mt-4">
            Back to Courses
          </Button>
        </Link>
      </div>
    );
  }

  if (!permLoading && !canAccessCourse(courseId)) {
    return (
      <Card className="p-10 max-w-xl mx-auto text-center space-y-3 border-rose-200 dark:border-rose-900">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-black text-slate-900 dark:text-white">
          Course Not Assigned
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          You can only view grades for courses assigned to you in <code className="font-mono">course_admins</code>.
        </p>
        <Link to="/admin/courses">
          <Button variant="outline" size="sm">
            Return to My Courses
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 sm:p-7 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/admin/courses"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#1b6b3a] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Courses</span>
          </Link>

          <div className="flex items-center gap-2">
            {course?.category && <Badge variant="brand">{course.category}</Badge>}
            <Badge variant={course?.is_published ? 'success' : 'warning'}>
              {course?.is_published ? 'Published' : 'Draft'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1b6b3a]/10 text-[#1b6b3a] dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isLoading ? 'Loading Course...' : course?.title || 'Course Grades'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Grades Tab • Student Performance &amp; Grading Settings</span>
            </p>
          </div>
        </div>
      </div>

      <CourseGradesPanel courseId={courseId} courseTitle={course?.title} />
    </div>
  );
};
