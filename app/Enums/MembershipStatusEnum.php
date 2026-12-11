<?php

namespace App\Enums;

enum MembershipStatusEnum: string
{
    case PENDING_APPROVAL = 'pending_approval';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';
    case SUSPENDED = 'suspended';
    case REMOVED = 'removed';
    case TERMINATED = 'terminated';

    /**
     * Statuses that count as an active membership account.
     *
     * @return list<self>
     */
    public static function activeStatuses(): array
    {
        return [self::APPROVED];
    }
}
