import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
}) => {
  const { t } = useLanguage();
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 animate-in fade-in duration-200">
      <div
        className={cn(
          'relative w-full rounded-2xl sm:rounded-[32px] bg-white shadow-2xl transition-all border border-slate-100 dark:border-slate-800 dark:bg-slate-900 flex flex-col max-h-[92dvh] overflow-hidden',
          maxWidths[maxWidth]
        )}
      >
        {/* Modal Header */}
        <div className="relative z-10 flex items-start sm:items-center justify-between gap-2 border-b border-slate-100 px-4 sm:px-8 py-4 sm:py-5 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="pr-2 min-w-0 flex-1">
            <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight break-words">
              {title}
            </h3>
            {description && (
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 break-words">
                {description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 w-11 h-11 lg:w-9 lg:h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-300 flex items-center justify-center transition-all focus:outline-none"
            aria-label={t('ui.closeDialog')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="relative z-10 px-4 sm:px-8 py-4 sm:py-6 overflow-y-auto overflow-x-hidden flex-1">
          {children}
        </div>

        {/* Modal Footer */}
        {footer && (
          <div className="relative z-10 flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-slate-100 px-4 sm:px-8 py-3.5 sm:py-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 rounded-b-2xl sm:rounded-b-[32px] max-sm:[&>button]:w-full max-sm:[&>a]:w-full">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
