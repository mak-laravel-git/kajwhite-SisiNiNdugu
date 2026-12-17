<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * One period for every member who has already joined. Earlier periods of
 * members who reapplied before this were not kept and cannot be recovered.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('member_profiles')
            ->whereNotNull('approved_at')
            ->whereNotExists(fn ($query) => $query->select(DB::raw(1))
                ->from('membership_periods')
                ->whereColumn('membership_periods.member_profile_id', 'member_profiles.id'))
            ->orderBy('id')
            ->each(function (object $profile): void {
                // The fee that was paid to join: the earliest verified one.
                $paidAt = DB::table('joining_fee_submissions')
                    ->join('joining_fee_obligations', 'joining_fee_obligations.id', '=', 'joining_fee_submissions.joining_fee_obligation_id')
                    ->where('joining_fee_obligations.member_profile_id', $profile->id)
                    ->where('joining_fee_obligations.status', 'verified')
                    ->where('joining_fee_submissions.status', 'submitted')
                    ->orderBy('joining_fee_obligations.id')
                    ->value('joining_fee_submissions.paid_at');
                $ended = in_array($profile->membership_status, ['removed', 'terminated'], true);

                DB::table('membership_periods')->insert([
                    'member_profile_id' => $profile->id,
                    'membership_number' => $profile->membership_number,
                    'source' => $paidAt === null ? 'existing' : 'application',
                    'registered_at' => $profile->applied_at,
                    'fee_paid_at' => $paidAt,
                    'joined_at' => $profile->approved_at,
                    'ended_at' => $ended ? ($profile->removed_at ?? $profile->updated_at) : null,
                    'end_reason' => $ended ? ($profile->removal_reason ?? $profile->membership_status) : null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            });
    }

    public function down(): void
    {
        DB::table('membership_periods')->delete();
    }
};
