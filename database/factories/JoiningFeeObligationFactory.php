<?php

namespace Database\Factories;

use App\Enums\JoiningFeeStatusEnum;
use App\Models\JoiningFeeObligation;
use App\Models\MemberProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<JoiningFeeObligation>
 */
class JoiningFeeObligationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory(),
            'amount_cents' => JoiningFeeObligation::AMOUNT_CENTS,
            'type' => JoiningFeeObligation::TYPE_ANNUAL,
            'status' => JoiningFeeStatusEnum::UNPAID,
        ];
    }

    public function submitted(): static
    {
        return $this->state(fn (): array => [
            'status' => JoiningFeeStatusEnum::SUBMITTED,
        ]);
    }

    public function verified(): static
    {
        return $this->state(fn (): array => [
            'status' => JoiningFeeStatusEnum::VERIFIED,
            'verified_at' => now(),
        ]);
    }

    public function rejected(): static
    {
        return $this->state(fn (): array => [
            'status' => JoiningFeeStatusEnum::REJECTED,
            'rejection_reason' => 'Payment confirmation could not be verified.',
        ]);
    }
}
