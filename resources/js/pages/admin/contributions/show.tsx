import { usePage } from '@inertiajs/react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import {
    contributionStatusLabel,
    formatCurrency,
    formatDate,
} from '@/lib/utils';

type ContributionProp = {
    id: string;
    status: string;
    amountCents: number;
    rejectionReason: string | null;
    verifiedAt: string | null;
    campaign: { id: string; title: string };
    member: {
        id: string;
        fullName: string;
        membershipNumber: number | null;
        email: string | null;
    };
    submission: {
        id: string;
        paidAt: string | null;
        reference: string | null;
        originalName: string | null;
        submittedAt: string | null;
    } | null;
    receiptId: string | null;
};

type Props = {
    contribution: ContributionProp;
};

export default function ContributionDetailPage() {
    const { contribution } = usePage<Props>().props;

    return (
        <AdminPage
            title="Contribution Details"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Contributions', href: '/admin/contributions' },
                { label: 'Details' },
            ]}
            actions={
                <div className="flex gap-2">
                    {contribution.status === 'submitted' && (
                        <ButtonLink
                            href={`/admin/payment-verification/${contribution.id}`}
                            size="sm"
                        >
                            Review
                        </ButtonLink>
                    )}
                    <ButtonLink
                        href="/admin/contributions"
                        variant="outline"
                        size="sm"
                    >
                        Back
                    </ButtonLink>
                </div>
            }
        >
            <Card className="mx-auto max-w-2xl">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>{contribution.campaign.title}</CardTitle>
                    <StatusBadge
                        status={contribution.status}
                        labelMap={contributionStatusLabel}
                    />
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-ink/60">Member</span>
                        <span className="font-medium">
                            {contribution.member.fullName}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Amount</span>
                        <span className="font-medium">
                            {formatCurrency(contribution.amountCents / 100)}
                        </span>
                    </div>
                    {contribution.submission && (
                        <>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Reference</span>
                                <span className="font-mono text-xs">
                                    {contribution.submission.reference ?? '—'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-ink/60">Submitted</span>
                                <span>
                                    {formatDate(
                                        contribution.submission.submittedAt,
                                    )}
                                </span>
                            </div>
                        </>
                    )}
                    {contribution.verifiedAt && (
                        <div className="flex justify-between">
                            <span className="text-ink/60">Verified</span>
                            <span>{formatDate(contribution.verifiedAt)}</span>
                        </div>
                    )}
                    {contribution.rejectionReason && (
                        <p className="text-destructive">
                            {contribution.rejectionReason}
                        </p>
                    )}
                    {contribution.receiptId && (
                        <ButtonLink
                            href={`/admin/receipts/${contribution.receiptId}`}
                            size="sm"
                            variant="outline"
                        >
                            View receipt
                        </ButtonLink>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
