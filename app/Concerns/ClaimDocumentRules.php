<?php

namespace App\Concerns;

use App\Enums\ClaimDocumentTypeEnum;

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
     * Typed evidence slots: documents[death_certificate], etc.
     *
     * @return array<string, array<int, mixed>>
     */
    protected function documentRules(bool $required): array
    {
        $fileRule = ['file', 'mimes:'.implode(',', self::DOCUMENT_MIMES), 'max:'.self::DOCUMENT_MAX_KB];
        $rules = [
            'documents' => [$required ? 'required' : 'nullable', 'array'],
        ];

        foreach (ClaimDocumentTypeEnum::cases() as $type) {
            $rules["documents.{$type->value}"] = [
                $required ? 'required' : 'nullable',
                ...$fileRule,
            ];
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    protected function documentMessages(): array
    {
        $types = 'a PDF, JPG, PNG or WEBP file';
        $messages = [
            'documents.required' => 'Attach the required claim evidence documents.',
        ];

        foreach (ClaimDocumentTypeEnum::cases() as $type) {
            $key = "documents.{$type->value}";
            $messages["{$key}.required"] = "Upload the {$type->label()}.";
            $messages["{$key}.file"] = "The {$type->label()} must be {$types}.";
            $messages["{$key}.mimes"] = "The {$type->label()} must be {$types}.";
            $messages["{$key}.max"] = "The {$type->label()} must be ".(self::DOCUMENT_MAX_KB / 1024).' MB or smaller.';
            $messages["{$key}.uploaded"] = "The {$type->label()} could not be uploaded. Please try a smaller file.";
        }

        return $messages;
    }
}
