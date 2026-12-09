import React from "react";
import { cn, statusBadgeClass } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "pending" | "brand" | "gold";
  icon?: React.ReactNode;
}

const badgeVariants: Record<string, string> = {
  default: "bg-sage text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  error: "bg-error-soft text-error",
  info: "bg-info-soft text-info",
  pending: "bg-pending-soft text-pending",
  brand: "bg-brand text-white",
  gold: "bg-gold/10 text-gold-dark",
};

export function Badge({ variant = "default", icon, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        badgeVariants[variant],
        className
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}

// Status badge that automatically picks color + label from a status key
export function StatusBadge({
  status,
  labelMap,
  className,
}: {
  status: string;
  labelMap: Record<string, string>;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        statusBadgeClass(status),
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {labelMap[status] ?? status}
    </span>
  );
}
