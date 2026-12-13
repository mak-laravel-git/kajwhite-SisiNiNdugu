<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fund_distributions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('claim_id')->nullable()->constrained()->nullOnDelete();
            $table->string('recipient_name');
            $table->string('recipient_relationship')->nullable();
            $table->foreignId('recipient_member_profile_id')->nullable()->constrained('member_profiles')->nullOnDelete();
            $table->string('collection_method');
            $table->unsignedInteger('verified_contributions_count')->default(0);
            $table->unsignedInteger('total_expected_cents')->default(0);
            $table->unsignedInteger('total_collected_cents')->default(0);
            $table->unsignedInteger('administrative_fee_cents')->default(0);
            $table->unsignedInteger('distribution_amount_cents')->default(0);
            $table->unsignedInteger('distributed_amount_cents')->default(0);
            $table->unsignedInteger('remaining_balance_cents')->default(0);
            $table->string('fee_settlement')->default('deducted_from_funds');
            $table->string('status')->default('pending');
            $table->date('distribution_date')->nullable();
            $table->string('payment_reference')->nullable();
            $table->text('admin_notes')->nullable();
            $table->boolean('recipient_visible')->default(true);
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['recipient_member_profile_id', 'recipient_visible'], 'fd_recipient_visible_index');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fund_distributions');
    }
};
