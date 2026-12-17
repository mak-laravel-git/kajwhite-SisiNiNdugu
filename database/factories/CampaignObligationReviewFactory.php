<?php

namespace Database\Factories;

use App\Models\CampaignObligation;
use App\Models\CampaignObligationReview;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CampaignObligationReview>
 */
class CampaignObligationReviewFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'campaign_obligation_id' => CampaignObligation::factory(),
            'reviewer_id' => User::factory(),
            'reviewer_role' => CampaignObligationReview::ROLE_ADMIN,
            'action' => CampaignObligationReview::ACTION_VERIFIED,
        ];
    }
}
