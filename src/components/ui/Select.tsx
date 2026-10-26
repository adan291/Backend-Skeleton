import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; options: {value: string, label: string}[]; dark?: boolean }>(
  ({ className = '', label, id, options, dark, ...props }, ref) => {
    const labelClass = dark
      ? "text-[11px] font-bold uppercase tracking-wide text-white/60 ml-1"
      : "text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 ml-1";
    
    const selectClass = dark
      ? `w-full pl-4 pr-10 h-11 bg-white/10 border border-white/20 rounded-xl text-sm font-medium text-white transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 appearance-none cursor-pointer ${className}`
      : `w-full pl-4 pr-10 h-11 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-200 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer shadow-sm ${className}`;

    const chevronClass = dark
      ? "absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/40"
      : "absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500";

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && <label htmlFor={id} className={labelClass}>{label}</label>}
        <div className="relative">
          <select
            id={id}
            ref={ref}
            className={selectClass}
            style={dark ? { colorScheme: 'dark' } : undefined}
            {...props}
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div className={chevronClass}>
             <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  }
);
Select.displayName = 'Select';
