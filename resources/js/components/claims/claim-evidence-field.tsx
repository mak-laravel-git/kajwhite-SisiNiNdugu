import React from 'react';
import FileUpload from '@/components/file-upload';
import {
    CLAIM_DOCUMENT_ACCEPT,
    CLAIM_DOCUMENT_HINT,
    CLAIM_DOCUMENT_MAX_MB,
    CLAIM_DOCUMENT_TYPES,
    FIXED_HEIGHT_UPLOAD,
} from '@/lib/uploads';

export type ClaimEvidenceFiles = Record<string, File | null>;

type Props = {
    files: ClaimEvidenceFiles;
    onChange: (files: ClaimEvidenceFiles) => void;
    /** All validation errors of the form; picks `documents.*` keys. */
    errors: Record<string, string | undefined>;
    required?: boolean;
    disabled?: boolean;
    /** Extra upload rendered as the last cell of the grid (e.g. Zelle QR). */
    extra?: React.ReactNode;
};

/** Three labeled evidence slots required by master-context claim rules. */
export function ClaimEvidenceField({
    files,
    onChange,
    errors,
    required,
    disabled,
    extra,
}: Props) {
    return (
        <div className="space-y-4">
            <p className="text-sm font-medium text-ink">
                Required evidence
                {required && <span className="text-red-600"> *</span>}
            </p>
            <p className="text-xs text-ink/60">
                Upload each document separately. Files stay private — only SNN
                reviewers can open them.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
                {CLAIM_DOCUMENT_TYPES.map((slot) => {
                    const errorKey = `documents.${slot.value}`;
                    const current = files[slot.value] ?? null;

                    return (
                        <div key={slot.value}>
                            <p className="mb-1.5 text-sm font-medium text-ink">
                                {slot.label}
                                {required && (
                                    <span className="text-red-600"> *</span>
                                )}
                            </p>
                            <FileUpload
                                accept={CLAIM_DOCUMENT_ACCEPT}
                                maxSize={CLAIM_DOCUMENT_MAX_MB}
                                maxFiles={1}
                                classNames={FIXED_HEIGHT_UPLOAD}
                                value={current}
                                disabled={disabled}
                                onChange={(next) => {
                                    const file = Array.isArray(next)
                                        ? (next[0] ?? null)
                                        : next;
                                    onChange({
                                        ...files,
                                        [slot.value]: file,
                                    });
                                }}
                                placeholder={`Upload ${slot.label.toLowerCase()}`}
                                hint={CLAIM_DOCUMENT_HINT}
                                error={errors[errorKey] ?? errors.documents}
                            />
                        </div>
                    );
                })}
                {extra}
            </div>
        </div>
    );
}

export function emptyClaimEvidenceFiles(): ClaimEvidenceFiles {
    return Object.fromEntries(
        CLAIM_DOCUMENT_TYPES.map((slot) => [slot.value, null]),
    );
}
