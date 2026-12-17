<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendancePermissionPerson;
use App\Models\AttendanceRule;
use App\Models\Dormitory;
use App\Models\NotificationLog;
use App\Models\Person;
use App\Models\Semester;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class AttendanceRuleService
{
    public function __construct(
        private readonly AttendanceCalendarGuardService $calendarGuard,
        private readonly AttendanceScheduleResolverService $scheduleResolver,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $personType = (string) ($filters['person_type'] ?? 'all');
        $hasScheduleColumns = Schema::hasColumns('attendance_rules', [
            'schedule_mode',
            'early_check_in_minutes',
            'late_tolerance_minutes',
            'max_late_minutes',
        ]);
        $hasToleranceColumn = Schema::hasColumn('attendance_rules', 'tolerance_end');

        $columns = [
            'id',
            'rule_code',
            'person_type',
            'min_check_in',
            'on_time_end',
            'max_check_in',
            'min_check_out',
            'max_check_out',
            'night_curfew',
            'debounce_seconds',
            'status',
            'auto_alpha_enabled',
            'auto_alpha_cron',
            'curfew_check_enabled',
            'curfew_cron',
            'notify_guardian_on_alpha',
            'last_cron_run_at',
            'last_cron_summary',
        ];

        if ($hasToleranceColumn) {
            array_splice($columns, 5, 0, ['tolerance_end']);
        }

        if ($hasScheduleColumns) {
            array_splice($columns, 3, 0, [
                'schedule_mode',
                'early_check_in_minutes',
                'late_tolerance_minutes',
                'max_late_minutes',
            ]);
        }

        $query = AttendanceRule::query()
            ->select($columns)
            ->when($personType !== 'all', fn ($q) => $q->where('person_type', $personType))
            ->when($search !== '', fn ($q) => $q->where('rule_code', 'like', "%{$search}%"))
            ->orderBy('id');

        $paginator = $query->paginate($perPage);

        if (! $hasScheduleColumns || ! $hasToleranceColumn) {
            $paginator->getCollection()->transform(function (AttendanceRule $rule) use ($hasScheduleColumns, $hasToleranceColumn): AttendanceRule {
                if (! $hasScheduleColumns) {
                    $rule->setAttribute('schedule_mode', 'FIXED');
                    $rule->setAttribute('early_check_in_minutes', 30);
                    $rule->setAttribute('late_tolerance_minutes', 15);
                    $rule->setAttribute('max_late_minutes', 60);
                }
                if (! $hasToleranceColumn) {
                    $rule->setAttribute('tolerance_end', $rule->on_time_end);
                }

                return $rule;
            });
        }

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_rules' => AttendanceRule::query()->count(),
            'active_rules' => AttendanceRule::query()->where('status', 'ACTIVE')->count(),
            'cron_enabled_rules' => AttendanceRule::query()
                ->where('status', 'ACTIVE')
                ->where(fn ($q) => $q->where('auto_alpha_enabled', true)->orWhere('curfew_check_enabled', true))
                ->count(),
        ];
    }

    public function create(array $data): array
    {
        $record = DB::transaction(function () use ($data): AttendanceRule {
            $payload = [
                'rule_code' => $data['rule_code'],
                'person_type' => $data['person_type'],
                'min_check_in' => $data['min_check_in'],
                'on_time_end' => $data['on_time_end'],
                'max_check_in' => $data['max_check_in'],
                'min_check_out' => $data['min_check_out'],
                'max_check_out' => $data['max_check_out'],
                'night_curfew' => $data['night_curfew'] ?? null,
                'debounce_seconds' => (int) $data['debounce_seconds'],
                'status' => $data['status'] ?? 'ACTIVE',
                'auto_alpha_enabled' => (bool) ($data['auto_alpha_enabled'] ?? true),
                'auto_alpha_cron' => trim((string) ($data['auto_alpha_cron'] ?? '45 7 * * 1-6')) ?: '45 7 * * 1-6',
                'curfew_check_enabled' => (bool) ($data['curfew_check_enabled'] ?? false),
                'curfew_cron' => trim((string) ($data['curfew_cron'] ?? '15 21 * * *')) ?: '15 21 * * *',
                'notify_guardian_on_alpha' => (bool) ($data['notify_guardian_on_alpha'] ?? true),
            ];

            if (Schema::hasColumn('attendance_rules', 'tolerance_end')) {
                $payload['tolerance_end'] = ! empty($data['tolerance_end']) ? $data['tolerance_end'] : $data['on_time_end'];
            }

            if ($this->hasTeacherScheduleColumns()) {
                $isTeacherSchedule = $data['person_type'] === 'TEACHER'
                    && ($data['schedule_mode'] ?? 'FIXED') === 'SCHEDULE_BASED';
                $payload['schedule_mode'] = $isTeacherSchedule ? 'SCHEDULE_BASED' : 'FIXED';
                $payload['early_check_in_minutes'] = max(0, (int) ($data['early_check_in_minutes'] ?? 30));
                $payload['late_tolerance_minutes'] = max(0, (int) ($data['late_tolerance_minutes'] ?? 15));
                $payload['max_late_minutes'] = max(0, (int) ($data['max_late_minutes'] ?? 60));
            }

            return AttendanceRule::query()->create($payload);
        });

        return [
            'record' => $record,
            'summary' => $this->getSummary(),
        ];
    }

    public function update(AttendanceRule $rule, array $data): array
    {
        $updated = DB::transaction(function () use ($rule, $data): AttendanceRule {
            $payload = [
                'rule_code' => $data['rule_code'],
                'person_type' => $data['person_type'],
                'min_check_in' => $data['min_check_in'],
                'on_time_end' => $data['on_time_end'],
                'max_check_in' => $data['max_check_in'],
                'min_check_out' => $data['min_check_out'],
                'max_check_out' => $data['max_check_out'],
                'night_curfew' => $data['night_curfew'] ?? null,
                'debounce_seconds' => (int) $data['debounce_seconds'],
                'status' => $data['status'] ?? $rule->status,
                'auto_alpha_enabled' => (bool) ($data['auto_alpha_enabled'] ?? $rule->auto_alpha_enabled),
                'auto_alpha_cron' => trim((string) ($data['auto_alpha_cron'] ?? $rule->auto_alpha_cron)) ?: '45 7 * * 1-6',
                'curfew_check_enabled' => (bool) ($data['curfew_check_enabled'] ?? $rule->curfew_check_enabled),
                'curfew_cron' => trim((string) ($data['curfew_cron'] ?? $rule->curfew_cron)) ?: '15 21 * * *',
                'notify_guardian_on_alpha' => (bool) ($data['notify_guardian_on_alpha'] ?? $rule->notify_guardian_on_alpha),
            ];

            if (Schema::hasColumn('attendance_rules', 'tolerance_end')) {
                $payload['tolerance_end'] = ! empty($data['tolerance_end']) ? $data['tolerance_end'] : $data['on_time_end'];
            }

            if ($this->hasTeacherScheduleColumns()) {
                $isTeacherSchedule = $data['person_type'] === 'TEACHER'
                    && ($data['schedule_mode'] ?? $rule->schedule_mode ?? 'FIXED') === 'SCHEDULE_BASED';
                $payload['schedule_mode'] = $isTeacherSchedule ? 'SCHEDULE_BASED' : 'FIXED';
                $payload['early_check_in_minutes'] = max(0, (int) ($data['early_check_in_minutes'] ?? $rule->early_check_in_minutes ?? 30));
                $payload['late_tolerance_minutes'] = max(0, (int) ($data['late_tolerance_minutes'] ?? $rule->late_tolerance_minutes ?? 15));
                $payload['max_late_minutes'] = max(0, (int) ($data['max_late_minutes'] ?? $rule->max_late_minutes ?? 60));
            }

            $rule->update($payload);

            return $rule->fresh();
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    private function hasTeacherScheduleColumns(): bool
    {
        return Schema::hasColumns('attendance_rules', [
            'schedule_mode',
            'early_check_in_minutes',
            'late_tolerance_minutes',
            'max_late_minutes',
        ]);
    }

    public function delete(AttendanceRule $rule): array
    {
        $id = $rule->id;
        DB::transaction(function () use ($rule): void {
            $rule->delete();
        });

        return [
            'deleted_id' => $id,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Eksekusi aturan cronjob presensi harian (piket AUTO, cutoff ALPA, jam malam, dan notifikasi wali).
     *
     * @return array<string, mixed>
     */
    public function runCronJobs(?AttendanceRule $targetRule = null, bool $force = false): array
    {
        return DB::transaction(function () use ($targetRule, $force): array {
            $now = now();
            $today = $now->toDateString();
            $currentTime = $now->format('H:i:s');

            $dayMap = [
                'Sun' => 'Ahad',
                'Mon' => 'Senin',
                'Tue' => 'Selasa',
                'Wed' => 'Rabu',
                'Thu' => 'Kamis',
                'Fri' => 'Jumat',
                'Sat' => 'Sabtu',
            ];
            $todayName = $dayMap[$now->format('D')] ?? 'Senin';

            $yearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->value('id');
            $semesterId = $yearId
                ? (Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->value('id')
                    ?? Semester::query()->where('academic_year_id', $yearId)->value('id'))
                : null;

            $autoMarked = 0;
            $alphaMarked = 0;
            $notificationsQueued = 0;
            $curfewChecked = 0;
            $processedRules = 0;

            $autoMarked = app(AutomaticAttendanceService::class)->applyRulesForDate($now);

            $rules = $targetRule
                ? collect([$targetRule])
                : AttendanceRule::query()->where('status', 'ACTIVE')->orderBy('id')->get();

            foreach ($rules as $rule) {
                if ($rule->status !== 'ACTIVE') {
                    continue;
                }
                $processedRules++;
                $ruleAlpha = 0;
                $ruleNotif = 0;
                $ruleCurfew = 0;

                $isScheduleBasedTeacher = $rule->person_type === 'TEACHER'
                    && ($rule->schedule_mode ?? 'FIXED') === 'SCHEDULE_BASED';

                if ($yearId && $semesterId && $rule->auto_alpha_enabled && ($force || $isScheduleBasedTeacher || $currentTime >= $rule->max_check_in)) {
                    $permittedIds = AttendancePermissionPerson::query()
                        ->whereHas('permission', function ($q) use ($now): void {
                            $q->where('status', 'APPROVED')
                                ->where('start_at', '<=', $now)
                                ->where('end_at', '>=', $now);
                        })
                        ->pluck('person_id')
                        ->all();

                    $existingPersonIds = Attendance::query()
                        ->whereDate('attendance_date', $today)
                        ->pluck('person_id')
                        ->all();

                    $excluded = array_unique([...$permittedIds, ...$existingPersonIds]);

                    $absentPeople = Person::query()
                        ->select(['id', 'full_name', 'person_type', 'educational_unit_uuid', 'guardian_phone', 'status'])
                        ->with([
                            'activeClassEnrollment:id,person_id,class_id',
                            'activeClassEnrollment.schoolClass:id,major_id,grade_level,class_name',
                        ])
                        ->where('person_type', $rule->person_type)
                        ->where('status', 'ACTIVE')
                        ->when(count($excluded) > 0, fn ($q) => $q->whereNotIn('id', $excluded))
                        ->get();

                    foreach ($absentPeople as $person) {
                        $dateCheck = $this->calendarGuard->validateAttendanceDate($now, $person);
                        if (! $dateCheck['allowed']) {
                            continue;
                        }

                        $window = $this->scheduleResolver->resolveEffectiveWindow($person, $rule, $now);
                        if (! $window['has_schedule']) {
                            continue;
                        }

                        if (! $force && $window['max_check_in'] && $currentTime < $window['max_check_in']) {
                            continue;
                        }

                        $cutoffNote = $window['mode'] === 'SCHEDULE_BASED' && $window['first_start']
                            ? "Cutoff Cronjob {$rule->rule_code} (Jadwal {$window['first_start']}, Max Check-In {$window['max_check_in']})"
                            : "Cutoff Cronjob {$rule->rule_code} (Max Check-In {$rule->max_check_in})";

                        $unitUuid = $person->educational_unit_uuid ?: '11111111-1111-4111-8111-111111111101';
                        Attendance::query()->create([
                            'attendance_uuid' => (string) Str::uuid(),
                            'person_id' => $person->id,
                            'academic_year_id' => $yearId,
                            'semester_id' => $semesterId,
                            'educational_unit_uuid' => $unitUuid,
                            'attendance_date' => $today,
                            'attendance_rule_id' => $rule->id,
                            'attendance_status' => 'ABSENT',
                            'verification_status' => 'AUTO_CUTOFF',
                            'evaluated_at' => $now,
                            'notes' => $cutoffNote,
                        ]);
                        $ruleAlpha++;
                        $alphaMarked++;

                        if ($rule->notify_guardian_on_alpha && $person->guardian_phone) {
                            NotificationLog::query()->create([
                                'person_id' => $person->id,
                                'recipient_phone' => $person->guardian_phone,
                                'channel' => 'WHATSAPP',
                                'message_type' => 'AUTO_ALPHA_CUTOFF',
                                'payload_summary' => "Ananda {$person->full_name} tercatat ALPA oleh cronjob presensi {$rule->rule_code} pada {$today}.",
                                'status' => 'QUEUED',
                                'created_at' => $now,
                            ]);
                            $ruleNotif++;
                            $notificationsQueued++;
                        }
                    }
                }

                if ($rule->curfew_check_enabled && $rule->night_curfew && ($force || $currentTime >= $rule->night_curfew)) {
                    $ruleCurfew = (int) Dormitory::query()->sum('occupied');
                    $curfewChecked += $ruleCurfew;
                }

                $summaryText = sprintf(
                    'Auto %d • Alpa %d • Notif %d • Asrama %d (%s)',
                    $autoMarked,
                    $ruleAlpha,
                    $ruleNotif,
                    $ruleCurfew,
                    $now->format('H:i'),
                );

                $rule->update([
                    'last_cron_run_at' => $now,
                    'last_cron_summary' => $summaryText,
                ]);
            }

            return [
                'processed_rules' => $processedRules,
                'auto_marked' => $autoMarked,
                'alpha_marked' => $alphaMarked,
                'notifications_queued' => $notificationsQueued,
                'curfew_checked' => $curfewChecked,
                'summary' => $this->getSummary(),
            ];
        });
    }
}
