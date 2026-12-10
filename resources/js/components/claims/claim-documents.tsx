import { Download, FileText } from 'lucide-react';
import React from 'react';
import type { Claim } from '@/lib/types';

type Props = {
    documents: Claim['supportingDocuments'];
    /** Authorised download URL for one document (evidence is private). */
    urlFor: (documentId: string) => string;
};

function formatSize(bytes?: number): string {
    if (!bytes) {
        return '';
    }

    return bytes >= 1_048_576
        ? `${(bytes / 1_048_576).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Evidence list. Files are private: each link goes through an authorised
 * server route and is downloaded, never served from a public URL.
 */
export function ClaimDocuments({ documents, urlFor }: Props) {
    if (documents.length === 0) {
        return (
            <p className="text-sm text-ink/50">
                No supporting documents uploaded.
            </p>
        );
    }

    return (
        <ul className="space-y-2">
            {documents.map((d) => (
                <li key={d.id ?? d.name}>
                    <a
                        href={d.id ? urlFor(d.id) : undefined}
                        className="flex items-center gap-2 rounded-md bg-sage/40 p-2 text-sm hover:bg-sage/70"
                    >
                        <FileText className="h-4 w-4 flex-shrink-0 text-brand" />
                        <span className="min-w-0 flex-1 truncate">
                            {d.name}
                        </span>
                        <span className="text-xs text-ink/50">
                            {formatSize(d.size)}
                        </span>
                        <Download className="h-4 w-4 flex-shrink-0 text-ink/50" />
                    </a>
                </li>
            ))}
        </ul>
    );
}
