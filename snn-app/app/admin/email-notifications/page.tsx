"use client";

import React from "react";
import { Mail, Plus, FileText, Clock } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export default function AdminEmailPage() {
  const { data } = useStore();
  return (
    <AdminPage title="Email Notifications" description="Simulated email management" actions={<ButtonLink href="/admin/email-notifications/compose" size="sm" leftIcon={<Plus className="h-4 w-4" />}>Compose Email</ButtonLink>}>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Emails Sent" value={data.emailLogs.length.toString()} icon={Mail} accent="brand" />
        <StatCard label="Templates" value="11" icon={FileText} accent="info" />
        <ButtonLink href="/admin/email-notifications/history" className="block">
          <Card className="hover:shadow-md transition-shadow h-full"><CardContent className="text-center py-4">
            <Clock className="h-6 w-6 text-gold mx-auto mb-1" />
            <p className="text-xs text-ink/60">View History</p>
          </CardContent></Card>
        </ButtonLink>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <ButtonLink href="/admin/email-notifications/compose"><Card className="hover:shadow-md transition-shadow"><CardContent><h3 className="font-semibold text-brand mb-1">Compose Email</h3><p className="text-sm text-ink/60">Send a simulated email to members</p></CardContent></Card></ButtonLink>
        <ButtonLink href="/admin/email-notifications/templates"><Card className="hover:shadow-md transition-shadow"><CardContent><h3 className="font-semibold text-brand mb-1">Email Templates</h3><p className="text-sm text-ink/60">Manage email templates</p></CardContent></Card></ButtonLink>
        <ButtonLink href="/admin/email-notifications/history"><Card className="hover:shadow-md transition-shadow"><CardContent><h3 className="font-semibold text-brand mb-1">Email History</h3><p className="text-sm text-ink/60">View sent email log</p></CardContent></Card></ButtonLink>
        <Card><CardContent><h3 className="font-semibold text-brand mb-1">Email Settings</h3><p className="text-sm text-ink/60">Configure simulated SMTP</p><ButtonLink href="/admin/settings/email" size="sm" variant="outline" className="mt-2">Configure</ButtonLink></CardContent></Card>
      </div>
    </AdminPage>
  );
}
