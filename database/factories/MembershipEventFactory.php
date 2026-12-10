<?php

namespace Database\Factories;

use App\Models\MemberProfile;
use App\Models\MembershipEvent;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MembershipEvent>
 */
class MembershipEventFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory()->probationary(),
            'type' => MembershipEvent::TYPE_ELIGIBLE,
            'actor_id' => User::factory(),
            'reason' => 'contributions_confirmed',
            'note' => null,
            'reapply_after' => null,
        ];
    }

    public function removed(): static
    {
        return $this->state(fn (): array => [
            'type' => MembershipEvent::TYPE_REMOVED,
            'reason' => 'Missed a required campaign contribution.',
            'reapply_after' => now()->addDays(MemberProfile::REAPPLICATION_WAIT_DAYS),
        ]);
    }
}
