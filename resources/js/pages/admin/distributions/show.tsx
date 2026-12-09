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
import { AdminPage } from '@/components/snn/page';
import { useStore } from '@/lib/store';
import {
    formatDate,
    formatCurrency,
    distributionStatusLabel,
} from '@/lib/utils';

export default function DistributionDetailPage() {
    const params = useParams();
    const { data } = useStore();
    const d = data.distributions.find((dist) => dist.id === params.id);

    if (!d) {
        return (
            <AdminPage title="Not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/distributions"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const campaign = data.campaigns.find((c) => c.id === d.campaignId);

    return (
        <AdminPage
            title="Distribution Details"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Distributions', href: '/admin/distributions' },
                { label: 'Details' },
            ]}
        >
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Distribution</CardTitle>
                        <StatusBadge
                            status={d.status}
                            labelMap={distributionStatusLabel}
                        />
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
                                {d.recipientName}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Relationship</span>
                            <span className="font-medium">
                                {d.recipientRelationship}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Date</span>
                            <span className="font-medium">
                                {formatDate(d.distributionDate)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Reference</span>
                            <span className="font-mono text-xs">
                                {d.paymentReference}
                            </span>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Financial Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Total Expected</span>
                            <span>{formatCurrency(d.totalExpected)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Total Collected</span>
                            <span>{formatCurrency(d.totalCollected)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Verified Contributions
                            </span>
                            <span>{d.verifiedContributions}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Administrative Fee
                            </span>
                            <span>{formatCurrency(d.administrativeFee)}</span>
                        </div>
                        <div className="flex justify-between border-t border-sage pt-2">
                            <span className="font-semibold">
                                Distribution Amount
                            </span>
                            <span className="font-bold text-brand">
                                {formatCurrency(d.distributionAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Distributed</span>
                            <span>{formatCurrency(d.distributedAmount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Remaining</span>
                            <span>{formatCurrency(d.remainingBalance)}</span>
                        </div>
                    </CardContent>
                </Card>
                {d.adminNotes && (
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-ink/70">
                                {d.adminNotes}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AdminPage>
    );
}
