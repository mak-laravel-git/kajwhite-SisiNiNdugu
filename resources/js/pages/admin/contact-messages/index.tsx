import { usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import React from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { AdminContactMessage, PageMeta } from '@/lib/types';
import {
    contactMessageStatusLabel,
    contactMessageStatusStyle,
    formatDate,
} from '@/lib/utils';
import { show } from '@/routes/admin/contact-messages';

export default function ContactMessagesPage() {
    const { items, pagination, filters, unreadCount } = usePage<{
        items: AdminContactMessage[];
        pagination: PageMeta;
        filters: { search: string; status: string };
        unreadCount: number;
    }>().props;
    const list = useListFilters('/admin/contact-messages', filters);

    return (
        <AdminPage
            title="Contact Messages"
            description={`${unreadCount} unread`}
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search messages..."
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
                        className="sm:w-40"
                    >
                        <option value="all">All</option>
                        {Object.entries(contactMessageStatusLabel).map(
                            ([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ),
                        )}
                    </Select>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Table
                        headers={['From', 'Subject', 'Received', 'Status', '']}
                    >
                        {items.map((m) => (
                            <TableRow key={m.id}>
                                <TableCell>
                                    <div>
                                        <p className="text-sm font-medium">
                                            {m.name}
                                        </p>
                                        <p className="text-xs text-ink/50">
                                            {m.email}
                                        </p>
                                    </div>
                                </TableCell>
                                <TableCell className="text-sm">
                                    {m.subject}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(m.submittedAt)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={
                                            contactMessageStatusStyle[m.status]
                                        }
                                        labelMap={{
                                            [contactMessageStatusStyle[
                                                m.status
                                            ]]:
                                                contactMessageStatusLabel[
                                                    m.status
                                                ],
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={show.url(Number(m.id))}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    {items.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink/60">
                            No messages found.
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
