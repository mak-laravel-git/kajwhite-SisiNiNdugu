import { router, usePage } from '@inertiajs/react';
import { Quote } from 'lucide-react';
import React from 'react';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Pagination } from '@/components/snn/pagination';
import { usePortalHome } from '@/hooks/use-portal-home';
import type { PageMeta, PublicTestimonial } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function TestimonialsPage() {
    const { isGuest, dashboardHref } = usePortalHome();
    const { testimonials, pagination } = usePage<{
        testimonials: PublicTestimonial[];
        pagination: PageMeta;
    }>().props;

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white md:py-16">
                <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                    <Quote className="mx-auto mb-3 h-10 w-10 text-gold" />
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        Testimonials
                    </p>
                    <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                        Words from our community
                    </h1>
                    <p className="mx-auto mt-2 max-w-2xl text-ivory/80">
                        Read what members of Sisi Ni Ndugu have to say about
                        their experience.
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {testimonials.length > 0 ? (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {testimonials.map((t) => (
                                <Card
                                    key={t.id}
                                    className="flex h-full flex-col"
                                >
                                    <CardContent className="flex flex-1 flex-col">
                                        <Quote className="mb-3 h-8 w-8 text-gold/40" />
                                        <p className="flex-1 text-sm leading-relaxed text-ink/80 italic">
                                            {t.content}
                                        </p>
                                        <div className="mt-4 flex items-center gap-3 border-t border-sage/70 pt-4">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage font-semibold text-brand">
                                                {t.authorName.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-brand">
                                                    {t.authorName}
                                                </p>
                                                <p className="text-xs text-ink/50">
                                                    SNN Member ·{' '}
                                                    {formatDate(t.publishedAt)}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <Card>
                            <EmptyState
                                title="No testimonials yet"
                                description="Member testimonials will appear here once approved."
                            />
                        </Card>
                    )}

                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.lastPage}
                        onPageChange={(page) =>
                            router.get('/testimonials', { page })
                        }
                    />

                    <div className="mt-10 rounded-lg bg-sage/30 p-8 text-center">
                        <h2 className="text-xl font-bold text-brand">
                            Share your story
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm text-ink/70">
                            Members can submit testimonials about their
                            experience with Sisi Ni Ndugu. Submitted
                            testimonials are reviewed by administrators before
                            being published.
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-3">
                            {isGuest ? (
                                <>
                                    <ButtonLink href="/login" variant="primary">
                                        Member Login
                                    </ButtonLink>
                                    <ButtonLink
                                        href="/register"
                                        variant="outline"
                                    >
                                        Become a Member
                                    </ButtonLink>
                                </>
                            ) : (
                                <ButtonLink
                                    href={dashboardHref}
                                    variant="primary"
                                >
                                    Go to Dashboard
                                </ButtonLink>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
