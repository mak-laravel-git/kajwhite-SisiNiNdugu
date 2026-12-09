"use client";

import React from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { useStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Mail } from "lucide-react";

export default function EmailHistoryPage() {
  const { data } = useStore();
  return (
    <AdminPage title="Email History" description="Log of sent emails (simulated)" breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Email", href: "/admin/email-notifications" }, { label: "History" }]}>
      <Card>
        <CardContent>
          {data.emailLogs.length > 0 ? (
            <Table headers={["To", "Subject", "Template", "Sent", "Status"]}>
              {data.emailLogs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs"><div><p className="font-medium text-ink">{l.recipientName}</p><p className="text-ink/50">{l.to}</p></div></TableCell>
                  <TableCell className="text-sm font-medium text-brand">{l.subject}</TableCell>
                  <TableCell className="text-xs text-ink/60">{l.template.replace(/_/g, " ")}</TableCell>
                  <TableCell className="text-xs text-ink/60">{formatDateTime(l.sentAt)}</TableCell>
                  <TableCell><StatusBadge status="verified" labelMap={{ verified: "Sent" }} /></TableCell>
                </TableRow>
              ))}
            </Table>
          ) : (
            <EmptyState icon={<Mail className="h-6 w-6" />} title="No emails sent" description="Sent emails will appear here." />
          )}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
