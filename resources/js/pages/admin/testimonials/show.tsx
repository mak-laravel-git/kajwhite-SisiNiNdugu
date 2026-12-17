import { router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, EyeOff, Trash2, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { ConfirmDialog, Modal } from '@/components/snn/modal';
import { AdminPage } from '@/components/snn/page';
import { formatDate, testimonialStatusLabel } from '@/lib/utils';
import {
    approve,
    destroy,
    hide,
    index,
    reject,
} from '@/routes/admin/testimonials';

type Props = {
    testimonial: {
        id: string;
        content: string;
        status: string;
        feedback: string | null;
        authorName: string;
        publicName: string;
        submittedAt: string | null;
    };
};

export default function AdminTestimonialDetailPage() {
    const { testimonial: t } = usePage<Props>().props;
    const [dialog, setDialog] = useState<'reject' | 'remove' | null>(null);
    const rejection = useForm({ feedback: '' });
    const id = Number(t.id);

    return (
        <AdminPage
            title="Review Testimonial"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Testimonials', href: index.url() },
                { label: 'Review' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Testimonial</CardTitle>
                        <StatusBadge
                            status={t.status}
                            labelMap={testimonialStatusLabel}
                        />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage font-semibold text-brand">
                                {t.authorName.charAt(0)}
                            </div>
                            <div>
                                <p className="font-semibold text-brand">
                                    {t.authorName}
                                </p>
                                <p className="text-xs text-ink/50">
                                    Submitted {formatDate(t.submittedAt)} ·
                                    Public name: {t.publicName}
                                </p>
                            </div>
                        </div>
                        <div className="rounded-md bg-sage/40 p-4">
                            <p className="text-sm leading-relaxed whitespace-pre-line text-ink/80 italic">
                                "{t.content}"
                            </p>
                        </div>
                        {t.feedback && (
                            <p className="text-sm text-ink/70">
                                Note to member: {t.feedback}
                            </p>
                        )}
                        <div className="flex flex-wrap gap-2 border-t border-sage/70 pt-4">
                            {t.status !== 'approved' && (
                                <Button
                                    onClick={() => router.post(approve.url(id))}
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    {t.status === 'hidden'
                                        ? 'Publish again'
                                        : 'Approve'}
                                </Button>
                            )}
                            {t.status === 'pending_review' && (
                                <Button
                                    variant="danger"
                                    onClick={() => setDialog('reject')}
                                    leftIcon={<XCircle className="h-4 w-4" />}
                                >
                                    Reject
                                </Button>
                            )}
                            {t.status === 'approved' && (
                                <Button
                                    variant="outline"
                                    onClick={() => router.post(hide.url(id))}
                                    leftIcon={<EyeOff className="h-4 w-4" />}
                                >
                                    Hide
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                onClick={() => setDialog('remove')}
                                leftIcon={<Trash2 className="h-4 w-4" />}
                            >
                                Remove
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <Modal
                open={dialog === 'reject'}
                onClose={() => setDialog(null)}
                title="Reject this testimonial?"
                description="The member is emailed. The note below is shown to them in their portal."
                size="sm"
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setDialog(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            disabled={rejection.processing}
                            onClick={() =>
                                rejection.post(reject.url(id), {
                                    onSuccess: () => setDialog(null),
                                })
                            }
                        >
                            Reject
                        </Button>
                    </>
                }
            >
                <Textarea
                    label="Note to member (optional)"
                    value={rejection.data.feedback}
                    onChange={(e) =>
                        rejection.setData('feedback', e.target.value)
                    }
                    error={rejection.errors.feedback}
                />
            </Modal>
            <ConfirmDialog
                open={dialog === 'remove'}
                onClose={() => setDialog(null)}
                onConfirm={() => router.delete(destroy.url(id))}
                title="Remove this testimonial?"
                description="It is deleted for good. Use Hide to only take it off the website."
                confirmLabel="Remove"
                danger
            />
        </AdminPage>
    );
}
