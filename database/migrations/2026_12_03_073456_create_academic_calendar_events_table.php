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
        Schema::create('academic_calendar_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->string('title', 160);
            $table->string('event_type', 30)->index();
            $table->string('scope_type', 20)->default('ALL')->index();
            $table->foreignId('major_id')->nullable()->constrained('majors')->nullOnDelete();
            $table->string('grade_level', 10)->nullable();
            $table->date('start_date')->index();
            $table->date('end_date')->index();
            $table->boolean('affects_attendance')->default(false);
            $table->string('attendance_impact_label', 160)->default('Hari Efektif KBM');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('academic_calendar_event_classes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('event_id')->constrained('academic_calendar_events')->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['event_id', 'class_id'], 'calendar_event_class_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('academic_calendar_event_classes');
        Schema::dropIfExists('academic_calendar_events');
    }
};
