import React from 'react';
import { cn } from '../../lib/utils';
import {
  FIELD_ERROR_CLASS,
  FIELD_HELPER_CLASS,
  FIELD_LABEL_CLASS,
  getFieldControlClasses,
} from './formStyles';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', label, error, helperText, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className={FIELD_LABEL_CLASS}>
            {label}
          </label>
        )}
        <input
          type={type}
          id={inputId}
          ref={ref}
          aria-invalid={Boolean(error)}
          className={cn(getFieldControlClasses(Boolean(error), 'flex h-11 py-2.5'), className)}
          {...props}
        />
        {error && <p className={FIELD_ERROR_CLASS}>{error}</p>}
        {!error && helperText && <p className={FIELD_HELPER_CLASS}>{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
