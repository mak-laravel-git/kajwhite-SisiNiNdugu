import { usePage } from '@inertiajs/react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { MemberPage } from '@/components/snn/page';
import { formatCurrency, formatDate } from '@/lib/utils';

type Campaign = {
    id: string;
    title: string;
    deceasedName: string;
    amountPerMemberCents: number;
    dueAt: string | null;
    status: string;
    myObligation: {
        amountDueCents: number;
        status: string;
    } | null;
};

type Props = {
    campaigns: Campaign[];
};

const STATUS_LABELS: Record<string, string> = {
    published: 'Active',
    closed: 'Closed',
    unpaid: 'Unpaid',
    submitted: 'Submitted',
    paid: 'Paid',
    rejected: 'Rejected',
    overdue: 'Overdue',
};

export default function MemberCampaignsPage() {
    const { campaigns } = usePage<Props>().props;

    return (
        <MemberPage
            title="Campaigns"
            description="Bereavement campaigns and your contribution status"
        >
            {campaigns.length === 0 ? (
                <Card>
                    <EmptyState title="No campaigns yet" />
                </Card>
            ) : (
                <div className="space-y-3">
                    {campaigns.map((c) => (
                        <Card key={c.id}>
                            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <p className="font-medium text-brand">
                                        {c.title}
                                    </p>
                                    <p className="text-xs text-ink/50">
                                        {c.deceasedName} · Due{' '}
                                        {formatDate(c.dueAt)}
                                    </p>
                                    {c.myObligation && (
                                        <p className="mt-1 text-sm">
                                            Your amount:{' '}
                                            {formatCurrency(
                                                c.myObligation.amountDueCents /
                                                    100,
                                            )}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-3">
                                    {c.myObligation && (
                                        <StatusBadge
                                            status={c.myObligation.status}
                                            labelMap={STATUS_LABELS}
                                        />
                                    )}
                                    <ButtonLink
                                        href={`/member/campaigns/${c.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View
                                    </ButtonLink>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </MemberPage>
    );
}
