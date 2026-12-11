<?php

namespace Database\Factories;

use App\Enums\CampaignObligationStatusEnum;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CampaignObligation>
 */
class CampaignObligationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'campaign_id' => Campaign::factory(),
            'member_profile_id' => MemberProfile::factory()->probationary(),
            'amount_due_cents' => Campaign::DEFAULT_AMOUNT_CENTS,
            'status' => CampaignObligationStatusEnum::Unpaid,
        ];
    }
}
