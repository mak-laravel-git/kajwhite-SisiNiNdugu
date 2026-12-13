<?php

namespace Database\Factories;

use App\Models\CampaignObligation;
use App\Models\CampaignObligationSubmission;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CampaignObligationSubmission>
 */
class CampaignObligationSubmissionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'campaign_obligation_id' => CampaignObligation::factory(),
            'amount_cents' => 2000,
            'paid_at' => now()->subDay()->toDateString(),
            'reference' => 'ZELLE-'.fake()->bothify('####??'),
            'proof_path' => 'campaign-obligations/1/proof.pdf',
            'original_name' => 'proof.pdf',
            'status' => CampaignObligationSubmission::STATUS_SUBMITTED,
            'submitted_at' => now(),
        ];
    }
}
