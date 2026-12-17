import { Link, useForm, usePage } from '@inertiajs/react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import React from 'react';
import {
    store,
    template,
    show,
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
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { formatDateTime } from '@/lib/utils';

type Batch = {
    id: string;
    fileName: string;
    status: 'previewed' | 'imported';
    totalRows: number;
    uploadedBy: string | null;
    createdAt: string | null;
    importedAt: string | null;
};

export default function MemberImportPage() {
    const { batches, maxRows } = usePage<{
        batches: Batch[];
        maxRows: number;
    }>().props;
    const form = useForm<{ file: File | null }>({ file: null });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(store.url());
    };

    return (
        <AdminPage
            title="Bulk Upload Members"
            description="Import existing members from an Excel or CSV file"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Members', href: '/admin/members' },
                { label: 'Bulk Upload' },
            ]}
            actions={
                <ButtonLink
                    href={template.url()}
                    external
                    variant="outline"
                    size="sm"
                    leftIcon={<Download className="h-4 w-4" />}
                >
                    Download template
                </ButtonLink>
            }
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Upload a file</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <label
                                htmlFor="member-import-file"
                                className="block cursor-pointer rounded-lg border-2 border-dashed border-sage p-8 text-center hover:bg-ivory/50"
                            >
                                <FileSpreadsheet className="mx-auto mb-2 h-10 w-10 text-brand/40" />
                                <p className="text-sm font-medium text-brand">
                                    {form.data.file
                                        ? form.data.file.name
                                        : 'Choose a .xlsx, .xls or .csv file'}
                                </p>
                                <p className="mt-1 text-xs text-ink/50">
                                    Up to 2 MB and {maxRows} rows. Nothing is
                                    imported until you confirm.
                                </p>
                                <input
                                    id="member-import-file"
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="sr-only"
                                    onChange={(e) =>
                                        form.setData(
                                            'file',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </label>
                            {form.errors.file && (
                                <p
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {form.errors.file}
                                </p>
                            )}
                            <Button
                                type="submit"
                                disabled={!form.data.file || form.processing}
                                leftIcon={<Upload className="h-4 w-4" />}
                            >
                                {form.processing
                                    ? 'Checking...'
                                    : 'Upload and check'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>How it works</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-ink/70">
                        <p>
                            1. Upload the file. Every row is checked, nobody is
                            created yet.
                        </p>
                        <p>
                            2. Review ready, duplicate and invalid rows. Fix
                            problems in the file and upload it again.
                        </p>
                        <p>
                            3. Confirm to add the ready rows as existing
                            members: approved and eligible, membership numbers
                            kept, no probation. Their first annual fee is due on
                            January 31.
                        </p>
                        <p>
                            4. Send activation emails when you are ready.
                            Importing never sends email.
                        </p>
                        <p className="text-xs text-ink/50">
                            Required columns: Membership #, First Name, Email. A
                            member without a valid email or with a taken number
                            is skipped and listed in the error report.
                        </p>
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Recent uploads</CardTitle>
                </CardHeader>
                <CardContent>
                    {batches.length === 0 ? (
                        <EmptyState
                            title="No uploads yet"
                            description="Uploaded files and their results appear here."
                        />
                    ) : (
                        <Table
                            headers={[
                                'File',
                                'Rows',
                                'Status',
                                'Uploaded by',
                                'Date',
                                '',
                            ]}
                        >
                            {batches.map((b) => (
                                <TableRow key={b.id}>
                                    <TableCell className="text-sm font-medium">
                                        {b.fileName}
                                    </TableCell>
                                    <TableCell>{b.totalRows}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                b.status === 'imported'
                                                    ? 'success'
                                                    : 'pending'
                                            }
                                        >
                                            {b.status === 'imported'
                                                ? 'Imported'
                                                : 'Awaiting confirmation'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {b.uploadedBy ?? '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {b.createdAt
                                            ? formatDateTime(b.createdAt)
                                            : '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Link
                                            href={show.url(Number(b.id))}
                                            className="text-xs text-brand hover:underline"
                                        >
                                            Open
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
