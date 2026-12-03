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
        Schema::create('student_mutations', function (Blueprint $table): void {
            $table->id();
            $table->uuid('mutation_uuid')->unique();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('from_class_id')->nullable()->constrained('classes')->nullOnDelete();
            $table->foreignId('target_class_id')->nullable()->constrained('classes')->nullOnDelete();
            $table->string('mutation_type', 30);
            $table->date('effective_date');
            $table->string('external_school_name', 180)->nullable();
            $table->string('certificate_number', 100)->nullable();
            $table->text('reason');
            $table->string('verification_status', 30)->default('PENDING');
            $table->foreignId('recorded_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('recorded_by_name', 120)->nullable();
            $table->foreignId('approved_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();

            $table->index(['academic_year_id', 'mutation_type']);
            $table->index(['person_id', 'effective_date']);
        });

        Schema::create('student_mutation_statuses', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('mutation_id')->constrained('student_mutations')->cascadeOnDelete();
            $table->string('status', 30);
            $table->text('notes')->nullable();
            $table->foreignId('changed_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('changed_by_name', 120)->nullable();
            $table->timestamp('changed_at')->useCurrent();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['mutation_id', 'changed_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_mutation_statuses');
        Schema::dropIfExists('student_mutations');
    }
};
