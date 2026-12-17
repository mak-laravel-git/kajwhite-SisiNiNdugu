<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_obligation_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_obligation_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('submission_id')->nullable();
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reviewer_role', 20);
            $table->string('action', 20);
            $table->text('reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_obligation_reviews');
    }
};
