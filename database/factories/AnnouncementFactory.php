<?php

namespace Database\Factories;

use App\Enums\AnnouncementStatusEnum;
use App\Models\Announcement;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Announcement>
 */
class AnnouncementFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->name();

        return [
            'title' => "In Loving Memory of {$name}",
            'deceased_name' => $name,
            'date_of_death' => now()->subDays(3)->toDateString(),
            'description' => fake()->paragraph(),
            'status' => AnnouncementStatusEnum::DRAFT,
        ];
    }

    public function published(): static
    {
        return $this->state(fn (): array => [
            'status' => AnnouncementStatusEnum::PUBLISHED,
            'published_at' => now(),
        ]);
    }
}
