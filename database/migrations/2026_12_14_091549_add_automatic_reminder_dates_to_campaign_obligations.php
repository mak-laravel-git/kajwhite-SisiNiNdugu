<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('campaign_obligations', function (Blueprint $table) {
            $table->timestamp('due_soon_reminded_at')->nullable();
            $table->timestamp('overdue_reminded_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('campaign_obligations', function (Blueprint $table) {
            $table->dropColumn(['due_soon_reminded_at', 'overdue_reminded_at']);
        });
    }
};
