import React from 'react';

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'danger', size?: 'sm' | 'md' | 'lg' }>(
  ({ className = '', variant = 'primary', size = 'md', ...props }, ref) => {
    const baseStyle = "font-black uppercase tracking-[0.15em] transition-all focus:outline-none disabled:opacity-30 disabled:cursor-not-allowed active:scale-[0.98] inline-flex items-center justify-center";
    
    const sizes = {
      sm: "px-3 h-8 text-[9px] rounded-lg",
      md: "px-6 h-11 text-[11px] rounded-xl",
      lg: "px-10 h-14 text-[13px] rounded-2xl"
    };

    const variants = {
      primary: "bg-brand text-white hover:bg-black shadow-industrial active:bg-blue-600",
      secondary: "bg-gray-100 text-gray-900 hover:bg-gray-200 border border-gray-200/50",
      outline: "border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 shadow-sm",
      danger: "bg-red-50 text-red-600 hover:bg-red-500 hover:text-white border border-red-100 shadow-sm"
    };
    
    return (
      <button ref={ref} className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />
    );
  }
);
Button.displayName = 'Button';
