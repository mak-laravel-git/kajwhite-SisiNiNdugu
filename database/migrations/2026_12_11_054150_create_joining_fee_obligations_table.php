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
        Schema::create('joining_fee_obligations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_profile_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedInteger('amount_cents')->default(2000);
            $table->string('status')->default('unpaid');
            $table->text('exemption_reason')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('joining_fee_obligations');
    }
};
