import { formatDateTime } from '@/lib/utils';

export type FamilyChange = {
    id: string;
    action: 'added' | 'updated' | 'deactivated' | 'reactivated';
    source: string;
    oldName: string | null;
    oldRelationship: string | null;
    newName: string;
    newRelationship: string;
    changedBy: string | null;
    approvedBy: string | null;
    reason: string | null;
    changedAt: string | null;
};

const ACTIONS: Record<FamilyChange['action'], string> = {
    added: 'Added',
    updated: 'Changed',
    deactivated: 'Marked inactive',
    reactivated: 'Reactivated',
};

const SOURCES: Record<string, string> = {
    registration: 'at registration',
    member: 'by the member',
    change_request: 'through a change request',
    reapplication: 'on reapplication',
    admin: 'by an administrator',
    backfill: 'before history was recorded',
};

const describe = (name: string, relationship: string) => (
    <>
        {name} <span className="text-ink/60 capitalize">({relationship})</span>
    </>
);

/** Family history entries, showing what the record was and what it became. */
export function FamilyChangeList({ changes }: { changes: FamilyChange[] }) {
    return (
        <ul className="divide-y divide-sage/70 text-sm">
            {changes.map((change) => (
                <li key={change.id} className="space-y-1 py-3">
                    <p className="font-medium text-ink">
                        {ACTIONS[change.action]} {SOURCES[change.source] ?? ''}
                    </p>
                    {change.oldName && change.oldRelationship ? (
                        <p>
                            Before:{' '}
                            {describe(change.oldName, change.oldRelationship)}
                            <br />
                            After:{' '}
                            {describe(change.newName, change.newRelationship)}
                        </p>
                    ) : (
                        <p>
                            {describe(change.newName, change.newRelationship)}
                        </p>
                    )}
                    {change.reason && (
                        <p className="text-ink/70">Reason: {change.reason}</p>
                    )}
                    <p className="text-ink/60">
                        {formatDateTime(change.changedAt)}
                        {change.changedBy && ` · By ${change.changedBy}`}
                        {change.approvedBy &&
                            ` · Approved by ${change.approvedBy}`}
                    </p>
                </li>
            ))}
        </ul>
    );
}
