<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->string('membership_status')->default('pending_approval')->after('membership_number');
            $table->string('eligibility_status')->default('none')->after('membership_status');
            $table->index('membership_status');
            $table->index('eligibility_status');
        });

        $map = [
            'pending_approval' => ['pending_approval', 'none'],
            'approved' => ['approved', 'none'],
            'probationary' => ['approved', 'probationary'],
            'eligible' => ['approved', 'eligible'],
            'overdue_contribution' => ['suspended', 'not_eligible'],
            'removed' => ['removed', 'not_eligible'],
            'terminated' => ['terminated', 'not_eligible'],
            'rejected' => ['rejected', 'none'],
        ];

        foreach ($map as $old => [$membership, $eligibility]) {
            DB::table('member_profiles')
                ->where('status', $old)
                ->update([
                    'membership_status' => $membership,
                    'eligibility_status' => $eligibility,
                ]);
        }

        Schema::table('member_profiles', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->string('status')->default('pending_approval')->after('membership_number');
        });

        $reverse = [
            ['pending_approval', 'none', 'pending_approval'],
            ['approved', 'none', 'approved'],
            ['approved', 'probationary', 'probationary'],
            ['approved', 'eligible', 'eligible'],
            ['suspended', 'not_eligible', 'overdue_contribution'],
            ['removed', 'not_eligible', 'removed'],
            ['terminated', 'not_eligible', 'terminated'],
            ['rejected', 'none', 'rejected'],
        ];

        foreach ($reverse as [$membership, $eligibility, $old]) {
            DB::table('member_profiles')
                ->where('membership_status', $membership)
                ->where('eligibility_status', $eligibility)
                ->update(['status' => $old]);
        }

        Schema::table('member_profiles', function (Blueprint $table) {
            $table->dropIndex(['membership_status']);
            $table->dropIndex(['eligibility_status']);
            $table->dropColumn(['membership_status', 'eligibility_status']);
        });
    }
};
