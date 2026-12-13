<?php

namespace App\Enums;

enum FundDistributionStatusEnum: string
{
    case Pending = 'pending';
    case ReadyForDistribution = 'ready_for_distribution';
    case Distributed = 'distributed';
    case Reconciled = 'reconciled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pending',
            self::ReadyForDistribution => 'Ready for Distribution',
            self::Distributed => 'Distributed',
            self::Reconciled => 'Reconciled',
        };
    }
}
