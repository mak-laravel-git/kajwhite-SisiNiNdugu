<?php

namespace Database\Factories;

use App\Models\CampaignObligation;
use App\Models\MemberProfile;
use App\Models\Receipt;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Receipt>
 */
class ReceiptFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'receipt_number' => 'R-'.fake()->unique()->numerify('######'),
            'member_profile_id' => MemberProfile::factory(),
            'campaign_obligation_id' => null,
            'joining_fee_obligation_id' => null,
            'campaign_id' => null,
            'label' => 'Joining Fee',
            'amount_cents' => 2000,
            'zelle_reference' => 'ZELLE-'.fake()->bothify('####??'),
            'paid_at' => now()->subDay()->toDateString(),
            'verified_at' => now(),
            'verified_by' => User::factory(),
        ];
    }

    public function forCampaignObligation(CampaignObligation $obligation): static
    {
        return $this->state(fn (): array => [
            'member_profile_id' => $obligation->member_profile_id,
            'campaign_obligation_id' => $obligation->id,
            'joining_fee_obligation_id' => null,
            'campaign_id' => $obligation->campaign_id,
            'label' => $obligation->campaign?->title ?? 'Campaign contribution',
            'amount_cents' => $obligation->amount_due_cents,
        ]);
    }
}
