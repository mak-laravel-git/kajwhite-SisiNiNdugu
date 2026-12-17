<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('membership_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_profile_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('membership_number')->nullable();
            $table->string('source', 20);
            $table->date('registered_at')->nullable();
            $table->date('fee_paid_at')->nullable();
            $table->date('joined_at');
            $table->date('ended_at')->nullable();
            $table->string('end_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('membership_periods');
    }
};
