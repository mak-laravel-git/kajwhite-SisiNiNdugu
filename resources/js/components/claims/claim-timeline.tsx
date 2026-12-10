import { CheckCircle2, Clock } from 'lucide-react';
import React from 'react';
import type { Claim } from '@/lib/types';
import { formatDate } from '@/lib/utils';

/** Chronological status history; the latest entry is highlighted. */
export function ClaimTimeline({ events }: { events: Claim['timeline'] }) {
    return (
        <ol className="space-y-3">
            {events.map((t, i) => (
                <li key={i} className="flex items-start gap-3">
                    <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                        {i === events.length - 1 ? (
                            <CheckCircle2 className="h-4 w-4" />
                        ) : (
                            <Clock className="h-3 w-3" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                            {t.event}
                        </p>
                        <p className="text-xs text-ink/50">
                            {formatDate(t.date)} · {t.actor}
                        </p>
                        {t.note && (
                            <p className="mt-1 text-sm break-words whitespace-pre-line text-ink/70">
                                {t.note}
                            </p>
                        )}
                    </div>
                </li>
            ))}
        </ol>
    );
}
