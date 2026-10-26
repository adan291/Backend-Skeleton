import React from 'react';

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'danger', size?: 'sm' | 'md' | 'lg' }>(
  ({ className = '', variant = 'primary', size = 'md', ...props }, ref) => {
    const baseStyle = "font-bold tracking-wide transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] inline-flex items-center justify-center gap-2";
    
    const sizes = {
      sm: "px-3 h-8 text-xs rounded-lg",
      md: "px-5 h-10 text-sm rounded-xl",
      lg: "px-8 h-12 text-base rounded-2xl"
    };

    const variants = {
      primary: "bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-700 shadow-lg shadow-slate-900/20 dark:shadow-blue-900/30",
      secondary: "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600",
      outline: "border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-500 shadow-sm",
      danger: "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white border border-red-200 dark:border-red-800 shadow-sm"
    };
    
    return (
      <button ref={ref} className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />
    );
  }
);
Button.displayName = 'Button';
