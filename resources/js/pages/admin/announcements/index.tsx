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
import { formatDate, announcementStatusLabel } from '@/lib/utils';

export default function AdminAnnouncementsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');

    const items = useMemo(() => {
        return data.announcements
            .filter((a) => {
                if (status !== 'all' && a.status !== status) {
                    return false;
                }

                if (
                    search &&
                    !a.title.toLowerCase().includes(search.toLowerCase()) &&
                    !a.deceasedName.toLowerCase().includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));
    }, [data.announcements, search, status]);

    return (
        <AdminPage
            title="Death Announcements"
            description={`${data.announcements.length} announcements`}
            actions={
                <ButtonLink
                    href="/admin/announcements/create"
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
                                    {formatDate(a.publicationDate)}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge
                                        status={a.status}
                                        labelMap={announcementStatusLabel}
                                    />
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/announcements/${a.id}/edit`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Edit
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
