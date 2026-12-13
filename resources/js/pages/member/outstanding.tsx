import { usePage } from '@inertiajs/react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import {
    contributionStatusLabel,
    daysUntil,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type ContributionItem = {
    id: string;
    campaignId: string;
    campaignTitle: string;
    amountCents: number;
    status: string;
    dueAt: string | null;
};

type Props = {
    contributions: ContributionItem[];
};

export default function OutstandingPage() {
    const { contributions } = usePage<Props>().props;

    return (
        <MemberPage
            title="Outstanding Contributions"
            description="Contributions requiring your attention"
        >
            {contributions.length > 0 ? (
                <div className="space-y-3">
                    {contributions.map((c) => {
                        const daysLeft = c.dueAt ? daysUntil(c.dueAt) : 0;

                        return (
                            <Card
                                key={c.id}
                                className={
                                    c.status === 'overdue'
                                        ? 'border-l-4 border-l-error'
                                        : 'border-l-4 border-l-warning'
                                }
                            >
                                <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-1 flex items-center gap-2">
                                            <StatusBadge
                                                status={c.status}
                                                labelMap={
                                                    contributionStatusLabel
                                                }
                                            />
                                            <Link
                                                href={`/member/campaigns/${c.campaignId}`}
                                                className="truncate text-sm font-semibold text-brand hover:underline"
                                            >
                                                {c.campaignTitle}
                                            </Link>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-ink/60">
                                            <span>
                                                Required:{' '}
                                                <strong className="text-ink">
                                                    {formatCurrency(
                                                        c.amountCents / 100,
                                                    )}
                                                </strong>
                                            </span>
                                            {c.dueAt && (
                                                <span>
                                                    Deadline:{' '}
                                                    <strong className="text-ink">
                                                        {formatDate(c.dueAt)}
                                                    </strong>
                                                </span>
                                            )}
                                            {c.dueAt && (
                                                <span
                                                    className={
                                                        daysLeft < 0
                                                            ? 'font-medium text-error'
                                                            : daysLeft < 3
                                                              ? 'font-medium text-warning'
                                                              : ''
                                                    }
                                                >
                                                    {daysLeft > 0
                                                        ? `${daysLeft} days remaining`
                                                        : 'OVERDUE'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex-shrink-0">
                                        {c.status === 'submitted' ? (
                                            <span className="px-3 py-2 text-xs text-info">
                                                Pending verification
                                            </span>
                                        ) : (
                                            <ButtonLink
                                                href={`/member/contributions/${c.id}`}
                                                size="sm"
                                                rightIcon={
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                }
                                            >
                                                Submit Payment
                                            </ButtonLink>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <EmptyState
                        icon={<AlertCircle className="h-6 w-6" />}
                        title="No outstanding contributions"
                        description="You are all caught up. There are no contributions requiring your attention at this time."
                    />
                </Card>
            )}
        </MemberPage>
    );
}
