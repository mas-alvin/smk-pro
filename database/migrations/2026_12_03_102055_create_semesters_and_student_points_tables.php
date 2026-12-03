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
        Schema::create('semesters', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->string('name', 20);
            $table->date('start_date');
            $table->date('end_date');
            $table->boolean('is_active')->default(false);
            $table->timestamps();

            $table->unique(['academic_year_id', 'name']);
        });

        Schema::create('achievement_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 140);
            $table->string('level', 60);
            $table->smallInteger('default_points')->default(25);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('violation_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 140);
            $table->string('severity', 20);
            $table->smallInteger('default_points')->default(10);
            $table->text('default_sanction')->nullable();
            $table->timestamps();
        });

        Schema::create('student_points', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->integer('achievement_points')->default(0);
            $table->integer('violation_points')->default(0);
            $table->integer('net_points')->default(0);
            $table->timestamps();

            $table->unique(['person_id', 'academic_year_id', 'semester_id'], 'student_points_person_year_sem_unique');
        });

        Schema::create('student_point_transactions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('student_point_id')->constrained('student_points')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('classes')->nullOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->boolean('is_positive');
            $table->string('kind', 20);
            $table->foreignId('achievement_category_id')->nullable()->constrained('achievement_categories')->nullOnDelete();
            $table->foreignId('violation_category_id')->nullable()->constrained('violation_categories')->nullOnDelete();
            $table->string('title', 200);
            $table->smallInteger('points');
            $table->foreignId('handler_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('handler_name', 140);
            $table->text('sanction')->nullable();
            $table->string('status', 30)->default('Terverifikasi');
            $table->date('recorded_at');
            $table->timestamps();

            $table->index(['student_point_id', 'recorded_at'], 'spt_point_recorded_idx');
            $table->index(['person_id', 'kind', 'recorded_at'], 'spt_person_kind_date_idx');
            $table->index(['academic_year_id', 'semester_id', 'kind'], 'spt_year_sem_kind_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_point_transactions');
        Schema::dropIfExists('student_points');
        Schema::dropIfExists('violation_categories');
        Schema::dropIfExists('achievement_categories');
        Schema::dropIfExists('semesters');
    }
};
