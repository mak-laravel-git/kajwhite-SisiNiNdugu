<?php

namespace App\Enums;

enum CampaignCollectionMethodEnum: string
{
    case DirectFamily = 'direct_family';
    case Snn = 'snn';

    public function label(): string
    {
        return match ($this) {
            self::DirectFamily => 'Direct to family',
            self::Snn => 'Collected by SNN',
        };
    }
}
