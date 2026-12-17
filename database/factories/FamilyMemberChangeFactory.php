<?php

namespace Database\Factories;

use App\Models\FamilyMember;
use App\Models\FamilyMemberChange;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FamilyMemberChange>
 */
class FamilyMemberChangeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'family_member_id' => FamilyMember::factory(),
            'member_profile_id' => fn (array $attributes): int => FamilyMember::findOrFail($attributes['family_member_id'])->member_profile_id,
            'action' => FamilyMemberChange::ACTION_ADDED,
            'source' => FamilyMemberChange::SOURCE_REGISTRATION,
            'new_name' => fake()->name(),
            'new_relationship' => 'child',
        ];
    }
}
