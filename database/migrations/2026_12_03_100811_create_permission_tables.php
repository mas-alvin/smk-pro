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
        Schema::create('permission_types', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 120);
            $table->string('attendance_impact', 80);
            $table->boolean('requires_attachment')->default(true);
            $table->boolean('free_gate')->default(true);
            $table->string('approver_role', 100)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('attendance_permissions', function (Blueprint $table): void {
            $table->id();
            $table->uuid('permission_uuid')->unique();
            $table->string('permission_code', 30)->unique();
            $table->foreignId('permission_type_id')->constrained('permission_types')->restrictOnDelete();
            $table->string('title', 160);
            $table->text('reason');
            $table->dateTime('start_at');
            $table->dateTime('end_at');
            $table->string('scope_type', 30)->default('FULL_DAY');
            $table->boolean('free_gate')->default(true);
            $table->string('status', 20)->default('SUBMITTED');
            $table->foreignId('requested_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->foreignId('approved_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('approver_name', 120)->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();

            $table->index(['start_at', 'end_at', 'status']);
        });

        Schema::create('attendance_permission_persons', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('permission_id')->constrained('attendance_permissions')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->text('notes')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['permission_id', 'person_id']);
        });

        Schema::create('attendance_permission_statuses', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('permission_id')->constrained('attendance_permissions')->cascadeOnDelete();
            $table->string('status', 20);
            $table->text('notes')->nullable();
            $table->foreignId('changed_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('changed_by_name', 120)->nullable();
            $table->timestamp('changed_at')->useCurrent();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['permission_id', 'changed_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendance_permission_statuses');
        Schema::dropIfExists('attendance_permission_persons');
        Schema::dropIfExists('attendance_permissions');
        Schema::dropIfExists('permission_types');
    }
};
