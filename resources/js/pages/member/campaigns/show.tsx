import { usePage } from '@inertiajs/react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { MemberPage } from '@/components/snn/page';
import { formatCurrency, formatDate } from '@/lib/utils';

type Props = {
    campaign: {
        id: string;
        title: string;
        deceasedName: string;
        publicDescription: string;
        amountPerMemberCents: number;
        dateOfLoss: string | null;
        announcementAt: string | null;
        dueAt: string | null;
        status: string;
        myObligation: {
            amountDueCents: number;
            status: string;
        } | null;
    };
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

export default function MemberCampaignShowPage() {
    const { campaign } = usePage<Props>().props;

    return (
        <MemberPage
            title={campaign.title}
            description={`In memory of ${campaign.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Campaigns', href: '/member/campaigns' },
                { label: campaign.title },
            ]}
            actions={
                <ButtonLink href="/member/campaigns" variant="outline" size="sm">
                    Back
                </ButtonLink>
            }
        >
            <div className="mx-auto max-w-3xl space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Campaign details</CardTitle>
                        <StatusBadge
                            status={campaign.status}
                            labelMap={STATUS_LABELS}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <p className="whitespace-pre-line text-ink/80">
                            {campaign.publicDescription}
                        </p>
                        <p>
                            <span className="text-ink/60">Date of loss:</span>{' '}
                            {formatDate(campaign.dateOfLoss)}
                        </p>
                        <p>
                            <span className="text-ink/60">Deadline:</span>{' '}
                            {formatDate(campaign.dueAt)}
                        </p>
                        <p>
                            <span className="text-ink/60">
                                Required amount:
                            </span>{' '}
                            {formatCurrency(campaign.amountPerMemberCents / 100)}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Your obligation</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm">
                        {campaign.myObligation ? (
                            <div className="flex items-center justify-between gap-3">
                                <p>
                                    {formatCurrency(
                                        campaign.myObligation.amountDueCents /
                                            100,
                                    )}
                                </p>
                                <StatusBadge
                                    status={campaign.myObligation.status}
                                    labelMap={STATUS_LABELS}
                                />
                            </div>
                        ) : (
                            <p className="text-ink/60">
                                You do not have an obligation on this campaign.
                            </p>
                        )}
                        <p className="mt-3 text-xs text-ink/50">
                            Payment confirmation will be available in a later
                            update. Pay via the authorized Zelle instructions
                            when published by SNN.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
