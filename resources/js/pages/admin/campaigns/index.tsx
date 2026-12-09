import { Search, Plus } from 'lucide-react';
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
import { formatDate, formatCurrency, campaignStatusLabel } from '@/lib/utils';

const PAGE_SIZE = 10;

export default function AdminCampaignsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);

    const campaigns = useMemo(() => {
        return data.campaigns
            .filter((c) => {
                if (status !== 'all' && c.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !c.title.toLowerCase().includes(search.toLowerCase()) &&
                    !c.deceasedName.toLowerCase().includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [data.campaigns, search, status]);

    const totalPages = Math.ceil(campaigns.length / PAGE_SIZE);
    const paged = campaigns.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <AdminPage
            title="Campaigns"
            description={`${data.campaigns.length} total campaigns`}
            actions={
                <ButtonLink
                    href="/admin/campaigns/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Create Campaign
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search campaigns..."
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
                        <option value="all">All Statuses</option>
                        <option value="draft">Draft</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="archived">Archived</option>
                    </Select>
                </CardContent>
            </Card>

            {paged.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Campaign',
                            'Deceased',
                            'Announced',
                            'Deadline',
                            'Required',
                            'Status',
                            'Collected',
                            '',
                        ]}
                    >
                        {paged.map((c) => {
                            const paid = data.contributions.filter(
                                (ct) =>
                                    ct.campaignId === c.id &&
                                    ct.status === 'paid',
                            ).length;
                            const collected = paid * c.requiredAmount;

                            return (
                                <TableRow key={c.id}>
                                    <TableCell className="text-sm font-medium text-brand">
                                        {c.title}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {c.deceasedName}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(c.announcementDate)}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDate(c.deadline)}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {formatCurrency(c.requiredAmount)}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge
                                            status={c.status}
                                            labelMap={campaignStatusLabel}
                                        />
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {formatCurrency(collected)}
                                    </TableCell>
                                    <TableCell>
                                        <ButtonLink
                                            href={`/admin/campaigns/${c.id}`}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View
                                        </ButtonLink>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </Table>
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        totalItems={campaigns.length}
                        pageSize={PAGE_SIZE}
                    />
                </>
            ) : (
                <Card>
                    <EmptyState
                        title="No campaigns found"
                        description="Try adjusting your filters."
                    />
                </Card>
            )}
        </AdminPage>
    );
}
