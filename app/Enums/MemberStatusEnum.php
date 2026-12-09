<?php

namespace App\Enums;

enum MemberStatusEnum: string
{
    case PENDING_APPROVAL = 'pending_approval';
    case APPROVED = 'approved';
    case PROBATIONARY = 'probationary';
    case ELIGIBLE = 'eligible';
    case OVERDUE_CONTRIBUTION = 'overdue_contribution';
    case REMOVED = 'removed';
    case TERMINATED = 'terminated';
    case REJECTED = 'rejected';

    /**
     * Statuses that count as an active, approved member.
     *
     * @return list<self>
     */
    public static function activeStatuses(): array
    {
        return [self::APPROVED, self::PROBATIONARY, self::ELIGIBLE];
    }
}
