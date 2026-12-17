<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The fee is now yearly, so each row records the cycle it pays for.
     */
    public function up(): void
    {
        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->string('type')->default('joining')->after('member_profile_id');
            $table->date('due_date')->nullable()->after('status');
            $table->date('covers_until')->nullable()->after('due_date');
            $table->unsignedTinyInteger('last_reminder_stage')->nullable()->after('covers_until');
        });
    }

    public function down(): void
    {
        Schema::table('joining_fee_obligations', function (Blueprint $table) {
            $table->dropColumn(['type', 'due_date', 'covers_until', 'last_reminder_stage']);
        });
    }
};
