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
        Schema::create('academic_schedules', function (Blueprint $table): void {
            $table->id();
            $table->uuid('schedule_uuid')->unique();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->restrictOnDelete();
            $table->string('teacher_name', 140);
            $table->string('campus_unit', 30)->index();
            $table->string('day_name', 15)->index();
            $table->string('jp_slot', 10)->index();
            $table->string('time_range', 30);
            $table->unsignedTinyInteger('jp_count')->default(2);
            $table->string('category', 25)->default('PRODUKTIF');
            $table->string('room_name', 80);
            $table->text('notes')->nullable();
            $table->string('status', 20)->default('ACTIVE')->index();
            $table->timestamps();

            $table->unique(['academic_year_id', 'class_id', 'day_name', 'jp_slot'], 'schedule_class_slot_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('academic_schedules');
    }
};
