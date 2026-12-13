import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import {
    distributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type DistributionProp = {
    id: string;
    campaignTitle: string;
    recipientName: string;
    recipientRelationship: string | null;
    collectionMethodLabel: string;
    verifiedContributionsCount: number;
    totalExpectedCents: number;
    totalCollectedCents: number;
    administrativeFeeCents: number;
    distributionAmountCents: number;
    distributedAmountCents: number;
    remainingBalanceCents: number;
    feeSettlementLabel: string;
    status: string;
    distributionDate: string | null;
    paymentReference: string | null;
    adminNotes: string | null;
    recipientVisible: boolean;
};

type Props = {
    distribution: DistributionProp;
};

export default function DistributionDetailPage() {
    const { distribution: d } = usePage<Props>().props;
    const [processing, setProcessing] = useState(false);

    const canReconcile =
        d.status === 'distributed' || d.status === 'ready_for_distribution';

    const reconcile = () => {
        router.post(
            `/admin/distributions/${d.id}/reconcile`,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const toggleVisibility = () => {
        router.patch(
            `/admin/distributions/${d.id}/visibility`,
            { recipientVisible: !d.recipientVisible },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <AdminPage
            title="Distribution Details"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Distributions', href: '/admin/distributions' },
                { label: 'Details' },
            ]}
            actions={
                <div className="flex flex-wrap gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={processing}
                        onClick={toggleVisibility}
                    >
                        {d.recipientVisible
                            ? 'Hide from bereaved'
                            : 'Show to bereaved'}
                    </Button>
                    {canReconcile && (
                        <Button
                            size="sm"
                            disabled={processing}
                            onClick={reconcile}
                        >
                            Mark reconciled
                        </Button>
                    )}
                    <ButtonLink
                        href="/admin/distributions"
                        variant="outline"
                        size="sm"
                    >
                        Back
                    </ButtonLink>
                </div>
            }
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
                                {d.campaignTitle}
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
                                {d.recipientRelationship ?? '—'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Collection</span>
                            <span className="font-medium">
                                {d.collectionMethodLabel}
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
                                {d.paymentReference ?? '—'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Member visibility
                            </span>
                            <span className="font-medium">
                                {d.recipientVisible ? 'Visible' : 'Hidden'}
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
                            <span>
                                {formatCurrency(d.totalExpectedCents / 100)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Total Collected</span>
                            <span>
                                {formatCurrency(d.totalCollectedCents / 100)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Verified Contributions
                            </span>
                            <span>{d.verifiedContributionsCount}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Administrative Fee
                            </span>
                            <span>
                                {formatCurrency(
                                    d.administrativeFeeCents / 100,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Fee settlement</span>
                            <span>{d.feeSettlementLabel}</span>
                        </div>
                        <div className="flex justify-between border-t border-sage pt-2">
                            <span className="font-semibold">
                                Distribution Amount
                            </span>
                            <span className="font-bold text-brand">
                                {formatCurrency(
                                    d.distributionAmountCents / 100,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Distributed</span>
                            <span>
                                {formatCurrency(
                                    d.distributedAmountCents / 100,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Remaining</span>
                            <span>
                                {formatCurrency(
                                    d.remainingBalanceCents / 100,
                                )}
                            </span>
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
