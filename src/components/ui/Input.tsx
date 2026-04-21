import React from 'react';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label?: string }>(
  ({ className = '', label, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && <label htmlFor={id} className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1 mb-0.5">{label}</label>}
        <input
          id={id}
          ref={ref}
          className={`px-4 h-11 bg-white border border-gray-100 rounded-xl text-[13px] font-medium transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 focus:bg-white placeholder:text-gray-300 shadow-sm ${className}`}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = 'Input';
