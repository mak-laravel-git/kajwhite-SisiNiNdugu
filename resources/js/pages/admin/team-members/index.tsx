import { usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import React from 'react';
import { Badge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import type { AdminTeamMember } from '@/lib/types';
import { create, edit, show } from '@/routes/admin/team-members';

export default function AdminTeamMembersPage() {
    const { items } = usePage<{ items: AdminTeamMember[] }>().props;

    return (
        <AdminPage
            title="Team Members"
            description="Founders and Community Member Support shown on the public About Us page"
            actions={
                <ButtonLink
                    href={create.url()}
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Add Team Member
                </ButtonLink>
            }
        >
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Name',
                            'Section',
                            'Order',
                            'Profile',
                            'Visibility',
                            '',
                        ]}
                    >
                        {items.map((m) => (
                            <TableRow key={m.id}>
                                <TableCell className="text-sm font-medium text-brand">
                                    {m.name}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {m.sectionLabel}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {m.sortOrder}
                                </TableCell>
                                <TableCell className="text-xs text-ink/60">
                                    {m.bio
                                        ? 'Biography added'
                                        : 'Name card only'}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                        variant={
                                            m.isPublished
                                                ? 'success'
                                                : 'default'
                                        }
                                    >
                                        {m.isPublished ? 'Shown' : 'Hidden'}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                        <ButtonLink
                                            href={show.url(m.slug)}
                                            size="sm"
                                            variant="outline"
                                        >
                                            View
                                        </ButtonLink>
                                        <ButtonLink
                                            href={edit.url(m.slug)}
                                            size="sm"
                                            variant="outline"
                                        >
                                            Edit
                                        </ButtonLink>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    {items.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink/60">
                            No team members yet.
                        </p>
                    )}
                </CardContent>
            </Card>
        </AdminPage>
    );
}
