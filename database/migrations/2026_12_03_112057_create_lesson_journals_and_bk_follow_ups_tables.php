<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_meetings', function (Blueprint $table) {
            $table->id();
            $table->uuid('meeting_uuid')->unique('lesson_meetings_uuid_uq');
            $table->foreignId('schedule_id')->constrained('academic_schedules')->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('teacher_person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('teacher_attendance_id')->nullable()->constrained('attendances')->nullOnDelete();
            $table->unsignedSmallInteger('meeting_number');
            $table->date('meeting_date');
            $table->text('journal_topic');
            $table->text('learning_objective')->nullable();
            $table->string('status', 20)->default('DRAFT');
            $table->timestamps();

            $table->unique(['schedule_id', 'meeting_number'], 'lesson_meetings_sched_num_uq');
        });

        Schema::create('journal_attendance', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_meeting_id')->constrained('lesson_meetings')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('attendance_id')->nullable()->constrained('attendances')->nullOnDelete();
            $table->string('recommended_status', 25);
            $table->string('final_status', 25);
            $table->boolean('is_overridden')->default(false);
            $table->text('override_reason')->nullable();
            $table->foreignId('verified_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->dateTime('verified_at')->nullable();
            $table->timestamps();

            $table->unique(['lesson_meeting_id', 'person_id'], 'journal_att_meet_person_uq');
        });

        Schema::create('bk_follow_ups', function (Blueprint $table) {
            $table->id();
            $table->uuid('follow_up_uuid')->unique('bk_follow_ups_uuid_uq');
            $table->foreignId('student_person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('counselor_person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->string('risk_level', 20);
            $table->string('action_type', 80);
            $table->unsignedSmallInteger('alpha_count')->default(0);
            $table->unsignedSmallInteger('consecutive_alpha')->default(0);
            $table->unsignedSmallInteger('late_count')->default(0);
            $table->text('notes');
            $table->foreignId('point_transaction_id')->nullable()->constrained('student_point_transactions')->nullOnDelete();
            $table->foreignId('notification_log_id')->nullable()->constrained('notification_logs')->nullOnDelete();
            $table->dateTime('followed_up_at')->useCurrent();
            $table->timestamps();

            $table->index(['student_person_id', 'academic_year_id', 'semester_id'], 'bk_fu_student_ay_sem_idx');
            $table->index(['counselor_person_id', 'risk_level'], 'bk_fu_counselor_risk_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bk_follow_ups');
        Schema::dropIfExists('journal_attendance');
        Schema::dropIfExists('lesson_meetings');
    }
};
