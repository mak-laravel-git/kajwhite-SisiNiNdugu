import { usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import React from 'react';
import { AnnouncementCard } from '@/components/public/announcement-card';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input } from '@/components/snn/input';
import { Pagination } from '@/components/snn/pagination';
import { useListFilters } from '@/hooks/use-list-filters';
import type { PageMeta, PublishedAnnouncement } from '@/lib/types';

export default function AnnouncementsPage() {
    const { announcements, pagination, filters } = usePage<{
        announcements: PublishedAnnouncement[];
        pagination: PageMeta;
        filters: { search: string };
    }>().props;
    const list = useListFilters('/announcements', filters);

    return (
        <PublicLayout>
            <section className="bg-brand py-12 text-white md:py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <p className="text-sm font-semibold tracking-wider text-gold uppercase">
                        Announcements
                    </p>
                    <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                        In loving memory
                    </h1>
                    <p className="mt-2 max-w-2xl text-ivory/80">
                        Death announcements for members of our community and
                        their covered family members.
                    </p>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Card className="mb-6">
                        <CardContent>
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" />
                                <Input
                                    placeholder="Search announcements..."
                                    value={list.values.search}
                                    onChange={(e) =>
                                        list.update(
                                            'search',
                                            e.target.value,
                                            true,
                                        )
                                    }
                                    className="pl-10"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {announcements.length > 0 ? (
                        <>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {announcements.map((a) => (
                                    <AnnouncementCard
                                        key={a.id}
                                        announcement={a}
                                    />
                                ))}
                            </div>
                            <Pagination
                                currentPage={pagination.currentPage}
                                totalPages={pagination.lastPage}
                                onPageChange={list.goToPage}
                                totalItems={pagination.total}
                                pageSize={pagination.perPage}
                            />
                        </>
                    ) : (
                        <Card>
                            <EmptyState
                                title="No announcements found"
                                description={
                                    filters.search
                                        ? 'Try adjusting your search to see more announcements.'
                                        : 'Announcements will appear here when published.'
                                }
                            />
                        </Card>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
