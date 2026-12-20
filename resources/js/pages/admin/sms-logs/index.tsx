import { Link, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import React from 'react';
import { Badge } from '@/components/snn/badge';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatDate } from '@/lib/utils';

type SmsLogRow = {
    id: string;
    recipient: string | null;
    to: string;
    event: string;
    body: string;
    driver: string;
    status: 'logged' | 'sent' | 'failed' | 'skipped';
    error: string | null;
    createdAt: string | null;
};

const statusVariant = {
    logged: 'info',
    sent: 'success',
    failed: 'error',
    skipped: 'warning',
} as const;

const eventLabel = (event: string) =>
    event.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

export default function SmsLogsPage() {
    const { items, pagination, filters, events, driver } = usePage<{
        items: SmsLogRow[];
        pagination: PageMeta;
        filters: { search: string; status: string; event: string };
        events: string[];
        driver: string;
    }>().props;
    const list = useListFilters('/admin/sms-logs', filters);

    return (
        <AdminPage
            title="SMS History"
            description="Every text message the system sends to members."
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'SMS History' },
            ]}
        >
            <Card className="mb-6">
                <CardContent className="text-sm">
                    {driver === 'log' ? (
                        <p className="text-ink/80">
                            <span className="font-semibold">Log mode.</span>{' '}
                            Messages are recorded here but{' '}
                            <span className="font-semibold">not sent</span> to
                            phones. Switch to Twilio in{' '}
                            <Link
                                href="/admin/settings/sms"
                                className="font-semibold underline"
                            >
                                SMS settings
                            </Link>{' '}
                            to send for real.
                        </p>
                    ) : (
                        <p className="text-ink/80">
                            <span className="font-semibold">Live mode</span> (
                            {driver}). Messages are sent to members' phones.{' '}
                            <Link
                                href="/admin/settings/sms"
                                className="font-semibold underline"
                            >
                                SMS settings
                            </Link>
                        </p>
                    )}
                </CardContent>
            </Card>

            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search by member, phone or text..."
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
                        <option value="all">All statuses</option>
                        <option value="logged">Logged</option>
                        <option value="sent">Sent</option>
                        <option value="failed">Failed</option>
                        <option value="skipped">Skipped</option>
                    </Select>
                    <Select
                        value={list.values.event}
                        onChange={(e) => list.update('event', e.target.value)}
                        className="sm:w-56"
                    >
                        <option value="all">All message types</option>
                        {events.map((event) => (
                            <option key={event} value={event}>
                                {eventLabel(event)}
                            </option>
                        ))}
                    </Select>
                </CardContent>
            </Card>

            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Member',
                            'Type',
                            'Message',
                            'Status',
                            'When',
                        ]}
                    >
                        {items.map((log) => (
                            <TableRow key={log.id}>
                                <TableCell>
                                    <p className="text-sm font-medium">
                                        {log.recipient ?? 'Unknown'}
                                    </p>
                                    <p className="text-xs text-ink/50">
                                        {log.to}
                                    </p>
                                </TableCell>
                                <TableCell className="text-sm">
                                    {eventLabel(log.event)}
                                </TableCell>
                                <TableCell className="max-w-md text-xs text-ink/80">
                                    {log.body}
                                </TableCell>
                                <TableCell>
                                    <Badge variant={statusVariant[log.status]}>
                                        {log.status}
                                    </Badge>
                                    {log.error && (
                                        <p className="mt-1 text-xs text-error">
                                            {log.error}
                                        </p>
                                    )}
                                </TableCell>
                                <TableCell className="text-xs whitespace-nowrap text-ink/60">
                                    {formatDate(log.createdAt)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    {items.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink/60">
                            No text messages yet.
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
