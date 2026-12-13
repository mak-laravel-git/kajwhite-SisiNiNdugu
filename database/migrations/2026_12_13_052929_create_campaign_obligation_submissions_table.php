<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_obligation_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_obligation_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount_cents');
            $table->date('paid_at');
            $table->string('reference');
            $table->string('proof_path');
            $table->string('original_name');
            $table->string('status')->default('submitted');
            $table->timestamp('submitted_at');
            $table->timestamps();

            $table->index(['campaign_obligation_id', 'status'], 'cos_obligation_status_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_obligation_submissions');
    }
};
