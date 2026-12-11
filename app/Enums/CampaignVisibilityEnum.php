<?php

namespace App\Enums;

enum CampaignVisibilityEnum: string
{
    case Public = 'public';
    case MembersOnly = 'members_only';

    public function label(): string
    {
        return match ($this) {
            self::Public => 'Public',
            self::MembersOnly => 'Members only',
        };
    }
}
