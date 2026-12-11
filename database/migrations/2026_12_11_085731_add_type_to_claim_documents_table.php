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
            $table->string('type')->nullable()->after('claim_id');
        });

        DB::table('claim_documents')->whereNull('type')->update([
            'type' => 'death_certificate',
        ]);

        Schema::table('claim_documents', function (Blueprint $table) {
            $table->string('type')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('claim_documents', function (Blueprint $table) {
            $table->dropColumn('type');
        });
    }
};
