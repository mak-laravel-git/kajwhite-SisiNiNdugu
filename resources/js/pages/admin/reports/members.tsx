import { Users, UserCheck, Clock, UserX } from 'lucide-react';
import React, { useMemo } from 'react';
import { ReportShell } from '@/components/snn/report-shell';
import { useStore } from '@/lib/store';
import { formatDate, membershipStatusLabel } from '@/lib/utils';

export default function MembersReportPage() {
    const { data } = useStore();
    const total = data.members.length;
    const eligible = data.members.filter((m) => m.status === 'eligible').length;
    const probationary = data.members.filter(
        (m) => m.status === 'probationary',
    ).length;
    const removed = data.members.filter((m) => m.status === 'removed').length;

    const rows = useMemo(
        () =>
            data.members.map((m) => [
                m.membershipNumber ? `#${m.membershipNumber}` : '—',
                m.fullName,
                m.email,
                m.state,
                membershipStatusLabel[m.status],
                formatDate(m.approvedAt ?? m.appliedAt),
            ]),
        [data.members],
    );

    return (
        <ReportShell
            title="Membership Report"
            description="Comprehensive membership statistics"
            stats={[
                { label: 'Total Members', value: total, icon: Users },
                {
                    label: 'Eligible',
                    value: eligible,
                    icon: UserCheck,
                    accent: 'success',
                },
                {
                    label: 'Probationary',
                    value: probationary,
                    icon: Clock,
                    accent: 'info',
                },
                {
                    label: 'Removed',
                    value: removed,
                    icon: UserX,
                    accent: 'error',
                },
            ]}
            tableHeaders={[
                'Member #',
                'Name',
                'Email',
                'State',
                'Status',
                'Joined',
            ]}
            tableRows={rows}
        />
    );
}
