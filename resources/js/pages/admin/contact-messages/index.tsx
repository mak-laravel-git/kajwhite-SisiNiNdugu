import { Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import { useStore } from '@/lib/store';
import { formatDate } from '@/lib/utils';

export default function ContactMessagesPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');

    const messages = useMemo(() => {
        return data.contactMessages
            .filter((m) => {
                if (filter === 'unread' && m.read) {
                    return false;
                }

                if (filter === 'read' && !m.read) {
                    return false;
                }

                if (
                    search &&
                    !m.name.toLowerCase().includes(search.toLowerCase()) &&
                    !m.subject.toLowerCase().includes(search.toLowerCase())
                ) {
                    return false;
                }

                return true;
            })
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }, [data.contactMessages, search, filter]);

    return (
        <AdminPage
            title="Contact Messages"
            description={`${data.contactMessages.filter((m) => !m.read).length} unread`}
        >
            <Card className="mb-6">
                <CardContent className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                        <Input
                            placeholder="Search messages..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="sm:w-40"
                    >
                        <option value="all">All</option>
                        <option value="unread">Unread</option>
                        <option value="read">Read</option>
                    </Select>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Table
                        headers={['From', 'Subject', 'Received', 'Status', '']}
                    >
                        {messages.map((m) => (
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
                                    {m.read ? (
                                        <StatusBadge
                                            status="approved"
                                            labelMap={{ approved: 'Read' }}
                                        />
                                    ) : (
                                        <StatusBadge
                                            status="pending_approval"
                                            labelMap={{
                                                pending_approval: 'Unread',
                                            }}
                                        />
                                    )}
                                </TableCell>
                                <TableCell>
                                    <ButtonLink
                                        href={`/admin/contact-messages/${m.id}`}
                                        size="sm"
                                        variant="outline"
                                    >
                                        View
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
