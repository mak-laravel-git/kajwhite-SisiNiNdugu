import { usePage } from '@inertiajs/react';
import { CampaignProgress } from '@/components/public/campaign-progress';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { usePortalHome } from '@/hooks/use-portal-home';
import { formatCurrency, formatDate } from '@/lib/utils';

type Props = {
    campaign: {
        id: string;
        title: string;
        deceasedName: string;
        publicDescription: string;
        amountPerMemberCents: number;
        goalAmountCents: number | null;
        collectedCents: number;
        progressPercent: number;
        dateOfLoss: string | null;
        dueAt: string | null;
        announcementAt: string | null;
    };
};

export default function PublicCampaignShowPage() {
    const { isGuest, dashboardHref } = usePortalHome();
    const { campaign } = usePage<Props>().props;

    return (
        <PublicLayout>
            <div className="mx-auto max-w-3xl px-4 py-10">
                <ButtonLink
                    href="/campaigns"
                    variant="ghost"
                    size="sm"
                    className="mb-4"
                >
                    Back to campaigns
                </ButtonLink>
                <Card>
                    <CardHeader>
                        <CardTitle>{campaign.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <p className="text-ink/60">
                            In memory of {campaign.deceasedName}
                        </p>
                        <CampaignProgress
                            goalCents={campaign.goalAmountCents}
                            collectedCents={campaign.collectedCents}
                            percent={campaign.progressPercent}
                        />
                        <p className="whitespace-pre-line text-ink/80">
                            {campaign.publicDescription}
                        </p>
                        <p>
                            <span className="text-ink/60">Date of loss:</span>{' '}
                            {formatDate(campaign.dateOfLoss)}
                        </p>
                        <p>
                            <span className="text-ink/60">Announcement:</span>{' '}
                            {formatDate(campaign.announcementAt)}
                        </p>
                        <p>
                            <span className="text-ink/60">Deadline:</span>{' '}
                            {formatDate(campaign.dueAt)}
                        </p>
                        <p>
                            <span className="text-ink/60">
                                Member contribution:
                            </span>{' '}
                            {formatCurrency(
                                campaign.amountPerMemberCents / 100,
                            )}
                        </p>
                        <p className="pt-2 text-sm text-ink/60">
                            {isGuest
                                ? 'Members sign in to view their own obligation and submit payment confirmation.'
                                : 'View your own obligation and submit payment confirmation from your dashboard.'}
                        </p>
                        <ButtonLink
                            href={isGuest ? '/login' : dashboardHref}
                            size="sm"
                        >
                            {isGuest ? 'Member Login' : 'Go to Dashboard'}
                        </ButtonLink>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
