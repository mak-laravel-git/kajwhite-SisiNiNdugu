<?php

namespace App\Concerns;

/**
 * Single source of truth for bereavement-claim evidence uploads. The limits
 * are mirrored client-side in resources/js/lib/uploads.ts (a Pest test keeps
 * the two in sync).
 */
trait ClaimDocumentRules
{
    /** @var list<string> */
    public const DOCUMENT_MIMES = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

    public const DOCUMENT_MAX_KB = 5120;

    public const DOCUMENT_MAX_FILES = 5;

    /**
     * @return array<string, array<int, string>>
     */
    protected function documentRules(bool $required): array
    {
        return [
            'documents' => [$required ? 'required' : 'nullable', 'array', 'max:'.self::DOCUMENT_MAX_FILES],
            'documents.*' => ['file', 'mimes:'.implode(',', self::DOCUMENT_MIMES), 'max:'.self::DOCUMENT_MAX_KB],
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function documentMessages(): array
    {
        $types = 'a PDF, JPG, PNG or WEBP file';

        return [
            'documents.required' => 'Attach at least one supporting document.',
            'documents.max' => 'You can upload at most '.self::DOCUMENT_MAX_FILES.' documents at a time.',
            'documents.*.file' => 'Each document must be '.$types.'.',
            'documents.*.mimes' => 'Each document must be '.$types.'.',
            'documents.*.max' => 'Each document must be '.(self::DOCUMENT_MAX_KB / 1024).' MB or smaller.',
            'documents.*.uploaded' => 'A document could not be uploaded. Please try a smaller file.',
        ];
    }
}
