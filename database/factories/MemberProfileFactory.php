<?php

namespace Database\Factories;

use App\Enums\MemberStatusEnum;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MemberProfile>
 */
class MemberProfileFactory extends Factory
{
    public function probationary(): static
    {
        return $this->approvedAs(MemberStatusEnum::PROBATIONARY);
    }

    public function eligible(): static
    {
        return $this->approvedAs(MemberStatusEnum::ELIGIBLE, 120);
    }

    public function overdue(): static
    {
        return $this->approvedAs(MemberStatusEnum::OVERDUE_CONTRIBUTION, 60);
    }

    public function rejected(): static
    {
        return $this->state(fn (): array => [
            'status' => MemberStatusEnum::REJECTED,
            'rejected_at' => now()->subDays(3),
            'rejection_reason' => 'Application did not meet eligibility criteria at this time.',
        ]);
    }

    public function removed(): static
    {
        $removedAt = now()->subDays(10);

        return $this->approvedAs(MemberStatusEnum::REMOVED, 40)->state(fn (): array => [
            'membership_number' => fake()->unique()->numberBetween(1000, 99999),
            'removed_at' => $removedAt,
            'removal_reason' => 'Missed a required campaign contribution.',
            'reapplication_eligible_at' => $removedAt->copy()->addDays(MemberProfile::REAPPLICATION_WAIT_DAYS),
        ]);
    }

    /**
     * Approved member with a sequential membership number assigned by the caller.
     */
    private function approvedAs(MemberStatusEnum $status, int $daysAgo = 20): static
    {
        return $this->state(fn (): array => [
            'status' => $status,
            'applied_at' => now()->subDays($daysAgo + 3),
            'approved_at' => now()->subDays($daysAgo),
            'probation_start_date' => now()->subDays($daysAgo),
            'probation_end_date' => now()->subDays($daysAgo)->addDays(MemberProfile::PROBATION_DAYS),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'phone' => fake()->numerify('+1 202-555-####'),
            'country' => 'USA',
            'state' => fake()->randomElement(['Maryland', 'Virginia', 'District of Columbia']),
            'city' => fake()->city(),
            'membership_number' => null,
            'status' => MemberStatusEnum::PENDING_APPROVAL,
            'applied_at' => now(),
            'accepted_privacy_at' => now(),
            'accepted_terms_at' => now(),
        ];
    }
}
