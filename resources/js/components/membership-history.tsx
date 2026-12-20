import type { ReactNode } from 'react';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { formatDate } from '@/lib/utils';

export type MembershipPeriod = {
    id: string;
    source: 'application' | 'existing' | 'restored';
    registeredAt: string | null;
    feePaidAt: string | null;
    joinedAt: string;
    endedAt: string | null;
    endReason: string | null;
};

/** Every stretch of membership, newest first. */
export function MembershipHistory({
    periods,
}: {
    periods: MembershipPeriod[];
}) {
    return (
        <>
            <ul className="space-y-3 sm:hidden">
                {periods.map((period) => (
                    <li
                        key={period.id}
                        className="space-y-2 rounded-lg border border-sage/70 bg-card p-3 text-sm"
                    >
                        <PeriodField label="Registered">
                            {formatDate(period.registeredAt)}
                        </PeriodField>
                        <PeriodField label="Fee paid">
                            {formatDate(period.feePaidAt)}
                        </PeriodField>
                        <PeriodField label="Officially joined">
                            {formatDate(period.joinedAt)}
                            <SourceNote source={period.source} />
                        </PeriodField>
                        <PeriodField label="Ended">
                            {period.endedAt
                                ? formatDate(period.endedAt)
                                : 'Current'}
                        </PeriodField>
                    </li>
                ))}
            </ul>
            <div className="hidden sm:block">
                <Table
                    headers={[
                        'Registered',
                        'Fee paid',
                        'Officially joined',
                        'Ended',
                    ]}
                >
                    {periods.map((period) => (
                        <TableRow key={period.id}>
                            <TableCell>
                                {formatDate(period.registeredAt)}
                            </TableCell>
                            <TableCell>
                                {formatDate(period.feePaidAt)}
                            </TableCell>
                            <TableCell>
                                {formatDate(period.joinedAt)}
                                <SourceNote source={period.source} />
                            </TableCell>
                            <TableCell>
                                {period.endedAt
                                    ? formatDate(period.endedAt)
                                    : 'Current'}
                            </TableCell>
                        </TableRow>
                    ))}
                </Table>
            </div>
        </>
    );
}

function PeriodField({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-3">
            <span className="text-ink/60">{label}</span>
            <span className="text-right font-medium text-ink">{children}</span>
        </div>
    );
}

function SourceNote({ source }: { source: MembershipPeriod['source'] }) {
    if (source === 'restored') {
        return (
            <span className="block text-sm font-normal text-ink/60">
                Restored by admin
            </span>
        );
    }

    if (source === 'existing') {
        return (
            <span className="block text-sm font-normal text-ink/60">
                Existing member
            </span>
        );
    }

    return null;
}
