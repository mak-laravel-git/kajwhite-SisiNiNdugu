<?php

namespace App\Enums;

enum FeeSettlementEnum: string
{
    case DeductedFromFunds = 'deducted_from_funds';
    case PaidSeparately = 'paid_separately';

    public function label(): string
    {
        return match ($this) {
            self::DeductedFromFunds => 'Deducted from funds',
            self::PaidSeparately => 'Paid separately',
        };
    }
}
