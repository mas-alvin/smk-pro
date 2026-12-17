<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('journal_labels', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('schedule_id')->constrained('academic_schedules')->cascadeOnDelete();
            $table->string('name', 80);
            $table->string('severity', 20)->default('warning');
            $table->timestamps();

            $table->unique(['user_id', 'schedule_id', 'name'], 'journal_labels_user_sched_name_uq');
            $table->index(['schedule_id', 'user_id'], 'journal_labels_sched_user_idx');
        });

        Schema::create('journal_attendance_labels', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('schedule_id')->constrained('academic_schedules')->cascadeOnDelete();
            $table->foreignId('lesson_meeting_id')->constrained('lesson_meetings')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('journal_label_id')->constrained('journal_labels')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['lesson_meeting_id', 'person_id', 'journal_label_id'], 'journal_att_lbl_meet_person_lbl_uq');
            $table->index(['schedule_id', 'user_id', 'person_id'], 'journal_att_lbl_scope_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('journal_attendance_labels');
        Schema::dropIfExists('journal_labels');
    }
};
