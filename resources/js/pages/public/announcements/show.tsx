import { usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, Clock, FileText } from 'lucide-react';
import React from 'react';
import { AnnouncementPhoto } from '@/components/public/announcement-photo';
import { PublicLayout } from '@/components/public/public-layout';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { usePortalHome } from '@/hooks/use-portal-home';
import type { PublishedAnnouncement } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { edit } from '@/routes/admin/announcements';

export default function AnnouncementDetailPage() {
    const { isGuest, dashboardHref } = usePortalHome();
    const { announcement, preview } = usePage<{
        announcement: PublishedAnnouncement;
        preview: boolean;
    }>().props;
    const { campaign } = announcement;

    return (
        <PublicLayout>
            {preview && (
                <div className="bg-pending-soft px-4 py-3 text-center text-sm text-pending">
                    Preview. Only administrators can see this page until it is
                    published.{' '}
                    <Link
                        href={edit.url(Number(announcement.id))}
                        className="font-semibold underline"
                    >
                        Back to editing
                    </Link>
                </div>
            )}
            <section className="bg-brand py-10 text-white">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/announcements"
                        className="mb-3 inline-flex items-center gap-1 text-sm text-ivory/70 hover:text-white"
                    >
                        <ArrowLeft className="h-4 w-4" /> All Announcements
                    </Link>
                    <p className="mb-2 text-xs tracking-wider text-gold uppercase">
                        In Loving Memory
                    </p>
                    <h1 className="text-3xl font-bold md:text-4xl">
                        {announcement.title}
                    </h1>
                </div>
            </section>

            <section className="bg-ivory py-10">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <Card>
                        <CardContent>
                            <div className="mb-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                                <AnnouncementPhoto
                                    name={announcement.deceasedName}
                                    photoUrl={announcement.photoUrl}
                                    className={
                                        announcement.photoUrl
                                            ? 'h-48 w-48 rounded-lg'
                                            : 'h-24 w-24 text-3xl'
                                    }
                                />
                                <div className="text-center sm:text-left">
                                    <h2 className="text-xl font-semibold text-brand">
                                        {announcement.deceasedName}
                                    </h2>
                                    <div className="mt-2 space-y-1 text-sm text-ink/60">
                                        {announcement.dateOfDeath && (
                                            <p className="flex items-center justify-center gap-1.5 sm:justify-start">
                                                <Clock className="h-3.5 w-3.5" />{' '}
                                                Date of death:{' '}
                                                {formatDate(
                                                    announcement.dateOfDeath,
                                                )}
                                            </p>
                                        )}
                                        {announcement.publishedAt && (
                                            <p className="flex items-center justify-center gap-1.5 sm:justify-start">
                                                <Calendar className="h-3.5 w-3.5" />{' '}
                                                Published:{' '}
                                                {formatDate(
                                                    announcement.publishedAt,
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <p className="text-sm leading-relaxed whitespace-pre-line text-ink/80">
                                {announcement.description}
                            </p>

                            {campaign && (
                                <div className="mt-6 border-t border-sage/70 pt-6">
                                    <p className="mb-2 flex items-center gap-1.5 text-xs text-ink/60">
                                        <FileText className="h-3.5 w-3.5" />{' '}
                                        Related campaign
                                    </p>
                                    <Link
                                        href={`/campaigns/${campaign.id}`}
                                        className="text-sm font-medium text-brand hover:underline"
                                    >
                                        {campaign.title}
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="mt-6 text-center">
                        <p className="mb-3 text-sm text-ink/60">
                            Members can contribute to the related campaign
                            through the member portal.
                        </p>
                        <ButtonLink
                            href={isGuest ? '/login' : dashboardHref}
                            variant="outline"
                        >
                            {isGuest ? 'Member Login' : 'Go to Dashboard'}
                        </ButtonLink>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
