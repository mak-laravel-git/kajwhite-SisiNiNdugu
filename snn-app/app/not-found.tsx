"use client";

import React from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/public/PublicLayout";
import { ButtonLink } from "@/components/ui/Button";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-6xl font-bold text-brand">404</p>
        <h1 className="mt-4 text-2xl font-bold text-brand">Page not found</h1>
        <p className="mt-2 text-ink/60">The page you are looking for does not exist or has been moved.</p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink href="/" leftIcon={<Home className="h-4 w-4" />}>Back to Home</ButtonLink>
        </div>
      </div>
    </PublicLayout>
  );
}
