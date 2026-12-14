<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A reapplying member pays a new joining fee; earlier ones are kept.
        // The plain index comes first so the foreign key is never left without one.
        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->index('member_profile_id');
        });

        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->dropUnique(['member_profile_id']);
        });

        // Admin-recorded payments may have no proof file.
        Schema::table('campaign_obligation_submissions', function (Blueprint $table) {
            $table->string('proof_path')->nullable()->change();
            $table->string('original_name')->nullable()->change();
            $table->text('note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('campaign_obligation_submissions', function (Blueprint $table) {
            $table->dropColumn('note');
        });

        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->unique('member_profile_id');
        });

        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->dropIndex(['member_profile_id']);
        });
    }
};
