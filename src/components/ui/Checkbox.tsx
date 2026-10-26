import React from 'react';
import { Check } from 'lucide-react';

export const Checkbox = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label?: string }>(
  ({ className = '', label, id, checked, onChange, ...props }, ref) => {
    const inputId = id || (label ? `checkbox-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);

    return (
      <label 
        htmlFor={inputId}
        className={`flex items-center gap-3 px-4 h-11 rounded-xl border transition-all cursor-pointer select-none group/check shadow-sm ${
          checked 
            ? 'bg-blue-50/40 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800 text-blue-700 dark:text-blue-300' 
            : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-600'
        } ${className}`}
      >
        <input
          type="checkbox"
          id={inputId}
          ref={ref}
          checked={checked}
          onChange={onChange}
          className="sr-only"
          aria-checked={checked}
          {...props}
        />
        <div className={`w-4.5 h-4.5 rounded transition-all flex items-center justify-center border-2 ${
          checked 
            ? 'bg-blue-500 border-blue-500 rotate-0' 
            : 'bg-transparent border-slate-200 dark:border-slate-600 rotate-45 group-hover/check:rotate-0 group-hover/check:border-slate-300 dark:group-hover/check:border-slate-500'
        }`}>
          {checked && <Check className="w-3 text-white" />}
        </div>
        {label && (
          <span className="text-[10px] font-black tracking-widest uppercase truncate">{label}</span>
        )}
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';
