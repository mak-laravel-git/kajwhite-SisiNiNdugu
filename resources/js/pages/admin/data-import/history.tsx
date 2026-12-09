import { CheckCircle2 } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { formatDateTime } from '@/lib/utils';

export default function ImportHistoryPage() {
    // Simulated import history
    const history = [
        {
            id: 'imp-001',
            fileName: 'existing_members_2025.xlsx',
            records: 35,
            status: 'completed',
            importedAt: '2025-11-15T10:30:00Z',
            importedBy: 'Khadija Gibson-White',
        },
    ];

    return (
        <AdminPage
            title="Import History"
            description="Previous data imports"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Data Import', href: '/admin/data-import' },
                { label: 'History' },
            ]}
        >
            <Card>
                <CardContent>
                    {history.length > 0 ? (
                        <Table
                            headers={[
                                'File',
                                'Records',
                                'Status',
                                'Imported By',
                                'Date',
                                '',
                            ]}
                        >
                            {history.map((h) => (
                                <TableRow key={h.id}>
                                    <TableCell className="text-sm font-medium">
                                        {h.fileName}
                                    </TableCell>
                                    <TableCell>{h.records}</TableCell>
                                    <TableCell>
                                        <span className="inline-flex items-center gap-1 text-xs text-success">
                                            <CheckCircle2 className="h-3 w-3" />{' '}
                                            {h.status}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {h.importedBy}
                                    </TableCell>
                                    <TableCell className="text-xs text-ink/60">
                                        {formatDateTime(h.importedAt)}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-xs text-brand">
                                            View Details
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Table>
                    ) : (
                        <EmptyState
                            title="No imports yet"
                            description="Previous data imports will appear here."
                        />
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
