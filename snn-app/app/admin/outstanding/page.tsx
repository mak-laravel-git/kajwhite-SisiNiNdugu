"use client";

import React, { useMemo } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency, contributionStatusLabel, daysUntil } from "@/lib/utils";
import { AlertCircle, DollarSign, Clock } from "lucide-react";

export default function AdminOutstandingPage() {
  const { data } = useStore();

  const outstanding = useMemo(() => {
    return data.contributions
      .filter((c) => c.status === "unpaid" || c.status === "overdue")
      .map((c) => ({ ...c, member: data.members.find((m) => m.id === c.memberId), campaign: data.campaigns.find((cp) => cp.id === c.campaignId) }))
      .sort((a, b) => (a.campaign?.deadline ?? "").localeCompare(b.campaign?.deadline ?? ""));
  }, [data.contributions, data.members, data.campaigns]);

  const totalOutstanding = outstanding.reduce((s, c) => s + c.requiredAmount, 0);
  const overdueCount = outstanding.filter((c) => c.status === "overdue").length;

  return (
    <AdminPage title="Outstanding Contributions" description={`${outstanding.length} outstanding · ${overdueCount} overdue`}>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Outstanding Total" value={outstanding.length.toString()} icon={AlertCircle} accent="warning" />
        <StatCard label="Total Amount" value={formatCurrency(totalOutstanding)} icon={DollarSign} accent="error" />
        <StatCard label="Overdue" value={overdueCount.toString()} icon={Clock} accent="error" />
      </div>
      <Card>
        <CardContent>
          <Table headers={["Member", "Campaign", "Required", "Deadline", "Days Overdue", "Status", ""]}>
            {outstanding.slice(0, 30).map((c) => {
              const daysOverdue = c.campaign ? -daysUntil(c.campaign.deadline) : 0;
              return (
                <TableRow key={c.id}>
                  <TableCell className="text-sm font-medium">{c.member?.fullName ?? "—"}</TableCell>
                  <TableCell className="text-xs text-ink/60 truncate max-w-[200px]">{c.campaign?.title ?? "—"}</TableCell>
                  <TableCell>{formatCurrency(c.requiredAmount)}</TableCell>
                  <TableCell className="text-xs text-ink/60">{formatDate(c.campaign?.deadline)}</TableCell>
                  <TableCell className="text-xs">{daysOverdue > 0 ? `${daysOverdue} days` : "—"}</TableCell>
                  <TableCell><StatusBadge status={c.status} labelMap={contributionStatusLabel} /></TableCell>
                  <TableCell><ButtonLink href={`/admin/members/${c.member?.id}`} size="sm" variant="outline">View</ButtonLink></TableCell>
                </TableRow>
              );
            })}
          </Table>
          {outstanding.length > 30 && <p className="text-xs text-ink/50 text-center mt-3">Showing 30 of {outstanding.length}</p>}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
