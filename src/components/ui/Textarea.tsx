import React from 'react';
import { cn } from '../../lib/utils';
import {
  FIELD_ERROR_CLASS,
  FIELD_HELPER_CLASS,
  FIELD_LABEL_CLASS,
  getFieldControlClasses,
} from './formStyles';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, rows = 3, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className={FIELD_LABEL_CLASS}>
            {label}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          aria-invalid={Boolean(error)}
          className={cn(getFieldControlClasses(Boolean(error), 'py-3 leading-relaxed'), className)}
          {...props}
        />
        {error && <p className={FIELD_ERROR_CLASS}>{error}</p>}
        {!error && helperText && <p className={FIELD_HELPER_CLASS}>{helperText}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
