<?php

namespace Database\Factories;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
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
        return $this->approvedAs(EligibilityStatusEnum::PROBATIONARY);
    }

    public function eligible(): static
    {
        return $this->approvedAs(EligibilityStatusEnum::ELIGIBLE, 120);
    }

    public function suspended(): static
    {
        return $this->state(fn (): array => [
            'membership_status' => MembershipStatusEnum::SUSPENDED,
            'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
            'membership_number' => fake()->unique()->numberBetween(1000, 99999),
            'applied_at' => now()->subDays(63),
            'approved_at' => now()->subDays(60),
            'probation_start_date' => now()->subDays(60),
            'probation_end_date' => now()->subDays(60)->addDays(MemberProfile::probationDays()),
            'suspended_at' => now()->subDays(2),
            'suspension_reason' => 'overdue_contributions',
        ]);
    }

    /** @deprecated Use suspended(); kept for older test names during transition. */
    public function overdue(): static
    {
        return $this->suspended();
    }

    public function rejected(): static
    {
        return $this->state(fn (): array => [
            'membership_status' => MembershipStatusEnum::REJECTED,
            'eligibility_status' => EligibilityStatusEnum::NONE,
            'rejected_at' => now()->subDays(3),
            'rejection_reason' => 'Application did not meet eligibility criteria at this time.',
        ]);
    }

    public function removed(): static
    {
        $removedAt = now()->subDays(10);

        return $this->approvedAs(EligibilityStatusEnum::NOT_ELIGIBLE, 40)->state(fn (): array => [
            'membership_status' => MembershipStatusEnum::REMOVED,
            'eligibility_status' => EligibilityStatusEnum::NOT_ELIGIBLE,
            'membership_number' => fake()->unique()->numberBetween(1000, 99999),
            'removed_at' => $removedAt,
            'removal_reason' => 'Missed a required campaign contribution.',
            'reapplication_eligible_at' => $removedAt->copy()->addDays(MemberProfile::reapplicationWaitDays()),
        ]);
    }

    /**
     * Approved member with probation dates relative to today.
     */
    private function approvedAs(EligibilityStatusEnum $eligibility, int $daysAgo = 20): static
    {
        return $this->state(fn (): array => [
            'membership_status' => MembershipStatusEnum::APPROVED,
            'eligibility_status' => $eligibility,
            'membership_number' => fake()->unique()->numberBetween(1000, 99999),
            'applied_at' => now()->subDays($daysAgo + 3),
            'approved_at' => now()->subDays($daysAgo),
            'probation_start_date' => now()->subDays($daysAgo),
            'probation_end_date' => now()->subDays($daysAgo)->addDays(MemberProfile::probationDays()),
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
            'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
            'eligibility_status' => EligibilityStatusEnum::NONE,
            'applied_at' => now(),
            'accepted_privacy_at' => now(),
            'accepted_terms_at' => now(),
        ];
    }
}
