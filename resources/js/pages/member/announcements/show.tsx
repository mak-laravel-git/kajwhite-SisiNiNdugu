import { Calendar, Clock, FileText } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import { useParams } from '@/components/snn/navigation';
import { MemberPage } from '@/components/snn/page';
import { useStore } from '@/lib/store';
import { formatDate } from '@/lib/utils';

export default function MemberAnnouncementDetailPage() {
    const params = useParams();
    const { data } = useStore();
    const announcement = data.announcements.find((a) => a.id === params.id);

    if (!announcement) {
        return (
            <MemberPage title="Announcement not found">
                <Card>
                    <CardContent className="py-10 text-center">
                        <ButtonLink
                            href="/member/announcements"
                            variant="outline"
                        >
                            Back to Announcements
                        </ButtonLink>
                    </CardContent>
                </Card>
            </MemberPage>
        );
    }

    const campaign = announcement.relatedCampaignId
        ? data.campaigns.find((c) => c.id === announcement.relatedCampaignId)
        : null;

    return (
        <MemberPage
            title={announcement.title}
            description={`In memory of ${announcement.deceasedName}`}
            breadcrumbs={[
                { label: 'Dashboard', href: '/member/dashboard' },
                { label: 'Announcements', href: '/member/announcements' },
                { label: 'Details' },
            ]}
        >
            <div className="max-w-3xl">
                <Card>
                    <CardContent>
                        <div className="mb-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                            <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full bg-sage text-3xl font-bold text-brand">
                                {announcement.deceasedName.charAt(0)}
                            </div>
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
                                        {formatDate(
                                            announcement.publicationDate,
                                        )}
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
