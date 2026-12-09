"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Printer, Download } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function ReceiptDetailPage() {
  const params = useParams();
  const { user } = useAuth();
  const { data } = useStore();
  const toast = useToast();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  const receipt = data.receipts.find((r) => r.id === params.id);

  if (!member || !receipt) {
    return (
      <MemberPage title="Receipt not found">
        <Card><CardContent className="text-center py-10">
          <p className="text-ink/60">This receipt does not exist.</p>
          <ButtonLink href="/member/receipts" variant="outline" className="mt-4">Back to Receipts</ButtonLink>
        </CardContent></Card>
      </MemberPage>
    );
  }

  if (receipt.memberId !== member.id) {
    return (
      <MemberPage title="Access denied">
        <Card><CardContent className="text-center py-10">
          <p className="text-ink/60">You can only view your own receipts.</p>
          <ButtonLink href="/member/receipts" variant="outline" className="mt-4">Back to Receipts</ButtonLink>
        </CardContent></Card>
      </MemberPage>
    );
  }

  const campaign = receipt.campaignId ? data.campaigns.find((c) => c.id === receipt.campaignId) : null;
  const verifier = data.users.find((u) => u.id === receipt.verifiedBy);

  return (
    <MemberPage
      title="Receipt"
      description={receipt.receiptNumber}
      breadcrumbs={[{ label: "Dashboard", href: "/member/dashboard" }, { label: "Receipts", href: "/member/receipts" }, { label: receipt.receiptNumber }]}
      actions={
        <Button size="sm" variant="outline" onClick={() => { window.print(); toast.info("Opening print dialog..."); }} leftIcon={<Printer className="h-4 w-4" />}>
          Print
        </Button>
      }
    >
      <div className="max-w-2xl mx-auto print:max-w-none">
        <Card className="print:shadow-none print:border-0">
          <CardContent className="p-8">
            {/* Demo notice */}
            <div className="bg-gold/10 border border-gold/30 rounded-md p-2 text-center mb-6 print:bg-gold/10">
              <p className="text-[10px] font-semibold text-gold-dark uppercase tracking-wider">Demo Document — Not a Valid Financial Record</p>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-sage">
              <div className="flex items-center gap-3">
                <Image src="/logo.svg" alt="SNN" width={48} height={48} />
                <div>
                  <p className="font-bold text-brand text-lg">Sisi Ni Ndugu</p>
                  <p className="text-[10px] text-gold-dark tracking-wider">UMOJA WETU NDIO UDUGU WETU</p>
                  <p className="text-[10px] text-ink/50 mt-0.5">ssnindugu@gmail.com · +1 301-281-7158</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-ink/50">Receipt Number</p>
                <p className="font-mono font-semibold text-brand">{receipt.receiptNumber}</p>
                <p className="text-[10px] text-ink/50 mt-1">Issued: {formatDate(receipt.createdAt)}</p>
              </div>
            </div>

            {/* Payment details */}
            <div className="py-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-ink/50 uppercase tracking-wider">Received From</p>
                  <p className="font-semibold text-ink mt-1">{member.fullName}</p>
                  <p className="text-xs text-ink/60">Member #{member.membershipNumber ?? "—"}</p>
                  <p className="text-xs text-ink/60">{member.email}</p>
                </div>
                <div>
                  <p className="text-xs text-ink/50 uppercase tracking-wider">Payment Method</p>
                  <p className="font-semibold text-ink mt-1">Zelle</p>
                  <p className="text-xs text-ink/60">Reference: {receipt.paymentReference}</p>
                </div>
              </div>

              <div className="bg-sage/40 rounded-md p-4">
                <p className="text-xs text-ink/50 uppercase tracking-wider mb-1">Description</p>
                <p className="text-sm font-medium text-ink">
                  {receipt.type === "joining_fee" ? "Membership Joining Fee" : `Campaign Contribution — ${campaign?.title ?? "Bereavement Campaign"}`}
                </p>
                {campaign && <p className="text-xs text-ink/60 mt-1">In memory of {campaign.deceasedName}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-sage">
                <div>
                  <p className="text-xs text-ink/50">Amount</p>
                  <p className="text-2xl font-bold text-brand">{formatCurrency(receipt.amount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-ink/50">Payment Date</p>
                  <p className="text-sm font-medium text-ink">{formatDate(receipt.paymentDate)}</p>
                  <p className="text-xs text-ink/50 mt-2">Verification Date</p>
                  <p className="text-sm font-medium text-ink">{formatDate(receipt.verificationDate)}</p>
                  <p className="text-xs text-ink/50 mt-2">Verified By</p>
                  <p className="text-sm font-medium text-ink">{verifier?.name ?? "—"}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-6 border-t border-sage text-center">
              <p className="text-xs text-ink/50">Thank you for your contribution to the Sisi Ni Ndugu community.</p>
              <p className="text-[10px] text-ink/40 mt-1">This receipt is generated from a prototype system and is not a valid financial document.</p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex justify-center gap-3 print:hidden">
          <ButtonLink href="/member/receipts" variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Receipts</ButtonLink>
          <Button onClick={() => window.print()} leftIcon={<Download className="h-4 w-4" />}>Download / Print</Button>
        </div>
      </div>
    </MemberPage>
  );
}
