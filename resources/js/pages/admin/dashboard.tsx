import { usePage } from '@inertiajs/react';
import {
    Users,
    UserPlus,
    BadgeCheck,
    AlertCircle,
    Megaphone,
    CheckCircle2,
    DollarSign,
    FilePenLine,
    Wallet,
    ArrowRight,
    Activity,
} from 'lucide-react';
import React from 'react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line,
    Legend,
} from 'recharts';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import Link from '@/components/snn/link';
import { StatCard } from '@/components/snn/stat-card';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import type { Claim, Member } from '@/lib/types';
import {
    formatDate,
    formatCurrency,
    membershipStatusLabel,
    contributionStatusLabel,
    claimStatusLabel,
    formatDateTime,
} from '@/lib/utils';

type PendingJoiningFee = {
    id: string;
    memberProfileId: string;
    memberName: string;
    amountCents: number;
    submittedAt: string | null;
};

type DashboardProps = {
    memberStats: {
        totalMembers: number;
        approved: number;
        pending: number;
        probationary: number;
        eligible: number;
        overdue: number;
        removed: number;
    };
    membershipGrowth: { month: string; members: number }[];
    joiningFeeStats: {
        verifiedTotalCents: number;
        pendingSubmittedCount: number;
    };
    pendingJoiningFees: PendingJoiningFee[];
    pendingChangeRequestCount: number;
    recentApplications: Member[];
    pendingClaims: Claim[];
    recentActivities: {
        id: string;
        adminName: string;
        action: string;
        target: string;
        timestamp: string;
    }[];
};

const CHART_COLORS = [
    'var(--color-brand)',
    'var(--color-gold)',
    'var(--color-success)',
    'var(--color-info)',
    'var(--color-warning)',
    'var(--color-error)',
];

export default function AdminDashboardPage() {
    return (
        <div className="mx-auto w-full max-w-7xl p-4 md:p-6">
            <DashboardContent />
        </div>
    );
}

function DashboardContent() {
    const { data } = useStore();
    const { user } = useAuth();
    const {
        memberStats,
        membershipGrowth,
        joiningFeeStats,
        pendingJoiningFees,
        pendingChangeRequestCount = 0,
        recentApplications: recentApps,
        pendingClaims,
        recentActivities,
    } = usePage<DashboardProps>().props;
    const {
        totalMembers,
        approved,
        pending: pendingApps,
        probationary,
        eligible,
        overdue: overdueMembers,
        removed,
    } = memberStats;

    // Campaign / contribution widgets still use fixture data (no tables yet)
    const activeCampaigns = data.campaigns.filter(
        (c) => c.status === 'active',
    ).length;
    const completedCampaigns = data.campaigns.filter(
        (c) => c.status === 'completed',
    ).length;
    const pendingContributionCount = data.contributions.filter(
        (c) => c.status === 'submitted_for_verification',
    ).length;
    const pendingVerifications =
        pendingContributionCount + joiningFeeStats.pendingSubmittedCount;
    const totalJoiningFees = joiningFeeStats.verifiedTotalCents / 100;
    const totalContributions = data.contributions
        .filter((c) => c.status === 'paid')
        .reduce((s, c) => s + c.requiredAmount, 0);

    const pendingDistributions = data.distributions.filter(
        (d) => d.status === 'pending' || d.status === 'ready_for_distribution',
    ).length;

    // Contribution pending verifications still fixture-backed
    const pendingContribs = data.contributions
        .filter((c) => c.status === 'submitted_for_verification')
        .slice(0, 5)
        .map((c) => ({
            ...c,
            member: data.members.find((m) => m.id === c.memberId),
            campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
        }));

    // Overdue members
    const overdueList = data.contributions
        .filter((c) => c.status === 'overdue')
        .slice(0, 5)
        .map((c) => ({
            ...c,
            member: data.members.find((m) => m.id === c.memberId),
            campaign: data.campaigns.find((cp) => cp.id === c.campaignId),
        }));

    // Charts data
    // Monthly contributions
    const monthlyContributions = [
        { month: 'Sep', amount: 580 },
        { month: 'Oct', amount: 640 },
        { month: 'Nov', amount: 660 },
        { month: 'Dec', amount: 700 },
        { month: 'Jan', amount: 720 },
        {
            month: 'Feb',
            amount:
                data.contributions
                    .filter((c) => c.status === 'paid')
                    .reduce((s, c) => s + c.requiredAmount, 0) > 200
                    ? 240
                    : 200,
        },
    ];

    // Status distribution
    const statusDist = [
        { name: 'Eligible', value: eligible, color: CHART_COLORS[2] },
        { name: 'Probationary', value: probationary, color: CHART_COLORS[3] },
        { name: 'Overdue', value: overdueMembers, color: CHART_COLORS[5] },
        { name: 'Pending', value: pendingApps, color: CHART_COLORS[1] },
        { name: 'Removed', value: removed, color: CHART_COLORS[0] },
    ];

    // Campaign performance
    const campaignPerf = data.campaigns
        .filter((c) => c.status !== 'draft')
        .map((c) => {
            const paid = data.contributions.filter(
                (ct) => ct.campaignId === c.id && ct.status === 'paid',
            ).length;

            return {
                name: c.id.toUpperCase(),
                expected: c.expectedContributors,
                paid,
            };
        });

    // Paid vs unpaid
    const paidVsUnpaid = [
        {
            name: 'Paid',
            value: data.contributions.filter((c) => c.status === 'paid').length,
            color: CHART_COLORS[2],
        },
        {
            name: 'Unpaid',
            value: data.contributions.filter((c) => c.status === 'unpaid')
                .length,
            color: CHART_COLORS[1],
        },
        {
            name: 'Overdue',
            value: data.contributions.filter((c) => c.status === 'overdue')
                .length,
            color: CHART_COLORS[5],
        },
        {
            name: 'Pending',
            value: data.contributions.filter(
                (c) => c.status === 'submitted_for_verification',
            ).length,
            color: CHART_COLORS[3],
        },
    ];

    return (
        <>
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-brand">
                    Admin Dashboard
                </h1>
                <p className="mt-1 text-sm text-ink/60">
                    Welcome, {user?.name}. Here's an overview of Sisi Ni Ndugu.
                </p>
            </div>

            {/* Top stats */}
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard
                    label="Total Members"
                    value={totalMembers}
                    icon={Users}
                    accent="brand"
                    hint={`${approved} approved`}
                />
                <StatCard
                    label="Pending Applications"
                    value={pendingApps}
                    icon={UserPlus}
                    accent={pendingApps > 0 ? 'warning' : 'brand'}
                />
                <StatCard
                    label="Eligible Members"
                    value={eligible}
                    icon={BadgeCheck}
                    accent="success"
                />
                <StatCard
                    label="Overdue Members"
                    value={overdueMembers}
                    icon={AlertCircle}
                    accent={overdueMembers > 0 ? 'error' : 'brand'}
                />
            </div>

            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Link href="/admin/change-requests" className="block">
                    <StatCard
                        label="Change Requests"
                        value={pendingChangeRequestCount}
                        icon={FilePenLine}
                        accent={
                            pendingChangeRequestCount > 0 ? 'warning' : 'brand'
                        }
                    />
                </Link>
                <StatCard
                    label="Active Campaigns"
                    value={activeCampaigns}
                    icon={Megaphone}
                    accent="info"
                    hint={`${completedCampaigns} completed`}
                />
                <StatCard
                    label="Pending Verifications"
                    value={pendingVerifications}
                    icon={CheckCircle2}
                    accent={pendingVerifications > 0 ? 'warning' : 'brand'}
                />
                <StatCard
                    label="Total Contributions"
                    value={formatCurrency(
                        totalContributions + totalJoiningFees,
                    )}
                    icon={DollarSign}
                    accent="success"
                />
                <StatCard
                    label="Pending Distributions"
                    value={pendingDistributions}
                    icon={Wallet}
                    accent={pendingDistributions > 0 ? 'warning' : 'brand'}
                />
            </div>

            {/* Charts row */}
            <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Membership Growth</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={membershipGrowth}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-sage)"
                                    />
                                    <XAxis
                                        dataKey="month"
                                        stroke="var(--color-ink)"
                                        fontSize={12}
                                    />
                                    <YAxis
                                        stroke="var(--color-ink)"
                                        fontSize={12}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            background: '#fff',
                                            border: '1px solid var(--color-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="members"
                                        stroke="var(--color-brand)"
                                        strokeWidth={2.5}
                                        dot={{
                                            fill: 'var(--color-brand)',
                                            r: 4,
                                        }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Contributions ($)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={monthlyContributions}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-sage)"
                                    />
                                    <XAxis
                                        dataKey="month"
                                        stroke="var(--color-ink)"
                                        fontSize={12}
                                    />
                                    <YAxis
                                        stroke="var(--color-ink)"
                                        fontSize={12}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            background: '#fff',
                                            border: '1px solid var(--color-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                    <Bar
                                        dataKey="amount"
                                        fill="var(--color-gold)"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="mb-6 grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle>Membership Status Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={statusDist}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        label={(e: any) => e.name}
                                    >
                                        {statusDist.map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            background: '#fff',
                                            border: '1px solid var(--color-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Paid vs Unpaid Contributions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={paidVsUnpaid}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        label={(e: any) => e.name}
                                    >
                                        {paidVsUnpaid.map((entry, i) => (
                                            <Cell key={i} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            background: '#fff',
                                            border: '1px solid var(--color-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Campaign Collection Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={campaignPerf}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="var(--color-sage)"
                                    />
                                    <XAxis
                                        dataKey="name"
                                        stroke="var(--color-ink)"
                                        fontSize={11}
                                    />
                                    <YAxis
                                        stroke="var(--color-ink)"
                                        fontSize={12}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            background: '#fff',
                                            border: '1px solid var(--color-sage)',
                                            borderRadius: 8,
                                        }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: 12 }} />
                                    <Bar
                                        dataKey="expected"
                                        fill="var(--color-sage)"
                                        radius={[4, 4, 0, 0]}
                                    />
                                    <Bar
                                        dataKey="paid"
                                        fill="var(--color-brand)"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent activity tables */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Recent Applications</CardTitle>
                        <ButtonLink
                            href="/admin/applications"
                            variant="ghost"
                            size="sm"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            View All
                        </ButtonLink>
                    </CardHeader>
                    <CardContent>
                        {recentApps.length > 0 ? (
                            <ul className="space-y-2">
                                {recentApps.map((m) => (
                                    <li key={m.id}>
                                        <Link
                                            href={`/admin/applications/${m.id}`}
                                            className="flex items-center justify-between rounded-md p-2 hover:bg-ivory/50"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-brand">
                                                    {m.fullName}
                                                </p>
                                                <p className="text-xs text-ink/50">
                                                    Applied{' '}
                                                    {formatDate(m.appliedAt)}
                                                </p>
                                            </div>
                                            <StatusBadge
                                                status={
                                                    m.membershipStatus ??
                                                    m.status
                                                }
                                                labelMap={membershipStatusLabel}
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="py-4 text-center text-sm text-ink/50">
                                No pending applications.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Pending Payment Verifications</CardTitle>
                        <ButtonLink
                            href="/admin/payment-verification"
                            variant="ghost"
                            size="sm"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            View All
                        </ButtonLink>
                    </CardHeader>
                    <CardContent>
                        {pendingContribs.length === 0 &&
                        pendingJoiningFees.length === 0 ? (
                            <p className="py-4 text-center text-sm text-ink/50">
                                No pending verifications.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {pendingContribs.map((c) => (
                                    <li key={c.id}>
                                        <Link
                                            href={`/admin/payment-verification/${c.id}`}
                                            className="flex items-center justify-between rounded-md p-2 hover:bg-ivory/50"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-brand">
                                                    {c.member?.fullName}
                                                </p>
                                                <p className="truncate text-xs text-ink/50">
                                                    {c.campaign?.title}
                                                </p>
                                            </div>
                                            <span className="text-xs text-info">
                                                Contribution
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                                {pendingJoiningFees.map((j) => (
                                    <li key={j.id}>
                                        <Link
                                            href={`/admin/joining-fees/${j.id}`}
                                            className="flex items-center justify-between rounded-md p-2 hover:bg-ivory/50"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-brand">
                                                    {j.memberName}
                                                </p>
                                                <p className="text-xs text-ink/50">
                                                    Joining Fee ·{' '}
                                                    {formatCurrency(
                                                        j.amountCents / 100,
                                                    )}
                                                </p>
                                            </div>
                                            <span className="text-xs text-info">
                                                Joining Fee
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Overdue Members</CardTitle>
                        <ButtonLink
                            href="/admin/outstanding"
                            variant="ghost"
                            size="sm"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            View All
                        </ButtonLink>
                    </CardHeader>
                    <CardContent>
                        {overdueList.length > 0 ? (
                            <ul className="space-y-2">
                                {overdueList.map((c) => (
                                    <li
                                        key={c.id}
                                        className="flex items-center justify-between rounded-md p-2 hover:bg-ivory/50"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-brand">
                                                {c.member?.fullName}
                                            </p>
                                            <p className="truncate text-xs text-ink/50">
                                                {c.campaign?.title}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            status="overdue"
                                            labelMap={contributionStatusLabel}
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="py-4 text-center text-sm text-ink/50">
                                No overdue members.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Pending Claims</CardTitle>
                        <ButtonLink
                            href="/admin/claims"
                            variant="ghost"
                            size="sm"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                            View All
                        </ButtonLink>
                    </CardHeader>
                    <CardContent>
                        {pendingClaims.length > 0 ? (
                            <ul className="space-y-2">
                                {pendingClaims.map((cl) => (
                                    <li key={cl.id}>
                                        <Link
                                            href={`/admin/claims/${cl.id}`}
                                            className="flex items-center justify-between rounded-md p-2 hover:bg-ivory/50"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-brand">
                                                    {cl.deceasedName}
                                                </p>
                                                <p className="text-xs text-ink/50">
                                                    {cl.memberName} ·{' '}
                                                    {cl.claimReference}
                                                </p>
                                            </div>
                                            <StatusBadge
                                                status={cl.status}
                                                labelMap={claimStatusLabel}
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="py-4 text-center text-sm text-ink/50">
                                No pending claims.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Recent activity */}
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="h-4 w-4" /> Recent Administrative
                        Activity
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {recentActivities.length === 0 && (
                        <p className="py-4 text-center text-sm text-ink/50">
                            No administrative activity yet.
                        </p>
                    )}
                    <ul className="space-y-3">
                        {recentActivities.map((a) => (
                            <li
                                key={a.id}
                                className="flex items-start gap-3 text-sm"
                            >
                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-sage text-xs font-semibold text-brand">
                                    {a.adminName.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <p className="text-ink">
                                        <span className="font-medium text-brand">
                                            {a.adminName}
                                        </span>{' '}
                                        {a.action.toLowerCase()}{' '}
                                        <span className="font-medium">
                                            {a.target}
                                        </span>
                                    </p>
                                    <p className="text-xs text-ink/40">
                                        {formatDateTime(a.timestamp)}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>
        </>
    );
}
