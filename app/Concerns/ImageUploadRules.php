<?php

namespace App\Concerns;

/**
 * Single source of truth for profile-photo uploads. The accepted formats and
 * size limit are mirrored client-side in resources/js/lib/uploads.ts (a Pest
 * test keeps the two in sync).
 */
trait ImageUploadRules
{
    /** @var list<string> */
    public const AVATAR_MIMES = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    public const AVATAR_MAX_KB = 2048;

    /**
     * @return array<int, string>
     */
    protected function avatarRules(): array
    {
        return ['nullable', 'image', 'mimes:'.implode(',', self::AVATAR_MIMES), 'max:'.self::AVATAR_MAX_KB];
    }

    /**
     * @return array<string, string>
     */
    protected function avatarMessages(): array
    {
        return [
            'avatar.image' => 'The profile photo must be a PNG, JPG, WEBP or GIF image.',
            'avatar.mimes' => 'The profile photo must be a PNG, JPG, WEBP or GIF image.',
            'avatar.max' => 'The profile photo must be '.(self::AVATAR_MAX_KB / 1024).' MB or smaller.',
            'avatar.uploaded' => 'The profile photo could not be uploaded. Please try a smaller image.',
        ];
    }
}
