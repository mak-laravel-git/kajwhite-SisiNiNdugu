import { Search } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { AnnouncementCard } from '@/components/public/announcement-card';
import { PublicLayout } from '@/components/public/public-layout';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import { Input } from '@/components/snn/input';
import { Pagination } from '@/components/snn/pagination';
import { useStore } from '@/lib/store';

const PAGE_SIZE = 9;

export default function AnnouncementsPage() {
    const { data } = useStore();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const published = useMemo(
        () => data.announcements.filter((a) => a.status === 'published'),
        [data.announcements],
    );

    const filtered = useMemo(() => {
        return published.filter((a) => {
            if (
                search &&
                !a.title.toLowerCase().includes(search.toLowerCase()) &&
                !a.deceasedName.toLowerCase().includes(search.toLowerCase())
            ) {
                return false;
            }

            return true;
        });
    }, [published, search]);

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    className="pl-10"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {paged.length > 0 ? (
                        <>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {paged.map((a) => (
                                    <AnnouncementCard
                                        key={a.id}
                                        announcement={a}
                                    />
                                ))}
                            </div>
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                totalItems={filtered.length}
                                pageSize={PAGE_SIZE}
                            />
                        </>
                    ) : (
                        <Card>
                            <EmptyState
                                title="No announcements found"
                                description="Try adjusting your search to see more announcements."
                            />
                        </Card>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
