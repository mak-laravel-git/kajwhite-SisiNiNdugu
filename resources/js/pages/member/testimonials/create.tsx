import { useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import React from 'react';
import { Button, ButtonLink } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import { index, store, update } from '@/routes/member/testimonials';

type Props = {
    testimonial: { id: string; content: string } | null;
};

const MIN_LENGTH = 20;
const MAX_LENGTH = 1000;

/** Also used to edit a testimonial that is still waiting for review. */
export default function CreateTestimonialPage() {
    const { testimonial } = usePage<Props>().props;
    const form = useForm({ content: testimonial?.content ?? '' });
    const title = testimonial ? 'Edit Testimonial' : 'Write a Testimonial';

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (testimonial) {
            form.put(update.url(Number(testimonial.id)));
        } else {
            form.post(store.url());
        }
    };

    return (
        <MemberPage
            title={title}
            description="Share your experience with the SNN community"
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Testimonials', href: index.url() },
                { label: testimonial ? 'Edit' : 'New' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Your Testimonial</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <Textarea
                                label="Testimonial"
                                required
                                rows={6}
                                maxLength={MAX_LENGTH}
                                value={form.data.content}
                                onChange={(e) =>
                                    form.setData('content', e.target.value)
                                }
                                error={form.errors.content}
                                hint={`${form.data.content.length}/${MAX_LENGTH} characters (at least ${MIN_LENGTH})`}
                                placeholder="Share your experience with Sisi Ni Ndugu..."
                            />
                            <div className="rounded-md bg-sage/40 p-3">
                                <p className="text-xs text-ink/70">
                                    An administrator reviews your testimonial
                                    before it is published on the public
                                    website. It appears with your first name and
                                    last initial, for example "Amina H.".
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-sage/70 pt-4">
                                <ButtonLink
                                    href={index.url()}
                                    variant="outline"
                                >
                                    Cancel
                                </ButtonLink>
                                <Button
                                    type="submit"
                                    disabled={
                                        form.processing ||
                                        form.data.content.trim().length <
                                            MIN_LENGTH
                                    }
                                    leftIcon={<Send className="h-4 w-4" />}
                                >
                                    {testimonial
                                        ? 'Save changes'
                                        : 'Submit Testimonial'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
