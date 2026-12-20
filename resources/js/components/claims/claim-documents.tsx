import { Download, FileText } from 'lucide-react';
import React from 'react';
import type { Claim } from '@/lib/types';
import { formatDate } from '@/lib/utils';

type DocumentItem = Claim['supportingDocuments'][number];

type EvidenceBatch = NonNullable<Claim['evidenceBatches']>[number];

type Props = {
    documents: Claim['supportingDocuments'];
    evidenceBatches?: Claim['evidenceBatches'];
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

function DocumentList({
    documents,
    urlFor,
}: {
    documents: DocumentItem[];
    urlFor: (documentId: string) => string;
}) {
    if (documents.length === 0) {
        return (
            <p className="text-sm text-ink/50">No documents in this batch.</p>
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
                            <span className="block text-xs font-medium text-brand">
                                {d.documentTypeLabel ?? 'Evidence'}
                            </span>
                            <span className="truncate">{d.name}</span>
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

function BatchSection({
    batch,
    urlFor,
}: {
    batch: EvidenceBatch;
    urlFor: (documentId: string) => string;
}) {
    return (
        <section className="space-y-2 rounded-md border border-sage/60 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-brand">
                    {batch.label}
                </h4>
                {batch.submittedAt && (
                    <span className="text-xs text-ink/50">
                        {formatDate(batch.submittedAt)}
                    </span>
                )}
            </div>
            {batch.note && (
                <p className="rounded-md bg-ivory/80 p-2 text-xs whitespace-pre-line text-ink/80">
                    <span className="font-medium text-ink/60">
                        Member note:{' '}
                    </span>
                    {batch.note}
                </p>
            )}
            <DocumentList documents={batch.documents} urlFor={urlFor} />
        </section>
    );
}

/**
 * Evidence list. When evidenceBatches is provided, files are grouped into
 * original submission vs each information-reply round.
 */
export function ClaimDocuments({ documents, evidenceBatches, urlFor }: Props) {
    if (evidenceBatches && evidenceBatches.length > 0) {
        const visible = evidenceBatches.filter(
            (batch) =>
                batch.documents.length > 0 ||
                Boolean(batch.note) ||
                batch.key === 'initial',
        );

        if (visible.length === 0) {
            return (
                <p className="text-sm text-ink/50">
                    No supporting documents uploaded.
                </p>
            );
        }

        return (
            <div className="space-y-3">
                {visible.map((batch) => (
                    <BatchSection
                        key={batch.key}
                        batch={batch}
                        urlFor={urlFor}
                    />
                ))}
            </div>
        );
    }

    if (documents.length === 0) {
        return (
            <p className="text-sm text-ink/50">
                No supporting documents uploaded.
            </p>
        );
    }

    return <DocumentList documents={documents} urlFor={urlFor} />;
}
