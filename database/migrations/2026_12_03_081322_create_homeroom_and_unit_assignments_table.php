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
        Schema::create('homeroom_assignments', function (Blueprint $table): void {
            $table->id();
            $table->uuid('assignment_uuid')->unique();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('homeroom_person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('counselor_person_id')->constrained('people')->cascadeOnDelete();
            $table->string('sk_number', 100)->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['class_id', 'academic_year_id', 'is_active'], 'homeroom_class_year_active_idx');
            $table->index(['homeroom_person_id', 'academic_year_id'], 'homeroom_person_year_idx');
            $table->index(['counselor_person_id', 'academic_year_id'], 'counselor_person_year_idx');
        });

        Schema::create('teacher_unit_assignments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('person_id')->unique()->constrained('people')->cascadeOnDelete();
            $table->string('placement_label', 60);
            $table->string('morning_unit', 60);
            $table->string('morning_time', 60);
            $table->string('morning_subject', 160);
            $table->string('morning_room', 100);
            $table->string('afternoon_unit', 60)->nullable();
            $table->string('afternoon_time', 60)->nullable();
            $table->string('afternoon_subject', 160)->nullable();
            $table->string('afternoon_room', 100)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teacher_unit_assignments');
        Schema::dropIfExists('homeroom_assignments');
    }
};
