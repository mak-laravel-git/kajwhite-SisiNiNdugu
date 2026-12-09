import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, className, id, leftIcon, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-ink">
            {label}
            {required && <span className="text-error ml-0.5">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "block w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink",
              "border-sage focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand",
              "placeholder:text-ink/40 transition-colors",
              leftIcon && "pl-10",
              error && "border-error focus:border-error focus:ring-error",
              className
            )}
            {...props}
          />
        </div>
        {hint && !error && <p className="text-xs text-ink/60">{hint}</p>}
        {error && <p className="text-xs text-error">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, className, id, ...props }, ref) => {
    const tid = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={tid} className="block text-sm font-medium text-ink">
            {label}
            {required && <span className="text-error ml-0.5">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={tid}
          className={cn(
            "block w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink",
            "border-sage focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand",
            "placeholder:text-ink/40 transition-colors min-h-[100px]",
            error && "border-error focus:border-error focus:ring-error",
            className
          )}
          {...props}
        />
        {hint && !error && <p className="text-xs text-ink/60">{hint}</p>}
        {error && <p className="text-xs text-error">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, required, className, id, children, ...props }, ref) => {
    const sid = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={sid} className="block text-sm font-medium text-ink">
            {label}
            {required && <span className="text-error ml-0.5">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={sid}
          className={cn(
            "block w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-ink",
            "border-sage focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand transition-colors",
            error && "border-error",
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-error">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";
