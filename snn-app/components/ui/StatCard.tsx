import React from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  delta?: { value: string; positive?: boolean };
  hint?: string;
  className?: string;
  accent?: "brand" | "gold" | "success" | "warning" | "error" | "info";
}

const accentClasses: Record<string, string> = {
  brand: "bg-brand/10 text-brand",
  gold: "bg-gold/10 text-gold-dark",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  error: "bg-error-soft text-error",
  info: "bg-info-soft text-info",
};

export function StatCard({ label, value, icon: Icon, delta, hint, className, accent = "brand" }: StatCardProps) {
  return (
    <div className={cn("bg-white rounded-lg border border-sage/70 p-5 shadow-sm", className)}>
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink/60 truncate">{label}</p>
          <p className="text-2xl font-bold text-brand mt-1.5">{value}</p>
          {hint && <p className="text-xs text-ink/50 mt-1">{hint}</p>}
          {delta && (
            <div className="flex items-center gap-1 mt-2 text-xs">
              {delta.positive ? (
                <TrendingUp className="h-3.5 w-3.5 text-success" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-error" />
              )}
              <span className={delta.positive ? "text-success" : "text-error"}>{delta.value}</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn("flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center", accentClasses[accent])}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
