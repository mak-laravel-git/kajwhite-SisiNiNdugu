<?php

namespace App\Enums;

enum ClaimStatusEnum: string
{
    case SUBMITTED = 'submitted';
    case UNDER_REVIEW = 'under_review';
    case ADDITIONAL_INFO_REQUIRED = 'additional_info_required';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';

    /** Reserved: set once campaigns exist and an approved claim is linked to one. */
    case CAMPAIGN_CREATED = 'campaign_created';

    /**
     * Statuses an admin can still act on.
     *
     * @return list<self>
     */
    public static function open(): array
    {
        return [self::SUBMITTED, self::UNDER_REVIEW, self::ADDITIONAL_INFO_REQUIRED];
    }

    /**
     * Statuses a member can still add information to.
     */
    public function acceptsInformation(): bool
    {
        return $this === self::ADDITIONAL_INFO_REQUIRED;
    }

    public function isOpen(): bool
    {
        return in_array($this, self::open(), true);
    }

    /**
     * Whether a claim in this status may move to $next.
     */
    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::SUBMITTED, self::UNDER_REVIEW => in_array($next, [
                self::UNDER_REVIEW, self::ADDITIONAL_INFO_REQUIRED, self::APPROVED, self::REJECTED,
            ], true),
            self::ADDITIONAL_INFO_REQUIRED => in_array($next, [
                self::UNDER_REVIEW, self::APPROVED, self::REJECTED,
            ], true),
            self::APPROVED => $next === self::CAMPAIGN_CREATED,
            default => false,
        };
    }
}
