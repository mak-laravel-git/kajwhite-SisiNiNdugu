<?php

use App\Concerns\ClaimDocumentRules;

/**
 * Claim evidence limits live in PHP and are mirrored in the TypeScript upload
 * helper; this fails if the two drift apart.
 */
test('the client-side claim document constants match the server rules', function () {
    $rules = new class
    {
        use ClaimDocumentRules;

        public static function mimes(): array
        {
            return self::DOCUMENT_MIMES;
        }
    };
    $ts = file_get_contents(base_path('resources/js/lib/uploads.ts'));

    preg_match("/CLAIM_DOCUMENT_ACCEPT = '([^']+)'/", $ts, $accept);
    preg_match('/CLAIM_DOCUMENT_MAX_MB = (\d+)/', $ts, $maxMb);
    preg_match('/CLAIM_DOCUMENT_MAX_FILES = (\d+)/', $ts, $maxFiles);

    $extensions = collect(explode(',', $accept[1]))->map(fn (string $ext) => ltrim($ext, '.'))->sort()->values()->all();
    $expected = collect($rules::mimes())->sort()->values()->all();

    expect($extensions)->toBe($expected)
        ->and((int) $maxMb[1] * 1024)->toBe(5120)
        ->and((int) $maxFiles[1])->toBe(5)
        ->and($ts)->toContain("value: 'death_certificate'")
        ->and($ts)->toContain("value: 'deceased_id'")
        ->and($ts)->toContain("value: 'relationship_proof'");
});
