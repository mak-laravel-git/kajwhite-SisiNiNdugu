import { Download, Printer } from 'lucide-react';
import React from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { StatCard } from '@/components/snn/stat-card';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useToast } from '@/components/snn/toast';

export function ReportShell({
    title,
    description,
    stats,
    tableHeaders,
    tableRows,
    children,
}: {
    title: string;
    description: string;
    stats: { label: string; value: string | number; icon: any; accent?: any }[];
    tableHeaders: string[];
    tableRows: React.ReactNode[][];
    children?: React.ReactNode;
}) {
    const toast = useToast();

    const exportCsv = () => {
        const headers = tableHeaders;
        const rows = tableRows.map((r) =>
            r.map((cell) => {
                if (
                    cell === null ||
                    cell === undefined ||
                    typeof cell === 'object'
                ) {
                    return '';
                }

                const value = String(cell);

                // Stop spreadsheet apps running a value as a formula.
                return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
            }),
        );
        const csv = [headers, ...rows]
            .map((r) =>
                r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
            )
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `snn-${title.toLowerCase().replace(/\s+/g, '-')}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Export complete', 'CSV file downloaded.');
    };

    return (
        <AdminPage
            title={title}
            description={description}
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Reports', href: '/admin/reports' },
                { label: title },
            ]}
            actions={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.print()}
                        leftIcon={<Printer className="h-4 w-4" />}
                    >
                        Print
                    </Button>
                    <Button
                        size="sm"
                        onClick={exportCsv}
                        leftIcon={<Download className="h-4 w-4" />}
                    >
                        Export CSV
                    </Button>
                </>
            }
        >
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {stats.map((s, i) => (
                    <StatCard
                        key={i}
                        label={s.label}
                        value={s.value}
                        icon={s.icon}
                        accent={s.accent ?? 'brand'}
                    />
                ))}
            </div>
            {children}
            <Card>
                <CardHeader>
                    <CardTitle>Detailed Records</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table headers={tableHeaders}>
                        {tableRows.map((row, i) => (
                            <TableRow key={i}>
                                {row.map((cell, j) => (
                                    <TableCell key={j}>{cell}</TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </Table>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
