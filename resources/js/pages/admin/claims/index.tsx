import { Plus, Search } from 'lucide-react';
import React, { useMemo } from 'react';
import { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import { formatDate, claimStatusLabel } from '@/lib/utils';

export default function AdminClaimsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');

    const claims = useMemo(() => {
        return data.claims
            .map((c) => ({
                ...c,
                member: data.members.find((m) => m.id === c.memberId),
            }))
            .filter((c) => {
                if (status !== 'all' && c.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !c.deceasedName
                        .toLowerCase()
                        .includes(search.toLowerCase()) &&
                    !c.member?.fullName
                        .toLowerCase()
                        .includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }, [data.claims, data.members, search, status]);

    return (
        <AdminPage
            title="Bereavement Claims"
            description={`${data.claims.length} total claims`}
            actions={
                <ButtonLink
                    href="/admin/claims/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Create Claim
                </ButtonLink>
            }
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search claims..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="all">All Statuses</option>
                        {Object.entries(claimStatusLabel).map(([v, l]) => (
                            <option key={v} value={v}>
                                {l}
                            </option>
                        ))}
                    </Select>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Reference',
                            'Member',
                            'Deceased',
                            'Relationship',
                            'Submitted',
                            'Status',
                            '',
                        ]}
                    >
                        {claims.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="font-mono text-xs text-brand">
                                    {c.claimReference}
                                </TableCell>
                                <TableCell className="text-sm font-medium">
                                    {c.member?.fullName}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {c.deceasedName}
                                </TableCell>
                                <TableCell className="text-xs capitalize">
                                    {c.relationship}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {formatDate(c.submittedAt)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={c.status}
                                        labelMap={claimStatusLabel}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/claims/${c.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Review
                                    </ButtonLink>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                </CardContent>
            </Card>
        </AdminPage>
    );
}
