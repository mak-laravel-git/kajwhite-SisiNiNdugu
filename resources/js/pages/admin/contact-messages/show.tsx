import { router, useForm, usePage } from '@inertiajs/react';
import { Send, ArrowLeft, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import type { AdminContactMessage } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';
import { destroy, index, reply } from '@/routes/admin/contact-messages';

export default function ContactMessageDetailPage() {
    const { contactMessage: m } = usePage<{
        contactMessage: AdminContactMessage;
    }>().props;
    const form = useForm({ reply: '' });
    const [deleteOpen, setDeleteOpen] = useState(false);
    const id = Number(m.id);

    const handleReply = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(reply.url(id), { preserveScroll: true });
    };

    return (
        <AdminPage
            title="Contact Message"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Contact Messages', href: index.url() },
                { label: 'Details' },
            ]}
            actions={
                <>
                    <ButtonLink
                        href={index.url()}
                        variant="outline"
                        size="sm"
                        leftIcon={<ArrowLeft className="h-4 w-4" />}
                    >
                        Back
                    </ButtonLink>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteOpen(true)}
                        leftIcon={<Trash2 className="h-4 w-4" />}
                    >
                        Delete
                    </Button>
                </>
            }
        >
            <div className="max-w-2xl space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Message</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-ink/50">From</p>
                                <p className="font-medium">{m.name}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink/50">Email</p>
                                <p className="font-medium break-all">
                                    {m.email}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-ink/50">Phone</p>
                                <p className="font-medium">{m.phone || '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-ink/50">Received</p>
                                <p className="font-medium">
                                    {formatDateTime(m.submittedAt)}
                                </p>
                            </div>
                        </div>
                        <div className="border-t border-sage/70 pt-3">
                            <p className="mb-1 text-xs text-ink/50">Subject</p>
                            <p className="font-medium text-brand">
                                {m.subject}
                            </p>
                        </div>
                        <div>
                            <p className="mb-1 text-xs text-ink/50">Message</p>
                            <p className="break-words whitespace-pre-line text-ink/80">
                                {m.message}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Admin Reply</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {m.repliedAt ? (
                            <div className="space-y-2 text-sm">
                                <p className="text-xs text-ink/50">
                                    Sent {formatDateTime(m.repliedAt)}
                                    {m.repliedBy ? ` by ${m.repliedBy}` : ''}
                                </p>
                                <p className="break-words whitespace-pre-line text-ink/80">
                                    {m.reply}
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleReply} className="space-y-3">
                                <Textarea
                                    label="Reply"
                                    rows={5}
                                    maxLength={5000}
                                    value={form.data.reply}
                                    onChange={(e) =>
                                        form.setData('reply', e.target.value)
                                    }
                                    error={form.errors.reply}
                                    hint={`Emailed to ${m.email}. You can send one reply.`}
                                    placeholder="Type your reply..."
                                />
                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        disabled={
                                            form.processing ||
                                            !form.data.reply.trim()
                                        }
                                        leftIcon={<Send className="h-4 w-4" />}
                                    >
                                        Send Reply
                                    </Button>
                                </div>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
            <ConfirmDialog
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
                onConfirm={() => router.delete(destroy.url(id))}
                title="Delete this message?"
                description="It is removed for good and cannot be recovered."
                confirmLabel="Delete"
                danger
            />
        </AdminPage>
    );
}
