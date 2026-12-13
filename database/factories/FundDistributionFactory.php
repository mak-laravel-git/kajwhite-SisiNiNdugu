<?php

namespace Database\Factories;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\FeeSettlementEnum;
use App\Enums\FundDistributionStatusEnum;
use App\Models\Campaign;
use App\Models\FundDistribution;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FundDistribution>
 */
class FundDistributionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $verified = fake()->numberBetween(5, 40);
        $amountPer = Campaign::DEFAULT_AMOUNT_CENTS;
        $collected = $verified * $amountPer;
        $fee = $verified * 100;
        $distribution = max(0, $collected - $fee);

        return [
            'campaign_id' => Campaign::factory()->published(),
            'claim_id' => null,
            'recipient_name' => fake()->name(),
            'recipient_relationship' => 'Next of kin',
            'recipient_member_profile_id' => null,
            'collection_method' => CampaignCollectionMethodEnum::DirectFamily,
            'verified_contributions_count' => $verified,
            'total_expected_cents' => $collected,
            'total_collected_cents' => $collected,
            'administrative_fee_cents' => $fee,
            'distribution_amount_cents' => $distribution,
            'distributed_amount_cents' => $distribution,
            'remaining_balance_cents' => 0,
            'fee_settlement' => FeeSettlementEnum::DeductedFromFunds,
            'status' => FundDistributionStatusEnum::Distributed,
            'distribution_date' => now()->toDateString(),
            'payment_reference' => 'DIST-'.fake()->bothify('####??'),
            'admin_notes' => null,
            'recipient_visible' => true,
            'recorded_by' => User::factory(),
        ];
    }

    public function reconciled(): static
    {
        return $this->state(fn (): array => [
            'status' => FundDistributionStatusEnum::Reconciled,
        ]);
    }

    public function hiddenFromRecipient(): static
    {
        return $this->state(fn (): array => [
            'recipient_visible' => false,
        ]);
    }
}
