import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; options: {value: string, label: string}[] }>(
  ({ className = '', label, id, options, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && <label htmlFor={id} className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1 mb-0.5">{label}</label>}
        <div className="relative">
          <select
            id={id}
            ref={ref}
            className={`w-full pl-4 pr-10 h-11 bg-white border border-gray-100 rounded-xl text-[13px] font-medium transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 appearance-none cursor-pointer shadow-sm ${className}`}
            {...props}
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
             <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  }
);
Select.displayName = 'Select';
