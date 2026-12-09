"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface TabsProps {
  tabs: { label: string; value: string; content: React.ReactNode; badge?: number }[];
  defaultValue?: string;
  className?: string;
}

export function Tabs({ tabs, defaultValue, className }: TabsProps) {
  const [active, setActive] = useState(defaultValue ?? tabs[0]?.value);
  const activeTab = tabs.find((t) => t.value === active);
  return (
    <div className={className}>
      <div className="border-b border-sage/70 overflow-x-auto">
        <nav className="flex gap-1 -mb-px" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={active === tab.value}
              onClick={() => setActive(tab.value)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-2",
                active === tab.value
                  ? "border-brand text-brand"
                  : "border-transparent text-ink/60 hover:text-brand hover:border-sage"
              )}
            >
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={cn(
                    "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-xs font-semibold",
                    active === tab.value ? "bg-brand text-white" : "bg-sage text-brand"
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      <div className="pt-5">{activeTab?.content}</div>
    </div>
  );
}
