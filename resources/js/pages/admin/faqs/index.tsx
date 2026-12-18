import { router, usePage } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Badge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { Table, TableRow, TableCell } from '@/components/snn/table';
import type { AdminFaq } from '@/lib/types';
import { create, destroy, edit } from '@/routes/admin/faqs';

export default function AdminFaqsPage() {
    const { items } = usePage<{ items: AdminFaq[] }>().props;
    const [toDelete, setToDelete] = useState<AdminFaq | null>(null);

    return (
        <AdminPage
            title="FAQs"
            description={`${items.length} questions on the public FAQ page`}
            actions={
                <ButtonLink
                    href={create.url()}
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Add FAQ
                </ButtonLink>
            }
        >
            <Card>
                <CardContent>
                    <Table
                        headers={[
                            'Question',
                            'Category',
                            'Order',
                            'Visibility',
                            '',
                        ]}
                    >
                        {items.map((f) => (
                            <TableRow key={f.id}>
                                <TableCell className="max-w-md text-sm font-medium text-brand">
                                    {f.question}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {f.category}
                                </TableCell>
                                <TableCell className="text-sm">
                                    {f.sortOrder}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                        variant={
                                            f.isPublished
                                                ? 'success'
                                                : 'default'
                                        }
                                    >
                                        {f.isPublished ? 'Shown' : 'Hidden'}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                        <ButtonLink
                                            href={edit.url(f.id)}
                                            size="sm"
                                            variant="outline"
                                        >
                                            Edit
                                        </ButtonLink>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="text-error"
                                            onClick={() => setToDelete(f)}
                                            leftIcon={
                                                <Trash2 className="h-4 w-4" />
                                            }
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </Table>
                    {items.length === 0 && (
                        <p className="py-8 text-center text-sm text-ink/60">
                            No FAQs yet.
                        </p>
                    )}
                </CardContent>
            </Card>
            <ConfirmDialog
                open={toDelete !== null}
                onClose={() => setToDelete(null)}
                onConfirm={() => {
                    if (toDelete) {
                        router.delete(destroy.url(toDelete.id));
                    }

                    setToDelete(null);
                }}
                title="Remove this FAQ?"
                description="It disappears from the public FAQ page for good. Use Edit and untick “Show on the public FAQ page” to only hide it."
                confirmLabel="Delete"
                danger
            />
        </AdminPage>
    );
}
