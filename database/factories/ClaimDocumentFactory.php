<?php

namespace Database\Factories;

use App\Enums\ClaimDocumentSourceEnum;
use App\Enums\ClaimDocumentTypeEnum;
use App\Models\Claim;
use App\Models\ClaimDocument;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ClaimDocument>
 */
class ClaimDocumentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'claim_id' => Claim::factory(),
            'type' => ClaimDocumentTypeEnum::DeathCertificate,
            'source' => ClaimDocumentSourceEnum::Initial,
            'claim_event_id' => null,
            'original_name' => 'death-certificate.pdf',
            'path' => 'claims/0/'.fake()->uuid().'.pdf',
            'mime_type' => 'application/pdf',
            'size' => 1024,
            'uploaded_by' => fn (array $attributes): int => Claim::findOrFail($attributes['claim_id'])->created_by,
        ];
    }
}
