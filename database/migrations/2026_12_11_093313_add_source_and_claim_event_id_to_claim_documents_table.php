<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('claim_documents', function (Blueprint $table) {
            $table->string('source')->nullable()->after('type');
            $table->foreignId('claim_event_id')->nullable()->after('source')->constrained('claim_events')->nullOnDelete();
        });

        DB::table('claim_documents')->whereNull('source')->update(['source' => 'initial']);

        Schema::table('claim_documents', function (Blueprint $table) {
            $table->string('source')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('claim_documents', function (Blueprint $table) {
            $table->dropConstrainedForeignId('claim_event_id');
            $table->dropColumn('source');
        });
    }
};
