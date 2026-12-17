<?php

namespace Database\Factories;

use App\Models\Claim;
use App\Models\ClaimPaymentDetail;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ClaimPaymentDetail>
 */
class ClaimPaymentDetailFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'claim_id' => Claim::factory(),
            'account_holder_name' => fake()->name(),
            'zelle_contact' => fake()->safeEmail(),
            'bank_name' => fake()->company(),
            'relationship' => 'Spouse',
            'note' => null,
        ];
    }

    public function verified(): static
    {
        return $this->state(fn (): array => ['verified_at' => now()]);
    }
}
