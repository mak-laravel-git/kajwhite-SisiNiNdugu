<?php

namespace Database\Factories;

use App\Models\JoiningFeeObligation;
use App\Models\JoiningFeeSubmission;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<JoiningFeeSubmission>
 */
class JoiningFeeSubmissionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'joining_fee_obligation_id' => JoiningFeeObligation::factory()->submitted(),
            'amount_cents' => JoiningFeeObligation::AMOUNT_CENTS,
            'paid_at' => now()->subDays(2)->toDateString(),
            'reference' => 'ZELLE-'.fake()->numerify('######'),
            'proof_path' => 'joining-fees/1/proof.pdf',
            'original_name' => 'zelle-receipt.pdf',
            'status' => JoiningFeeSubmission::STATUS_SUBMITTED,
            'submitted_at' => now()->subDay(),
        ];
    }
}
