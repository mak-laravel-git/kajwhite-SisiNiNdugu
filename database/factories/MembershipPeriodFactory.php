<?php

namespace Database\Factories;

use App\Models\MemberProfile;
use App\Models\MembershipPeriod;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MembershipPeriod>
 */
class MembershipPeriodFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory(),
            'source' => MembershipPeriod::SOURCE_APPLICATION,
            'registered_at' => now()->subDays(10),
            'fee_paid_at' => now()->subDays(8),
            'joined_at' => now()->subDays(5),
        ];
    }
}
