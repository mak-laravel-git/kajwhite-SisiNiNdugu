<?php

namespace App\Enums;

enum TeamSectionEnum: string
{
    case FOUNDER = 'founder';
    case COMMUNITY_SUPPORT = 'community_support';

    public function label(): string
    {
        return match ($this) {
            self::FOUNDER => 'Founders',
            self::COMMUNITY_SUPPORT => 'Community Member Support',
        };
    }
}
