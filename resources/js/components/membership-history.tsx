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
        <Table
            headers={['Registered', 'Fee paid', 'Officially joined', 'Ended']}
        >
            {periods.map((period) => (
                <TableRow key={period.id}>
                    <TableCell>{formatDate(period.registeredAt)}</TableCell>
                    <TableCell>{formatDate(period.feePaidAt)}</TableCell>
                    <TableCell>
                        {formatDate(period.joinedAt)}
                        {period.source === 'restored' && (
                            <span className="block text-sm text-ink/60">
                                Restored by admin
                            </span>
                        )}
                        {period.source === 'existing' && (
                            <span className="block text-sm text-ink/60">
                                Existing member
                            </span>
                        )}
                    </TableCell>
                    <TableCell>
                        {period.endedAt
                            ? formatDate(period.endedAt)
                            : 'Current'}
                    </TableCell>
                </TableRow>
            ))}
        </Table>
    );
}
