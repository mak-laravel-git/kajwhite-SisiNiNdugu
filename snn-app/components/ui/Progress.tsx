import React from "react";
import { cn } from "@/lib/utils";

export function Progress({
  value,
  max = 100,
  className,
  showLabel = false,
  variant = "brand",
}: {
  value: number;
  max?: number;
  className?: string;
  showLabel?: boolean;
  variant?: "brand" | "gold" | "success" | "warning" | "error";
}) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const variantClasses: Record<string, string> = {
    brand: "bg-brand",
    gold: "bg-gold",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-error",
  };
  return (
    <div className={cn("w-full", className)}>
      <div className="w-full h-2 bg-sage rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", variantClasses[variant])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <p className="text-xs text-ink/60 mt-1 text-right">{pct}%</p>
      )}
    </div>
  );
}
