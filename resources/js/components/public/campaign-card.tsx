import { Calendar, Users, DollarSign, ArrowRight } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { Progress } from '@/components/snn/progress';
import { useStore } from '@/lib/store';
import type { Campaign } from '@/lib/types';
import { formatDate, formatCurrency, campaignStatusLabel } from '@/lib/utils';

interface CampaignCardProps {
    campaign: Campaign;
    href?: string;
}

export function CampaignCard({ campaign, href }: CampaignCardProps) {
    const { data } = useStore();
    const contributions = data.contributions.filter(
        (c) => c.campaignId === campaign.id,
    );
    const paidCount = contributions.filter((c) => c.status === 'paid').length;
    const collected = paidCount * campaign.requiredAmount;
    const expected = campaign.expectedContributors * campaign.requiredAmount;
    const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
    const targetHref = href ?? `/campaigns/${campaign.id}`;

    return (
        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
            <CardContent className="flex flex-1 flex-col">
                <div className="mb-3 flex items-start justify-between gap-2">
                    <StatusBadge
                        status={campaign.status}
                        labelMap={campaignStatusLabel}
                    />
                    <span className="flex items-center gap-1 text-xs text-ink/50">
                        <Calendar className="h-3 w-3" />
                        {formatDate(campaign.announcementDate)}
                    </span>
                </div>
                <h3 className="mb-2 line-clamp-2 text-base font-semibold text-brand">
                    {campaign.title}
                </h3>
                <p className="mb-4 line-clamp-3 flex-1 text-sm text-ink/70">
                    {campaign.publicDescription}
                </p>

                <div className="mt-auto space-y-3">
                    <div className="flex items-center justify-between text-xs text-ink/60">
                        <span className="flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5" />
                            {formatCurrency(collected)} raised
                        </span>
                        <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {paidCount} / {campaign.expectedContributors}
                        </span>
                    </div>
                    <Progress value={pct} />
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-ink/60">
                            Deadline:{' '}
                            <span className="font-medium text-ink">
                                {formatDate(campaign.deadline)}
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
