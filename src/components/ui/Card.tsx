import React from 'react';

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`bg-white rounded-3xl border border-gray-100 shadow-industrial transition-all duration-500 hover:shadow-2xl hover:-translate-y-0.5 ${className}`} {...props}>
    {children}
  </div>
));
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`px-8 py-5 border-b border-gray-50 bg-gray-50/10 ${className}`} {...props}>
    {children}
  </div>
));
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(({ children, className = '', ...props }, ref) => (
  <h3 ref={ref} className={`text-sm font-bold uppercase tracking-wide text-gray-700 ${className}`} {...props}>
    {children}
  </h3>
));
CardTitle.displayName = 'CardTitle';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ children, className = '', ...props }, ref) => (
  <div ref={ref} className={`p-8 ${className}`} {...props}>
    {children}
  </div>
));
CardContent.displayName = 'CardContent';
