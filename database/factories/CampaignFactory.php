<?php

namespace Database\Factories;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Models\Campaign;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Campaign>
 */
class CampaignFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $announced = now()->startOfDay();

        return [
            'claim_id' => null,
            'title' => 'Support for '.fake()->name(),
            'deceased_name' => fake()->name(),
            'public_description' => fake()->sentence(12),
            'private_notes' => null,
            'amount_per_member_cents' => Campaign::DEFAULT_AMOUNT_CENTS,
            'date_of_loss' => now()->subDays(5)->toDateString(),
            'announcement_at' => $announced,
            'due_at' => $announced->copy()->addDays(Campaign::deadlineDays()),
            'expected_contributors' => 0,
            'collection_method' => CampaignCollectionMethodEnum::DirectFamily,
            'authorized_destination' => null,
            'visibility' => CampaignVisibilityEnum::Public,
            'status' => CampaignStatusEnum::Draft,
            'created_by' => User::factory(),
        ];
    }

    public function published(): static
    {
        return $this->state(fn (): array => [
            'status' => CampaignStatusEnum::Published,
        ]);
    }
}
