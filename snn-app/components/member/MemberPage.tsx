"use client";

import React from "react";
import { MemberLayout } from "@/components/member/MemberLayout";
import { MemberRoute } from "@/components/RouteGuard";
import { PageHeader, BreadcrumbItem } from "@/components/ui/PageHeader";

interface MemberPageProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function MemberPage({ title, description, breadcrumbs, actions, children }: MemberPageProps) {
  return (
    <MemberRoute>
      <MemberLayout>
        <PageHeader
          title={title}
          description={description}
          breadcrumbs={breadcrumbs ?? [{ label: "Dashboard", href: "/member/dashboard" }, { label: title }]}
          actions={actions}
        />
        {children}
      </MemberLayout>
    </MemberRoute>
  );
}
