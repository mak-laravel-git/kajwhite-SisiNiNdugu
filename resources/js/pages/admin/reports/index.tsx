import { usePage } from '@inertiajs/react';
import {
    Users,
    Wallet,
    Megaphone,
    DollarSign,
    AlertCircle,
    TrendingUp,
} from 'lucide-react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { formatCurrency } from '@/lib/utils';

type Props = {
    summary: {
        members: number;
        contributionsCents: number;
        campaigns: number;
        joiningFeesCents: number;
        outstanding: number;
        distributedCents: number;
    };
};

export default function AdminReportsPage() {
    const { summary } = usePage<Props>().props;
    const reports = [
        {
            label: 'Membership Reports',
            desc: 'Member counts, growth, status distribution',
            href: '/admin/reports/members',
            icon: Users,
            stat: `${summary.members} members`,
        },
        {
            label: 'Contribution Reports',
            desc: 'Verified, outstanding, overdue contributions',
            href: '/admin/reports/contributions',
            icon: Wallet,
            stat: formatCurrency(summary.contributionsCents / 100),
        },
        {
            label: 'Campaign Reports',
            desc: 'Campaign performance and collection',
            href: '/admin/reports/campaigns',
            icon: Megaphone,
            stat: `${summary.campaigns} campaigns`,
        },
        {
            label: 'Membership Fee Reports',
            desc: 'Membership fee collection status',
            href: '/admin/reports/joining-fees',
            icon: DollarSign,
            stat: formatCurrency(summary.joiningFeesCents / 100),
        },
        {
            label: 'Outstanding Reports',
            desc: 'Outstanding and overdue contributions',
            href: '/admin/reports/outstanding',
            icon: AlertCircle,
            stat: `${summary.outstanding} outstanding`,
        },
        {
            label: 'Fund Distribution Reports',
            desc: 'Distributions and reconciliation',
            href: '/admin/reports/distributions',
            icon: TrendingUp,
            stat: formatCurrency(summary.distributedCents / 100),
        },
    ];

    return (
        <AdminPage title="Reports" description="Generate and export reports">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {reports.map((r) => (
                    <Card
                        key={r.href}
                        className="transition-shadow hover:shadow-md"
                    >
                        <CardContent>
                            <div className="mb-3 flex items-start justify-between">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                    <r.icon className="h-5 w-5" />
                                </div>
                                <span className="text-xs font-medium text-gold-dark">
                                    {r.stat}
                                </span>
                            </div>
                            <h3 className="mb-1 text-sm font-semibold text-brand">
                                {r.label}
                            </h3>
                            <p className="mb-3 text-xs text-ink/60">{r.desc}</p>
                            <ButtonLink
                                href={r.href}
                                size="sm"
                                variant="outline"
                                className="w-full"
                            >
                                View Report
                            </ButtonLink>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </AdminPage>
    );
}
