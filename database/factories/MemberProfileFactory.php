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
