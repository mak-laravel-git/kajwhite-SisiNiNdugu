import { router, usePage } from '@inertiajs/react';
import { BadgeCheck, Clock, Search, UserX } from 'lucide-react';
import React, { useState } from 'react';
import {
    index,
    markEligible,
    remove,
} from '@/actions/App/Http/Controllers/Admin/MembershipEligibilityController';
import { StatusBadge } from '@/components/snn/badge';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Textarea } from '@/components/snn/input';
import { Modal } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { Member, PageMeta } from '@/lib/types';
import { formatDate, membershipStatusLabel } from '@/lib/utils';

type EligibilityRow = Member & {
    daysRemaining: number | null;
    daysOverdue: number | null;
    probationComplete: boolean;
    probationPercent: number;
    reapplicationEligibleAtPreview: string | null;
};

type Props = {
    items: EligibilityRow[];
    pagination: PageMeta;
    filters: { search: string; filter: string };
    snnPolicy?: {
        probationDays: number;
        reapplicationWaitDays: number;
        campaignDeadlineDays: number;
    };
};

function ProbationProgress({ percent }: { percent: number }) {
    return (
        <div className="h-1.5 w-24 overflow-hidden rounded bg-sage">
            <div
                className="h-full rounded bg-brand transition-[width]"
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
            />
        </div>
    );
}

function probationLabel(row: EligibilityRow): string {
    if (row.probationComplete) {
        const days = row.daysOverdue ?? 0;

        return days === 0
            ? 'Ended today'
            : `Ended ${days} day${days === 1 ? '' : 's'} ago`;
    }

    const days = row.daysRemaining ?? 0;

    return `${days} day${days === 1 ? '' : 's'} left`;
}

export default function AdminEligibilityPage() {
    const { items, pagination, filters, snnPolicy } = usePage<Props>().props;
    const reapplicationWaitDays = snnPolicy?.reapplicationWaitDays ?? 90;
    const list = useListFilters(index.url(), filters);
    const isRemoved = list.values.filter === 'removed';

    const [eligibleTarget, setEligibleTarget] = useState<EligibilityRow | null>(
        null,
    );
    const [removeTarget, setRemoveTarget] = useState<EligibilityRow | null>(
        null,
    );
    const [contributionsConfirmed, setContributionsConfirmed] = useState(false);
    const [notes, setNotes] = useState('');
    const [reason, setReason] = useState('');
    const [processing, setProcessing] = useState(false);

    const resetDialogs = () => {
        setEligibleTarget(null);
        setRemoveTarget(null);
        setContributionsConfirmed(false);
        setNotes('');
        setReason('');
    };

    const submitEligible = () => {
        if (!eligibleTarget || !contributionsConfirmed) {
            return;
        }

        router.post(
            markEligible.url(Number(eligibleTarget.id)),
            { contributionsConfirmed: true, notes },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => resetDialogs(),
            },
        );
    };

    const submitRemove = () => {
        if (!removeTarget || !reason.trim()) {
            return;
        }

        router.post(
            remove.url(Number(removeTarget.id)),
            { reason: reason.trim() },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => resetDialogs(),
            },
        );
    };

    return (
        <AdminPage
            title="Membership Eligibility"
            description="Review probation progress, mark members eligible, or remove with a reapply wait"
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by name, email, or membership #"
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            variant={!isRemoved ? 'primary' : 'outline'}
                            leftIcon={<Clock className="h-4 w-4" />}
                            onClick={() =>
                                list.update('filter', 'probationary')
                            }
                        >
                            On probation
                        </Button>
                        <Button
                            size="sm"
                            variant={isRemoved ? 'primary' : 'outline'}
                            leftIcon={<UserX className="h-4 w-4" />}
                            onClick={() => list.update('filter', 'removed')}
                        >
                            Removed
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={
                            isRemoved
                                ? [
                                      'Member',
                                      'Membership #',
                                      'Removed',
                                      'Reason',
                                      'Reapply available',
                                  ]
                                : [
                                      'Member',
                                      'Membership #',
                                      'Probation',
                                      'Progress',
                                      'Days',
                                      '',
                                  ]
                        }
                    >
                        {items.map((row) =>
                            isRemoved ? (
                                <TableRow key={row.id}>
                                    <TableCell className="text-sm font-medium">
                                        {row.fullName}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {row.membershipNumber
                                            ? `#${row.membershipNumber}`
                                            : '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(row.removedAt)}
                                    </TableCell>
                                    <TableCell className="max-w-xs text-xs text-ink/70">
                                        {row.removalReason ?? '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(
                                            row.reapplicationEligibleAt,
                                        )}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                <TableRow key={row.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {row.fullName}
                                            </span>
                                            <StatusBadge
                                                status={
                                                    row.membershipStatus ??
                                                    'approved'
                                                }
                                                labelMap={membershipStatusLabel}
                                            />
                                            <StatusBadge
                                                status={
                                                    row.eligibilityStatus ??
                                                    row.status
                                                }
                                                labelMap={membershipStatusLabel}
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {row.membershipNumber
                                            ? `#${row.membershipNumber}`
                                            : '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        <div>
                                            {formatDate(row.probationStartDate)}
                                        </div>
                                        <div>
                                            → {formatDate(row.probationEndDate)}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <ProbationProgress
                                            percent={row.probationPercent}
                                        />
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {probationLabel(row)}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap justify-end gap-2">
                                            <Button
                                                size="sm"
                                                disabled={
                                                    !row.probationComplete
                                                }
                                                title={
                                                    row.probationComplete
                                                        ? undefined
                                                        : 'Available after probation ends'
                                                }
                                                leftIcon={
                                                    <BadgeCheck className="h-4 w-4" />
                                                }
                                                onClick={() => {
                                                    setNotes('');
                                                    setContributionsConfirmed(
                                                        false,
                                                    );
                                                    setEligibleTarget(row);
                                                }}
                                            >
                                                Mark eligible
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="danger"
                                                onClick={() => {
                                                    setReason('');
                                                    setRemoveTarget(row);
                                                }}
                                            >
                                                Remove
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ),
                        )}
                    </Table>
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.lastPage}
                        onPageChange={list.goToPage}
                        totalItems={pagination.total}
                        pageSize={pagination.perPage}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState
                        icon={
                            isRemoved ? (
                                <UserX className="h-6 w-6" />
                            ) : (
                                <Clock className="h-6 w-6" />
                            )
                        }
                        title={
                            isRemoved
                                ? 'No removed members'
                                : 'No probationary members'
                        }
                        description={
                            isRemoved
                                ? 'Removed members and their reapply dates will appear here.'
                                : 'Approved members on probation will appear here for eligibility review.'
                        }
                    />
                </Card>
            )}

            <Modal
                open={eligibleTarget !== null}
                onClose={resetDialogs}
                title="Mark member eligible?"
                description={
                    eligibleTarget
                        ? `${eligibleTarget.fullName} has completed the probation period. Confirm required contributions before granting bereavement eligibility.`
                        : undefined
                }
                size="sm"
                footer={
                    <>
                        <Button variant="outline" onClick={resetDialogs}>
                            Cancel
                        </Button>
                        <Button
                            onClick={submitEligible}
                            disabled={processing || !contributionsConfirmed}
                        >
                            Mark eligible
                        </Button>
                    </>
                }
            >
                <label className="mb-4 flex items-start gap-3 text-sm text-ink">
                    <input
                        type="checkbox"
                        className="mt-1"
                        checked={contributionsConfirmed}
                        onChange={(e) =>
                            setContributionsConfirmed(e.target.checked)
                        }
                    />
                    <span>
                        I confirm all required contributions were made during
                        probation.
                    </span>
                </label>
                <Textarea
                    label="Optional note"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Internal note for the audit trail"
                />
            </Modal>

            <Modal
                open={removeTarget !== null}
                onClose={resetDialogs}
                title="Remove member"
                description={
                    removeTarget
                        ? `Provide a reason. ${removeTarget.fullName} must wait ${reapplicationWaitDays} days before reapplying (available ${formatDate(removeTarget.reapplicationEligibleAtPreview)}).`
                        : undefined
                }
                size="sm"
                footer={
                    <>
                        <Button variant="outline" onClick={resetDialogs}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={submitRemove}
                            disabled={processing || !reason.trim()}
                        >
                            Remove member
                        </Button>
                    </>
                }
            >
                <Textarea
                    label="Removal reason"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    placeholder="e.g. Missed a required campaign contribution"
                />
            </Modal>
        </AdminPage>
    );
}
