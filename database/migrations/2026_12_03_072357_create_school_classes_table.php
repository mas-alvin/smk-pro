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
        Schema::create('classes', function (Blueprint $table): void {
            $table->id();
            $table->uuid('class_uuid')->unique();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('major_id')->constrained('majors')->restrictOnDelete();
            $table->string('class_code', 40);
            $table->string('class_name', 100);
            $table->string('grade_level', 10)->index();
            $table->string('campus_unit', 20)->index();
            $table->string('homeroom_teacher_name', 140);
            $table->unsignedSmallInteger('capacity')->default(36);
            $table->unsignedSmallInteger('students_count')->default(0);
            $table->string('status', 20)->default('ACTIVE')->index();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['academic_year_id', 'campus_unit', 'class_code'], 'classes_year_unit_code_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('classes');
    }
};
