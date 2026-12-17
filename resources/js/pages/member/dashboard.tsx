import { usePage } from '@inertiajs/react';
import {
    Wallet,
    AlertCircle,
    CalendarClock,
    BadgeCheck,
    Clock,
    XCircle,
    UserX,
    DollarSign,
    Megaphone,
    ArrowRight,
    CheckCircle2,
    Heart,
} from 'lucide-react';
import React from 'react';
import { AnnouncementPhoto } from '@/components/public/announcement-photo';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from '@/components/snn/card';
import Link from '@/components/snn/link';
import type { PortalNotification } from '@/components/snn/notification-list';
import { Progress } from '@/components/snn/progress';
import { StatCard } from '@/components/snn/stat-card';
import type { Member, PublishedAnnouncement } from '@/lib/types';
import {
    formatDate,
    formatCurrency,
    daysUntil,
    membershipStatusLabel,
    contributionStatusLabel,
} from '@/lib/utils';

type DashboardProps = {
    isApprovedMember?: boolean;
    snnPolicy: { probationDays: number };
    annualFeeDue: {
        label: string;
        dueDate: string | null;
        amountCents: number;
        overdue: boolean;
    } | null;
    application?: Member | null;
    contributionSummary: {
        totalPaidCents: number;
        outstandingCount: number;
        overdueCount: number;
        pendingCount: number;
    } | null;
    canReapply: boolean;
    recentNotifications: PortalNotification[];
    recentAnnouncements: PublishedAnnouncement[];
    activeCampaigns: {
        id: string;
        title: string;
        amountCents: number;
        dueAt: string | null;
        status: string | null;
    }[];
};

export default function MemberDashboardPage() {
    return (
        <div className="mx-auto w-full max-w-7xl p-4 md:p-6">
            <DashboardContent />
        </div>
    );
}

function DashboardContent() {
    const {
        isApprovedMember,
        snnPolicy,
        application,
        contributionSummary,
        activeCampaigns,
        canReapply,
        recentAnnouncements,
        recentNotifications: myNotifications,
        annualFeeDue,
    } = usePage<DashboardProps>().props;
    const isApplicant = !isApprovedMember;
    const member = application;

    if (!member) {
        return null;
    }

    const summary = contributionSummary ?? {
        totalPaidCents: 0,
        outstandingCount: 0,
        overdueCount: 0,
        pendingCount: 0,
    };

    // Suspended and removed live on the membership status, not on `status`.
    const bannerKey =
        member.membershipStatus === 'removed'
            ? 'removed'
            : annualFeeDue?.overdue && summary.overdueCount === 0
              ? 'overdue_fee'
              : member.membershipStatus === 'suspended' ||
                  summary.overdueCount > 0
                ? 'overdue_contribution'
                : member.status;

    const probationDays =
        member.probationStartDate && member.probationEndDate
            ? Math.max(
                  1,
                  daysUntil(member.probationEndDate, member.probationStartDate),
              )
            : snnPolicy.probationDays;
    const probationCompleted = member.probationStartDate
        ? Math.max(
              0,
              Math.min(
                  probationDays,
                  daysUntil(
                      new Date().toISOString(),
                      member.probationStartDate,
                  ),
              ),
          )
        : 0;
    const probationRemaining = Math.max(
        0,
        daysUntil(member.probationEndDate ?? new Date().toISOString()),
    );
    const probationPct = Math.round((probationCompleted / probationDays) * 100);

    return (
        <>
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-brand">
                    Welcome, {member.fullName.split(' ')[0]}
                </h1>
                <p className="mt-1 text-sm text-ink/60">
                    {member.membershipNumber
                        ? `Member #${member.membershipNumber}`
                        : 'Pending approval'}{' '}
                    ·{' '}
                    <StatusBadge
                        status={member.status}
                        labelMap={membershipStatusLabel}
                    />
                </p>
            </div>

            <StatusBanner
                member={member}
                bannerKey={bannerKey}
                canReapply={canReapply}
                probationDays={snnPolicy.probationDays}
            />

            {!isApplicant && annualFeeDue && !annualFeeDue.overdue && (
                <Card className="mb-6 border-l-4 border-l-gold">
                    <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="font-semibold text-brand">
                                {annualFeeDue.label}
                            </h3>
                            <p className="mt-1 text-sm text-ink/60">
                                {formatCurrency(annualFeeDue.amountCents / 100)}
                                {annualFeeDue.dueDate &&
                                    ` due by ${formatDate(annualFeeDue.dueDate)}`}
                            </p>
                        </div>
                        <ButtonLink href="/member/joining-fee" size="sm">
                            Pay annual fee
                        </ButtonLink>
                    </CardContent>
                </Card>
            )}

            {!isApplicant && (
                <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label="Total Contributions"
                        value={formatCurrency(summary.totalPaidCents / 100)}
                        icon={Wallet}
                        accent="success"
                    />
                    <StatCard
                        label="Outstanding"
                        value={summary.outstandingCount.toString()}
                        icon={AlertCircle}
                        accent={
                            summary.outstandingCount > 0 ? 'warning' : 'brand'
                        }
                        hint={
                            summary.overdueCount > 0
                                ? `${summary.overdueCount} overdue`
                                : summary.pendingCount > 0
                                  ? `${summary.pendingCount} pending verification`
                                  : 'All current'
                        }
                    />
                    <StatCard
                        label="Active Campaigns"
                        value={activeCampaigns.length.toString()}
                        icon={Megaphone}
                        accent="info"
                    />
                    <StatCard
                        label="Membership"
                        value={
                            member.membershipNumber
                                ? `#${member.membershipNumber}`
                                : 'Pending'
                        }
                        icon={BadgeCheck}
                        accent="brand"
                    />
                </div>
            )}

            {member.status === 'probationary' && (
                <Card className="mb-6 border-l-4 border-l-info">
                    <CardContent>
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-info-soft text-info">
                                <Clock className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-brand">
                                    Probationary Period Progress
                                </h3>
                                <p className="mt-1 text-sm text-ink/60">
                                    Started{' '}
                                    {formatDate(member.probationStartDate)} ·
                                    Ends {formatDate(member.probationEndDate)}
                                </p>
                                <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Days Completed
                                        </p>
                                        <p className="font-semibold text-brand">
                                            {probationCompleted} /{' '}
                                            {probationDays}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Days Remaining
                                        </p>
                                        <p className="font-semibold text-brand">
                                            {probationRemaining}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-ink/50">
                                            Progress
                                        </p>
                                        <p className="font-semibold text-brand">
                                            {probationPct}%
                                        </p>
                                    </div>
                                </div>
                                <Progress
                                    className="mt-3"
                                    value={probationPct}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {isApplicant ? (
                <div className="mt-6 grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Next steps</CardTitle>
                            <CardDescription>
                                {member.membershipStatus === 'removed'
                                    ? 'Settle any outstanding contributions before you reapply.'
                                    : 'Pay your membership fee and wait for approval. Membership benefits unlock after administrators approve your application.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <ButtonLink
                                href={
                                    member.membershipStatus === 'removed'
                                        ? '/member/outstanding'
                                        : '/member/joining-fee'
                                }
                                className="w-full justify-start"
                                leftIcon={<DollarSign className="h-4 w-4" />}
                            >
                                {member.membershipStatus === 'removed'
                                    ? 'Outstanding contributions'
                                    : 'Pay / confirm membership fee'}
                            </ButtonLink>
                            <ButtonLink
                                href="/member/membership"
                                variant="outline"
                                className="w-full justify-start"
                                leftIcon={<BadgeCheck className="h-4 w-4" />}
                            >
                                View application status
                            </ButtonLink>
                            <ButtonLink
                                href="/member/profile"
                                variant="outline"
                                className="w-full justify-start"
                                leftIcon={<BadgeCheck className="h-4 w-4" />}
                            >
                                Review profile
                            </ButtonLink>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Recent Notifications</CardTitle>
                            <ButtonLink
                                href="/member/notifications"
                                variant="ghost"
                                size="sm"
                            >
                                View All
                            </ButtonLink>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {myNotifications.length === 0 ? (
                                <p className="py-4 text-center text-sm text-ink/50">
                                    No notifications.
                                </p>
                            ) : (
                                myNotifications.map((n) => (
                                    <div
                                        key={n.id}
                                        className={`rounded-md p-2.5 text-sm ${n.read ? 'bg-ivory/50' : 'bg-sage/40'}`}
                                    >
                                        <p className="text-xs font-medium text-brand">
                                            {n.title}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 text-xs text-ink/60">
                                            {n.message}
                                        </p>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <>
                    <div className="grid gap-6 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle>
                                        Active Bereavement Campaigns
                                    </CardTitle>
                                    <CardDescription>
                                        Campaigns requiring your attention
                                    </CardDescription>
                                </div>
                                <ButtonLink
                                    href="/member/campaigns"
                                    variant="ghost"
                                    size="sm"
                                    rightIcon={
                                        <ArrowRight className="h-4 w-4" />
                                    }
                                >
                                    View All
                                </ButtonLink>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {activeCampaigns.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-ink/50">
                                        No active campaigns at this time.
                                    </p>
                                ) : (
                                    activeCampaigns.map((c) => {
                                        const daysLeft = daysUntil(c.dueAt);

                                        return (
                                            <div
                                                key={c.id}
                                                className="flex items-center justify-between rounded-md border border-sage/70 p-3 transition-colors hover:bg-ivory/50"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <Link
                                                        href={`/member/campaigns/${c.id}`}
                                                        className="block truncate text-sm font-medium text-brand hover:underline"
                                                    >
                                                        {c.title}
                                                    </Link>
                                                    <div className="mt-1 flex items-center gap-3 text-xs text-ink/60">
                                                        <span className="flex items-center gap-1">
                                                            <CalendarClock className="h-3 w-3" />
                                                            {daysLeft > 0
                                                                ? `${daysLeft} days left`
                                                                : daysLeft === 0
                                                                  ? 'Due today'
                                                                  : 'Deadline passed'}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <DollarSign className="h-3 w-3" />
                                                            {formatCurrency(
                                                                c.amountCents /
                                                                    100,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                                {c.status && (
                                                    <StatusBadge
                                                        status={c.status}
                                                        labelMap={
                                                            contributionStatusLabel
                                                        }
                                                    />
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
                                <ButtonLink
                                    href="/member/notifications"
                                    variant="ghost"
                                    size="sm"
                                >
                                    View All
                                </ButtonLink>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {myNotifications.length === 0 ? (
                                    <p className="py-4 text-center text-sm text-ink/50">
                                        No notifications.
                                    </p>
                                ) : (
                                    myNotifications.map((n) => (
                                        <div
                                            key={n.id}
                                            className={`rounded-md p-2.5 text-sm ${n.read ? 'bg-ivory/50' : 'bg-sage/40'}`}
                                        >
                                            <p className="text-xs font-medium text-brand">
                                                {n.title}
                                            </p>
                                            <p className="mt-0.5 line-clamp-2 text-xs text-ink/70">
                                                {n.message}
                                            </p>
                                            <p className="mt-1 text-[10px] text-ink/40">
                                                {formatDate(n.createdAt)}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader>
                                <CardTitle>Recent Announcements</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {recentAnnouncements.length === 0 && (
                                    <p className="text-sm text-ink/60">
                                        No announcements yet.
                                    </p>
                                )}
                                {recentAnnouncements.map((a) => (
                                    <Link
                                        key={a.id}
                                        href={`/member/announcements/${a.id}`}
                                        className="flex items-center gap-3 rounded-md p-3 transition-colors hover:bg-ivory/50"
                                    >
                                        <AnnouncementPhoto
                                            name={a.deceasedName}
                                            photoUrl={a.photoUrl}
                                            className="h-10 w-10 text-base"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-brand">
                                                {a.title}
                                            </p>
                                            <p className="text-xs text-ink/50">
                                                {formatDate(a.publishedAt)}
                                            </p>
                                        </div>
                                        <ArrowRight className="h-4 w-4 flex-shrink-0 text-ink/40" />
                                    </Link>
                                ))}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Quick Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <ButtonLink
                                    href="/member/campaigns"
                                    variant="outline"
                                    className="w-full justify-start"
                                    leftIcon={<Megaphone className="h-4 w-4" />}
                                >
                                    View Campaigns
                                </ButtonLink>
                                <ButtonLink
                                    href="/member/contributions"
                                    variant="outline"
                                    className="w-full justify-start"
                                    leftIcon={<Wallet className="h-4 w-4" />}
                                >
                                    My Contributions
                                </ButtonLink>
                                <ButtonLink
                                    href="/member/receipts"
                                    variant="outline"
                                    className="w-full justify-start"
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    View Receipts
                                </ButtonLink>
                                <ButtonLink
                                    href="/member/claims/create"
                                    variant="outline"
                                    className="w-full justify-start"
                                    leftIcon={<Heart className="h-4 w-4" />}
                                >
                                    Submit a Claim
                                </ButtonLink>
                            </CardContent>
                        </Card>
                    </div>
                </>
            )}
        </>
    );
}

function StatusBanner({
    member,
    bannerKey,
    canReapply,
    probationDays,
}: {
    member: any;
    bannerKey: string;
    canReapply: boolean;
    probationDays: number;
}) {
    const bannerMap: Record<
        string,
        { icon: any; bg: string; title: string; body: React.ReactNode }
    > = {
        pending_approval: {
            icon: Clock,
            bg: 'bg-pending-soft border-pending/30',
            title: 'Application Pending Approval',
            body: (
                <>
                    Your membership application submitted on{' '}
                    <strong>{formatDate(member.appliedAt)}</strong> is under
                    review by our administrators. You'll receive a notification
                    once a decision is made. Your membership number will be
                    assigned only after approval.
                    <div className="mt-3 flex flex-wrap gap-2">
                        <ButtonLink href="/member/joining-fee" size="sm">
                            Membership fee
                        </ButtonLink>
                        <ButtonLink
                            href="/member/membership"
                            size="sm"
                            variant="outline"
                        >
                            View Application Details
                        </ButtonLink>
                    </div>
                </>
            ),
        },
        probationary: {
            icon: Clock,
            bg: 'bg-info-soft border-info/30',
            title: 'You are on Probationary Status',
            body: (
                <>
                    You are currently in your {probationDays}-day probationary
                    period. Make all required campaign contributions to become
                    fully eligible. Probation ends on{' '}
                    <strong>{formatDate(member.probationEndDate)}</strong>.
                </>
            ),
        },
        eligible: {
            icon: CheckCircle2,
            bg: 'bg-success-soft border-success/30',
            title: 'You are an Eligible Member',
            body: (
                <>
                    Congratulations! You are a fully eligible member of Sisi Ni
                    Ndugu. You can submit bereavement claims for covered family
                    members and receive community support when needed.
                </>
            ),
        },
        overdue_fee: {
            icon: AlertCircle,
            bg: 'bg-overdue-soft border-overdue/30',
            title: 'Your annual membership fee is overdue',
            body: (
                <>
                    Membership is suspended while the annual fee is unpaid. It
                    is restored once an administrator verifies your payment,
                    with a new probationary period. A fee still unpaid 30 days
                    after its due date removes your membership permanently.
                    <div className="mt-3">
                        <ButtonLink
                            href="/member/joining-fee"
                            size="sm"
                            variant="primary"
                        >
                            Pay annual fee
                        </ButtonLink>
                    </div>
                </>
            ),
        },
        overdue_contribution: {
            icon: AlertCircle,
            bg: 'bg-overdue-soft border-overdue/30',
            title: 'You have an overdue contribution',
            body: (
                <>
                    You have an overdue contribution that requires immediate
                    attention. Please submit your payment as soon as possible.
                    An account still unpaid after the grace period is suspended,
                    and a late payment starts a new probation period.
                    <div className="mt-3">
                        <ButtonLink
                            href="/member/outstanding"
                            size="sm"
                            variant="primary"
                        >
                            View Outstanding
                        </ButtonLink>
                    </div>
                </>
            ),
        },
        removed: {
            icon: UserX,
            bg: 'bg-error-soft border-error/30',
            title: 'Membership Removed',
            body: (
                <>
                    Your membership was removed on{' '}
                    <strong>{formatDate(member.removedAt)}</strong>. Reason:{' '}
                    <em>{member.removalReason}</em>{' '}
                    {member.reapplicationEligibleAt && (
                        <>
                            You will be eligible to reapply on{' '}
                            <strong>
                                {formatDate(member.reapplicationEligibleAt)}
                            </strong>
                            .
                        </>
                    )}
                    {canReapply && (
                        <div className="mt-3">
                            <ButtonLink href="/member/reapply" size="sm">
                                Reapply for membership
                            </ButtonLink>
                        </div>
                    )}
                </>
            ),
        },
        rejected: {
            icon: XCircle,
            bg: 'bg-error-soft border-error/30',
            title: 'Application Not Approved',
            body: (
                <>
                    Your membership application was not approved at this time.{' '}
                    {member.rejectionReason && (
                        <em>Reason: {member.rejectionReason}</em>
                    )}
                    <div className="mt-3">
                        <ButtonLink href="/contact" size="sm" variant="outline">
                            Contact Support
                        </ButtonLink>
                    </div>
                </>
            ),
        },
    };

    const b = bannerMap[bannerKey];

    if (!b) {
        return null;
    }

    const Icon = b.icon;

    return (
        <div className={`mb-6 rounded-lg border p-4 ${b.bg}`}>
            <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand" />
                <div className="flex-1">
                    <h3 className="text-sm font-semibold text-brand">
                        {b.title}
                    </h3>
                    <div className="mt-1 text-sm text-ink/70">{b.body}</div>
                </div>
            </div>
        </div>
    );
}
