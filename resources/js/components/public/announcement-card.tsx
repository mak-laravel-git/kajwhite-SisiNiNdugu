import { Calendar, ArrowRight } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '@/components/snn/card';
import Link from '@/components/snn/link';
import type { Announcement } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export function AnnouncementCard({
    announcement,
}: {
    announcement: Announcement;
}) {
    return (
        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
            <CardContent className="flex flex-1 flex-col">
                <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-sage text-xl font-semibold text-brand">
                        {announcement.deceasedName.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="mb-1 flex items-center gap-1 text-xs text-ink/60">
                            <Calendar className="h-3 w-3" />
                            {formatDate(announcement.publicationDate)}
                        </p>
                        <h3 className="mb-1 line-clamp-2 text-base font-semibold text-brand">
                            {announcement.title}
                        </h3>
                        <p className="line-clamp-3 text-sm text-ink/70">
                            {announcement.description}
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex justify-end border-t border-sage/70 pt-3">
                    <Link
                        href={`/announcements/${announcement.id}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand transition-all hover:gap-2"
                    >
                        Read Announcement <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}
