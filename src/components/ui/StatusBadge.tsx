import React from 'react';
import { Badge } from './Badge';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedStatusLabel } from '../../lib/localization';
import {
  EnrollmentStatus,
  PaymentStatus,
  AssignmentStatus,
  ProjectStatus,
  ExamStatus,
  AttendanceStatus,
  FeedbackStatus,
} from '../../types/database';

interface StatusBadgeProps {
  status:
    | EnrollmentStatus
    | PaymentStatus
    | AssignmentStatus
    | ProjectStatus
    | ExamStatus
    | AttendanceStatus
    | FeedbackStatus
    | string;
  type?: 'enrollment' | 'payment' | 'assignment' | 'project' | 'exam' | 'attendance' | 'feedback' | 'default';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const { t } = useLanguage();
  const normalized = getLocalizedStatusLabel(status, t);

  // Determine variant and human readable label
  let variant: 'default' | 'brand' | 'success' | 'warning' | 'destructive' | 'outline' = 'default';

  switch (status) {
    case 'approved':
    case 'verified':
    case 'evaluated':
    case 'present':
    case 'resolved':
    case 'replied':
      variant = 'success';
      break;

    case 'instructor':
      variant = 'brand';
      break;

    case 'awaiting_proof':
    case 'pending_review':
    case 'payment_pending':
    case 'payment_verification_pending':
    case 'pending':
    case 'under_review':
    case 'in_progress':
    case 'open':
    case 'late':
      variant = 'warning';
      break;

    case 'rejected':
    case 'suspended':
    case 'absent':
    case 'timed_out':
    case 'expired':
      variant = 'destructive';
      break;

    case 'registered':
    case 'submitted':
    case 'excused':
      variant = 'brand';
      break;

    default:
      variant = 'default';
      break;
  }

  return (
    <Badge variant={variant} className="capitalize font-medium text-xs tracking-normal">
      {normalized}
    </Badge>
  );
};
