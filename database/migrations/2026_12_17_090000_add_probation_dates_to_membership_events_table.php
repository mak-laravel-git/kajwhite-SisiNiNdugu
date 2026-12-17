<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The profile only holds the current probation; the events keep each one.
     */
    public function up(): void
    {
        Schema::table('membership_events', function (Blueprint $table) {
            $table->date('probation_start_date')->nullable()->after('reapply_after');
            $table->date('probation_end_date')->nullable()->after('probation_start_date');
        });
    }

    public function down(): void
    {
        Schema::table('membership_events', function (Blueprint $table) {
            $table->dropColumn(['probation_start_date', 'probation_end_date']);
        });
    }
};
