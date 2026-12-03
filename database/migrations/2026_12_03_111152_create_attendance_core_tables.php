<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_rules', function (Blueprint $table) {
            $table->id();
            $table->uuid('educational_unit_uuid')->nullable();
            $table->string('rule_code', 50)->unique('att_rules_code_uq');
            $table->string('person_type', 20)->default('STUDENT');
            $table->time('min_check_in')->default('06:30:00');
            $table->time('on_time_end')->default('07:00:00');
            $table->time('max_check_in')->default('07:30:00');
            $table->time('min_check_out')->default('15:00:00');
            $table->time('max_check_out')->default('17:30:00');
            $table->time('night_curfew')->nullable()->default('21:00:00');
            $table->unsignedSmallInteger('debounce_seconds')->default(15);
            $table->string('status', 20)->default('ACTIVE');
            $table->timestamps();
        });

        Schema::create('automatic_attendance_rules', function (Blueprint $table) {
            $table->id();
            $table->string('activity', 160);
            $table->json('days_json');
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->boolean('is_forever')->default(false);
            $table->string('status_effect', 120);
            $table->boolean('active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('automatic_attendance_rule_persons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('auto_rule_id')->constrained('automatic_attendance_rules')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->dateTime('created_at')->useCurrent();

            $table->unique(['auto_rule_id', 'person_id'], 'auto_rule_persons_uq');
        });

        Schema::create('attendance_events', function (Blueprint $table) {
            $table->id();
            $table->uuid('event_uuid')->unique('att_events_uuid_uq');
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('credential_id')->nullable()->constrained('person_credentials')->nullOnDelete();
            $table->foreignId('device_id')->nullable()->constrained('attendance_devices')->nullOnDelete();
            $table->string('event_type', 20);
            $table->dateTime('event_time');
            $table->string('source', 20)->default('RFID');
            $table->string('validation_status', 20);
            $table->string('reject_reason', 120)->nullable();
            $table->dateTime('created_at')->useCurrent();

            $table->index(['person_id', 'event_time'], 'att_events_person_time_idx');
            $table->index(['device_id', 'event_time'], 'att_events_device_time_idx');
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->uuid('attendance_uuid')->unique('attendances_uuid_uq');
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('semester_id')->constrained('semesters')->cascadeOnDelete();
            $table->uuid('educational_unit_uuid');
            $table->foreignId('teacher_unit_assignment_id')->nullable()->constrained('teacher_unit_assignments')->nullOnDelete();
            $table->date('attendance_date');
            $table->foreignId('first_check_in_event_id')->nullable()->constrained('attendance_events')->nullOnDelete();
            $table->foreignId('last_check_out_event_id')->nullable()->constrained('attendance_events')->nullOnDelete();
            $table->foreignId('attendance_rule_id')->nullable()->constrained('attendance_rules')->nullOnDelete();
            $table->foreignId('permission_person_id')->nullable()->constrained('attendance_permission_persons')->nullOnDelete();
            $table->foreignId('auto_rule_person_id')->nullable()->constrained('automatic_attendance_rule_persons')->nullOnDelete();
            $table->dateTime('first_check_in_at')->nullable();
            $table->dateTime('last_check_out_at')->nullable();
            $table->string('attendance_status', 25);
            $table->string('verification_status', 20)->default('VERIFIED');
            $table->dateTime('evaluated_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['person_id', 'attendance_date', 'educational_unit_uuid'], 'attendances_person_date_unit_uq');
            $table->index(['academic_year_id', 'semester_id', 'attendance_date'], 'attendances_ay_sem_date_idx');
            $table->index(['teacher_unit_assignment_id', 'attendance_date'], 'attendances_tua_date_idx');
        });

        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->string('recipient_phone', 30);
            $table->string('channel', 20);
            $table->string('message_type', 40);
            $table->text('payload_summary')->nullable();
            $table->string('status', 20)->default('SENT');
            $table->dateTime('sent_at')->nullable();
            $table->dateTime('created_at')->useCurrent();

            $table->index(['person_id', 'created_at'], 'notif_logs_person_created_idx');
        });

        Schema::create('attendance_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_person_id')->constrained('people')->cascadeOnDelete();
            $table->string('entity_type', 50);
            $table->uuid('entity_uuid');
            $table->string('action', 30);
            $table->json('before_data')->nullable();
            $table->json('after_data')->nullable();
            $table->text('reason')->nullable();
            $table->dateTime('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_audit_logs');
        Schema::dropIfExists('notification_logs');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('attendance_events');
        Schema::dropIfExists('automatic_attendance_rule_persons');
        Schema::dropIfExists('automatic_attendance_rules');
        Schema::dropIfExists('attendance_rules');
    }
};
