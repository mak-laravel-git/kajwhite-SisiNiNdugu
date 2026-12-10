<?php

namespace Database\Factories;

use App\Enums\ClaimRelationshipEnum;
use App\Enums\ClaimStatusEnum;
use App\Models\Claim;
use App\Models\MemberProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Claim>
 */
class ClaimFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory()->eligible(),
            'created_by' => fn (array $attributes): int => MemberProfile::findOrFail($attributes['member_profile_id'])->user_id,
            'deceased_name' => fake()->name(),
            'relationship' => ClaimRelationshipEnum::MOTHER,
            'date_of_death' => now()->subDays(5)->toDateString(),
            'description' => fake()->sentence(12),
            'next_of_kin_name' => fake()->name(),
            'next_of_kin_phone' => '+255700000000',
            'status' => ClaimStatusEnum::SUBMITTED,
            'submitted_at' => now()->subDays(4),
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Claim $claim): void {
            if ($claim->reference === null) {
                $claim->update(['reference' => Claim::referenceFor($claim->id)]);
            }
        });
    }

    public function status(ClaimStatusEnum $status): static
    {
        return $this->state(fn (): array => ['status' => $status]);
    }
}
