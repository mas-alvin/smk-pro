<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\AttendanceRule;
use App\Models\InstitutionUnit;
use App\Models\SatelliteApp;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\DB;

class SystemSettingService
{
    /**
     * @return array<string, mixed>
     */
    public function getInstitutionUnits(): array
    {
        $units = InstitutionUnit::query()
            ->select(['id', 'code', 'kind', 'name', 'npsn', 'level', 'leader', 'address', 'students_count', 'status'])
            ->orderBy('id')
            ->get();

        return [
            'campuses' => $units->where('kind', 'CAMPUS')->values()->all(),
            'units' => $units->where('kind', 'UNIT')->values()->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createInstitutionUnit(array $data): array
    {
        $created = DB::transaction(fn (): InstitutionUnit => InstitutionUnit::query()->create([
            'code' => $data['code'],
            'kind' => $data['kind'],
            'name' => $data['name'],
            'npsn' => $data['npsn'] ?? null,
            'level' => $data['level'] ?? null,
            'leader' => $data['leader'] ?? null,
            'address' => $data['address'] ?? null,
            'students_count' => (int) ($data['students_count'] ?? 0),
            'status' => $data['status'] ?? 'ACTIVE',
        ]));

        return ['record' => $created];
    }

    public function deleteInstitutionUnit(InstitutionUnit $unit): int
    {
        $id = $unit->id;
        DB::transaction(fn () => $unit->delete());

        return $id;
    }

    /**
     * @return array<string, mixed>
     */
    public function getSatelliteApps(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));

        $paginator = SatelliteApp::query()
            ->select(['id', 'code', 'name', 'client_id', 'redirect_uri', 'scope', 'connected_devices', 'status'])
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('client_id', 'like', "%{$search}%"))
            ->orderBy('id')
            ->paginate($perPage);

        return ['paginator' => $paginator];
    }

    /**
     * @return array<string, mixed>
     */
    public function createSatelliteApp(array $data): array
    {
        $created = DB::transaction(fn (): SatelliteApp => SatelliteApp::query()->create([
            'code' => $data['code'],
            'name' => $data['name'],
            'client_id' => $data['client_id'],
            'redirect_uri' => $data['redirect_uri'],
            'scope' => $data['scope'],
            'connected_devices' => $data['connected_devices'] ?? 'Web App',
            'status' => $data['status'] ?? 'ACTIVE',
        ]));

        return ['record' => $created];
    }

    public function toggleSatelliteStatus(SatelliteApp $app): SatelliteApp
    {
        return DB::transaction(function () use ($app): SatelliteApp {
            $app->update(['status' => $app->status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE']);

            return $app->fresh();
        });
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getSystemSettings(): array
    {
        return SystemSetting::query()
            ->select(['id', 'setting_key', 'setting_group', 'label', 'setting_value', 'value_type'])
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
        DB::transaction(function () use ($settings): void {
            $map = [];
            foreach ($settings as $row) {
                $val = (string) ($row['setting_value'] ?? '');
                $map[$row['setting_key']] = $val;
                SystemSetting::query()
                    ->where('setting_key', $row['setting_key'])
                    ->update(['setting_value' => $val]);
            }

            $studentRule = AttendanceRule::query()->where('rule_code', 'RULE-STUDENT-DEFAULT')->first();
            if ($studentRule) {
                $ruleUpdates = [];
                if (isset($map['gate_open_time']) && preg_match('/^\d{2}:\d{2}/', $map['gate_open_time'])) {
                    $ruleUpdates['min_check_in'] = substr($map['gate_open_time'], 0, 5).':00';
                }
                if (isset($map['gate_ontime_limit']) && preg_match('/^\d{2}:\d{2}/', $map['gate_ontime_limit'])) {
                    $ruleUpdates['on_time_end'] = substr($map['gate_ontime_limit'], 0, 5).':00';
                }
                if (isset($map['gate_night_curfew']) && preg_match('/^\d{2}:\d{2}/', $map['gate_night_curfew'])) {
                    $ruleUpdates['night_curfew'] = substr($map['gate_night_curfew'], 0, 5).':00';
                }
                if (isset($map['rfid_debounce_seconds']) && is_numeric($map['rfid_debounce_seconds'])) {
                    $ruleUpdates['debounce_seconds'] = max(0, (int) $map['rfid_debounce_seconds']);
                }
                if ($ruleUpdates !== []) {
                    $studentRule->update($ruleUpdates);
                }
            }
        });

        return $this->getSystemSettings();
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
