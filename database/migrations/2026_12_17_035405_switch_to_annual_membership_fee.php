<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * The one-time $20 joining fee became a $10 annual fee: record that as the
     * first entry of the fee history and move fees nobody has paid yet.
     */
    public function up(): void
    {
        DB::table('membership_fee_changes')->insert([
            'old_amount_cents' => 2000,
            'new_amount_cents' => 1000,
            'changed_by' => null,
            'note' => 'Policy change: the one-time joining fee was replaced by an annual membership fee.',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('joining_fee_obligations')
            ->whereIn('status', ['unpaid', 'rejected'])
            ->update(['type' => 'annual', 'amount_cents' => 1000, 'updated_at' => now()]);
    }

    public function down(): void
    {
        DB::table('joining_fee_obligations')
            ->where('type', 'annual')
            ->whereNull('due_date')
            ->whereIn('status', ['unpaid', 'rejected'])
            ->update(['type' => 'joining', 'amount_cents' => 2000]);

        DB::table('membership_fee_changes')->whereNull('changed_by')->delete();
    }
};
