import { router, usePage } from '@inertiajs/react';
import { MessageSquare, Plus } from 'lucide-react';
import React, { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { ConfirmDialog } from '@/components/snn/modal';
import { MemberPage } from '@/components/snn/page';
import { formatDate, testimonialStatusLabel } from '@/lib/utils';
import { create, destroy, edit } from '@/routes/member/testimonials';

type Props = {
    testimonials: {
        id: string;
        content: string;
        status: string;
        feedback: string | null;
        submittedAt: string | null;
    }[];
    blockedReason: string | null;
};

export default function MemberTestimonialsPage() {
    const { testimonials, blockedReason } = usePage<Props>().props;
    const [deleting, setDeleting] = useState<string | null>(null);

    const writeButton = blockedReason ? undefined : (
        <ButtonLink
            href={create.url()}
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
        >
            Write a Testimonial
        </ButtonLink>
    );

    return (
        <MemberPage
            title="My Testimonials"
            description="Testimonials you have submitted"
            actions={writeButton}
        >
            {blockedReason && (
                <p className="mb-4 rounded-md bg-sage/40 p-3 text-sm text-ink/70">
                    {blockedReason}
                </p>
            )}
            {testimonials.length > 0 ? (
                <div className="space-y-3">
                    {testimonials.map((t) => (
                        <Card key={t.id}>
                            <CardContent>
                                <div className="mb-2 flex items-start justify-between gap-3">
                                    <StatusBadge
                                        status={t.status}
                                        labelMap={testimonialStatusLabel}
                                    />
                                    <span className="text-xs text-ink/50">
                                        {formatDate(t.submittedAt)}
                                    </span>
                                </div>
                                <p className="text-sm leading-relaxed whitespace-pre-line text-ink/80 italic">
                                    "{t.content}"
                                </p>
                                {t.status === 'rejected' && t.feedback && (
                                    <p className="mt-2 text-xs text-error">
                                        Admin feedback: {t.feedback}
                                    </p>
                                )}
                                {t.status === 'pending_review' && (
                                    <div className="mt-3 flex justify-end gap-2">
                                        <ButtonLink
                                            href={edit.url(Number(t.id))}
                                            size="sm"
                                            variant="outline"
                                        >
                                            Edit
                                        </ButtonLink>
                                        <Button
                                            size="sm"
                                            variant="danger"
                                            onClick={() => setDeleting(t.id)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card>
                    <EmptyState
                        icon={<MessageSquare className="h-6 w-6" />}
                        title="No testimonials yet"
                        description="Share your experience with the SNN community."
                        action={writeButton}
                    />
                </Card>
            )}
            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (deleting !== null) {
                        router.delete(destroy.url(Number(deleting)));
                    }
                }}
                title="Delete this testimonial?"
                description="It has not been reviewed yet and will be deleted for good."
                confirmLabel="Delete"
                danger
            />
        </MemberPage>
    );
}
