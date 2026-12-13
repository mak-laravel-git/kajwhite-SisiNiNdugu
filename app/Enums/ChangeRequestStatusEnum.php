<?php

namespace App\Enums;

enum ChangeRequestStatusEnum: string
{
    case PENDING = 'pending';
    case APPLIED = 'applied';
    case DECLINED = 'declined';

    public function isPending(): bool
    {
        return $this === self::PENDING;
    }
}
