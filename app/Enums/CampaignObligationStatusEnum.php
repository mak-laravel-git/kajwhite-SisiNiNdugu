<?php

namespace App\Enums;

enum CampaignObligationStatusEnum: string
{
    case Unpaid = 'unpaid';
    case Submitted = 'submitted';
    case Paid = 'paid';
    case Rejected = 'rejected';
    case Overdue = 'overdue';

    public function label(): string
    {
        return match ($this) {
            self::Unpaid => 'Unpaid',
            self::Submitted => 'Submitted',
            self::Paid => 'Paid',
            self::Rejected => 'Rejected',
            self::Overdue => 'Overdue',
        };
    }
}
