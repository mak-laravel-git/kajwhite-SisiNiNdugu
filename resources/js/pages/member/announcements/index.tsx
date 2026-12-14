import { router, usePage } from '@inertiajs/react';
import { Megaphone, ArrowRight } from 'lucide-react';
import React from 'react';
import { AnnouncementPhoto } from '@/components/public/announcement-photo';
import { Card, CardContent } from '@/components/snn/card';
import { EmptyState } from '@/components/snn/empty-state';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import { Pagination } from '@/components/snn/pagination';
import type { PageMeta, PublishedAnnouncement } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function MemberAnnouncementsPage() {
    const { announcements, pagination } = usePage<{
        announcements: PublishedAnnouncement[];
        pagination: PageMeta;
    }>().props;

    return (
        <MemberPage
            title="Announcements"
            description="Death announcements from our community"
        >
            {announcements.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                    {announcements.map((a) => (
                        <Card
                            key={a.id}
                            className="transition-shadow hover:shadow-md"
                        >
                            <CardContent>
                                <div className="flex items-start gap-4">
                                    <AnnouncementPhoto
                                        name={a.deceasedName}
                                        photoUrl={a.photoUrl}
                                        className="h-14 w-14"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="mb-1 text-xs text-ink/60">
                                            {formatDate(a.publishedAt)}
                                        </p>
                                        <Link
                                            href={`/member/announcements/${a.id}`}
                                        >
                                            <h3 className="mb-1 text-sm font-semibold text-brand hover:underline">
                                                {a.title}
                                            </h3>
                                        </Link>
                                        <p className="line-clamp-2 text-xs text-ink/70">
                                            {a.description}
                                        </p>
                                        <Link
                                            href={`/member/announcements/${a.id}`}
                                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand transition-all hover:gap-2"
                                        >
                                            Read more{' '}
                                            <ArrowRight className="h-3 w-3" />
                                        </Link>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card>
                    <EmptyState
                        icon={<Megaphone className="h-6 w-6" />}
                        title="No announcements"
                        description="Announcements will appear here when published."
                    />
                </Card>
            )}
            <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.lastPage}
                onPageChange={(page) =>
                    router.get('/member/announcements', { page })
                }
                totalItems={pagination.total}
                pageSize={pagination.perPage}
            />
        </MemberPage>
    );
}
