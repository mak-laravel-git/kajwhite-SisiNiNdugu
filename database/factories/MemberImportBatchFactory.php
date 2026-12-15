<?php

namespace Database\Factories;

use App\Models\MemberImportBatch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MemberImportBatch>
 */
class MemberImportBatchFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'file_name' => 'members.csv',
            'stored_path' => 'member-imports/members.csv',
            'status' => MemberImportBatch::STATUS_PREVIEWED,
            'total_rows' => 0,
        ];
    }
}
