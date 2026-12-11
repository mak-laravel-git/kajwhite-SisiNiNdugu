import { usePage } from '@inertiajs/react';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { formatCurrency, formatDate } from '@/lib/utils';

type Props = {
    campaign: {
        id: string;
        title: string;
        deceasedName: string;
        publicDescription: string;
        amountPerMemberCents: number;
        dateOfLoss: string | null;
        dueAt: string | null;
        announcementAt: string | null;
    };
};

export default function PublicCampaignShowPage() {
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
                            {formatCurrency(campaign.amountPerMemberCents / 100)}
                        </p>
                        <p className="pt-2 text-xs text-ink/50">
                            Members sign in to view their own obligation and
                            submit payment confirmation.
                        </p>
                        <ButtonLink href="/login" size="sm">
                            Member Login
                        </ButtonLink>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
