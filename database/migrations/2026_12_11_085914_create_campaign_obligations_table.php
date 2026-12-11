<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_obligations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->foreignId('member_profile_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount_due_cents');
            $table->string('status')->default('unpaid');
            $table->timestamps();

            $table->unique(['campaign_id', 'member_profile_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_obligations');
    }
};
