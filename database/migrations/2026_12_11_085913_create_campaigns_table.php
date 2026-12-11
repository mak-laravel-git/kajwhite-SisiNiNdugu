<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('claim_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('title');
            $table->string('deceased_name');
            $table->text('public_description');
            $table->text('private_notes')->nullable();
            $table->unsignedInteger('amount_per_member_cents');
            $table->date('date_of_loss');
            $table->timestamp('announcement_at')->nullable();
            $table->timestamp('due_at')->nullable();
            $table->unsignedInteger('expected_contributors')->default(0);
            $table->string('collection_method');
            $table->text('authorized_destination')->nullable();
            $table->string('visibility');
            $table->string('status');
            $table->foreignId('created_by')->constrained('users');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaigns');
    }
};
