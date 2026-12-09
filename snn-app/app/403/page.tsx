"use client";

import React from "react";
import { ShieldAlert, Home } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { ButtonLink } from "@/components/ui/Button";

export default function ForbiddenPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <ShieldAlert className="h-16 w-16 text-error mx-auto mb-4" />
        <p className="text-6xl font-bold text-brand">403</p>
        <h1 className="mt-4 text-2xl font-bold text-brand">Access denied</h1>
        <p className="mt-2 text-ink/60">You do not have permission to view this page.</p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink href="/" leftIcon={<Home className="h-4 w-4" />}>Back to Home</ButtonLink>
          <ButtonLink href="/login" variant="outline">Sign in</ButtonLink>
        </div>
      </div>
    </PublicLayout>
  );
}
