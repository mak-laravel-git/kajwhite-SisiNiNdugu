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
        Schema::create('joining_fee_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('joining_fee_obligation_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount_cents')->default(2000);
            $table->date('paid_at');
            $table->string('reference');
            $table->string('proof_path');
            $table->string('original_name');
            $table->string('status')->default('submitted');
            $table->timestamp('submitted_at');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('joining_fee_submissions');
    }
};
