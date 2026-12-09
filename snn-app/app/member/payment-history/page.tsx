"use client";

import React, { useMemo } from "react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { StatCard } from "@/components/ui/StatCard";
import { Wallet, CheckCircle2, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function PaymentHistoryPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;

  const history = useMemo(() => {
    if (!member) return [];
    const contribs = data.contributions
      .filter((c) => c.memberId === member.id && c.status === "paid")
      .map((c) => ({
        ...c,
        campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
        type: "Campaign Contribution" as const,
      }));
    const jf = data.joiningFees.find((j) => j.id === member.joiningFeeId);
    const jfEntry = jf && jf.status === "verified" ? [{
      id: jf.id,
      campaignId: "",
      memberId: member.id,
      requiredAmount: jf.amount,
      status: "paid" as const,
      paymentReference: jf.paymentReference ?? "",
      submittedAt: jf.submittedAt,
      verifiedAt: jf.verifiedAt,
      verifiedBy: jf.verifiedBy,
      rejectionReason: null,
      receiptId: jf.receiptId,
      campaign: undefined,
      type: "Joining Fee" as const,
    }] : [];
    return [...contribs, ...jfEntry].sort((a, b) => (b.verifiedAt ?? "").localeCompare(a.verifiedAt ?? ""));
  }, [data.contributions, data.campaigns, data.joiningFees, member]);

  if (!member) return null;

  const totalPaid = history.reduce((sum, h) => sum + h.requiredAmount, 0);

  return (
    <MemberPage title="Payment History" description="All your verified payments">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Paid" value={formatCurrency(totalPaid)} icon={Wallet} accent="success" />
        <StatCard label="Total Payments" value={history.length.toString()} icon={CheckCircle2} accent="brand" />
        <StatCard label="Average Payment" value={history.length > 0 ? formatCurrency(totalPaid / history.length) : "$0"} icon={TrendingUp} accent="info" />
      </div>

      {history.length > 0 ? (
        <Table headers={["Description", "Type", "Amount", "Payment Date", "Verification Date", "Reference", "Receipt"]}>
          {history.map((h) => (
            <TableRow key={h.id}>
              <TableCell className="text-sm">
                {h.campaign ? (
                  <Link href={`/member/campaigns/${h.campaignId}`} className="text-brand hover:underline">{h.campaign.title}</Link>
                ) : <span className="font-medium">Joining Fee</span>}
              </TableCell>
              <TableCell className="text-xs text-ink/60">{h.type}</TableCell>
              <TableCell className="font-medium">{formatCurrency(h.requiredAmount)}</TableCell>
              <TableCell className="text-xs text-ink/60">{formatDate(h.submittedAt)}</TableCell>
              <TableCell className="text-xs text-ink/60">{formatDate(h.verifiedAt)}</TableCell>
              <TableCell className="text-xs text-ink/60">{h.paymentReference ?? "—"}</TableCell>
              <TableCell>
                {h.receiptId ? (
                  <Link href={`/member/receipts/${h.receiptId}`} className="text-brand text-xs hover:underline">View</Link>
                ) : <span className="text-ink/40 text-xs">—</span>}
              </TableCell>
            </TableRow>
          ))}
        </Table>
      ) : (
        <Card><EmptyState title="No payment history" description="You don't have any verified payments yet." /></Card>
      )}
    </MemberPage>
  );
}
