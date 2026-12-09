<?php

namespace Database\Factories;

use App\Models\MemberProfile;
use App\Models\NextOfKin;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<NextOfKin>
 */
class NextOfKinFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory(),
            'name' => fake()->name(),
            'relationship' => fake()->randomElement(['Spouse', 'Child', 'Brother', 'Sister']),
            'phone' => fake()->numerify('+1 202-555-####'),
        ];
    }
}
