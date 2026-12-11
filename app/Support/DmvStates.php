<?php

namespace App\Support;

/**
 * Confirmed membership geography (v3.0): Washington DC, Maryland, Virginia only.
 */
final class DmvStates
{
    /** @var list<string> */
    public const ALL = [
        'District of Columbia',
        'Maryland',
        'Virginia',
    ];

    public static function contains(string $state): bool
    {
        return in_array($state, self::ALL, true);
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return self::ALL;
    }
}
