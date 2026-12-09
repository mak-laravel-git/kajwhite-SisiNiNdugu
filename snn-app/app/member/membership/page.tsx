"use client";

import React from "react";
import { BadgeCheck, Calendar, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { MemberPage } from "@/components/member/MemberPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { formatDate, membershipStatusLabel, joiningFeeStatusLabel, daysUntil } from "@/lib/utils";

export default function MembershipPage() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  if (!member) return null;

  const joiningFee = data.joiningFees.find((j) => j.id === member.joiningFeeId);
  const probationDays = member.probationStartDate && member.probationEndDate
    ? Math.max(1, daysUntil(member.probationEndDate, member.probationStartDate))
    : 90;
  const probationCompleted = member.probationStartDate
    ? Math.max(0, Math.min(probationDays, daysUntil(new Date().toISOString(), member.probationStartDate)))
    : 0;
  const probationPct = Math.round((probationCompleted / probationDays) * 100);

  return (
    <MemberPage title="Membership Status" description="Your current membership information and progress">
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Membership Details</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-ink/60">Member Name</span><span className="font-medium">{member.fullName}</span></div>
            <div className="flex justify-between"><span className="text-ink/60">Membership Number</span><span className="font-medium">{member.membershipNumber ?? "Not yet assigned"}</span></div>
            <div className="flex justify-between"><span className="text-ink/60">Status</span><StatusBadge status={member.status} labelMap={membershipStatusLabel} /></div>
            <div className="flex justify-between"><span className="text-ink/60">Applied</span><span className="font-medium">{formatDate(member.appliedAt)}</span></div>
            {member.approvedAt && <div className="flex justify-between"><span className="text-ink/60">Approved</span><span className="font-medium">{formatDate(member.approvedAt)}</span></div>}
            {member.removedAt && <div className="flex justify-between"><span className="text-ink/60">Removed</span><span className="font-medium">{formatDate(member.removedAt)}</span></div>}
            {member.rejectionReason && <div className="pt-2 border-t border-sage/70"><p className="text-xs text-ink/60 mb-1">Rejection reason:</p><p className="text-sm text-ink">{member.rejectionReason}</p></div>}
            {member.removalReason && <div className="pt-2 border-t border-sage/70"><p className="text-xs text-ink/60 mb-1">Removal reason:</p><p className="text-sm text-ink">{member.removalReason}</p></div>}
            {member.reapplicationEligibleAt && (
              <div className="pt-2 border-t border-sage/70">
                <p className="text-xs text-ink/60">Eligible to reapply on:</p>
                <p className="text-sm font-medium text-brand">{formatDate(member.reapplicationEligibleAt)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Joining Fee</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {joiningFee ? (
              <>
                <div className="flex justify-between"><span className="text-ink/60">Amount</span><span className="font-medium">${joiningFee.amount}</span></div>
                <div className="flex justify-between"><span className="text-ink/60">Status</span><StatusBadge status={joiningFee.status} labelMap={joiningFeeStatusLabel} /></div>
                {joiningFee.paymentReference && <div className="flex justify-between"><span className="text-ink/60">Reference</span><span className="font-medium">{joiningFee.paymentReference}</span></div>}
                {joiningFee.verifiedAt && <div className="flex justify-between"><span className="text-ink/60">Verified</span><span className="font-medium">{formatDate(joiningFee.verifiedAt)}</span></div>}
              </>
            ) : (
              <p className="text-ink/60">No joining fee record.</p>
            )}
          </CardContent>
        </Card>

        {member.status === "probationary" && (
          <Card className="lg:col-span-2 border-l-4 border-l-info">
            <CardContent>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-info flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-brand">Probationary Period</h3>
                  <div className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
                    <div><p className="text-xs text-ink/50">Start Date</p><p className="font-medium">{formatDate(member.probationStartDate)}</p></div>
                    <div><p className="text-xs text-ink/50">End Date</p><p className="font-medium">{formatDate(member.probationEndDate)}</p></div>
                    <div><p className="text-xs text-ink/50">Days Remaining</p><p className="font-medium">{Math.max(0, daysUntil(member.probationEndDate ?? new Date().toISOString()))}</p></div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1"><span>Progress</span><span>{probationPct}%</span></div>
                    <div className="h-2 bg-sage rounded-full overflow-hidden"><div className="h-full bg-info rounded-full" style={{ width: `${probationPct}%` }} /></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="lg:col-span-2 bg-sage/40">
          <CardContent>
            <h3 className="font-semibold text-brand text-sm mb-3">Membership Eligibility Requirements</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Submit application and pay $20 joining fee</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Complete 90-day probationary period</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Make all required campaign contributions during probation</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Avoid overdue contributions</span></li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </MemberPage>
  );
}
