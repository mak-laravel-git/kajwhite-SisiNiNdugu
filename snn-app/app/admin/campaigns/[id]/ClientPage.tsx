"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Archive, CheckCircle2, DollarSign, Users } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { formatDate, formatCurrency, campaignStatusLabel, contributionStatusLabel, generateId } from "@/lib/utils";

export default function AdminCampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const campaign = data.campaigns.find((c) => c.id === params.id);
  const [closeOpen, setCloseOpen] = useState(false);

  if (!campaign) {
    return (
      <AdminPage title="Campaign not found">
        <Card><CardContent className="text-center py-10">
          <ButtonLink href="/admin/campaigns" variant="outline">Back to Campaigns</ButtonLink>
        </CardContent></Card>
      </AdminPage>
    );
  }

  const contributions = data.contributions.filter((c) => c.campaignId === campaign.id).map((c) => ({ ...c, member: data.members.find((m) => m.id === c.memberId) }));
  const paidCount = contributions.filter((c) => c.status === "paid").length;
  const collected = paidCount * campaign.requiredAmount;
  const expected = campaign.expectedContributors * campaign.requiredAmount;
  const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
  const adminFee = paidCount * data.settings.administrativeFeePerContribution;

  const handleClose = () => {
    dispatch({ type: "UPDATE_CAMPAIGN", campaign: { ...campaign, status: "completed" } });
    dispatch({
      type: "ADD_ADMIN_ACTIVITY",
      activity: {
        id: generateId("aa"),
        adminId: user!.id,
        adminName: user!.name,
        action: "Closed campaign",
        target: campaign.title,
        timestamp: new Date().toISOString(),
      },
    });
    toast.success("Campaign closed", "Campaign status updated to completed.");
    setCloseOpen(false);
  };

  return (
    <AdminPage
      title={campaign.title}
      description={`In memory of ${campaign.deceasedName}`}
      breadcrumbs={[{ label: "Dashboard", href: "/admin/dashboard" }, { label: "Campaigns", href: "/admin/campaigns" }, { label: "Details" }]}
      actions={
        <>
          <ButtonLink href={`/admin/campaigns/${campaign.id}/edit`} variant="outline" size="sm">Edit</ButtonLink>
          {campaign.status === "active" && (
            <Button variant="outline" size="sm" onClick={() => setCloseOpen(true)} leftIcon={<Archive className="h-4 w-4" />}>Close Campaign</Button>
          )}
        </>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Campaign Overview</CardTitle>
              <StatusBadge status={campaign.status} labelMap={campaignStatusLabel} />
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-ink/80 leading-relaxed">{campaign.publicDescription}</p>
              {campaign.adminNotes && (
                <div className="pt-3 border-t border-sage/70">
                  <p className="text-xs text-ink/50 mb-1">Admin Notes</p>
                  <p className="text-xs text-ink/70">{campaign.adminNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Member Contributions</CardTitle></CardHeader>
            <CardContent>
              <Table headers={["Member", "Amount", "Status", "Submitted", "Verified", ""]}>
                {contributions.slice(0, 20).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm">
                      {c.member && <ButtonLink href={`/admin/members/${c.member.id}`} variant="ghost" size="sm" className="p-0 h-auto">{c.member.fullName}</ButtonLink>}
                    </TableCell>
                    <TableCell>{formatCurrency(c.requiredAmount)}</TableCell>
                    <TableCell><StatusBadge status={c.status} labelMap={contributionStatusLabel} /></TableCell>
                    <TableCell className="text-xs text-ink/60">{formatDate(c.submittedAt)}</TableCell>
                    <TableCell className="text-xs text-ink/60">{formatDate(c.verifiedAt)}</TableCell>
                    <TableCell>
                      {c.status === "submitted_for_verification" && (
                        <ButtonLink href={`/admin/payment-verification/${c.id}`} size="sm" variant="outline">Verify</ButtonLink>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </Table>
              {contributions.length > 20 && <p className="text-xs text-ink/50 text-center mt-3">Showing 20 of {contributions.length} contributions</p>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Collection Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-ink/60">Collected</span><span className="font-bold text-brand">{formatCurrency(collected)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Expected</span><span className="font-medium">{formatCurrency(expected)}</span></div>
              <Progress value={pct} showLabel />
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-sage/70 text-xs">
                <div><p className="text-ink/50">Paid</p><p className="font-semibold text-success">{paidCount}</p></div>
                <div><p className="text-ink/50">Total</p><p className="font-semibold">{campaign.expectedContributors}</p></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-ink/60">Announced</span><span className="font-medium">{formatDate(campaign.announcementDate)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Deadline</span><span className="font-medium">{formatDate(campaign.deadline)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Required</span><span className="font-medium">{formatCurrency(campaign.requiredAmount)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Visibility</span><span className="font-medium capitalize">{campaign.visibility.replace("_", " ")}</span></div>
            </CardContent>
          </Card>

          <Card className="bg-sage/40">
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-ink/60">Admin Fee ($1 × paid)</span><span className="font-medium">{formatCurrency(adminFee)}</span></div>
              <div className="flex justify-between"><span className="text-ink/60">Net for Distribution</span><span className="font-bold text-brand">{formatCurrency(collected - adminFee)}</span></div>
              <p className="text-[10px] text-ink/50 mt-2">Admin fee is paid by the recipient, not contributors.</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        onConfirm={handleClose}
        title="Close this campaign?"
        description="Closing will mark this campaign as completed. This action can be reversed by editing the campaign."
        confirmLabel="Close Campaign"
      />
    </AdminPage>
  );
}
