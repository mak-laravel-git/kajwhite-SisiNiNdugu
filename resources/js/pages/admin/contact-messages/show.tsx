import { Send, ArrowLeft } from 'lucide-react';
import React, { useState } from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { useParams } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';
import { formatDateTime } from '@/lib/utils';

export default function ContactMessageDetailPage() {
    const params = useParams();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const m = data.contactMessages.find((msg) => msg.id === params.id);
    const [reply, setReply] = useState(m?.adminReply ?? '');

    if (!m) {
        return (
            <AdminPage title="Not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/contact-messages"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const handleReply = () => {
        dispatch({
            type: 'UPDATE_CONTACT_MESSAGE',
            message: { ...m, read: true, adminReply: reply },
        });
        toast.success(
            'Reply saved (simulated)',
            'In production, this would email the contact.',
        );
    };

    return (
        <AdminPage
            title="Contact Message"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Contact Messages', href: '/admin/contact-messages' },
                { label: 'Details' },
            ]}
            actions={
                <ButtonLink
                    href="/admin/contact-messages"
                    variant="outline"
                    size="sm"
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                    Back
                </ButtonLink>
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
                                <p className="font-medium">{m.email}</p>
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
                            <p className="whitespace-pre-line text-ink/80">
                                {m.message}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Admin Reply</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Textarea
                            label="Reply (simulated)"
                            rows={4}
                            value={reply}
                            onChange={(e) => setReply(e.target.value)}
                            placeholder="Type your reply..."
                        />
                        <div className="flex justify-end">
                            <Button
                                onClick={handleReply}
                                leftIcon={<Send className="h-4 w-4" />}
                            >
                                Save Reply
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
