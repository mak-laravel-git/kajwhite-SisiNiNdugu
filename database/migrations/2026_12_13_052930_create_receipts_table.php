<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('receipts', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number')->unique();
            $table->foreignId('member_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('campaign_obligation_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('joining_fee_obligation_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('campaign_id')->nullable()->constrained()->nullOnDelete();
            $table->string('label');
            $table->unsignedInteger('amount_cents');
            $table->string('zelle_reference')->nullable();
            $table->date('paid_at')->nullable();
            $table->timestamp('verified_at');
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('member_profile_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('receipts');
    }
};
