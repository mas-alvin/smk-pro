<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('academic_calendar_events', function (Blueprint $table): void {
            $table->time('custom_min_check_in')->nullable()->after('attendance_impact_label');
            $table->time('custom_on_time_end')->nullable()->after('custom_min_check_in');
            $table->time('custom_max_check_in')->nullable()->after('custom_on_time_end');
            $table->time('custom_min_check_out')->nullable()->after('custom_max_check_in');
            $table->time('custom_max_check_out')->nullable()->after('custom_min_check_out');
        });
    }

    public function down(): void
    {
        Schema::table('academic_calendar_events', function (Blueprint $table): void {
            $table->dropColumn([
                'custom_min_check_in',
                'custom_on_time_end',
                'custom_max_check_in',
                'custom_min_check_out',
                'custom_max_check_out',
            ]);
        });
    }
};
