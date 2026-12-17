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
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type Props = {
    campaign: {
        id: string;
        title: string;
        deceasedName: string;
        publicDescription: string;
        goalAmountCents: number | null;
        amountPerMemberCents: number;
        dateOfLoss: string | null;
        announcementAt: string | null;
        dueAt: string | null;
        status: string;
        myObligation: {
            id: string;
            amountDueCents: number;
            status: string;
        } | null;
    };
};

const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
    published: 'Active',
    closed: 'Closed',
};

export default function MemberCampaignShowPage() {
    const { campaign } = usePage<Props>().props;
    const obligation = campaign.myObligation;
    const canPay =
        obligation !== null &&
        ['unpaid', 'rejected', 'submitted', 'overdue'].includes(
            obligation.status,
        );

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
                <ButtonLink
                    href="/member/campaigns"
                    variant="outline"
                    size="sm"
                >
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
                            labelMap={CAMPAIGN_STATUS_LABELS}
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
                        {campaign.goalAmountCents !== null && (
                            <p>
                                <span className="text-ink/60">
                                    Campaign goal:
                                </span>{' '}
                                {formatCurrency(campaign.goalAmountCents / 100)}
                            </p>
                        )}
                        <p>
                            <span className="text-ink/60">
                                Required amount:
                            </span>{' '}
                            {formatCurrency(
                                campaign.amountPerMemberCents / 100,
                            )}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Your obligation</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                        {obligation ? (
                            <>
                                <div className="flex items-center justify-between gap-3">
                                    <p>
                                        {formatCurrency(
                                            obligation.amountDueCents / 100,
                                        )}
                                    </p>
                                    <StatusBadge
                                        status={obligation.status}
                                        labelMap={contributionStatusLabel}
                                    />
                                </div>
                                {canPay && (
                                    <ButtonLink
                                        href={`/member/contributions/${obligation.id}`}
                                        size="sm"
                                    >
                                        {obligation.status === 'submitted'
                                            ? 'View / update confirmation'
                                            : 'Submit payment confirmation'}
                                    </ButtonLink>
                                )}
                                {obligation.status === 'paid' && (
                                    <p className="text-success">
                                        This contribution has been verified.
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="text-ink/60">
                                You do not have an obligation on this campaign.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
