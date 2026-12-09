"use client";

import React, { useMemo } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency, contributionStatusLabel } from "@/lib/utils";
import { Wallet, CheckCircle2, Clock } from "lucide-react";

export default function AdminContributionsPage() {
  const { data } = useStore();

  const items = useMemo(() => {
    return data.contributions
      .map((c) => ({ ...c, member: data.members.find((m) => m.id === c.memberId), campaign: data.campaigns.find((cp) => cp.id === c.campaignId) }))
      .sort((a, b) => (b.submittedAt ?? b.campaign?.announcementDate ?? "").localeCompare(a.submittedAt ?? a.campaign?.announcementDate ?? ""));
  }, [data.contributions, data.members, data.campaigns]);

  const totalPaid = items.filter((i) => i.status === "paid").reduce((s, i) => s + i.requiredAmount, 0);
  const pending = items.filter((i) => i.status === "submitted_for_verification").length;
  const paidCount = items.filter((i) => i.status === "paid").length;

  return (
    <AdminPage title="Contributions" description={`${items.length} total contribution records`}>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Contributions" value={items.length.toString()} icon={Wallet} accent="brand" />
        <StatCard label="Paid" value={paidCount.toString()} icon={CheckCircle2} accent="success" hint={formatCurrency(totalPaid)} />
        <StatCard label="Pending Verification" value={pending.toString()} icon={Clock} accent="warning" />
      </div>
      <Card>
        <CardContent>
          <Table headers={["Member", "Campaign", "Amount", "Status", "Submitted", "Verified", ""]}>
            {items.slice(0, 50).map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm font-medium">{c.member?.fullName ?? "—"}</TableCell>
                <TableCell className="text-xs text-ink/60 truncate max-w-[200px]">{c.campaign?.title ?? "—"}</TableCell>
                <TableCell>{formatCurrency(c.requiredAmount)}</TableCell>
                <TableCell><StatusBadge status={c.status} labelMap={contributionStatusLabel} /></TableCell>
                <TableCell className="text-xs text-ink/60">{formatDate(c.submittedAt)}</TableCell>
                <TableCell className="text-xs text-ink/60">{formatDate(c.verifiedAt)}</TableCell>
                <TableCell>
                  {c.status === "submitted_for_verification"
                    ? <ButtonLink href={`/admin/payment-verification/${c.id}`} size="sm">Verify</ButtonLink>
                    : <ButtonLink href={`/admin/contributions/${c.id}`} size="sm" variant="outline">View</ButtonLink>}
                </TableCell>
              </TableRow>
            ))}
          </Table>
          {items.length > 50 && <p className="text-xs text-ink/50 text-center mt-3">Showing 50 of {items.length}</p>}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
