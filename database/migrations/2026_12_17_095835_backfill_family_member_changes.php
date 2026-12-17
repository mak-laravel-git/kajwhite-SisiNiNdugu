<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Give every existing family row a first history entry. Rows edited before
     * history existed also get an "updated" entry whose earlier value is unknown.
     */
    public function up(): void
    {
        DB::table('family_members')
            ->join('member_profiles', 'member_profiles.id', '=', 'family_members.member_profile_id')
            ->whereNotExists(fn ($query) => $query->from('family_member_changes')
                ->whereColumn('family_member_changes.family_member_id', 'family_members.id'))
            ->select('family_members.*', 'member_profiles.created_at as profile_created_at')
            ->orderBy('family_members.id')
            ->get()
            ->each(function (object $row): void {
                $entry = [
                    'family_member_id' => $row->id,
                    'member_profile_id' => $row->member_profile_id,
                    'new_name' => $row->name,
                    'new_relationship' => $row->relationship,
                ];
                $atRegistration = $row->created_at === null || $row->profile_created_at === null
                    || Carbon::parse($row->created_at)->lte(Carbon::parse($row->profile_created_at)->addDay());

                DB::table('family_member_changes')->insert([
                    ...$entry,
                    'action' => 'added',
                    'source' => $atRegistration ? 'registration' : 'backfill',
                    'created_at' => $row->created_at ?? now(),
                ]);

                if ($row->updated_at !== null && $row->created_at !== null && $row->updated_at > $row->created_at) {
                    DB::table('family_member_changes')->insert([
                        ...$entry,
                        'action' => 'updated',
                        'source' => 'backfill',
                        'reason' => 'Edited before history was recorded; the earlier value is unknown.',
                        'created_at' => $row->updated_at,
                    ]);
                }
            });
    }

    public function down(): void {}
};
