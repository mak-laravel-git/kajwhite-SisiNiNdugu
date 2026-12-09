"use client";

import React from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminRoute } from "@/components/RouteGuard";
import { PageHeader, BreadcrumbItem } from "@/components/ui/PageHeader";

interface AdminPageProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminPage({ title, description, breadcrumbs, actions, children }: AdminPageProps) {
  return (
    <AdminRoute>
      <AdminLayout>
        <PageHeader
          title={title}
          description={description}
          breadcrumbs={breadcrumbs ?? [{ label: "Dashboard", href: "/admin/dashboard" }, { label: title }]}
          actions={actions}
        />
        {children}
      </AdminLayout>
    </AdminRoute>
  );
}
