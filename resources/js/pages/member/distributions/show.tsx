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
    distributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type DistributionProp = {
    id: string;
    campaignTitle: string;
    recipientName: string;
    recipientRelationship: string | null;
    verifiedContributionsCount: number;
    totalCollectedCents: number;
    administrativeFeeCents: number;
    distributionAmountCents: number;
    status: string;
    distributionDate: string | null;
    paymentReference: string | null;
};

type Props = {
    distribution: DistributionProp;
};

export default function DistributionDetailPage() {
    const { distribution } = usePage<Props>().props;

    return (
        <MemberPage
            title="Fund Distribution"
            description={distribution.campaignTitle}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Distributions', href: '/member/distributions' },
                { label: 'Details' },
            ]}
            actions={
                <ButtonLink
                    href="/member/distributions"
                    variant="outline"
                    size="sm"
                >
                    Back
                </ButtonLink>
            }
        >
            <div className="mx-auto grid max-w-3xl gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Summary</CardTitle>
                        <StatusBadge
                            status={distribution.status}
                            labelMap={distributionStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">Campaign</span>
                            <span className="font-medium">
                                {distribution.campaignTitle}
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
                                {distribution.recipientRelationship ?? '—'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Date</span>
                            <span className="font-medium">
                                {formatDate(distribution.distributionDate)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Reference</span>
                            <span className="font-mono text-xs">
                                {distribution.paymentReference ?? '—'}
                            </span>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Amounts</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-ink/60">
                                Verified contributions
                            </span>
                            <span>
                                {distribution.verifiedContributionsCount}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Collected</span>
                            <span>
                                {formatCurrency(
                                    distribution.totalCollectedCents / 100,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-ink/60">Admin fee</span>
                            <span>
                                {formatCurrency(
                                    distribution.administrativeFeeCents / 100,
                                )}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-sage pt-2">
                            <span className="font-semibold">
                                Distribution amount
                            </span>
                            <span className="font-bold text-brand">
                                {formatCurrency(
                                    distribution.distributionAmountCents /
                                        100,
                                )}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
