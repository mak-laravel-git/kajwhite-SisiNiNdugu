import { Calendar, DollarSign, ArrowRight } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { formatDate, formatCurrency } from '@/lib/utils';

export type PublicCampaignSummary = {
    id: string;
    title: string;
    deceasedName: string;
    publicDescription: string;
    amountPerMemberCents: number;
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
                <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="text-lg text-ink/60">
                        In memory of {campaign.deceasedName}
                    </span>
                    <span className="flex items-center gap-1 text-lg text-ink/50">
                        <Calendar className="h-3 w-3" />
                        {formatDate(campaign.announcementAt)}
                    </span>
                </div>
                <h3 className="mb-2 line-clamp-2 text-base font-semibold text-brand">
                    {campaign.title}
                </h3>
                <p className="mb-4 line-clamp-3 flex-1 text-sm text-ink/70">
                    {campaign.publicDescription}
                </p>

                <div className="mt-auto space-y-3">
                    <div className="flex items-center gap-1 text-lg text-ink/60">
                        <DollarSign className="h-3.5 w-3.5" />
                        {formatCurrency(
                            campaign.amountPerMemberCents / 100,
                        )}{' '}
                        per member
                    </div>
                    <div className="flex items-center justify-between text-xs">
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
                            View Campaign <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
