import { Wallet, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import React, { useMemo } from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import {
    formatCurrency,
    formatDate,
    contributionStatusLabel,
} from '@/lib/utils';

export default function ContributionsReportPage() {
    const { data } = useStore();
    const total = data.contributions.length;
    const paid = data.contributions.filter((c) => c.status === 'paid').length;
    const outstanding = data.contributions.filter(
        (c) => c.status === 'unpaid' || c.status === 'overdue',
    ).length;
    const pending = data.contributions.filter(
        (c) => c.status === 'submitted_for_verification',
    ).length;

    const rows = useMemo(
        () =>
            data.contributions.map((c) => {
                const member = data.members.find((m) => m.id === c.memberId);
                const campaign = data.campaigns.find(
                    (cp) => cp.id === c.campaignId,
                );

                return [
                    member?.fullName ?? '—',
                    campaign?.title ?? '—',
                    formatCurrency(c.requiredAmount),
                    contributionStatusLabel[c.status],
                    formatDate(c.submittedAt),
                    formatDate(c.verifiedAt),
                ];
            }),
        [data.contributions, data.members, data.campaigns],
    );

    return (
        <ReportShell
            title="Contributions Report"
            description="All contribution records"
            stats={[
                { label: 'Total Contributions', value: total, icon: Wallet },
                {
                    label: 'Paid',
                    value: paid,
                    icon: CheckCircle2,
                    accent: 'success',
                },
                {
                    label: 'Outstanding',
                    value: outstanding,
                    icon: AlertCircle,
                    accent: 'warning',
                },
                {
                    label: 'Pending Verification',
                    value: pending,
                    icon: Clock,
                    accent: 'info',
                },
            ]}
            tableHeaders={[
                'Member',
                'Campaign',
                'Amount',
                'Status',
                'Submitted',
                'Verified',
            ]}
            tableRows={rows}
        />
    );
}
