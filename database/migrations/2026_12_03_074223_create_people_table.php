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
        Schema::create('people', function (Blueprint $table): void {
            $table->id();
            $table->uuid('central_user_uuid')->unique();
            $table->uuid('educational_unit_uuid');
            $table->string('unit_code', 30);
            $table->string('unit_placement', 30);
            $table->string('person_type', 20);
            $table->string('full_name', 160);
            $table->string('gender', 10)->nullable();
            $table->string('identity_number', 50);
            $table->string('guardian_phone', 30)->nullable();
            $table->string('status', 20)->default('ACTIVE');
            $table->text('notes')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();

            $table->index(['educational_unit_uuid', 'person_type']);
            $table->index(['unit_code', 'status']);
            $table->index('identity_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('people');
    }
};
