"use client";

import React, { useState } from "react";
import { RefreshCw, ChevronDown, Check } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const DEMO_ACCOUNTS = [
  { id: "u-admin-1", label: "Administrator 1" },
  { id: "u-admin-2", label: "Administrator 2" },
  { id: "u-member-1", label: "Eligible Member" },
  { id: "u-probation", label: "Probationary Member" },
  { id: "u-pending", label: "Pending Applicant" },
  { id: "u-overdue", label: "Overdue Member" },
  { id: "u-removed", label: "Removed Member" },
  { id: "u-rejected", label: "Rejected Applicant" },
];

export function RoleSwitcher() {
  const { user, loginAs } = useAuth();
  const { data } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const switchTo = (id: string) => {
    const target = data.users.find((u) => u.id === id);
    if (!target) return;
    loginAs(id);
    setOpen(false);
    router.push(target.role === "admin" ? "/admin/dashboard" : "/member/dashboard");
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-gold/10 text-gold-dark hover:bg-gold/20 transition-colors"
        title="Prototype only: switch demo accounts"
      >
        <RefreshCw className="h-3 w-3" />
        Switch Role
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 mt-1 w-56 bg-white rounded-md shadow-lg border border-sage/70 z-50 py-1">
            <p className="px-3 py-1.5 text-[10px] font-semibold text-ink/50 uppercase tracking-wider">
              Demo role switcher
            </p>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.id}
                onClick={() => switchTo(acc.id)}
                className={cn(
                  "w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-sage/50 transition-colors",
                  user?.id === acc.id && "bg-sage/40"
                )}
              >
                <span className="text-ink">{acc.label}</span>
                {user?.id === acc.id && <Check className="h-3.5 w-3.5 text-brand" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
