import { usePage } from '@inertiajs/react';
import { Calendar, Clock, FileText } from 'lucide-react';
import React from 'react';
import { AnnouncementPhoto } from '@/components/public/announcement-photo';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { MemberPage } from '@/components/snn/page';
import type { PublishedAnnouncement } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { index } from '@/routes/member/announcements';

export default function MemberAnnouncementDetailPage() {
    const { announcement } = usePage<{
        announcement: PublishedAnnouncement;
    }>().props;
    const { campaign } = announcement;

    return (
        <MemberPage
            title={announcement.title}
            description={`In memory of ${announcement.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Announcements', href: index.url() },
                { label: 'Details' },
            ]}
        >
            <div className="max-w-3xl">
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
                                    <p className="flex items-center justify-center gap-1.5 sm:justify-start">
                                        <Calendar className="h-3.5 w-3.5" />{' '}
                                        Published:{' '}
                                        {formatDate(announcement.publishedAt)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <p className="text-sm leading-relaxed whitespace-pre-line text-ink/80">
                            {announcement.description}
                        </p>
                        {campaign && (
                            <div className="mt-6 border-t border-sage/70 pt-6">
                                <p className="mb-2 flex items-center gap-1.5 text-xs text-ink/60">
                                    <FileText className="h-3.5 w-3.5" /> Related
                                    campaign
                                </p>
                                <Link
                                    href={`/member/campaigns/${campaign.id}`}
                                    className="text-sm font-medium text-brand hover:underline"
                                >
                                    {campaign.title}
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </MemberPage>
    );
}
