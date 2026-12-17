<?php

namespace App\Services;

use App\Models\MemberProfile;
use App\Models\MembershipPeriod;
use Carbon\CarbonInterface;

/**
 * Records when each stretch of membership began and ended. The official joining
 * date is the day the admin approved it (`approved_at`).
 */
class MembershipPeriodService
{
    /**
     * Call after the profile carries its new approval date.
     */
    public function open(MemberProfile $profile, string $source, CarbonInterface|string|null $feePaidAt = null): MembershipPeriod
    {
        $this->close($profile, 'superseded');

        return $profile->membershipPeriods()->create([
            'membership_number' => $profile->membership_number,
            'source' => $source,
            'registered_at' => $profile->applied_at,
            'fee_paid_at' => $feePaidAt,
            'joined_at' => $profile->approved_at ?? now(),
        ]);
    }

    public function close(MemberProfile $profile, string $reason): void
    {
        $profile->membershipPeriods()
            ->whereNull('ended_at')
            ->update(['ended_at' => now()->toDateString(), 'end_reason' => $reason]);
    }

    /**
     * Newest first.
     *
     * @return list<array{id: string, source: string, registeredAt: string|null, feePaidAt: string|null, joinedAt: string, endedAt: string|null, endReason: string|null}>
     */
    public function history(MemberProfile $profile): array
    {
        return $profile->membershipPeriods()
            ->latest('id')
            ->get()
            ->map(fn (MembershipPeriod $period): array => [
                'id' => (string) $period->id,
                'source' => $period->source,
                'registeredAt' => $period->registered_at?->toDateString(),
                'feePaidAt' => $period->fee_paid_at?->toDateString(),
                'joinedAt' => $period->joined_at->toDateString(),
                'endedAt' => $period->ended_at?->toDateString(),
                'endReason' => $period->end_reason,
            ])
            ->values()
            ->all();
    }
}
