import { Calendar, DollarSign, ArrowRight } from 'lucide-react';
import React from 'react';
import { CampaignProgress } from '@/components/public/campaign-progress';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { formatDate, formatCurrency } from '@/lib/utils';

export type PublicCampaignSummary = {
    id: string;
    title: string;
    deceasedName: string;
    publicDescription: string;
    amountPerMemberCents: number;
    goalAmountCents: number | null;
    collectedCents: number;
    progressPercent: number;
    announcementAt: string | null;
    dueAt: string | null;
};

interface CampaignCardProps {
    campaign: PublicCampaignSummary;
    href?: string;
}

export function CampaignCard({ campaign, href }: CampaignCardProps) {
    const targetHref = href ?? `/campaigns/${campaign.id}`;

    return (
        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
            <CardContent className="flex flex-1 flex-col">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-ink/60">
                    <span>In memory of {campaign.deceasedName}</span>
                    <span className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" />
                        {formatDate(campaign.announcementAt)}
                    </span>
                </div>
                <h3 className="mb-2 line-clamp-2 text-xl font-semibold text-brand">
                    {campaign.title}
                </h3>
                <p className="mb-4 line-clamp-3 flex-1 text-sm text-ink/70">
                    {campaign.publicDescription}
                </p>

                <div className="mt-auto space-y-3">
                    <CampaignProgress
                        goalCents={campaign.goalAmountCents}
                        collectedCents={campaign.collectedCents}
                        percent={campaign.progressPercent}
                    />
                    <div className="flex items-center gap-1.5 text-base font-semibold text-ink">
                        <DollarSign className="h-4 w-4 text-gold-dark" />
                        {formatCurrency(campaign.amountPerMemberCents / 100)}
                        <span className="text-sm font-normal text-ink/60">
                            per member
                        </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-sage/60 pt-3 text-sm">
                        <span className="text-ink/60">
                            Deadline:{' '}
                            <span className="font-medium text-ink">
                                {formatDate(campaign.dueAt)}
                            </span>
                        </span>
                        <Link
                            href={targetHref}
                            className="inline-flex items-center gap-1 font-medium text-brand transition-all hover:gap-2"
                        >
                            View Campaign <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
