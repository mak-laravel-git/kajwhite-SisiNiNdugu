"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

export function MemberRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();
  const { data } = useStore();

  React.useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (user.role !== "member") {
      router.push("/admin/dashboard");
      return;
    }
  }, [user, router]);

  if (!user || user.role !== "member") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory">
        <div className="text-center">
          <div className="animate-pulse text-brand">Loading...</div>
        </div>
      </div>
    );
  }

  const member = user.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory p-4">
        <div className="text-center max-w-md">
          <p className="text-brand font-semibold">Member record not found.</p>
          <p className="text-sm text-ink/60 mt-1">Please contact support.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();

  React.useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (user.role !== "admin") {
      router.push("/member/dashboard");
      return;
    }
  }, [user, router]);

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory">
        <div className="animate-pulse text-brand">Loading...</div>
      </div>
    );
  }
  return <>{children}</>;
}
