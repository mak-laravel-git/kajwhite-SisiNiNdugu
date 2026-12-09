import { CheckCircle2, XCircle, Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { StatusBadge } from '@/components/snn/badge';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { useParams, useRouter } from '@/components/snn/navigation';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { formatDate, testimonialStatusLabel, generateId } from '@/lib/utils';

export default function AdminTestimonialDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const { data, dispatch } = useStore();
    const toast = useToast();
    const t = data.testimonials.find((tt) => tt.id === params.id);
    const [notes, setNotes] = useState(t?.adminNotes ?? '');

    if (!t) {
        return (
            <AdminPage title="Not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/admin/testimonials"
                            variant="outline"
                        >
                            Back
                        </ButtonLink>
                    </CardContent>
                </Card>
            </AdminPage>
        );
    }

    const update = (status: any, msg: string) => {
        const now = new Date().toISOString();
        dispatch({
            type: 'UPDATE_TESTIMONIAL',
            testimonial: { ...t, status, adminNotes: notes || t.adminNotes },
        });
        dispatch({
            type: 'ADD_ADMIN_ACTIVITY',
            activity: {
                id: generateId('aa'),
                adminId: user!.id,
                adminName: user!.name,
                action: msg,
                target: `Testimonial by ${t.authorName}`,
                timestamp: now,
            },
        });
        toast.success(msg);
        router.push('/admin/testimonials');
    };

    return (
        <AdminPage
            title="Review Testimonial"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Testimonials', href: '/admin/testimonials' },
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
                                    Submitted {formatDate(t.submittedAt)}
                                </p>
                            </div>
                        </div>
                        <div className="rounded-md bg-sage/40 p-4">
                            <p className="text-sm leading-relaxed text-ink/80 italic">
                                "{t.content}"
                            </p>
                        </div>
                        <Textarea
                            label="Admin Notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Internal notes or feedback for the member..."
                        />
                        <div className="flex flex-wrap gap-2 border-t border-sage/70 pt-4">
                            {t.status !== 'approved' && (
                                <Button
                                    onClick={() =>
                                        update(
                                            'approved',
                                            'Testimonial approved',
                                        )
                                    }
                                    leftIcon={
                                        <CheckCircle2 className="h-4 w-4" />
                                    }
                                >
                                    Approve
                                </Button>
                            )}
                            {t.status !== 'rejected' && (
                                <Button
                                    onClick={() =>
                                        update(
                                            'rejected',
                                            'Testimonial rejected',
                                        )
                                    }
                                    variant="danger"
                                    leftIcon={<XCircle className="h-4 w-4" />}
                                >
                                    Reject
                                </Button>
                            )}
                            {t.status !== 'hidden' && (
                                <Button
                                    onClick={() =>
                                        update('hidden', 'Testimonial hidden')
                                    }
                                    variant="outline"
                                    leftIcon={<EyeOff className="h-4 w-4" />}
                                >
                                    Hide
                                </Button>
                            )}
                            {t.status === 'hidden' && (
                                <Button
                                    onClick={() =>
                                        update(
                                            'approved',
                                            'Testimonial published',
                                        )
                                    }
                                    variant="outline"
                                    leftIcon={<Eye className="h-4 w-4" />}
                                >
                                    Publish
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
