<?php

namespace Database\Factories;

use App\Models\MemberImportBatch;
use App\Models\MemberImportRow;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MemberImportRow>
 */
class MemberImportRowFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'member_import_batch_id' => MemberImportBatch::factory(),
            'row_number' => 2,
            'status' => MemberImportRow::STATUS_READY,
            'membership_number' => fake()->unique()->numberBetween(1, 5000),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
        ];
    }
}
