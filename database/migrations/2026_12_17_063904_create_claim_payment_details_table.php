<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('claim_payment_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('claim_id')->unique()->constrained()->cascadeOnDelete();
            // Text columns: these values are stored encrypted.
            $table->text('account_holder_name');
            $table->text('zelle_contact');
            $table->text('bank_name')->nullable();
            $table->string('relationship', 100)->nullable();
            $table->text('note')->nullable();
            $table->string('qr_path')->nullable();
            $table->string('qr_original_name')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('claim_payment_details');
    }
};
