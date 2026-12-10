import { usePage } from '@inertiajs/react';
import { Gift, Plus } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import type { Claim } from '@/lib/types';
import { formatDate, claimStatusLabel } from '@/lib/utils';

type Props = { claims: Claim[]; canSubmit: boolean };

export default function MemberClaimsPage() {
    const { claims, canSubmit } = usePage<Props>().props;

    return (
        <MemberPage
            title="Bereavement Claims"
            description="Your submitted bereavement claims"
            actions={
                <ButtonLink
                    href="/member/claims/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Submit a Claim
                </ButtonLink>
            }
        >
            {claims.length > 0 ? (
                <Table
                    headers={[
                        'Reference',
                        'Deceased',
                        'Relationship',
                        'Submitted',
                        'Status',
                        '',
                    ]}
                >
                    {claims.map((c) => (
                        <TableRow key={c.id}>
                            <TableCell className="font-mono text-xs text-brand">
                                {c.claimReference}
                            </TableCell>
                            <TableCell className="text-sm">
                                {c.deceasedName}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60 capitalize">
                                {c.relationship}
                            </TableCell>
                            <TableCell className="text-xs text-ink/60">
                                {formatDate(c.submittedAt)}
                            </TableCell>
                            <TableCell>
                                <StatusBadge
                                    status={c.status}
                                    labelMap={claimStatusLabel}
                                />
                            </TableCell>
                            <TableCell>
                                <Link
                                    href={`/member/claims/${c.id}`}
                                    className="text-xs text-brand hover:underline"
                                >
                                    View
                                </Link>
                            </TableCell>
                        </TableRow>
                    ))}
                </Table>
            ) : (
                <Card>
                    <EmptyState
                        icon={<Gift className="h-6 w-6" />}
                        title="No claims submitted"
                        description={
                            canSubmit
                                ? 'Submit a bereavement claim when you experience a qualifying loss.'
                                : 'Bereavement claims open once your membership is eligible. You can read the rules on the claim form.'
                        }
                        action={
                            <ButtonLink
                                href="/member/claims/create"
                                leftIcon={<Plus className="h-4 w-4" />}
                            >
                                Submit a Claim
                            </ButtonLink>
                        }
                    />
                </Card>
            )}
        </MemberPage>
    );
}
