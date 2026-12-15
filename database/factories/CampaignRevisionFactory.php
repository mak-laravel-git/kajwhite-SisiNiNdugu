<?php

namespace Database\Factories;

use App\Models\Campaign;
use App\Models\CampaignRevision;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CampaignRevision>
 */
class CampaignRevisionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'campaign_id' => Campaign::factory(),
            'old_amount_cents' => Campaign::DEFAULT_AMOUNT_CENTS,
            'new_amount_cents' => Campaign::DEFAULT_AMOUNT_CENTS + 500,
            'old_due_at' => now()->addDays(3),
            'new_due_at' => now()->addDays(10),
        ];
    }
}
