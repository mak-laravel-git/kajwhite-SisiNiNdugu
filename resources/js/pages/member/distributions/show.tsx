import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { useParams } from '@/components/snn/navigation';
import { MemberPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    distributionStatusLabel,
} from '@/lib/utils';

export default function DistributionDetailPage() {
    const params = useParams();
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;
    const distribution = data.distributions.find((d) => d.id === params.id);
    const campaign = distribution
        ? data.campaigns.find((c) => c.id === distribution.campaignId)
        : null;

    if (!member || !distribution) {
        return (
            <MemberPage title="Distribution not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/member/distributions"
                            variant="outline"
                        >
                            Back to Distributions
                        </ButtonLink>
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    return (
        <MemberPage
            title="Fund Distribution"
            description={campaign?.title ?? ''}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Distributions', href: '/member/distributions' },
                { label: 'Details' },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Distribution Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Campaign</span>
                            <span className="font-medium">
                                {campaign?.title}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Recipient</span>
                            <span className="font-medium">
                                {distribution.recipientName}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Relationship</span>
                            <span className="font-medium">
                                {distribution.recipientRelationship}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Status</span>
                            <StatusBadge
                                status={distribution.status}
                                labelMap={distributionStatusLabel}
                            />
                        </div>
                        {distribution.distributionDate && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Distribution Date
                                </span>
                                <span className="font-medium">
                                    {formatDate(distribution.distributionDate)}
                                </span>
                            </div>
                        )}
                        {distribution.paymentReference && (
                            <div className="flex justify-between">
                                <span className="text-ink/60">
                                    Payment Reference
                                </span>
                                <span className="font-medium">
                                    {distribution.paymentReference}
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Financial Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Total Expected</span>
                            <span className="font-medium">
                                {formatCurrency(distribution.totalExpected)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Total Collected</span>
                            <span className="font-medium">
                                {formatCurrency(distribution.totalCollected)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Verified Contributions
                            </span>
                            <span className="font-medium">
                                {distribution.verifiedContributions}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Administrative Fee
                            </span>
                            <span className="font-medium">
                                {formatCurrency(distribution.administrativeFee)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-sage/70 pt-2">
                            <span className="text-ink/60">
                                Distribution Amount
                            </span>
                            <span className="font-bold text-brand">
                                {formatCurrency(
                                    distribution.distributionAmount,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Distributed</span>
                            <span className="font-medium">
                                {formatCurrency(distribution.distributedAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Remaining</span>
                            <span className="font-medium">
                                {formatCurrency(distribution.remainingBalance)}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {distribution.adminNotes && (
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-ink/70">
                                {distribution.adminNotes}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </MemberPage>
    );
}
