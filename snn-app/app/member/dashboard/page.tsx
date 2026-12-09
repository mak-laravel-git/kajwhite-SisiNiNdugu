"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Wallet, AlertCircle, CalendarClock, BadgeCheck, Clock, XCircle, UserX,
  DollarSign, Megaphone, ArrowRight, Info, CheckCircle2, Heart
} from "lucide-react";
import { MemberLayout } from "@/components/member/MemberLayout";
import { MemberRoute } from "@/components/RouteGuard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import {
  formatDate, formatCurrency, daysUntil, membershipStatusLabel,
  contributionStatusLabel
} from "@/lib/utils";

export default function MemberDashboardPage() {
  return (
    <MemberRoute>
      <MemberLayout>
        <DashboardContent />
      </MemberLayout>
    </MemberRoute>
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const { data } = useStore();
  const member = user?.memberId ? data.members.find((m) => m.id === user.memberId) : null;
  if (!member) return null;

  const joiningFee = data.joiningFees.find((j) => j.id === member.joiningFeeId);
  const contributions = data.contributions.filter((c) => c.memberId === member.id);
  const paidContributions = contributions.filter((c) => c.status === "paid");
  const outstanding = contributions.filter((c) => c.status === "unpaid" || c.status === "overdue" || c.status === "submitted_for_verification");
  const overdue = contributions.filter((c) => c.status === "overdue");
  const totalPaid = paidContributions.reduce((sum, c) => sum + c.requiredAmount, 0) + (joiningFee?.status === "verified" ? joiningFee.amount : 0);

  const activeCampaigns = data.campaigns.filter((c) => c.status === "active");
  const memberActiveContributions = contributions.filter((c) =>
    activeCampaigns.some((ac) => ac.id === c.campaignId)
  );

  const recentAnnouncements = data.announcements.filter((a) => a.status === "published").slice(0, 3);
  const myNotifications = data.notifications.filter((n) => n.userId === user?.id).slice(0, 5);

  const probationDays = member.probationStartDate && member.probationEndDate
    ? Math.max(1, daysUntil(member.probationEndDate, member.probationStartDate))
    : 90;
  const probationCompleted = member.probationStartDate
    ? Math.max(0, Math.min(probationDays, daysUntil(new Date().toISOString(), member.probationStartDate)))
    : 0;
  const probationRemaining = Math.max(0, daysUntil(member.probationEndDate ?? new Date().toISOString()));
  const probationPct = Math.round((probationCompleted / probationDays) * 100);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand">Welcome, {member.fullName.split(" ")[0]}</h1>
        <p className="text-sm text-ink/60 mt-1">
          {member.membershipNumber ? `Member #${member.membershipNumber}` : "Pending approval"} ·{" "}
          <StatusBadge status={member.status} labelMap={membershipStatusLabel} />
        </p>
      </div>

      <StatusBanner member={member} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Contributions" value={formatCurrency(totalPaid)} icon={Wallet} accent="success" />
        <StatCard
          label="Outstanding"
          value={outstanding.length.toString()}
          icon={AlertCircle}
          accent={outstanding.length > 0 ? "warning" : "brand"}
          hint={overdue.length > 0 ? `${overdue.length} overdue` : "All current"}
        />
        <StatCard label="Active Campaigns" value={activeCampaigns.length.toString()} icon={Megaphone} accent="info" />
        <StatCard
          label="Membership"
          value={member.membershipNumber ? `#${member.membershipNumber}` : "Pending"}
          icon={BadgeCheck}
          accent="brand"
        />
      </div>

      {member.status === "probationary" && (
        <Card className="mb-6 border-l-4 border-l-info">
          <CardContent>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-info-soft text-info flex items-center justify-center flex-shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-brand">Probationary Period Progress</h3>
                <p className="text-sm text-ink/60 mt-1">
                  Started {formatDate(member.probationStartDate)} · Ends {formatDate(member.probationEndDate)}
                </p>
                <div className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-ink/50">Days Completed</p>
                    <p className="font-semibold text-brand">{probationCompleted} / {probationDays}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink/50">Days Remaining</p>
                    <p className="font-semibold text-brand">{probationRemaining}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink/50">Progress</p>
                    <p className="font-semibold text-brand">{probationPct}%</p>
                  </div>
                </div>
                <Progress className="mt-3" value={probationPct} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Active Bereavement Campaigns</CardTitle>
              <CardDescription>Campaigns requiring your attention</CardDescription>
            </div>
            <ButtonLink href="/member/campaigns" variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              View All
            </ButtonLink>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeCampaigns.length === 0 ? (
              <p className="text-sm text-ink/50 text-center py-6">No active campaigns at this time.</p>
            ) : (
              activeCampaigns.map((c) => {
                const myContribution = memberActiveContributions.find((mc) => mc.campaignId === c.id);
                const daysLeft = daysUntil(c.deadline);
                return (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-md border border-sage/70 hover:bg-ivory/50 transition-colors">
                    <div className="min-w-0 flex-1">
                      <Link href={`/member/campaigns/${c.id}`} className="font-medium text-brand text-sm hover:underline truncate block">
                        {c.title}
                      </Link>
                      <div className="flex items-center gap-3 mt-1 text-xs text-ink/60">
                        <span className="flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" />
                          {daysLeft > 0 ? `${daysLeft} days left` : "Overdue"}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {formatCurrency(c.requiredAmount)}
                        </span>
                      </div>
                    </div>
                    {myContribution && (
                      <StatusBadge status={myContribution.status} labelMap={contributionStatusLabel} />
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Notifications</CardTitle>
            <ButtonLink href="/member/notifications" variant="ghost" size="sm">View All</ButtonLink>
          </CardHeader>
          <CardContent className="space-y-2">
            {myNotifications.length === 0 ? (
              <p className="text-sm text-ink/50 text-center py-4">No notifications.</p>
            ) : (
              myNotifications.map((n) => (
                <div key={n.id} className={`p-2.5 rounded-md text-sm ${n.read ? "bg-ivory/50" : "bg-sage/40"}`}>
                  <p className="font-medium text-brand text-xs">{n.title}</p>
                  <p className="text-xs text-ink/70 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-ink/40 mt-1">{formatDate(n.createdAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Announcements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentAnnouncements.map((a) => (
              <Link key={a.id} href={`/member/announcements/${a.id}`} className="flex items-center gap-3 p-3 rounded-md hover:bg-ivory/50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-brand font-semibold flex-shrink-0">
                  {a.deceasedName.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-brand truncate">{a.title}</p>
                  <p className="text-xs text-ink/50">{formatDate(a.publicationDate)}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-ink/40 flex-shrink-0" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <ButtonLink href="/member/campaigns" variant="outline" className="w-full justify-start" leftIcon={<Megaphone className="h-4 w-4" />}>View Campaigns</ButtonLink>
            <ButtonLink href="/member/contributions" variant="outline" className="w-full justify-start" leftIcon={<Wallet className="h-4 w-4" />}>My Contributions</ButtonLink>
            <ButtonLink href="/member/receipts" variant="outline" className="w-full justify-start" leftIcon={<CheckCircle2 className="h-4 w-4" />}>View Receipts</ButtonLink>
            <ButtonLink href="/member/claims/create" variant="outline" className="w-full justify-start" leftIcon={<Heart className="h-4 w-4" />}>Submit a Claim</ButtonLink>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatusBanner({ member }: { member: any }) {
  const bannerMap: Record<string, { icon: any; bg: string; title: string; body: React.ReactNode }> = {
    pending_approval: {
      icon: Clock,
      bg: "bg-pending-soft border-pending/30",
      title: "Application Pending Approval",
      body: (
        <>
          Your membership application submitted on <strong>{formatDate(member.appliedAt)}</strong> is under review by our administrators.
          You'll receive a notification once a decision is made. Your membership number will be assigned only after approval.
          <div className="mt-3">
            <ButtonLink href="/member/membership" size="sm" variant="outline">View Application Details</ButtonLink>
          </div>
        </>
      ),
    },
    probationary: {
      icon: Clock,
      bg: "bg-info-soft border-info/30",
      title: "You are on Probationary Status",
      body: <>You are currently in your 90-day probationary period. Make all required campaign contributions to become fully eligible. Probation ends on <strong>{formatDate(member.probationEndDate)}</strong>.</>,
    },
    eligible: {
      icon: CheckCircle2,
      bg: "bg-success-soft border-success/30",
      title: "You are an Eligible Member",
      body: <>Congratulations! You are a fully eligible member of Sisi Ni Ndugu. You can submit bereavement claims for covered family members and receive community support when needed.</>,
    },
    overdue_contribution: {
      icon: AlertCircle,
      bg: "bg-overdue-soft border-overdue/30",
      title: "You have an overdue contribution",
      body: (
        <>
          You have an overdue contribution that requires immediate attention. Please submit your payment as soon as possible.
          Missing required contributions may result in membership removal.
          <div className="mt-3">
            <ButtonLink href="/member/outstanding" size="sm" variant="primary">View Outstanding</ButtonLink>
          </div>
        </>
      ),
    },
    removed: {
      icon: UserX,
      bg: "bg-error-soft border-error/30",
      title: "Membership Removed",
      body: <>Your membership was removed on <strong>{formatDate(member.removedAt)}</strong>. Reason: <em>{member.removalReason}</em>{member.reapplicationEligibleAt && <>You will be eligible to reapply on <strong>{formatDate(member.reapplicationEligibleAt)}</strong>.</>}</>,
    },
    rejected: {
      icon: XCircle,
      bg: "bg-error-soft border-error/30",
      title: "Application Not Approved",
      body: (
        <>
          Your membership application was not approved at this time. {member.rejectionReason && <em>Reason: {member.rejectionReason}</em>}
          <div className="mt-3">
            <ButtonLink href="/contact" size="sm" variant="outline">Contact Support</ButtonLink>
          </div>
        </>
      ),
    },
  };

  const b = bannerMap[member.status];
  if (!b) return null;
  const Icon = b.icon;

  return (
    <div className={`mb-6 rounded-lg border p-4 ${b.bg}`}>
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 flex-shrink-0 mt-0.5 text-brand" />
        <div className="flex-1">
          <h3 className="font-semibold text-brand text-sm">{b.title}</h3>
          <div className="text-sm text-ink/70 mt-1">{b.body}</div>
        </div>
      </div>
    </div>
  );
}
