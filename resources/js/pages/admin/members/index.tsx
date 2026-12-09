import { Search, UserPlus, Download } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';
import { formatDate, membershipStatusLabel } from '@/lib/utils';

const PAGE_SIZE = 12;

export default function AdminMembersPage() {
    const { data } = useStore();
    const toast = useToast();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [state, setStateFilter] = useState('all');
    const [page, setPage] = useState(1);

    const members = useMemo(() => {
        return data.members
            .filter(
                (m) =>
                    !['pending_approval', 'rejected'].includes(m.status) ||
                    status === 'pending_approval' ||
                    status === 'rejected',
            )
            .filter((m) => {
                if (status !== 'all' && m.status !== status) {
                    return false;
                }

                if (state !== 'all' && m.state !== state) {
                    return false;
                }

                if (search) {
                    const s = search.toLowerCase();

                    if (
                        !m.fullName.toLowerCase().includes(s) &&
                        !m.email.toLowerCase().includes(s) &&
                        !m.phone.includes(s) &&
                        (m.membershipNumber === null ||
                            !String(m.membershipNumber).includes(s))
                    ) {
                        return false;
                    }
                }

                return true;
            })
            .sort(
                (a, b) =>
                    (a.membershipNumber ?? 9999) - (b.membershipNumber ?? 9999),
            );
    }, [data.members, search, status, state]);

    const totalPages = Math.ceil(members.length / PAGE_SIZE);
    const paged = members.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const states = Array.from(new Set(data.members.map((m) => m.state))).filter(
        Boolean,
    );

    const exportCsv = () => {
        const headers = [
            'Membership #',
            'Name',
            'Email',
            'Phone',
            'State',
            'City',
            'Status',
            'Joined',
        ];
        const rows = members.map((m) => [
            m.membershipNumber ?? '',
            m.fullName,
            m.email,
            m.phone,
            m.state,
            m.city,
            membershipStatusLabel[m.status],
            formatDate(m.approvedAt ?? m.appliedAt),
        ]);
        const csv = [headers, ...rows]
            .map((r) =>
                r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
            )
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'snn-members.csv';
        a.click();
        URL.revokeObjectURL(url);
        toast.success(
            'Export complete',
            `${members.length} members exported to CSV.`,
        );
    };

    return (
        <AdminPage
            title="Members"
            description={`${data.members.filter((m) => !['pending_approval', 'rejected'].includes(m.status)).length} active members`}
            actions={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={exportCsv}
                        leftIcon={<Download className="h-4 w-4" />}
                    >
                        Export
                    </Button>
                    <ButtonLink
                        href="/admin/members/create"
                        size="sm"
                        leftIcon={<UserPlus className="h-4 w-4" />}
                    >
                        Add Member
                    </ButtonLink>
                </>
            }
        >
            <Card className="mb-6">
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="relative sm:col-span-2">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search name, email, phone, or member #..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">All Statuses</option>
                        <option value="eligible">Eligible</option>
                        <option value="probationary">Probationary</option>
                        <option value="overdue_contribution">Overdue</option>
                        <option value="removed">Removed</option>
                        <option value="terminated">Terminated</option>
                        <option value="pending_approval">Pending</option>
                        <option value="rejected">Rejected</option>
                    </Select>
                    <Select
                        value={state}
                        onChange={(e) => {
                            setStateFilter(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">All States</option>
                        {states.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Member #',
                            'Name',
                            'Email',
                            'Location',
                            'Status',
                            'Joined',
                            '',
                        ]}
                    >
                        {paged.map((m) => (
                            <TableRow key={m.id}>
                                <TableCell className="font-mono text-xs font-medium text-brand">
                                    {m.membershipNumber
                                        ? `#${m.membershipNumber}`
                                        : '—'}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sage text-xs font-semibold text-brand">
                                            {m.fullName.charAt(0)}
                                        </div>
                                        <span className="text-sm font-medium">
                                            {m.fullName}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {m.email}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {m.city}, {m.state}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={m.status}
                                        labelMap={membershipStatusLabel}
                                    />
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(m.approvedAt ?? m.appliedAt)}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/members/${m.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={members.length}
                        pageSize={PAGE_SIZE}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState
                        icon={<UserPlus className="h-6 w-6" />}
                        title="No members found"
                        description="Try adjusting your filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
