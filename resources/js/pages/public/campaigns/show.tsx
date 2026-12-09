import {
    ArrowLeft,
    Calendar,
    Users,
    DollarSign,
    CheckCircle2,
} from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from '@/components/snn/card';
import Link from '@/components/snn/link';
import { useParams } from '@/components/snn/navigation';
import { Progress } from '@/components/snn/progress';
import { useStore } from '@/lib/store';
import { formatDate, formatCurrency, campaignStatusLabel } from '@/lib/utils';

export default function CampaignDetailPage() {
    const params = useParams();

    const { data } = useStore();
    const campaign = data.campaigns.find((c) => c.id === params.id);

    if (!campaign) {
        return (
            <PublicLayout>
                <div className="mx-auto max-w-3xl px-4 py-20 text-center">
                    <h1 className="text-2xl font-bold text-brand">
                        Campaign not found
                    </h1>
                    <p className="mt-2 text-ink/60">
                        The campaign you are looking for does not exist or has
                        been removed.
                    </p>
                    <ButtonLink
                        href="/campaigns"
                        variant="outline"
                        className="mt-6"
                    >
                        Back to Campaigns
                    </ButtonLink>
                </div>
            </PublicLayout>
        );
    }

    const contributions = data.contributions.filter(
        (c) => c.campaignId === campaign.id,
    );
    const paidCount = contributions.filter((c) => c.status === 'paid').length;
    const collected = paidCount * campaign.requiredAmount;
    const expected = campaign.expectedContributors * campaign.requiredAmount;
    const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
    const announcement = data.announcements.find(
        (a) => a.id === campaign.relatedAnnouncementId,
    );

    return (
        <PublicLayout>
            <section className="bg-brand py-10 text-white">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/campaigns"
                        className="mb-3 inline-flex items-center gap-1 text-sm text-ivory/70 hover:text-white"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to Campaigns
                    </Link>
                    <div className="mb-3 flex items-center gap-3">
                        <StatusBadge
                            status={campaign.status}
                            labelMap={campaignStatusLabel}
                        />
                    </div>
                    <h1 className="text-3xl font-bold md:text-4xl">
                        {campaign.title}
                    </h1>
                    <p className="mt-2 text-ivory/80">
                        In memory of {campaign.deceasedName}
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>About this campaign</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm leading-relaxed text-ink/80">
                                        {campaign.publicDescription}
                                    </p>
                                    {announcement && (
                                        <div className="mt-4 border-t border-sage/70 pt-4">
                                            <p className="mb-1 text-xs text-ink/60">
                                                Related announcement:
                                            </p>
                                            <Link
                                                href={`/announcements/${announcement.id}`}
                                                className="text-sm font-medium text-brand hover:underline"
                                            >
                                                {announcement.title}
                                            </Link>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Collection Summary</CardTitle>
                                    <CardDescription>
                                        Public summary of contributions to this
                                        campaign
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-ink/60">
                                                Collected
                                            </p>
                                            <p className="text-xl font-bold text-brand">
                                                {formatCurrency(collected)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-ink/60">
                                                Expected
                                            </p>
                                            <p className="text-xl font-bold text-brand">
                                                {formatCurrency(expected)}
                                            </p>
                                        </div>
                                    </div>
                                    <Progress value={pct} showLabel />
                                    <div className="grid grid-cols-3 gap-4 border-t border-sage/70 pt-3">
                                        <div className="flex items-center gap-2 text-sm">
                                            <Users className="h-4 w-4 text-brand" />
                                            <span className="text-ink/70">
                                                {paidCount} /{' '}
                                                {campaign.expectedContributors}{' '}
                                                contributors
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm">
                                            <DollarSign className="h-4 w-4 text-brand" />
                                            <span className="text-ink/70">
                                                {formatCurrency(
                                                    campaign.requiredAmount,
                                                )}{' '}
                                                per member
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm">
                                            <Calendar className="h-4 w-4 text-brand" />
                                            <span className="text-ink/70">
                                                Deadline:{' '}
                                                {formatDate(campaign.deadline)}
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Campaign Details</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Announced
                                        </span>
                                        <span className="font-medium text-ink">
                                            {formatDate(
                                                campaign.announcementDate,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Deadline
                                        </span>
                                        <span className="font-medium text-ink">
                                            {formatDate(campaign.deadline)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Status
                                        </span>
                                        <StatusBadge
                                            status={campaign.status}
                                            labelMap={campaignStatusLabel}
                                        />
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-ink/60">
                                            Visibility
                                        </span>
                                        <span className="font-medium text-ink capitalize">
                                            {campaign.visibility.replace(
                                                '_',
                                                ' ',
                                            )}
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-sage/40">
                                <CardContent>
                                    <p className="mb-2 text-sm font-semibold text-brand">
                                        Are you a member?
                                    </p>
                                    <p className="mb-3 text-xs text-ink/70">
                                        Members can view their required
                                        contribution and submit payment through
                                        the member portal.
                                    </p>
                                    <ButtonLink
                                        href="/login"
                                        className="w-full"
                                        size="sm"
                                    >
                                        Member Login
                                    </ButtonLink>
                                </CardContent>
                            </Card>

                            {campaign.status === 'completed' && (
                                <Card className="border-l-4 border-l-success">
                                    <CardContent>
                                        <CheckCircle2 className="mb-2 h-6 w-6 text-success" />
                                        <p className="text-sm font-semibold text-brand">
                                            Campaign Completed
                                        </p>
                                        <p className="mt-1 text-xs text-ink/60">
                                            This campaign has concluded. Funds
                                            have been distributed to the
                                            verified next of kin.
                                        </p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
