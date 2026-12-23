<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('academic_schedules', function (Blueprint $table): void {
            if (! Schema::hasColumn('academic_schedules', 'total_meetings')) {
                $table->unsignedSmallInteger('total_meetings')->default(16)->after('jp_count');
            }
            if (! Schema::hasColumn('academic_schedules', 'uts_meeting_number')) {
                $table->unsignedSmallInteger('uts_meeting_number')->nullable()->default(8)->after('total_meetings');
            }
            if (! Schema::hasColumn('academic_schedules', 'uas_meeting_number')) {
                $table->unsignedSmallInteger('uas_meeting_number')->nullable()->default(16)->after('uts_meeting_number');
            }
        });

        Schema::table('lesson_meetings', function (Blueprint $table): void {
            if (! Schema::hasColumn('lesson_meetings', 'teacher_status')) {
                $table->string('teacher_status', 24)->default('HADIR')->after('status');
            }
            if (! Schema::hasColumn('lesson_meetings', 'substitute_teacher_name')) {
                $table->string('substitute_teacher_name', 160)->nullable()->after('teacher_status');
            }
            if (! Schema::hasColumn('lesson_meetings', 'teacher_notes')) {
                $table->string('teacher_notes', 500)->nullable()->after('substitute_teacher_name');
            }
        });
    }

    public function down(): void
    {
        Schema::table('lesson_meetings', function (Blueprint $table): void {
            $dropCols = array_values(array_filter(
                ['teacher_status', 'substitute_teacher_name', 'teacher_notes'],
                fn (string $col) => Schema::hasColumn('lesson_meetings', $col),
            ));
            if ($dropCols !== []) {
                $table->dropColumn($dropCols);
            }
        });

        Schema::table('academic_schedules', function (Blueprint $table): void {
            $dropCols = array_values(array_filter(
                ['total_meetings', 'uts_meeting_number', 'uas_meeting_number'],
                fn (string $col) => Schema::hasColumn('academic_schedules', $col),
            ));
            if ($dropCols !== []) {
                $table->dropColumn($dropCols);
            }
        });
    }
};
