import React from 'react';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }>(
  ({ className = '', label, error, id, ...props }, ref) => {
    const inputId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);
    const errorId = error && inputId ? `${inputId}-error` : undefined;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 ml-1">
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={errorId}
          className={`px-4 h-11 bg-white dark:bg-slate-800 border rounded-xl text-sm font-medium text-slate-800 dark:text-slate-200 transition-all focus:outline-none focus:ring-2 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm ${
            error
              ? 'border-red-400 dark:border-red-500 focus:ring-red-500/20 focus:border-red-500'
              : 'border-slate-200 dark:border-slate-600 focus:ring-blue-500/20 focus:border-blue-500'
          } ${className}`}
          {...props}
        />
        {error && (
          <p id={errorId} className="text-xs text-red-500 dark:text-red-400 ml-1 font-medium" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
