import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'yellow';
  isLoading?: boolean;
  confirmDisabled?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  isLoading = false,
  confirmDisabled = false,
}) => {
  const Icon = variant === 'danger' ? AlertTriangle : CheckCircle2;
  const iconToneClass =
    variant === 'danger'
      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/70'
      : variant === 'yellow'
      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/70'
      : 'bg-emerald-50 dark:bg-emerald-950/40 text-[#1b6b3a] dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70';

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isLoading) onClose();
      }}
      title={title}
      description={description}
      maxWidth="md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isLoading}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            size="md"
            isLoading={isLoading}
            disabled={isLoading || confirmDisabled}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {message && (
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl border shrink-0 ${iconToneClass}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed min-w-0 flex-1">
            {message}
          </div>
        </div>
      )}
    </Modal>
  );
};
