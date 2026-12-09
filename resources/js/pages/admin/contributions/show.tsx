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
    contributionStatusLabel,
} from '@/lib/utils';

export default function ContributionDetailPage() {
    const params = useParams();
    const { data } = useStore();
    const c = data.contributions.find((ct) => ct.id === params.id);

    if (!c) {
        return (
            <AdminPage title="Not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/contributions"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const member = data.members.find((m) => m.id === c.memberId);
    const campaign = data.campaigns.find((cp) => cp.id === c.campaignId);

    return (
        <AdminPage
            title="Contribution Details"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Contributions', href: '/admin/contributions' },
                { label: 'Details' },
            ]}
        >
            <Card>
                <CardHeader>
                    <CardTitle>Contribution Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-ink/60">Member</span>
                        <ButtonLink
                            href={`/admin/members/${member?.id}`}
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0"
                        >
                            {member?.fullName}
                        </ButtonLink>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Campaign</span>
                        <span className="font-medium">{campaign?.title}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Amount</span>
                        <span className="font-medium">
                            {formatCurrency(c.requiredAmount)}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Reference</span>
                        <span className="font-mono text-xs">
                            {c.paymentReference ?? '—'}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Status</span>
                        <StatusBadge
                            status={c.status}
                            labelMap={contributionStatusLabel}
                        />
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Submitted</span>
                        <span className="font-medium">
                            {formatDate(c.submittedAt)}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-ink/60">Verified</span>
                        <span className="font-medium">
                            {formatDate(c.verifiedAt)}
                        </span>
                    </div>
                    {c.rejectionReason && (
                        <div className="border-t border-sage/70 pt-2">
                            <p className="text-xs text-error">
                                {c.rejectionReason}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
