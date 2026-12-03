<?php

namespace App\Console\Commands;

use App\Models\AttendanceRule;
use App\Services\AttendanceRuleService;
use Illuminate\Console\Command;

class RunAttendanceCronCommand extends Command
{
    protected $signature = 'presensi:run-cron {--rule= : Kode atau ID aturan presensi tertentu} {--force : Paksa evaluasi batas jam meski belum melewati jam cutoff}';

    protected $description = 'Jalankan cronjob evaluasi presensi otomatis, cutoff alpa harian, notifikasi wali, dan pemeriksaan jam malam asrama';

    public function handle(AttendanceRuleService $service): int
    {
        $ruleArg = $this->option('rule');
        $force = (bool) $this->option('force');
        $targetRule = null;

        if ($ruleArg) {
            $targetRule = is_numeric($ruleArg)
                ? AttendanceRule::query()->find((int) $ruleArg)
                : AttendanceRule::query()->where('rule_code', (string) $ruleArg)->first();

            if (! $targetRule) {
                $this->error("Aturan presensi '{$ruleArg}' tidak ditemukan.");

                return self::FAILURE;
            }
        }

        $result = $service->runCronJobs($targetRule, $force);

        $this->info(sprintf(
            'Cronjob presensi selesai: %d aturan diproses, %d piket AUTO, %d cutoff ALPA, %d notifikasi wali, %d pengecekan asrama.',
            $result['processed_rules'],
            $result['auto_marked'],
            $result['alpha_marked'],
            $result['notifications_queued'],
            $result['curfew_checked'],
        ));

        return self::SUCCESS;
    }
}
