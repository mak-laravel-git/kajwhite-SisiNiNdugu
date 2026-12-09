"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Users, DollarSign, Copy, Check, Info, Upload, AlertCircle } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { FileUpload } from "@/components/ui/FileUpload";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import { formatDate, formatCurrency, campaignStatusLabel, contributionStatusLabel, daysUntil } from "@/lib/utils";
import type { Contribution } from "@/lib/types";

export default function MemberCampaignDetailPage() {
  const params = useParams();
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  const campaign = data.campaigns.find((c) => c.id === params.id);
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  if (!member || !campaign) {
    return (
      <MemberPage title="Campaign not found">
        <Card><CardContent className="text-center py-10">
          <p className="text-ink/60">This campaign does not exist.</p>
          <ButtonLink href="/member/campaigns" variant="outline" className="mt-4">Back to Campaigns</ButtonLink>
        </CardContent></Card>
      </MemberPage>
    );
  }

  const contribution = data.contributions.find((c) => c.campaignId === campaign.id && c.memberId === member.id);
  const allContributions = data.contributions.filter((c) => c.campaignId === campaign.id);
  const paidCount = allContributions.filter((c) => c.status === "paid").length;
  const collected = paidCount * campaign.requiredAmount;
  const expected = campaign.expectedContributors * campaign.requiredAmount;
  const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
  const daysLeft = daysUntil(campaign.deadline);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(null), 1500);
    toast.success("Copied");
  };

  const handleSubmit = () => {
    if (!reference.trim()) {
      toast.error("Please enter a payment reference");
      return;
    }
    if (!contribution) {
      toast.error("No contribution record found for this campaign");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const updated: Contribution = {
        ...contribution,
        status: "submitted_for_verification",
        paymentReference: reference,
        submittedAt: new Date().toISOString(),
      };
      dispatch({ type: "UPDATE_CONTRIBUTION", contribution: updated });
      dispatch({
        type: "ADD_NOTIFICATION",
        notification: {
          id: `n-${Date.now()}`,
          userId: user!.id,
          type: "payment_verification",
          title: "Contribution Submitted",
          message: `Your contribution to "${campaign.title}" is pending verification.`,
          read: false,
          createdAt: new Date().toISOString(),
          link: `/member/campaigns/${campaign.id}`,
        },
      });
      data.users.filter((u) => u.role === "admin").forEach((admin) => {
        dispatch({
          type: "ADD_NOTIFICATION",
          notification: {
            id: `n-${Date.now()}-${admin.id}`,
            userId: admin.id,
            type: "payment_verification",
            title: "Contribution Pending Verification",
            message: `${member.fullName} submitted a contribution for "${campaign.title}".`,
            read: false,
            createdAt: new Date().toISOString(),
            link: "/admin/payment-verification",
          },
        });
      });
      setSubmitting(false);
      toast.success("Payment submitted", "Your contribution is now pending verification.");
      setReference("");
    }, 600);
  };

  const canContribute = contribution && (contribution.status === "unpaid" || contribution.status === "overdue" || contribution.status === "rejected");
  const isPaid = contribution?.status === "paid";
  const isPending = contribution?.status === "submitted_for_verification";

  return (
    <MemberPage
      title={campaign.title}
      description={`In memory of ${campaign.deceasedName}`}
      breadcrumbs={[{ label: "Dashboard", href: "/member/dashboard" }, { label: "Campaigns", href: "/member/campaigns" }, { label: "Campaign Details" }]}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle>Campaign Description</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 mb-3">
                <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
                {contribution && <StatusBadge status={contribution.status} labelMap={contributionStatusLabel} />}
              </div>
              <p className="text-sm text-ink/80 leading-relaxed">{campaign.publicDescription}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Your Contribution</CardTitle><CardDescription>Your required contribution for this campaign</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4 text-sm">
                <div><p className="text-xs text-ink/60">Required Amount</p><p className="font-bold text-brand">{formatCurrency(campaign.requiredAmount)}</p></div>
                <div><p className="text-xs text-ink/60">Deadline</p><p className="font-medium">{formatDate(campaign.deadline)}</p></div>
                <div><p className="text-xs text-ink/60">Days Left</p><p className={`font-medium ${daysLeft < 0 ? "text-error" : daysLeft < 3 ? "text-warning" : "text-brand"}`}>{daysLeft > 0 ? `${daysLeft} days` : "Overdue"}</p></div>
              </div>

              {canContribute && (
                <div className="pt-4 border-t border-sage/70">
                  <div className="bg-warning-soft border border-warning/20 rounded-md p-3 flex items-start gap-2 mb-4">
                    <Info className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-warning">Payment occurs outside this website. Use Zelle through your bank, then submit the payment reference below for verification.</p>
                  </div>
                  <div className="space-y-2 mb-4">
                    {[
                      { label: "Recipient Name", value: data.settings.zelleRecipientName },
                      { label: "Zelle Email", value: data.settings.zelleEmail },
                      { label: "Amount", value: `$${campaign.requiredAmount}.00 USD` },
                      { label: "Reference / Note", value: `Campaign ${campaign.id.toUpperCase()} - ${member.fullName}` },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between p-2.5 bg-sage/40 rounded-md">
                        <div>
                          <p className="text-xs text-ink/60">{row.label}</p>
                          <p className="text-sm font-medium text-ink">{row.value}</p>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard(row.value, row.label)}>
                          {copied === row.label ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Input label="Payment Reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Zelle confirmation number" />
                  <FileUpload label="Payment Proof (optional)" accept="image/*,.pdf" hint="Screenshot or PDF of confirmation" className="mt-3" />
                  <Button onClick={handleSubmit} disabled={submitting} className="w-full mt-3" leftIcon={<Upload className="h-4 w-4" />}>
                    {submitting ? "Submitting..." : "Submit Payment Confirmation"}
                  </Button>
                </div>
              )}

              {isPending && (
                <div className="bg-info-soft border border-info/20 rounded-md p-3 flex items-start gap-2">
                  <Info className="h-4 w-4 text-info flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-info">Your payment is pending administrative verification. You will receive a notification once verified.</p>
                </div>
              )}

              {isPaid && (
                <div className="bg-success-soft border border-success/20 rounded-md p-3 flex items-start gap-2">
                  <Check className="h-4 w-4 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-success">Contribution Verified</p>
                    <p className="text-xs text-ink/60 mt-0.5">Your contribution has been verified. A receipt is available.</p>
                    {contribution?.receiptId && (
                      <Link href={`/member/receipts/${contribution.receiptId}`} className="inline-block mt-2">
                        <Button variant="outline" size="sm">View Receipt</Button>
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {contribution?.status === "rejected" && (
                <div className="bg-error-soft border border-error/20 rounded-md p-3">
                  <p className="text-sm font-medium text-error">Contribution Rejected</p>
                  <p className="text-xs text-ink/60 mt-0.5">{contribution.rejectionReason ?? "Please resubmit with a valid payment reference."}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Collection Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-ink/60">Collected</span><span className="font-bold text-brand">{formatCurrency(collected)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Expected</span><span className="font-medium">{formatCurrency(expected)}</span></div>
              <Progress value={pct} />
              <div className="flex justify-between text-xs text-ink/60 pt-2 border-t border-sage/70">
                <span className="flex items-center gap-1"><Users className="h-3 w-3" />{paidCount} / {campaign.expectedContributors}</span>
                <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{formatCurrency(campaign.requiredAmount)}/member</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Campaign Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-ink/60">Announced</span><span className="font-medium">{formatDate(campaign.announcementDate)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Deadline</span><span className="font-medium">{formatDate(campaign.deadline)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Status</span><StatusBadge status={campaign.status} labelMap={campaignStatusLabel} /></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MemberPage>
  );
}
