import React from 'react';
import FileUpload from '@/components/file-upload';
import {
    CLAIM_DOCUMENT_ACCEPT,
    CLAIM_DOCUMENT_HINT,
    CLAIM_DOCUMENT_MAX_FILES,
    CLAIM_DOCUMENT_MAX_MB,
} from '@/lib/uploads';

type Props = {
    files: File[];
    onChange: (files: File[]) => void;
    /** All validation errors of the form; picks `documents` / `documents.N`. */
    errors: Record<string, string | undefined>;
    required?: boolean;
    disabled?: boolean;
};

/** Multi-file evidence picker shared by every claim form. */
export function ClaimEvidenceField({
    files,
    onChange,
    errors,
    required,
    disabled,
}: Props) {
    const message = Object.entries(errors)
        .filter(([key]) => key === 'documents' || key.startsWith('documents.'))
        .map(([, value]) => value)
        .filter(Boolean)[0];

    return (
        <div>
            <p className="mb-1.5 text-sm font-medium text-ink">
                Supporting documents
                {required && <span className="text-red-600"> *</span>}
            </p>
            <FileUpload
                multiple
                accept={CLAIM_DOCUMENT_ACCEPT}
                maxSize={CLAIM_DOCUMENT_MAX_MB}
                maxFiles={CLAIM_DOCUMENT_MAX_FILES}
                value={files}
                disabled={disabled}
                onChange={(next) =>
                    onChange(Array.isArray(next) ? next : next ? [next] : [])
                }
                placeholder="Drag & drop documents, or click to browse"
                hint={`${CLAIM_DOCUMENT_HINT} — kept private, only SNN reviewers can open them.`}
                error={message}
            />
        </div>
    );
}
