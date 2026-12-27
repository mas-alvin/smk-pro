<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_rules', function (Blueprint $table): void {
            $table->string('schedule_mode', 20)->default('FIXED')->after('person_type');
            $table->unsignedSmallInteger('early_check_in_minutes')->default(30)->after('schedule_mode');
            $table->unsignedSmallInteger('late_tolerance_minutes')->default(15)->after('early_check_in_minutes');
            $table->unsignedSmallInteger('max_late_minutes')->default(60)->after('late_tolerance_minutes');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_rules', function (Blueprint $table): void {
            $table->dropColumn([
                'schedule_mode',
                'early_check_in_minutes',
                'late_tolerance_minutes',
                'max_late_minutes',
            ]);
        });
    }
};
