import { DollarSign, CheckCircle2, Clock } from 'lucide-react';
import React, { useMemo } from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import { formatCurrency, formatDate } from '@/lib/utils';

const JF_LABELS: Record<string, string> = {
    unpaid: 'Unpaid',
    submitted_for_verification: 'Pending',
    verified: 'Verified',
    rejected: 'Rejected',
    exempt: 'Exempt',
};

export default function JoiningFeesReportPage() {
    const { data } = useStore();
    const total = data.joiningFees.length;
    const verified = data.joiningFees.filter(
        (j) => j.status === 'verified',
    ).length;
    const pending = data.joiningFees.filter(
        (j) => j.status === 'submitted_for_verification',
    ).length;

    const totalAmount = data.joiningFees
        .filter((j) => j.status === 'verified')
        .reduce((s, j) => s + j.amount, 0);

    const rows = useMemo(
        () =>
            data.joiningFees.map((j) => {
                const m = data.members.find((mem) => mem.id === j.memberId);

                return [
                    m?.fullName ?? '—',
                    formatCurrency(j.amount),
                    JF_LABELS[j.status],
                    j.paymentReference ?? '—',
                    formatDate(j.submittedAt),
                    formatDate(j.verifiedAt),
                ];
            }),
        [data.joiningFees, data.members],
    );

    return (
        <ReportShell
            title="Joining Fee Report"
            description="Joining fee collection status"
            stats={[
                { label: 'Total Records', value: total, icon: DollarSign },
                {
                    label: 'Verified',
                    value: verified,
                    icon: CheckCircle2,
                    accent: 'success',
                },
                {
                    label: 'Pending',
                    value: pending,
                    icon: Clock,
                    accent: 'warning',
                },
                {
                    label: 'Total Collected',
                    value: formatCurrency(totalAmount),
                    icon: DollarSign,
                    accent: 'success',
                },
            ]}
            tableHeaders={[
                'Member',
                'Amount',
                'Status',
                'Reference',
                'Submitted',
                'Verified',
            ]}
            tableRows={rows}
        />
    );
}
