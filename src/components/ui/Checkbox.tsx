import React from 'react';
import { Check } from 'lucide-react';

export const Checkbox = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string }>(
  ({ className = '', label, id, checked, onChange, ...props }, ref) => {
    return (
      <label 
        htmlFor={id}
        className={`flex items-center gap-3 px-4 h-11 rounded-xl border transition-all cursor-pointer select-none group/check shadow-sm ${
          checked ? 'bg-blue-50/40 border-blue-100 text-blue-700' : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200'
        } ${className}`}
      >
        <input
          type="checkbox"
          id={id}
          ref={ref}
          checked={checked}
          onChange={onChange}
          className="sr-only"
          {...props}
        />
        <div className={`w-4.5 h-4.5 rounded transition-all flex items-center justify-center border-2 border-dashed ${
          checked ? 'bg-blue-500 border-blue-500 rotate-0' : 'bg-transparent border-gray-200 rotate-45 group-hover/check:rotate-0 group-hover/check:border-gray-300'
        }`}>
          {checked && <Check className="w-3" />}
        </div>
        <span className="text-[10px] font-black tracking-widest uppercase truncate">{label}</span>
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';
