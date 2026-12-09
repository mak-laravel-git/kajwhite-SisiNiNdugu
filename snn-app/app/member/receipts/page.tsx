"use client";

import React, { useMemo } from "react";
import { FileText, Download } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function ReceiptsPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;

  const receipts = useMemo(() => {
    if (!member) return [];
    return data.receipts
      .filter((r) => r.memberId === member.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.receipts, member]);

  if (!member) return null;

  return (
    <MemberPage title="Receipts" description="Your verified payment receipts">
      {receipts.length > 0 ? (
        <Table headers={["Receipt #", "Type", "Amount", "Payment Date", "Verification Date", "Reference", "Action"]}>
          {receipts.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-xs font-mono font-medium text-brand">{r.receiptNumber}</TableCell>
              <TableCell className="text-xs text-ink/60 capitalize">{r.type.replace(/_/g, " ")}</TableCell>
              <TableCell className="font-medium">{formatCurrency(r.amount)}</TableCell>
              <TableCell className="text-xs text-ink/60">{formatDate(r.paymentDate)}</TableCell>
              <TableCell className="text-xs text-ink/60">{formatDate(r.verificationDate)}</TableCell>
              <TableCell className="text-xs text-ink/60">{r.paymentReference}</TableCell>
              <TableCell>
                <Link href={`/member/receipts/${r.id}`} className="text-brand text-xs hover:underline inline-flex items-center gap-1">
                  <FileText className="h-3 w-3" /> View
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </Table>
      ) : (
        <Card><EmptyState icon={<FileText className="h-6 w-6" />} title="No receipts yet" description="Receipts become available after your payments are verified by administrators." /></Card>
      )}
    </MemberPage>
  );
}
