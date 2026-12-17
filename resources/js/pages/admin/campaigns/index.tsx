import { usePage } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableCell, TableRow } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';

type CampaignRow = {
    id: string;
    title: string;
    deceasedName: string;
    goalAmountCents: number | null;
    amountPerMemberCents: number;
    status: string;
    announcementAt: string | null;
    dueAt: string | null;
    expectedContributors: number;
};

type Props = {
    items: CampaignRow[];
    pagination: PageMeta;
    filters: { search: string; status: string };
};

const STATUS_LABELS: Record<string, string> = {
    draft: 'Draft',
    published: 'Published',
    closed: 'Closed',
    archived: 'Archived',
};

export default function AdminCampaignsPage() {
    const { items, pagination, filters } = usePage<Props>().props;
    const list = useListFilters('/admin/campaigns', filters);

    return (
        <AdminPage
            title="Campaigns"
            description="Bereavement support campaigns"
            actions={
                <ButtonLink
                    href="/admin/campaigns/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    New Campaign
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search campaigns..."
                            value={list.values.search}
                            onChange={(e) =>
                                list.update('search', e.target.value, true)
                            }
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={list.values.status}
                        onChange={(e) => list.update('status', e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="closed">Closed</option>
                        <option value="archived">Archived</option>
                    </Select>
                </CardContent>
            </Card>

            {items.length > 0 ? (
                <>
                    <Table
                        headers={[
                            'Campaign',
                            'Amount',
                            'Contributors',
                            'Deadline',
                            'Status',
                            '',
                        ]}
                    >
                        {items.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell>
                                    <p className="text-sm font-medium">
                                        {c.title}
                                    </p>
                                    <p className="text-xs text-ink/50">
                                        {c.deceasedName}
                                    </p>
                                </TableCell>
                                <TableCell>
                                    {formatCurrency(
                                        c.amountPerMemberCents / 100,
                                    )}
                                    {c.status === 'draft' &&
                                        c.goalAmountCents !== null &&
                                        ' (est.)'}
                                    {c.goalAmountCents !== null && (
                                        <span className="block text-sm text-ink/60">
                                            Goal{' '}
                                            {formatCurrency(
                                                c.goalAmountCents / 100,
                                            )}
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>{c.expectedContributors}</TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.dueAt)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={c.status}
                                        labelMap={STATUS_LABELS}
                                    />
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
                        ))}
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
                    <EmptyState title="No campaigns found" />
                </Card>
            )}
        </AdminPage>
    );
}
