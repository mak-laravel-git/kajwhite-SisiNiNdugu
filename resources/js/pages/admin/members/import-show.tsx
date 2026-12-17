import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, Download, Mail } from 'lucide-react';
import React, { useState } from 'react';
import {
    activation,
    confirm,
    errors as errorsDownload,
} from '@/actions/App/Http/Controllers/Admin/MemberImportController';
import { Badge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

type RowStatus = 'ready' | 'duplicate' | 'invalid' | 'imported';

type Props = {
    batch: {
        id: string;
        fileName: string;
        status: 'previewed' | 'imported';
        totalRows: number;
        uploadedBy: string | null;
        createdAt: string | null;
        importedAt: string | null;
    };
    counts: {
        total: number;
        ready: number;
        duplicate: number;
        invalid: number;
        imported: number;
        awaitingActivation: number;
    };
    columns: string[];
    items: {
        id: string;
        rowNumber: number;
        status: RowStatus;
        membershipNumber: number | null;
        name: string | null;
        email: string | null;
        errors: string[];
        notes: string[];
    }[];
    pagination: PageMeta;
    filters: { status: string };
};

const STATUS: Record<
    RowStatus,
    { label: string; variant: 'success' | 'warning' | 'error' | 'info' }
> = {
    ready: { label: 'Ready', variant: 'info' },
    imported: { label: 'Imported', variant: 'success' },
    duplicate: { label: 'Duplicate', variant: 'warning' },
    invalid: { label: 'Invalid', variant: 'error' },
};

const COLUMN_LABELS: Record<string, string> = {
    timestamp: 'Timestamp',
    membership_number: 'Membership #',
    first_name: 'First name',
    last_name: 'Last name',
    full_name: 'Full name',
    address: 'City & state',
    phone: 'Phone',
    email: 'Email',
    next_of_kin: 'Next of kin',
    spouse: 'Spouse',
    children: 'Children',
    father: 'Father',
    mother: 'Mother',
    brothers: 'Brothers',
    sisters: 'Sisters',
    total: 'Total contribution',
};

export default function MemberImportShowPage() {
    const { batch, counts, columns, items, pagination, filters } =
        usePage<Props>().props;
    const list = useListFilters(`/admin/members/import/${batch.id}`, filters);
    const [busy, setBusy] = useState<'confirm' | 'activation' | null>(null);
    const imported = batch.status === 'imported';

    const post = (kind: 'confirm' | 'activation', url: string) =>
        router.post(
            url,
            {},
            {
                preserveScroll: true,
                onStart: () => setBusy(kind),
                onFinish: () => setBusy(null),
            },
        );

    return (
        <AdminPage
            title={batch.fileName}
            description={`${batch.totalRows} rows · uploaded${batch.uploadedBy ? ` by ${batch.uploadedBy}` : ''}${batch.createdAt ? ` on ${formatDateTime(batch.createdAt)}` : ''}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Members', href: '/admin/members' },
                { label: 'Bulk Upload', href: '/admin/members/import' },
                { label: batch.fileName },
            ]}
            actions={
                counts.duplicate + counts.invalid > 0 ? (
                    <ButtonLink
                        href={errorsDownload.url(Number(batch.id))}
                        external
                        variant="outline"
                        size="sm"
                        leftIcon={<Download className="h-4 w-4" />}
                    >
                        Download error report
                    </ButtonLink>
                ) : undefined
            }
        >
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard
                    label={imported ? 'Imported' : 'Ready to import'}
                    value={imported ? counts.imported : counts.ready}
                    accent="success"
                />
                <StatCard
                    label="Duplicates"
                    value={counts.duplicate}
                    accent={counts.duplicate > 0 ? 'warning' : 'brand'}
                />
                <StatCard
                    label="Invalid"
                    value={counts.invalid}
                    accent={counts.invalid > 0 ? 'error' : 'brand'}
                />
                <StatCard label="Total rows" value={counts.total} />
            </div>

            <Card className="mb-6">
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                    {!imported ? (
                        <>
                            <p className="max-w-xl text-sm text-ink/70">
                                {counts.ready > 0
                                    ? `${counts.ready} members will be added as existing members: approved and eligible, membership numbers kept, no probation. Their first annual fee is due on January 31. No email is sent.`
                                    : 'There is nothing to import. Fix the rows below in your file and upload it again.'}
                            </p>
                            <Button
                                onClick={() =>
                                    post(
                                        'confirm',
                                        confirm.url(Number(batch.id)),
                                    )
                                }
                                disabled={counts.ready === 0 || busy !== null}
                                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                            >
                                {busy === 'confirm'
                                    ? 'Importing...'
                                    : `Import ${counts.ready} members`}
                            </Button>
                        </>
                    ) : (
                        <>
                            <p className="max-w-xl text-sm text-ink/70">
                                {counts.awaitingActivation > 0
                                    ? `${counts.awaitingActivation} imported members have not received an activation email. They cannot sign in until they set a password.`
                                    : 'Every imported member has been sent an activation email.'}
                            </p>
                            <Button
                                onClick={() =>
                                    post(
                                        'activation',
                                        activation.url(Number(batch.id)),
                                    )
                                }
                                disabled={
                                    counts.awaitingActivation === 0 ||
                                    busy !== null
                                }
                                leftIcon={<Mail className="h-4 w-4" />}
                            >
                                {busy === 'activation'
                                    ? 'Queueing...'
                                    : `Send ${counts.awaitingActivation} activation emails`}
                            </Button>
                        </>
                    )}
                </CardContent>
            </Card>

            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Detected columns</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {columns.map((c) => (
                        <Badge key={c}>{COLUMN_LABELS[c] ?? c}</Badge>
                    ))}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Rows</CardTitle>
                    <div className="w-44">
                        <Select
                            label="Show"
                            value={list.values.status}
                            onChange={(e) =>
                                list.update('status', e.target.value)
                            }
                        >
                            <option value="all">All rows</option>
                            <option value="ready">Ready</option>
                            <option value="imported">Imported</option>
                            <option value="duplicate">Duplicates</option>
                            <option value="invalid">Invalid</option>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    {items.length === 0 ? (
                        <EmptyState
                            title="No rows"
                            description="No rows match this filter."
                        />
                    ) : (
                        <Table
                            headers={[
                                'Row',
                                'Membership #',
                                'Name',
                                'Email',
                                'Status',
                                'Details',
                            ]}
                        >
                            {items.map((row) => (
                                <TableRow key={row.id}>
                                    <TableCell>{row.rowNumber}</TableCell>
                                    <TableCell>
                                        {row.membershipNumber ?? '—'}
                                    </TableCell>
                                    <TableCell className="text-sm font-medium">
                                        {row.name || '—'}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {row.email ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={STATUS[row.status].variant}
                                        >
                                            {STATUS[row.status].label}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/70">
                                        {row.errors.map((e) => (
                                            <p key={e} className="text-error">
                                                {e}
                                            </p>
                                        ))}
                                        {row.notes.map((n) => (
                                            <p key={n} className="text-ink/50">
                                                {n}
                                            </p>
                                        ))}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    )}
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.lastPage}
                        onPageChange={list.goToPage}
                        totalItems={pagination.total}
                        pageSize={pagination.perPage}
                    />
                </CardContent>
            </Card>
        </AdminPage>
    );
}
