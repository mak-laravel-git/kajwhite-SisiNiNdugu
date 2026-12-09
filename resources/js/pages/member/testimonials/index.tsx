import { Plus, MessageSquare } from 'lucide-react';
import React, { useMemo } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { MemberPage } from '@/components/snn/page';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDate, testimonialStatusLabel } from '@/lib/utils';

export default function MemberTestimonialsPage() {
    const { user } = useAuth();
    const { data } = useStore();
    const member = user?.memberId
        ? data.members.find((m) => m.id === user.memberId)
        : null;

    const myTestimonials = useMemo(() => {
        if (!member) {
            return [];
        }

        return data.testimonials
            .filter((t) => t.memberId === member.id)
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }, [data.testimonials, member]);

    if (!member) {
        return null;
    }

    return (
        <MemberPage
            title="My Testimonials"
            description="Testimonials you have submitted"
            actions={
                <ButtonLink
                    href="/member/testimonials/create"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                >
                    Write a Testimonial
                </ButtonLink>
            }
        >
            {myTestimonials.length > 0 ? (
                <div className="space-y-3">
                    {myTestimonials.map((t) => (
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
                                <p className="text-sm leading-relaxed text-ink/80 italic">
                                    "{t.content}"
                                </p>
                                {t.status === 'rejected' && t.adminNotes && (
                                    <p className="mt-2 text-xs text-error">
                                        Admin feedback: {t.adminNotes}
                                    </p>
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
                        action={
                            <ButtonLink
                                href="/member/testimonials/create"
                                leftIcon={<Plus className="h-4 w-4" />}
                            >
                                Write a Testimonial
                            </ButtonLink>
                        }
                    />
                </Card>
            )}
        </MemberPage>
    );
}
