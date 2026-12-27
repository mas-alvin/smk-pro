<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\RbacUserRole;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use ZipArchive;

class SystemSettingService
{
    private const DEPRECATED_SETTING_KEYS = [
        'academic_year_label',
        'active_semester',
        'gate_open_time',
        'gate_ontime_limit',
        'gate_tolerance_minutes',
        'auto_absent_cutoff',
        'gate_night_curfew',
        'rfid_debounce_seconds',
        'api_rate_limit',
        'dapodik_sync_schedule',
    ];

    /**
     * @var array<int, string>
     */
    private const MAINTENANCE_BYPASS_ROLES = [
        'super_admin',
        'super-admin',
        'smks.api.admin',
        'sys_admin',
    ];

    /**
     * @return list<array<string, string>>
     */
    public function coreSettingsDefinitions(): array
    {
        return [
            ['setting_key' => 'app_name', 'setting_group' => 'GENERAL', 'label' => 'Nama Aplikasi', 'setting_value' => config('institution.name', 'e-SMK MT Pro'), 'value_type' => 'string'],
            ['setting_key' => 'app_subtitle', 'setting_group' => 'GENERAL', 'label' => 'Sub-judul Sidebar', 'setting_value' => config('institution.subtitle', 'Sistem Informasi Akademik'), 'value_type' => 'string'],
            ['setting_key' => 'school_name', 'setting_group' => 'GENERAL', 'label' => 'Nama Resmi Lembaga', 'setting_value' => "SMK Al-Mujtama' Pro", 'value_type' => 'string'],
            ['setting_key' => 'theme_mode', 'setting_group' => 'GENERAL', 'label' => 'Tema Tampilan Sistem', 'setting_value' => 'system', 'value_type' => 'select'],
            ['setting_key' => 'style_template', 'setting_group' => 'GENERAL', 'label' => 'Template Gaya Warna Sidebar', 'setting_value' => 'emerald_classic', 'value_type' => 'select'],
            ['setting_key' => 'maintenance_mode', 'setting_group' => 'GENERAL', 'label' => 'Mode Pemeliharaan Sistem', 'setting_value' => 'false', 'value_type' => 'boolean'],
            ['setting_key' => 'maintenance_message', 'setting_group' => 'GENERAL', 'label' => 'Pesan Mode Pemeliharaan', 'setting_value' => 'Sistem sedang dalam pemeliharaan berkala. Hanya Administrator / SysAdmin yang dapat mengakses layanan sementara.', 'value_type' => 'textarea'],

            ['setting_key' => 'wa_gateway_enabled', 'setting_group' => 'NOTIFICATION', 'label' => 'Aktifkan Gateway WhatsApp Wali', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'wa_notify_late', 'setting_group' => 'NOTIFICATION', 'label' => 'Kirim Notifikasi Saat Siswa Terlambat', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'wa_notify_absent_cutoff', 'setting_group' => 'NOTIFICATION', 'label' => 'Kirim Notifikasi Saat Cutoff Alpa', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'wa_sender_label', 'setting_group' => 'NOTIFICATION', 'label' => 'Nama Pengirim / Header Pesan WA', 'setting_value' => 'KESISWAAN SMK AMT', 'value_type' => 'string'],

            ['setting_key' => 'backup_enabled', 'setting_group' => 'SECURITY', 'label' => 'Aktifkan Backup Otomatis ke Drive', 'setting_value' => 'false', 'value_type' => 'boolean'],
            ['setting_key' => 'backup_drive_provider', 'setting_group' => 'SECURITY', 'label' => 'Provider Penyimpanan Drive', 'setting_value' => 'local_archive', 'value_type' => 'select'],
            ['setting_key' => 'backup_drive_folder', 'setting_group' => 'SECURITY', 'label' => 'ID Folder / Path Tujuan Drive', 'setting_value' => 'smk-pro-backups', 'value_type' => 'string'],
            ['setting_key' => 'backup_schedule', 'setting_group' => 'SECURITY', 'label' => 'Jadwal Backup Harian', 'setting_value' => '02:00', 'value_type' => 'time'],
            ['setting_key' => 'backup_retention_days', 'setting_group' => 'SECURITY', 'label' => 'Retensi Arsip Backup (Hari)', 'setting_value' => '30', 'value_type' => 'integer'],
            ['setting_key' => 'backup_include_attendance', 'setting_group' => 'SECURITY', 'label' => 'Sertakan Data Absensi & Jurnal Mapel', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'backup_include_transactions', 'setting_group' => 'SECURITY', 'label' => 'Sertakan Data Transaksi Kesiswaan & Akademik', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'last_backup_at', 'setting_group' => 'SECURITY', 'label' => 'Waktu Backup Terakhir', 'setting_value' => '', 'value_type' => 'readonly'],
        ];
    }

    public function ensureCoreSettings(): void
    {
        if (! Schema::hasTable('system_settings')) {
            return;
        }

        SystemSetting::query()
            ->whereIn('setting_key', self::DEPRECATED_SETTING_KEYS)
            ->delete();

        foreach ($this->coreSettingsDefinitions() as $row) {
            SystemSetting::query()->firstOrCreate(['setting_key' => $row['setting_key']], $row);
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getSystemSettings(): array
    {
        $this->ensureCoreSettings();

        return SystemSetting::query()
            ->select(['id', 'setting_key', 'setting_group', 'label', 'setting_value', 'value_type'])
            ->whereIn('setting_group', ['GENERAL', 'NOTIFICATION', 'SECURITY'])
            ->orderBy('setting_group')
            ->orderBy('id')
            ->get()
            ->toArray();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function updateSettings(array $settings): array
    {
        $this->ensureCoreSettings();

        DB::transaction(function () use ($settings): void {
            foreach ($settings as $row) {
                $key = (string) ($row['setting_key'] ?? '');
                if ($key === '' || $key === 'last_backup_at' || in_array($key, self::DEPRECATED_SETTING_KEYS, true)) {
                    continue;
                }
                $val = (string) ($row['setting_value'] ?? '');
                SystemSetting::query()
                    ->where('setting_key', $key)
                    ->update(['setting_value' => $val]);
            }
        });

        return $this->getSystemSettings();
    }

    /**
     * @return array{
     *     app_name: string,
     *     app_subtitle: string,
     *     school_name: string,
     *     theme_mode: string,
     *     style_template: string,
     *     maintenance_mode: bool,
     *     maintenance_message: string
     * }
     */
    public function getRuntimeAppearanceConfig(): array
    {
        $defaults = [
            'app_name' => (string) config('institution.name', 'e-SMK MT Pro'),
            'app_subtitle' => (string) config('institution.subtitle', 'Sistem Informasi Akademik'),
            'school_name' => "SMK Al-Mujtama' Pro",
            'theme_mode' => 'system',
            'style_template' => 'emerald_classic',
            'maintenance_mode' => false,
            'maintenance_message' => 'Sistem sedang dalam pemeliharaan berkala. Hanya Administrator / SysAdmin yang dapat mengakses layanan sementara.',
        ];

        try {
            if (! Schema::hasTable('system_settings')) {
                return $defaults;
            }

            $rows = SystemSetting::query()
                ->whereIn('setting_key', [
                    'app_name',
                    'app_subtitle',
                    'school_name',
                    'theme_mode',
                    'style_template',
                    'maintenance_mode',
                    'maintenance_message',
                ])
                ->pluck('setting_value', 'setting_key');

            $themeMode = strtolower(trim((string) ($rows['theme_mode'] ?? $defaults['theme_mode'])));
            if (! in_array($themeMode, ['light', 'dark', 'system'], true)) {
                $themeMode = 'system';
            }

            $styleTemplate = strtolower(trim((string) ($rows['style_template'] ?? $defaults['style_template'])));
            if (! in_array($styleTemplate, ['emerald_classic', 'clean_neutral'], true)) {
                $styleTemplate = 'emerald_classic';
            }

            return [
                'app_name' => trim((string) ($rows['app_name'] ?? '')) ?: $defaults['app_name'],
                'app_subtitle' => trim((string) ($rows['app_subtitle'] ?? '')) ?: $defaults['app_subtitle'],
                'school_name' => trim((string) ($rows['school_name'] ?? '')) ?: $defaults['school_name'],
                'theme_mode' => $themeMode,
                'style_template' => $styleTemplate,
                'maintenance_mode' => strtolower(trim((string) ($rows['maintenance_mode'] ?? 'false'))) === 'true',
                'maintenance_message' => trim((string) ($rows['maintenance_message'] ?? '')) ?: $defaults['maintenance_message'],
            ];
        } catch (\Throwable) {
            return $defaults;
        }
    }

    public function userHasMaintenanceBypass(?User $user): bool
    {
        $candidates = [];

        $ssoRoles = session('sso_roles', []);
        if (is_array($ssoRoles)) {
            foreach ($ssoRoles as $role) {
                if (is_array($role)) {
                    foreach (['code', 'slug', 'name', 'role_code'] as $field) {
                        if (! empty($role[$field])) {
                            $candidates[] = strtolower(trim((string) $role[$field]));
                        }
                    }
                } elseif (is_string($role) && $role !== '') {
                    $candidates[] = strtolower(trim($role));
                }
            }
        }

        if ($user) {
            try {
                $assignments = RbacUserRole::query()
                    ->with('role:id,role_code,role_name')
                    ->where('user_id', $user->id)
                    ->where('status', 'ACTIVE')
                    ->get();

                foreach ($assignments as $assignment) {
                    if ($assignment->role?->role_code) {
                        $candidates[] = strtolower(trim((string) $assignment->role->role_code));
                    }
                }
            } catch (\Throwable) {
                // Abaikan jika RBAC belum tersedia pada environment test
            }
        }

        foreach (array_unique($candidates) as $candidate) {
            if (in_array($candidate, self::MAINTENANCE_BYPASS_ROLES, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<int, array{filename: string, size_bytes: int, created_at: string, download_url: string}>
     */
    public function getBackupHistory(): array
    {
        $dir = storage_path('app/backups');
        if (! is_dir($dir)) {
            return [];
        }

        $files = collect(File::files($dir))
            ->filter(fn (\SplFileInfo $file): bool => str_ends_with($file->getFilename(), '.zip') || str_ends_with($file->getFilename(), '.json'))
            ->sortByDesc(fn (\SplFileInfo $file): int => $file->getMTime())
            ->take(10)
            ->values();

        return $files->map(fn (\SplFileInfo $file): array => [
            'filename' => $file->getFilename(),
            'size_bytes' => $file->getSize(),
            'created_at' => date('Y-m-d H:i:s', $file->getMTime()),
            'download_url' => route('pengaturan.setting.backup.download', ['file' => $file->getFilename()]),
        ])->all();
    }

    /**
     * @return array<string, mixed>
     */
    public function createBackupArchive(): array
    {
        $this->ensureCoreSettings();

        $settings = SystemSetting::query()
            ->whereIn('setting_key', [
                'backup_drive_provider',
                'backup_drive_folder',
                'backup_retention_days',
                'backup_include_attendance',
                'backup_include_transactions',
            ])
            ->pluck('setting_value', 'setting_key');

        $includeAttendance = ($settings['backup_include_attendance'] ?? 'true') === 'true';
        $includeTransactions = ($settings['backup_include_transactions'] ?? 'true') === 'true';

        $tables = ['system_settings'];
        if ($includeAttendance) {
            array_push($tables, 'attendances', 'attendance_events', 'lesson_meetings', 'journal_attendance');
        }
        if ($includeTransactions) {
            array_push($tables, 'attendance_permissions', 'student_points', 'student_point_transactions', 'bk_follow_ups', 'academic_schedules', 'academic_calendar_events');
        }

        $snapshot = [];
        $totalRecords = 0;
        foreach (array_unique($tables) as $table) {
            if (! Schema::hasTable($table)) {
                continue;
            }
            $rows = DB::table($table)->get()->map(fn (object $r): array => (array) $r)->all();
            $snapshot[$table] = $rows;
            $totalRecords += count($rows);
        }

        $timestamp = now()->format('Ymd-His');
        $dir = storage_path('app/backups');
        File::ensureDirectoryExists($dir);

        $manifest = [
            'generated_at' => now()->toIso8601String(),
            'provider' => (string) ($settings['backup_drive_provider'] ?? 'local_archive'),
            'target_folder' => (string) ($settings['backup_drive_folder'] ?? 'smk-pro-backups'),
            'tables' => array_keys($snapshot),
            'total_records' => $totalRecords,
        ];

        $zipFilename = "smk-pro-backup-{$timestamp}.zip";
        $zipPath = $dir.'/'.$zipFilename;
        $storedFilename = $zipFilename;

        if (class_exists(ZipArchive::class)) {
            $zip = new ZipArchive;
            if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true) {
                $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
                foreach ($snapshot as $table => $rows) {
                    $zip->addFromString("{$table}.json", json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
                }
                $zip->close();
            } else {
                $storedFilename = "smk-pro-backup-{$timestamp}.json";
                File::put($dir.'/'.$storedFilename, json_encode(['manifest' => $manifest, 'data' => $snapshot], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            }
        } else {
            $storedFilename = "smk-pro-backup-{$timestamp}.json";
            File::put($dir.'/'.$storedFilename, json_encode(['manifest' => $manifest, 'data' => $snapshot], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        }

        $retentionDays = max(1, (int) ($settings['backup_retention_days'] ?? 30));
        $cutoffTimestamp = now()->subDays($retentionDays)->getTimestamp();
        foreach (File::files($dir) as $existingFile) {
            if ($existingFile->getMTime() < $cutoffTimestamp) {
                @File::delete($existingFile->getPathname());
            }
        }

        $nowFormatted = now()->format('Y-m-d H:i:s');
        SystemSetting::query()
            ->where('setting_key', 'last_backup_at')
            ->update(['setting_value' => $nowFormatted]);

        $fullPath = $dir.'/'.$storedFilename;

        return [
            'filename' => $storedFilename,
            'size_bytes' => is_file($fullPath) ? filesize($fullPath) : 0,
            'created_at' => $nowFormatted,
            'tables_count' => count($snapshot),
            'records_count' => $totalRecords,
            'download_url' => route('pengaturan.setting.backup.download', ['file' => $storedFilename]),
            'history' => $this->getBackupHistory(),
            'settings' => $this->getSystemSettings(),
        ];
    }

    /**
     * @return array<int, string>
     */
    public function getWeeklyHolidays(): array
    {
        try {
            $raw = SystemSetting::query()
                ->where('setting_key', 'school_weekly_holiday')
                ->value('setting_value');
        } catch (\Throwable) {
            return ['JUMAT'];
        }

        if ($raw === null) {
            return ['JUMAT'];
        }

        $trimmed = trim((string) $raw);
        if ($trimmed === '' || strtoupper($trimmed) === 'NONE') {
            return [];
        }

        $allowed = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];

        return collect(explode(',', $trimmed))
            ->map(fn (string $day): string => strtoupper(trim($day)))
            ->filter(fn (string $day): bool => in_array($day, $allowed, true))
            ->unique()
            ->values()
            ->all();
    }

    /**
     * @param  array<int, string>  $days
     * @return array<int, string>
     */
    public function setWeeklyHolidays(array $days): array
    {
        $allowed = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];
        $clean = collect($days)
            ->map(fn (string $day): string => strtoupper(trim($day)))
            ->filter(fn (string $day): bool => in_array($day, $allowed, true))
            ->unique()
            ->values()
            ->all();

        SystemSetting::query()->updateOrCreate(
            ['setting_key' => 'school_weekly_holiday'],
            [
                'setting_group' => 'PRESENSI',
                'label' => 'Hari Libur Mingguan Sekolah',
                'setting_value' => empty($clean) ? 'NONE' : implode(',', $clean),
                'value_type' => 'STRING',
            ],
        );

        return $clean;
    }

    /**
     * @return array<int, array<string, string>>
     */
    public function defaultJpSlots(): array
    {
        return [
            ['key' => 'JP1', 'label' => 'JP 1', 'start_time' => '07:30', 'end_time' => '08:40', 'type' => 'lesson', 'note' => ''],
            ['key' => 'JP2', 'label' => 'JP 2', 'start_time' => '08:40', 'end_time' => '09:50', 'type' => 'lesson', 'note' => ''],
            ['key' => 'BREAK', 'label' => 'ISTIRAHAT', 'start_time' => '09:50', 'end_time' => '10:10', 'type' => 'break', 'note' => 'Waktu Istirahat Pagi, Salat Duha & Refreshment'],
            ['key' => 'JP3', 'label' => 'JP 3', 'start_time' => '10:10', 'end_time' => '11:15', 'type' => 'lesson', 'note' => ''],
        ];
    }

    /**
     * @return array{Putra: array<int, array<string, string>>, Putri: array<int, array<string, string>>}
     */
    public function getJpSlotsConfig(): array
    {
        $defaults = $this->defaultJpSlots();

        try {
            $putraRaw = SystemSetting::query()->where('setting_key', 'jp_slots_putra')->value('setting_value');
            $putriRaw = SystemSetting::query()->where('setting_key', 'jp_slots_putri')->value('setting_value');
        } catch (\Throwable) {
            return ['Putra' => $defaults, 'Putri' => $defaults];
        }

        $parse = function (?string $raw) use ($defaults): array {
            if (! $raw) {
                return $defaults;
            }
            $decoded = json_decode($raw, true);

            return is_array($decoded) && count($decoded) > 0 ? $decoded : $defaults;
        };

        return [
            'Putra' => $parse($putraRaw),
            'Putri' => $parse($putriRaw),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $slots
     * @return array{Putra: array<int, array<string, string>>, Putri: array<int, array<string, string>>}
     */
    public function setJpSlotsConfig(string $campus, array $slots): array
    {
        $normalizedCampus = $campus === 'Putri' ? 'Putri' : 'Putra';
        $settingKey = $normalizedCampus === 'Putri' ? 'jp_slots_putri' : 'jp_slots_putra';

        $cleanSlots = collect($slots)
            ->map(function (array $row, int $idx): array {
                $type = ($row['type'] ?? 'lesson') === 'break' ? 'break' : 'lesson';
                $key = strtoupper(trim((string) ($row['key'] ?? ($type === 'break' ? 'BREAK_'.($idx + 1) : 'JP'.($idx + 1)))));
                $key = preg_replace('/[^A-Z0-9_]/', '', $key) ?: ('SLOT_'.($idx + 1));
                $start = substr(trim((string) ($row['start_time'] ?? '07:30')), 0, 5);
                $end = substr(trim((string) ($row['end_time'] ?? '08:40')), 0, 5);

                return [
                    'key' => $key,
                    'label' => trim((string) ($row['label'] ?? $key)) ?: $key,
                    'start_time' => $start,
                    'end_time' => $end,
                    'type' => $type,
                    'note' => trim((string) ($row['note'] ?? '')),
                ];
            })
            ->values()
            ->all();

        DB::transaction(function () use ($settingKey, $normalizedCampus, $cleanSlots): void {
            SystemSetting::query()->updateOrCreate(
                ['setting_key' => $settingKey],
                [
                    'setting_group' => 'AKADEMIK',
                    'label' => "Konfigurasi Slot JP Kampus {$normalizedCampus}",
                    'setting_value' => json_encode($cleanSlots, JSON_UNESCAPED_UNICODE),
                    'value_type' => 'JSON',
                ],
            );

            foreach ($cleanSlots as $slot) {
                if ($slot['type'] === 'lesson') {
                    AcademicSchedule::query()
                        ->where('campus_unit', $normalizedCampus)
                        ->where('jp_slot', $slot['key'])
                        ->update(['time_range' => "{$slot['start_time']} - {$slot['end_time']}"]);
                }
            }
        });

        return $this->getJpSlotsConfig();
    }

    public function resolveJpTimeRange(string $campus, string $jpSlot): string
    {
        $config = $this->getJpSlotsConfig();
        $campusKey = $campus === 'Putri' ? 'Putri' : 'Putra';
        $slots = $config[$campusKey] ?? $this->defaultJpSlots();

        foreach ($slots as $slot) {
            if (($slot['key'] ?? '') === $jpSlot) {
                return "{$slot['start_time']} - {$slot['end_time']}";
            }
        }

        return match ($jpSlot) {
            'JP2' => '08:40 - 09:50',
            'JP3' => '10:10 - 11:15',
            default => '07:30 - 08:40',
        };
    }
}
