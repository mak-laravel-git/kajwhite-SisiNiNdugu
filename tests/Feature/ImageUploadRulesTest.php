<?php

use App\Http\Requests\Member\UpdateMemberProfileRequest;

test('the client-side avatar constants match the server rules', function () {
    $ts = file_get_contents(resource_path('js/lib/uploads.ts'));

    preg_match("/AVATAR_ACCEPT\s*=\s*'([^']+)'/", $ts, $accept);
    preg_match('/AVATAR_MAX_MB\s*=\s*(\d+)/', $ts, $max);

    $mimeToExtensions = [
        'image/jpeg' => ['jpg', 'jpeg'],
        'image/png' => ['png'],
        'image/webp' => ['webp'],
        'image/gif' => ['gif'],
    ];

    $clientExtensions = collect(explode(',', $accept[1]))
        ->flatMap(fn (string $mime) => $mimeToExtensions[trim($mime)] ?? ['unknown:'.$mime])
        ->sort()
        ->values()
        ->all();

    $serverExtensions = collect(UpdateMemberProfileRequest::AVATAR_MIMES)->sort()->values()->all();

    expect($clientExtensions)->toBe($serverExtensions)
        ->and((int) $max[1] * 1024)->toBe(UpdateMemberProfileRequest::AVATAR_MAX_KB);
});
