import { AlertCircle, Clock, DollarSign } from 'lucide-react';
import React from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import { formatCurrency, formatDate, daysUntil } from '@/lib/utils';

export default function OutstandingReportPage() {
    const { data } = useStore();
    const outstanding = data.contributions.filter(
        (c) => c.status === 'unpaid' || c.status === 'overdue',
    );
    const overdue = outstanding.filter((c) => c.status === 'overdue').length;
    const totalAmount = outstanding.reduce((s, c) => s + c.requiredAmount, 0);

    const rows = outstanding.map((c) => {
        const m = data.members.find((mem) => mem.id === c.memberId);
        const campaign = data.campaigns.find((cp) => cp.id === c.campaignId);
        const daysOverdue = campaign ? -daysUntil(campaign.deadline) : 0;

        return [
            m?.fullName ?? '—',
            campaign?.title ?? '—',
            formatCurrency(c.requiredAmount),
            formatDate(campaign?.deadline),
            daysOverdue > 0 ? `${daysOverdue} days` : '—',
            c.status === 'overdue' ? 'Overdue' : 'Unpaid',
        ];
    });

    return (
        <ReportShell
            title="Outstanding Contributions Report"
            description="Members with outstanding or overdue contributions"
            stats={[
                {
                    label: 'Outstanding',
                    value: outstanding.length,
                    icon: AlertCircle,
                    accent: 'warning',
                },
                {
                    label: 'Overdue',
                    value: overdue,
                    icon: Clock,
                    accent: 'error',
                },
                {
                    label: 'Total Amount',
                    value: formatCurrency(totalAmount),
                    icon: DollarSign,
                    accent: 'error',
                },
            ]}
            tableHeaders={[
                'Member',
                'Campaign',
                'Required',
                'Deadline',
                'Days Overdue',
                'Status',
            ]}
            tableRows={rows}
        />
    );
}
