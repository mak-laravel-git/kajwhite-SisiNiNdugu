<?php

namespace Database\Factories;

use App\Enums\FamilyRelationshipEnum;
use App\Models\FamilyMember;
use App\Models\MemberProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FamilyMember>
 */
class FamilyMemberFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory(),
            'relationship' => fake()->randomElement(FamilyRelationshipEnum::cases()),
            'name' => fake()->name(),
        ];
    }
}
