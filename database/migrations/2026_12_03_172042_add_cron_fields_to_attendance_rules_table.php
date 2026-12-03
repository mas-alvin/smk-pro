<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_rules', function (Blueprint $table) {
            $table->boolean('auto_alpha_enabled')->default(true)->after('status');
            $table->string('auto_alpha_cron', 60)->default('45 7 * * 1-6')->after('auto_alpha_enabled');
            $table->boolean('curfew_check_enabled')->default(false)->after('auto_alpha_cron');
            $table->string('curfew_cron', 60)->default('15 21 * * *')->after('curfew_check_enabled');
            $table->boolean('notify_guardian_on_alpha')->default(true)->after('curfew_cron');
            $table->timestamp('last_cron_run_at')->nullable()->after('notify_guardian_on_alpha');
            $table->string('last_cron_summary', 255)->nullable()->after('last_cron_run_at');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_rules', function (Blueprint $table) {
            $table->dropColumn([
                'auto_alpha_enabled',
                'auto_alpha_cron',
                'curfew_check_enabled',
                'curfew_cron',
                'notify_guardian_on_alpha',
                'last_cron_run_at',
                'last_cron_summary',
            ]);
        });
    }
};
