<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('member_import_rows', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_import_batch_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('row_number');
            $table->string('status');
            $table->unsignedInteger('membership_number')->nullable();
            $table->string('name')->nullable();
            $table->string('email')->nullable();
            $table->json('errors')->nullable();
            $table->json('payload')->nullable();
            $table->foreignId('member_profile_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('activation_sent_at')->nullable();
            $table->timestamps();

            $table->index(['member_import_batch_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('member_import_rows');
    }
};
