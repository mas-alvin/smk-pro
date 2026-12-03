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
        Schema::create('attendance_devices', function (Blueprint $table): void {
            $table->id();
            $table->uuid('educational_unit_uuid');
            $table->string('device_code', 50)->unique();
            $table->string('device_name', 120);
            $table->string('device_type', 30)->default('MULTI_DIRECTION');
            $table->string('device_token_hash', 255);
            $table->string('ip_address', 45)->nullable();
            $table->string('location_description', 180)->nullable();
            $table->timestamp('last_seen_at')->nullable();
            $table->string('status', 20)->default('ACTIVE');
            $table->timestamps();
        });

        Schema::create('person_credentials', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->foreignId('device_id')->nullable()->constrained('attendance_devices')->nullOnDelete();
            $table->string('credential_type', 20)->default('RFID');
            $table->string('credential_value', 150);
            $table->string('status', 20)->default('ACTIVE');
            $table->boolean('is_active')->default(true);
            $table->text('block_reason')->nullable();
            $table->timestamp('issued_at')->nullable();
            $table->timestamp('blocked_at')->nullable();
            $table->timestamps();

            $table->unique(['credential_type', 'credential_value']);
            $table->index(['person_id', 'is_active']);
        });

        Schema::create('person_credential_devices', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('credential_id')->constrained('person_credentials')->cascadeOnDelete();
            $table->foreignId('device_id')->constrained('attendance_devices')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['credential_id', 'device_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('person_credential_devices');
        Schema::dropIfExists('person_credentials');
        Schema::dropIfExists('attendance_devices');
    }
};
