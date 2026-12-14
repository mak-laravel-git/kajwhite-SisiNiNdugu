import { usePage } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { AdminAnnouncement, PageMeta } from '@/lib/types';
import { formatDate, announcementStatusLabel } from '@/lib/utils';
import { create, edit } from '@/routes/admin/announcements';

export default function AdminAnnouncementsPage() {
    const { items, pagination, filters } = usePage<{
        items: AdminAnnouncement[];
        pagination: PageMeta;
        filters: { search: string; status: string };
    }>().props;
    const list = useListFilters('/admin/announcements', filters);

    return (
        <AdminPage
            title="Death Announcements"
            description={`${pagination.total} announcements`}
            actions={
                <ButtonLink
                    href={create.url()}
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Create Announcement
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search announcements..."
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
                        <option value="archived">Archived</option>
                    </Select>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Title',
                            'Deceased',
                            'Published',
                            'Status',
                            '',
                        ]}
                    >
                        {items.map((a) => (
                            <TableRow key={a.id}>
                                <TableCell className="text-sm font-medium text-brand">
                                    {a.title}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {a.deceasedName}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {a.publishedAt
                                        ? formatDate(a.publishedAt)
                                        : 'Not yet'}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={a.status}
                                        labelMap={announcementStatusLabel}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={edit.url(Number(a.id))}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Edit
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    {items.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink/60">
                            No announcements found.
                        </p>
                    )}
                </CardContent>
            </Card>
            <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.lastPage}
                onPageChange={list.goToPage}
                totalItems={pagination.total}
                pageSize={pagination.perPage}
            />
        </AdminPage>
    );
}
