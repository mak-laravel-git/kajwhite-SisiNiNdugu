<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('family_members', function (Blueprint $table) {
            $table->timestamp('inactive_at')->nullable();
            $table->text('inactive_reason')->nullable();
            $table->foreignId('inactivated_by')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('family_members', function (Blueprint $table) {
            $table->dropConstrainedForeignId('inactivated_by');
            $table->dropColumn(['inactive_at', 'inactive_reason']);
        });
    }
};
