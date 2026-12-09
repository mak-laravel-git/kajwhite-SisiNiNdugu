import { Search, UserPlus } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import { formatDate, membershipStatusLabel } from '@/lib/utils';

const PAGE_SIZE = 10;

export default function AdminApplicationsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('pending_approval');
    const [page, setPage] = useState(1);

    const applications = useMemo(() => {
        return data.members
            .filter((m) => ['pending_approval', 'rejected'].includes(m.status))
            .filter((m) => {
                if (status !== 'all' && m.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !m.fullName.toLowerCase().includes(search.toLowerCase()) &&
                    !m.email.toLowerCase().includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
    }, [data.members, search, status]);

    const totalPages = Math.ceil(applications.length / PAGE_SIZE);
    const paged = applications.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <AdminPage
            title="Membership Applications"
            description="Review and approve membership applications"
            actions={
                <ButtonLink
                    href="/admin/members/create"
                    size="sm"
                    leftIcon={<UserPlus className="h-4 w-4" />}
                >
                    Add Member
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by name or email..."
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
                        className="sm:w-48"
                    >
                        <option value="all">All Applications</option>
                        <option value="pending_approval">
                            Pending Approval
                        </option>
                        <option value="rejected">Rejected</option>
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Applicant',
                            'Email',
                            'Location',
                            'Applied',
                            'Status',
                            '',
                        ]}
                    >
                        {paged.map((m) => (
                            <TableRow key={m.id}>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sage text-sm font-semibold text-brand">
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
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(m.appliedAt)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={m.status}
                                        labelMap={membershipStatusLabel}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/applications/${m.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Review
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={applications.length}
                        pageSize={PAGE_SIZE}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState
                        icon={<UserPlus className="h-6 w-6" />}
                        title="No applications"
                        description="No applications match your filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
