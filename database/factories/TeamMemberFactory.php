<?php

namespace Database\Factories;

use App\Enums\TeamSectionEnum;
use App\Models\TeamMember;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<TeamMember>
 */
class TeamMemberFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->name();

        return [
            'section' => TeamSectionEnum::COMMUNITY_SUPPORT,
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(1, 99999),
            'name' => $name,
            'role' => null,
            'headline' => null,
            'bio' => null,
            'quote' => null,
            'focus_areas' => null,
            'sort_order' => 0,
            'is_published' => true,
        ];
    }

    public function founder(): static
    {
        return $this->state(fn (): array => [
            'section' => TeamSectionEnum::FOUNDER,
            'role' => 'Founder',
            'bio' => [fake()->paragraph()],
        ]);
    }

    public function withBio(): static
    {
        return $this->state(fn (): array => ['bio' => [fake()->paragraph()]]);
    }

    public function unpublished(): static
    {
        return $this->state(fn (): array => ['is_published' => false]);
    }
}
