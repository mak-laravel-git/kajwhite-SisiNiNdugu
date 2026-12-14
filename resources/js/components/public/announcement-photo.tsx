import React from 'react';
import { cn } from '@/lib/utils';

/** The deceased person's photo, or their initial when none was uploaded. */
export function AnnouncementPhoto({
    name,
    photoUrl,
    className,
}: {
    name: string;
    photoUrl: string | null;
    className?: string;
}) {
    const shape = cn(
        'flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-sage text-xl font-semibold text-brand',
        className,
    );

    return photoUrl ? (
        <img
            src={photoUrl}
            alt={`Photo of ${name}`}
            className={cn(shape, 'object-cover')}
        />
    ) : (
        <div className={shape}>{name.charAt(0)}</div>
    );
}
