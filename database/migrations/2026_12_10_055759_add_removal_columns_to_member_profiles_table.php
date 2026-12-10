<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->timestamp('removed_at')->nullable()->after('rejection_reason');
            $table->text('removal_reason')->nullable()->after('removed_at');
            $table->timestamp('reapplication_eligible_at')->nullable()->after('removal_reason');
        });
    }

    public function down(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->dropColumn(['removed_at', 'removal_reason', 'reapplication_eligible_at']);
        });
    }
};
