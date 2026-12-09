"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";

interface PlaceholderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

export function AdminPlaceholder({ title, description, icon, children }: PlaceholderProps) {
  return (
    <AdminPage title={title} description={description}>
      <Card>
        <CardContent>
          {children ?? (
            <div className="text-center py-10">
              {icon && <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center text-brand mx-auto mb-3">{icon}</div>}
              <p className="text-sm text-ink/60">This section is part of the SNN admin portal prototype.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
