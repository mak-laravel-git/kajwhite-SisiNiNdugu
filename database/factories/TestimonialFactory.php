<?php

namespace Database\Factories;

use App\Enums\TestimonialStatusEnum;
use App\Models\MemberProfile;
use App\Models\Testimonial;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Testimonial>
 */
class TestimonialFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_profile_id' => MemberProfile::factory()->probationary(),
            'content' => fake()->paragraph(),
            'status' => TestimonialStatusEnum::PENDING,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn (): array => [
            'status' => TestimonialStatusEnum::APPROVED,
            'reviewed_at' => now(),
            'published_at' => now(),
        ]);
    }
}
