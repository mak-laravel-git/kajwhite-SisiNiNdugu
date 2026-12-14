import { useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select, Textarea } from '@/components/snn/input';
import { ConfirmDialog } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { store } from '@/routes/admin/email-notifications/compose';

export default function ComposeEmailPage() {
    const { groups } = usePage<{
        groups: { value: string; label: string; count: number }[];
    }>().props;
    const form = useForm({ group: 'all_members', subject: '', body: '' });
    const [confirmOpen, setConfirmOpen] = useState(false);
    const group = groups.find((g) => g.value === form.data.group);
    const count = group?.count ?? 0;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setConfirmOpen(true);
    };

    return (
        <AdminPage
            title="Compose Email"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Email', href: '/admin/email-notifications' },
                { label: 'Compose' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>New Email</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Select
                                label="Recipient Group"
                                value={form.data.group}
                                onChange={(e) =>
                                    form.setData('group', e.target.value)
                                }
                                error={form.errors.group}
                            >
                                {groups.map((g) => (
                                    <option key={g.value} value={g.value}>
                                        {`${g.label} (${g.count})`}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                label="Subject"
                                required
                                maxLength={150}
                                value={form.data.subject}
                                onChange={(e) =>
                                    form.setData('subject', e.target.value)
                                }
                                error={form.errors.subject}
                            />
                            <Textarea
                                label="Message"
                                required
                                rows={8}
                                value={form.data.body}
                                onChange={(e) =>
                                    form.setData('body', e.target.value)
                                }
                                error={form.errors.body}
                                hint="Sent as plain text, starting with “Hello” and the recipient’s name."
                            />
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href="/admin/email-notifications"
                                    variant="outline"
                                >
                                    Cancel
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={form.processing || count === 0}
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    Send Email
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => form.post(store.url())}
                title="Send this email?"
                description={`“${form.data.subject}” will be sent to ${count} ${count === 1 ? 'person' : 'people'}. This cannot be undone.`}
                confirmLabel="Send"
            />
        </AdminPage>
    );
}
