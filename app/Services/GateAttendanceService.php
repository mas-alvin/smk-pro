<?php

namespace App\Services;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Models\AttendancePermission;
use App\Models\AttendanceRule;
use App\Models\NotificationLog;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\Semester;
use App\Models\StaffProfile;
use App\Models\StudentProfile;
use App\Models\SystemSetting;
use App\Models\TeacherProfile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GateAttendanceService
{
    public function __construct(
        private readonly AttendanceCalendarGuardService $calendarGuard,
        private readonly AttendanceScheduleResolverService $scheduleResolver,
        private readonly SystemSettingService $settingService,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function getDailyAttendances(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $personType = (string) ($filters['person_type'] ?? 'all');
        $status = (string) ($filters['status'] ?? 'all');
        $campus = (string) ($filters['campus'] ?? 'all');
        $date = (string) ($filters['date'] ?? now()->toDateString());
        $dateFrom = ! empty($filters['date_from']) ? (string) $filters['date_from'] : $date;
        $dateTo = ! empty($filters['date_to']) ? (string) $filters['date_to'] : $dateFrom;

        $query = DB::table('attendances as a')
            ->join('people as p', 'p.id', '=', 'a.person_id')
            ->leftJoin('class_students as cs', function ($join): void {
                $join->on('cs.person_id', '=', 'p.id')
                    ->where('cs.enrollment_status', '=', 'ACTIVE');
            })
            ->leftJoin('classes as sc', 'sc.id', '=', 'cs.class_id')
            ->select([
                'a.id',
                'a.attendance_uuid',
                'a.person_id',
                'p.full_name',
                'p.person_type',
                'p.identity_number',
                'p.unit_placement',
                'sc.class_name',
                'a.attendance_date',
                'a.first_check_in_at',
                'a.last_check_out_at',
                'a.attendance_status',
                'a.verification_status',
                'a.notes',
            ])
            ->whereDate('a.attendance_date', '>=', $dateFrom)
            ->whereDate('a.attendance_date', '<=', $dateTo)
            ->when($status !== 'all', fn ($q) => $q->where('a.attendance_status', $status))
            ->when($personType !== 'all', fn ($q) => $q->where('p.person_type', $personType))
            ->when($campus !== 'all', fn ($q) => $q->where('p.unit_placement', $campus))
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search): void {
                $sub->where('p.full_name', 'like', "%{$search}%")
                    ->orWhere('p.identity_number', 'like', "%{$search}%");
            }))
            ->orderByDesc('a.attendance_date')
            ->orderByDesc('a.id');

        $paginator = $query->paginate($perPage);

        $personOptions = Person::query()
            ->select(['id', 'full_name', 'person_type', 'unit_placement'])
            ->where('status', 'ACTIVE')
            ->when($personType !== 'all', fn ($q) => $q->where('person_type', $personType))
            ->orderBy('full_name')
            ->limit(150)
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'person_type' => $p->person_type,
                'unit_placement' => $p->unit_placement,
            ])
            ->values()
            ->all();

        return [
            'paginator' => $paginator,
            'summary' => $this->getDailySummary($dateFrom, $personType, $dateTo),
            'person_options' => $personOptions,
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getDailySummary(string $dateFrom, string $personType = 'all', ?string $dateTo = null): array
    {
        $endDate = $dateTo ?: $dateFrom;
        $base = Attendance::query()
            ->whereDate('attendance_date', '>=', $dateFrom)
            ->whereDate('attendance_date', '<=', $endDate)
            ->when($personType !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('person_type', $personType)));

        return [
            'total_records' => (clone $base)->count(),
            'present_count' => (clone $base)->whereIn('attendance_status', ['PRESENT', 'AUTO', 'OFFICIAL_DUTY'])->count(),
            'late_count' => (clone $base)->where('attendance_status', 'LATE')->count(),
            'absent_count' => (clone $base)->whereIn('attendance_status', ['ABSENT', 'SICK', 'LEAVE', 'EXCUSED'])->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(Attendance $attendance): array
    {
        return [
            'id' => $attendance->id,
            'notes' => $attendance->notes,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getGateEventsAndDevices(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $personType = (string) ($filters['person_type'] ?? 'all');

        $events = AttendanceEvent::query()
            ->select([
                'id',
                'event_uuid',
                'person_id',
                'device_id',
                'event_type',
                'event_time',
                'source',
                'validation_status',
                'reject_reason',
            ])
            ->with([
                'person:id,full_name,person_type,unit_placement',
                'device:id,device_code,device_name,location_description',
            ])
            ->when(in_array($personType, ['STUDENT', 'TEACHER', 'STAFF'], true), fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('person_type', $personType)))
            ->when($search !== '', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('full_name', 'like', "%{$search}%")))
            ->orderByDesc('id')
            ->paginate($perPage);

        $devices = AttendanceDevice::query()
            ->select(['id', 'device_code', 'device_name', 'device_type', 'location_description', 'status'])
            ->orderBy('device_code')
            ->get()
            ->map(fn (AttendanceDevice $d): array => [
                'id' => $d->id,
                'device_code' => $d->device_code,
                'location_name' => $d->device_name,
                'campus_scope' => $d->location_description ?? $d->device_type,
                'is_active' => $d->status === 'ACTIVE',
            ])
            ->values()
            ->all();

        return [
            'paginator' => $events,
            'devices' => $devices,
            'summary' => [
                'total_events' => AttendanceEvent::query()->count(),
                'valid_events' => AttendanceEvent::query()->where('validation_status', 'VALID')->count(),
                'rejected_events' => AttendanceEvent::query()->where('validation_status', 'REJECTED')->count(),
                'active_devices' => AttendanceDevice::query()->where('status', 'ACTIVE')->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function processGateTap(array $data): array
    {
        return DB::transaction(function () use ($data): array {
            $now = now();
            // lockForUpdate harus jadi query pertama: tap paralel untuk kartu yang sama diproses bergantian
            $credential = PersonCredential::query()
                ->with([
                    'person:id,full_name,person_type,educational_unit_uuid,guardian_phone,status',
                    'person.activeClassEnrollment:id,person_id,class_id',
                    'person.activeClassEnrollment.schoolClass:id,major_id,grade_level,class_name',
                ])
                ->where('credential_value', $data['card_uid'])
                ->lockForUpdate()
                ->first();

            if (! $credential || ! $credential->person) {
                return [
                    'ok' => false,
                    'message' => 'Kartu RFID tidak terdaftar di sistem.',
                ];
            }

            $person = $credential->person;
            if (! $credential->is_active || $credential->status === 'BLOCKED') {
                return $this->rejectGateTap($person, $credential, $data, $now, 'Kartu diblokir atau nonaktif.');
            }

            $device = ! empty($data['device_id'])
                ? AttendanceDevice::query()->find((int) $data['device_id'])
                : null;

            $blockingPermission = $this->calendarGuard->findBlockingApprovedPermission($now, $person);
            if ($blockingPermission !== null) {
                $permName = $blockingPermission->permission?->permissionType?->name ?? 'Perizinan Aktif';
                $impact = $blockingPermission->permission?->permissionType?->attendance_impact ?? 'LEAVE';
                $impactLabel = match ($impact) {
                    'SICK' => 'SAKIT',
                    'OFFICIAL_DUTY' => 'DINAS / LOMBA',
                    default => 'IZIN',
                };

                return $this->rejectGateTap(
                    $person,
                    $credential,
                    $data,
                    $now,
                    "Tercatat sedang {$impactLabel} (Izin disetujui: {$permName}). Tidak diperbolehkan tap di gerbang.",
                );
            }

            $dateCheck = $this->calendarGuard->validateAttendanceDate($now, $person, null, $device);
            if (! $dateCheck['allowed']) {
                return $this->rejectGateTap($person, $credential, $data, $now, (string) $dateCheck['reason']);
            }

            $today = $now->toDateString();
            $existingToday = Attendance::query()
                ->where('person_id', $person->id)
                ->whereDate('attendance_date', $today)
                ->where('educational_unit_uuid', $person->educational_unit_uuid)
                ->first();

            if ($data['event_type'] === 'CHECK_IN' && $existingToday?->first_check_in_at !== null) {
                return $this->rejectGateTap(
                    $person,
                    $credential,
                    $data,
                    $now,
                    "Sudah melakukan Check-In hari ini pukul {$existingToday->first_check_in_at->format('H:i:s')}, tidak perlu tap ulang.",
                );
            }

            if ($data['event_type'] === 'CHECK_OUT' && $existingToday?->last_check_out_at !== null) {
                return $this->rejectGateTap(
                    $person,
                    $credential,
                    $data,
                    $now,
                    "Sudah melakukan Check-Out hari ini pukul {$existingToday->last_check_out_at->format('H:i:s')}, tidak perlu tap ulang.",
                );
            }

            $rule = AttendanceRule::query()
                ->where('person_type', $person->person_type)
                ->where('status', 'ACTIVE')
                ->first();

            $overrideEvent = $this->calendarGuard->findActiveAttendanceOverrideEvent($now, $person);
            $window = $this->scheduleResolver->resolveEffectiveWindow($person, $rule, $now, $overrideEvent, $device);

            if (! $window['has_schedule']) {
                return $this->rejectGateTap(
                    $person,
                    $credential,
                    $data,
                    $now,
                    "Tidak ada jadwal mengajar aktif pada hari {$window['day_name']}.",
                );
            }

            $effectiveMinCheckIn = $window['min_check_in'];
            $effectiveOnTimeEnd = $window['on_time_end'];
            $effectiveToleranceEnd = $window['tolerance_end'] ?? $effectiveOnTimeEnd;
            $effectiveMaxCheckIn = $window['max_check_in'];
            $effectiveMinCheckOut = $window['min_check_out'];
            $effectiveMaxCheckOut = $window['max_check_out'];
            $overrideLabel = $overrideEvent ? " (Aturan Khusus: {$overrideEvent->title})" : '';
            $scheduleSuffix = $window['mode'] === 'SCHEDULE_BASED' && $window['first_start']
                ? " (Jadwal {$window['first_start']}–{$window['last_end']})"
                : '';

            if ($rule && $rule->debounce_seconds > 0) {
                $lastValidEvent = AttendanceEvent::query()
                    ->where('person_id', $person->id)
                    ->where('validation_status', 'VALID')
                    ->latest('event_time')
                    ->first();

                if ($lastValidEvent && $lastValidEvent->event_time && $lastValidEvent->event_time->diffInSeconds($now) < $rule->debounce_seconds) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Jeda anti-duplikasi minimal {$rule->debounce_seconds} detik belum terpenuhi.",
                    );
                }
            }

            $currentTime = $now->format('H:i:s');
            if ($data['event_type'] === 'CHECK_IN') {
                if ($effectiveMinCheckIn && $currentTime < $effectiveMinCheckIn) {
                    $earlyReason = $window['mode'] === 'SCHEDULE_BASED' && $window['first_start']
                        ? "Belum memasuki jendela check-in jadwal mengajar Anda (buka {$effectiveMinCheckIn} untuk kelas pukul {$window['first_start']}){$overrideLabel}."
                        : "Belum memasuki jam minimal check-in ({$effectiveMinCheckIn}){$overrideLabel}.";

                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        $earlyReason,
                    );
                }
                // Lewat jam masuk ditutup tetap diterima (Terlambat), sampai jam check-out dibuka
                $isAfterClose = $effectiveMaxCheckIn && $currentTime > $effectiveMaxCheckIn;
                if ($isAfterClose && $effectiveMinCheckOut && $currentTime >= $effectiveMinCheckOut) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Check-in sudah tidak bisa dilakukan setelah jam check-out dibuka ({$effectiveMinCheckOut}){$scheduleSuffix}{$overrideLabel}.",
                    );
                }
                // Catatan Sakit/Izin dan sejenisnya tidak boleh tertimpa tap susulan
                if ($isAfterClose && $existingToday && $existingToday->attendance_status !== 'ABSENT') {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        'Kehadiran hari ini sudah tercatat. Silakan hubungi petugas presensi.',
                    );
                }
            } else {
                if ($effectiveMinCheckOut && $currentTime < $effectiveMinCheckOut) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Belum memasuki jam minimal check-out ({$effectiveMinCheckOut}){$scheduleSuffix}{$overrideLabel}.",
                    );
                }
                if ($effectiveMaxCheckOut && $currentTime > $effectiveMaxCheckOut) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Melewati batas maksimal check-out ({$effectiveMaxCheckOut}){$scheduleSuffix}{$overrideLabel}.",
                    );
                }
            }

            $event = AttendanceEvent::query()->create([
                'event_uuid' => (string) Str::uuid(),
                'person_id' => $person->id,
                'credential_id' => $credential->id,
                'device_id' => $data['device_id'] ?? null,
                'event_type' => $data['event_type'],
                'event_time' => $now,
                'source' => $data['source'] ?? 'RFID',
                'validation_status' => 'VALID',
                'reject_reason' => null,
                'created_at' => $now,
            ]);

            $yearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;
            $semester = Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->first()
                ?? Semester::query()->firstOrCreate(
                    ['academic_year_id' => $yearId, 'name' => 'GANJIL'],
                    ['start_date' => '2026-07-13', 'end_date' => '2026-12-19', 'is_active' => true],
                );

            $today = $now->toDateString();
            $attendance = $existingToday ?? new Attendance([
                'person_id' => $person->id,
                'attendance_date' => $today,
                'educational_unit_uuid' => $person->educational_unit_uuid,
            ]);

            if (! $attendance->exists) {
                $attendance->attendance_uuid = (string) Str::uuid();
                $attendance->academic_year_id = $yearId;
                $attendance->semester_id = $semester->id;
                $attendance->attendance_rule_id = $rule?->id;
                $attendance->verification_status = 'VERIFIED';
            }

            if ($data['event_type'] === 'CHECK_IN') {
                $tapTime = $now->format('H:i:s');
                $lateCutoff = $effectiveToleranceEnd && $effectiveToleranceEnd > $effectiveOnTimeEnd
                    ? $effectiveToleranceEnd
                    : $effectiveOnTimeEnd;
                $isLate = $tapTime > $lateCutoff || ($effectiveMaxCheckIn && $tapTime > $effectiveMaxCheckIn);
                $isTolerance = ! $isLate && $tapTime > $effectiveOnTimeEnd;
                $attendance->first_check_in_event_id = $attendance->first_check_in_event_id ?? $event->id;
                $attendance->first_check_in_at = $attendance->first_check_in_at ?? $now;
                $attendance->attendance_status = $isLate ? 'LATE' : 'PRESENT';
                // Alpa otomatis (AUTO_CUTOFF) dikoreksi oleh tap susulan
                $attendance->verification_status = 'VERIFIED';
                $attendance->notes = $isLate
                    ? "Terlambat tap gerbang{$scheduleSuffix}{$overrideLabel}."
                    : ($isTolerance
                        ? "Tap gerbang dalam masa toleransi{$scheduleSuffix}{$overrideLabel}."
                        : "Tap gerbang tepat waktu{$scheduleSuffix}{$overrideLabel}.");
            } else {
                $attendance->last_check_out_event_id = $event->id;
                $attendance->last_check_out_at = $now;
                if (! $attendance->attendance_status) {
                    $attendance->attendance_status = 'PRESENT';
                }
            }

            $attendance->evaluated_at = $now;
            $attendance->save();

            if ($person->person_type === 'STUDENT') {
                NotificationLog::query()->create([
                    'person_id' => $person->id,
                    'recipient_phone' => $person->guardian_phone ?: '081234567890',
                    'channel' => 'WHATSAPP',
                    'message_type' => $data['event_type'] === 'CHECK_IN' ? ($attendance->attendance_status === 'LATE' ? 'LATE' : 'TAP_IN') : 'TAP_OUT',
                    'payload_summary' => "Ananda {$person->full_name} melakukan {$data['event_type']} pukul {$now->format('H:i')} WIB.",
                    'status' => 'SENT',
                    'sent_at' => $now,
                    'created_at' => $now,
                ]);
            }

            return [
                'ok' => true,
                'message' => "Tap {$data['event_type']} berhasil untuk {$person->full_name}.",
                'event' => $event->load([
                    'person:id,full_name,person_type,unit_placement',
                    'person.activeClassEnrollment:id,person_id,class_id',
                    'person.activeClassEnrollment.schoolClass:id,class_name',
                    'device:id,device_code,device_name,location_description',
                ]),
                'attendance' => $attendance,
                'person' => $person,
            ];
        }, 3);
    }

    /**
     * @return array<string, mixed>
     */
    public function upsertManualAttendance(array $data): array
    {
        $record = DB::transaction(function () use ($data): Attendance {
            $person = Person::query()
                ->with([
                    'activeClassEnrollment:id,person_id,class_id',
                    'activeClassEnrollment.schoolClass:id,major_id,grade_level,class_name',
                ])
                ->findOrFail((int) $data['person_id']);

            $targetDate = Carbon::parse($data['attendance_date']);
            $dateCheck = $this->calendarGuard->validateAttendanceDate($targetDate, $person, null, null, true);
            if (! $dateCheck['allowed']) {
                throw ValidationException::withMessages([
                    'attendance_date' => "Presensi manual ditolak: {$dateCheck['reason']}",
                ]);
            }

            $existing = Attendance::query()
                ->where('person_id', $person->id)
                ->whereDate('attendance_date', $data['attendance_date'])
                ->where('educational_unit_uuid', $person->educational_unit_uuid)
                ->first();

            $notePrefix = $existing && $existing->attendance_status !== $data['attendance_status']
                ? "[Koreksi {$existing->attendance_status} -> {$data['attendance_status']}] "
                : '';
            $finalNotes = trim($notePrefix.(string) ($data['notes'] ?? 'Input / koreksi manual presensi.'));
            $yearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;
            $semester = Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->first()
                ?? Semester::query()->firstOrCreate(
                    ['academic_year_id' => $yearId, 'name' => 'GANJIL'],
                    ['start_date' => '2026-07-13', 'end_date' => '2026-12-19', 'is_active' => true],
                );

            $attendance = $existing ?? new Attendance([
                'person_id' => $person->id,
                'attendance_date' => $data['attendance_date'],
                'educational_unit_uuid' => $person->educational_unit_uuid,
            ]);
            $attendance->fill([
                'attendance_uuid' => $attendance->attendance_uuid ?: (string) Str::uuid(),
                'academic_year_id' => $yearId,
                'semester_id' => $semester->id,
                'attendance_status' => $data['attendance_status'],
                'verification_status' => 'VERIFIED',
                'evaluated_at' => now(),
                'notes' => $finalNotes,
            ]);
            $attendance->save();

            return $attendance->load([
                'person:id,full_name,person_type,unit_placement,identity_number',
                'person.activeClassEnrollment:id,person_id,class_id',
                'person.activeClassEnrollment.schoolClass:id,class_name',
            ]);
        });

        return [
            'record' => $record,
            'summary' => $this->getDailySummary($data['attendance_date']),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toggleDeviceStatus(AttendanceDevice $device): array
    {
        $updated = DB::transaction(function () use ($device): AttendanceDevice {
            $device->update(['status' => $device->status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE']);

            return $device->fresh();
        });

        return [
            'device' => $updated,
        ];
    }

    /**
     * Ambil snapshot data real-time untuk dashboard stand absen (timeline).
     *
     * @return array<string, mixed>
     */
    public function getTimelineDashboardData(): array
    {
        $now = now();
        $today = $now->toDateString();

        $settings = SystemSetting::query()
            ->whereIn('setting_key', ['school_name', 'institution_name', 'school_address', 'institution_address'])
            ->pluck('setting_value', 'setting_key');

        $schoolName = (string) ($settings['school_name'] ?? $settings['institution_name'] ?? 'SMK PRO');
        $schoolAddress = (string) ($settings['school_address'] ?? $settings['institution_address'] ?? 'Sistem Presensi Digital Terpadu');

        $rule = AttendanceRule::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->first();

        $specialEvent = AcademicCalendarEvent::query()
            ->whereDate('start_date', '<=', $today)
            ->whereDate('end_date', '>=', $today)
            ->where(function ($q): void {
                $q->where('affects_attendance', true)
                    ->orWhere('event_type', 'EXAM');
            })
            ->orderBy('id')
            ->first();

        $weeklyHolidays = $this->settingService->getWeeklyHolidays();
        $todayDayName = $this->calendarGuard->resolveDayName($now);
        $isHoliday = ($specialEvent && $specialEvent->event_type === 'HOLIDAY' && $specialEvent->affects_attendance)
            || in_array($todayDayName, $weeklyHolidays, true);

        $minCheckIn = $specialEvent?->custom_min_check_in ?: ($rule?->min_check_in ?? '06:30:00');
        $nextOpenDate = $now->copy()->addDay();
        for ($i = 0; $i < 7; $i++) {
            $candidateDay = $this->calendarGuard->resolveDayName($nextOpenDate);
            if (! in_array($candidateDay, $weeklyHolidays, true)) {
                break;
            }
            $nextOpenDate->addDay();
        }
        $nextOpenAt = Carbon::parse($nextOpenDate->toDateString().' '.$minCheckIn, $now->getTimezone());
        $nextOpenLabel = $nextOpenDate->isSameDay($now->copy()->addDay())
            ? 'Besok '.substr((string) $minCheckIn, 0, 5)
            : $nextOpenDate->locale('id')->translatedFormat('l').' '.substr((string) $minCheckIn, 0, 5);

        $totalStudents = Person::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->count();

        app(AutomaticAttendanceService::class)->applyRulesForDate($now);

        $permissionService = app(AttendancePermissionService::class);
        AttendancePermission::query()
            ->where('status', 'APPROVED')
            ->where('free_gate', true)
            ->where('start_at', '<=', $now->copy()->endOfDay())
            ->where('end_at', '>=', $now->copy()->startOfDay())
            ->get()
            ->each(fn (AttendancePermission $perm) => $permissionService->syncPermissionToAttendances($perm, $now));

        $todayAttendances = Attendance::query()
            ->select([
                'id',
                'person_id',
                'attendance_date',
                'auto_rule_person_id',
                'first_check_in_at',
                'last_check_out_at',
                'attendance_status',
                'notes',
                'updated_at',
            ])
            ->with([
                'person:id,full_name,person_type',
                'person.activeClassEnrollment:id,person_id,class_id',
                'person.activeClassEnrollment.schoolClass:id,class_name',
                'autoRulePerson:id,auto_rule_id',
                'autoRulePerson.rule:id,activity,status_effect',
            ])
            ->whereDate('attendance_date', $today)
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT'))
            ->orderByDesc('updated_at')
            ->get();

        $minCheckOut = $specialEvent?->custom_min_check_out ?: ($rule?->min_check_out ?? '15:00:00');
        $onTimeEnd = $specialEvent?->custom_on_time_end ?: ($rule?->on_time_end ?? '07:00:00');
        $maxCheckIn = $specialEvent?->custom_max_check_in ?: ($rule?->max_check_in ?? '07:30:00');
        $rawToleranceEnd = Schema::hasColumn('attendance_rules', 'tolerance_end') ? $rule?->tolerance_end : null;
        $toleranceEnd = ($rawToleranceEnd && $rawToleranceEnd >= $onTimeEnd) ? $rawToleranceEnd : $onTimeEnd;
        if ($maxCheckIn && $toleranceEnd > $maxCheckIn) {
            $toleranceEnd = $maxCheckIn;
        }

        $alpaList = [];
        $izinSakitList = [];
        $tepatList = [];
        $toleransiList = [];
        $terlambatList = [];
        $autoList = [];
        $checkedInList = [];
        $checkedOutList = [];
        $notCheckedOutList = [];

        $alpaCount = 0;
        $izinCount = 0;
        $sakitCount = 0;
        $hadirCount = 0;
        $autoCount = 0;
        $keluarCount = 0;
        $tepatInCount = 0;
        $terlambatCount = 0;
        $tepatOutCount = 0;
        $lebihAwalCount = 0;

        foreach ($todayAttendances as $att) {
            $status = (string) $att->attendance_status;
            $checkIn = $att->first_check_in_at?->format('H:i:s');
            $checkOut = $att->last_check_out_at?->format('H:i:s');
            $isAuto = $att->auto_rule_person_id !== null || $status === 'AUTO';
            $autoActivity = $att->autoRulePerson?->rule?->activity;
            $item = [
                'id' => $att->id,
                'person_id' => $att->person_id,
                'name' => $att->person?->full_name ?? 'Siswa',
                'class_name' => $att->person?->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                'check_in' => $checkIn,
                'check_out' => $checkOut,
                'status' => $status,
                'is_auto' => $isAuto,
                'activity' => $autoActivity,
                'notes' => $att->notes,
                'time' => $checkIn ?? $att->updated_at?->format('H:i:s') ?? '--:--:--',
            ];

            if ($isAuto) {
                $hadirCount++;
                $tepatInCount++;
                $autoCount++;
                $autoBadge = $status === 'OFFICIAL_DUTY' ? 'OTOMATIS • DINAS' : 'OTOMATIS';
                $autoItem = array_merge($item, ['badge' => $autoBadge]);
                $autoList[] = $autoItem;
                $tepatList[] = $autoItem;
                $checkedInList[] = $autoItem;
            } elseif ($status === 'ABSENT') {
                $alpaCount++;
                $alpaList[] = $item;
            } elseif ($status === 'SICK') {
                $sakitCount++;
                $item['badge'] = 'SAKIT';
                $izinSakitList[] = $item;
            } elseif (in_array($status, ['LEAVE', 'EXCUSED', 'OFFICIAL_DUTY'], true)) {
                $izinCount++;
                $item['badge'] = $status === 'OFFICIAL_DUTY' ? 'DINAS' : 'IZIN';
                $izinSakitList[] = $item;
            } elseif ($status === 'LATE') {
                $hadirCount++;
                $terlambatCount++;
                $terlambatList[] = $item;
                $checkedInList[] = array_merge($item, ['badge' => 'TERLAMBAT']);
            } else {
                $hadirCount++;
                $tepatInCount++;
                if ($checkIn !== null && $toleranceEnd > $onTimeEnd && $checkIn > $onTimeEnd && $checkIn <= $toleranceEnd) {
                    $tolItem = array_merge($item, ['badge' => 'TOLERANSI']);
                    $toleransiList[] = $tolItem;
                    $checkedInList[] = $tolItem;
                } else {
                    $tepatList[] = $item;
                    $checkedInList[] = array_merge($item, ['badge' => 'TEPAT WAKTU']);
                }
            }

            if ($checkOut !== null) {
                $keluarCount++;
                $isEarlyOut = $minCheckOut && $checkOut < $minCheckOut;
                if ($isEarlyOut) {
                    $lebihAwalCount++;
                } else {
                    $tepatOutCount++;
                }
                $checkedOutList[] = array_merge($item, [
                    'badge' => $isEarlyOut ? 'PULANG AWAL' : 'PULANG TEPAT',
                ]);
            } elseif (! $isAuto && ! in_array($status, ['ABSENT', 'SICK', 'LEAVE', 'EXCUSED', 'OFFICIAL_DUTY'], true)) {
                $notCheckedOutList[] = array_merge($item, ['badge' => 'BELUM PULANG']);
            }
        }

        $recentList = $this->getRecentGateTaps($now);

        $semester = Semester::query()->with('academicYear:id,name')->where('is_active', true)->first();

        $belumHadirCount = max(0, $totalStudents - $hadirCount - $alpaCount - $izinCount - $sakitCount);
        $belumKeluarCount = max(0, $hadirCount - $keluarCount);

        $announcements = AcademicCalendarEvent::query()
            ->select(['id', 'title', 'event_type', 'start_date', 'end_date', 'description'])
            ->whereDate('end_date', '>=', $today)
            ->whereDate('start_date', '<=', $now->copy()->addDays(14)->toDateString())
            ->orderBy('start_date')
            ->limit(10)
            ->get()
            ->map(fn (AcademicCalendarEvent $ev): array => [
                'id' => $ev->id,
                'badge' => match ($ev->event_type) {
                    'EXAM' => 'UJIAN',
                    'PKL' => 'PKL',
                    'HOLIDAY' => 'LIBUR',
                    default => 'AGENDA',
                },
                'title' => $ev->title,
                'description' => $ev->description ?: 'Informasi resmi kalender akademik sekolah.',
                'date_label' => Carbon::parse($ev->start_date)->locale('id')->translatedFormat('d F Y'),
            ])
            ->values()
            ->all();

        return [
            'school' => [
                'name' => $schoolName,
                'address' => $schoolAddress,
            ],
            'server_time' => $now->toIso8601String(),
            'period' => $semester ? trim($semester->name.' · '.($semester->academicYear?->name ?? ''), ' ·') : null,
            'schedule' => [
                'rule_code' => $rule?->rule_code,
                'min_check_in' => $minCheckIn,
                'on_time_end' => $onTimeEnd,
                'tolerance_end' => $toleranceEnd,
                'max_check_in' => $maxCheckIn,
                'min_check_out' => $minCheckOut,
                'max_check_out' => $specialEvent?->custom_max_check_out ?: ($rule?->max_check_out ?? '17:00:00'),
                'next_open_at' => $nextOpenAt->toIso8601String(),
                'next_open_label' => $nextOpenLabel,
                'is_holiday' => $isHoliday,
                'special_event' => $specialEvent && ! $isHoliday ? [
                    'title' => $specialEvent->title,
                    'event_type' => $specialEvent->event_type,
                    'target_time' => $specialEvent->custom_max_check_out ?: $minCheckOut,
                ] : null,
            ],
            'stats' => [
                'total' => $totalStudents,
                'alpa' => $alpaCount,
                'izin' => $izinCount,
                'sakit' => $sakitCount,
                'hadir' => $hadirCount,
                'auto' => $autoCount,
                'keluar' => $keluarCount,
                'belum_hadir' => $belumHadirCount,
                'belum_keluar' => $belumKeluarCount,
                'tepat_in' => $tepatInCount,
                'tepat_out' => $tepatOutCount,
                'terlambat' => $terlambatCount,
                'lebih_awal' => $lebihAwalCount,
                'sp_total' => $specialEvent && ! $isHoliday ? $totalStudents : 0,
                'sp_hadir' => $specialEvent && ! $isHoliday ? $hadirCount : 0,
                'sp_belum' => $specialEvent && ! $isHoliday ? $belumHadirCount : 0,
                'sp_keluar' => $specialEvent && ! $isHoliday ? $keluarCount : 0,
            ],
            'announcements' => $announcements,
            'timelines' => [
                'alpa' => $alpaList,
                'izin_sakit' => $izinSakitList,
                'tepat' => $tepatList,
                'toleransi' => $toleransiList,
                'terlambat' => $terlambatList,
                'auto' => $autoList,
                'checked_in' => $checkedInList,
                'checked_out' => $checkedOutList,
                'not_checked_out' => $notCheckedOutList,
                'recent' => $recentList,
            ],
        ];
    }

    /**
     * Data ringkas orang untuk tampilan tap (foto dikirim sebagai URL, bukan base64).
     *
     * @return array<string, mixed>
     */
    public function getGatePersonCard(Person $person, ?array $photoUrls = null): array
    {
        $photoUrls ??= $this->getPhotoUrls([$person->id]);

        return [
            'full_name' => $person->full_name,
            'short_name' => $person->shortName(),
            'class_name' => $person->activeClassEnrollment?->schoolClass?->class_name,
            'photo_url' => $photoUrls[$person->id] ?? null,
        ];
    }

    /**
     * 16 tap terakhir hari ini, termasuk yang ditolak.
     *
     * @return array<int, array<string, mixed>>
     */
    private function getRecentGateTaps(Carbon $now): array
    {
        $events = AttendanceEvent::query()
            ->select(['id', 'person_id', 'event_time', 'validation_status', 'reject_reason'])
            ->with('person:id,full_name')
            ->whereHas('person')
            ->where('event_time', '>=', $now->copy()->startOfDay())
            ->orderByDesc('id')
            ->limit(16)
            ->get();

        $photoUrls = $this->getPhotoUrls($events->pluck('person_id')->unique()->all());

        return $events->map(fn (AttendanceEvent $ev): array => [
            'event_id' => $ev->id,
            'event_time' => $ev->event_time?->toIso8601String(),
            'status' => $ev->validation_status === 'VALID' ? 'ok' : 'rejected',
            'message' => $ev->reject_reason,
            'person' => $this->getGatePersonCard($ev->person, $photoUrls),
        ])->values()->all();
    }

    /**
     * URL foto per person_id tanpa memuat isi foto. Parameter v membuat cache browser ikut diperbarui.
     *
     * @param  array<int, int>  $personIds
     * @return array<int, string>
     */
    private function getPhotoUrls(array $personIds): array
    {
        $urls = [];
        foreach ([StudentProfile::class, TeacherProfile::class, StaffProfile::class] as $model) {
            $rows = $model::query()
                ->select(['person_id', 'updated_at'])
                ->whereIn('person_id', $personIds)
                ->whereNotNull('photo')
                ->where('photo', '!=', '')
                ->get();

            foreach ($rows as $row) {
                $urls[$row->person_id] ??= "/presensi/timeline/photo/{$row->person_id}?v=".($row->updated_at?->timestamp ?? 0);
            }
        }

        return $urls;
    }

    public function getPersonPhoto(int $personId): ?string
    {
        foreach ([StudentProfile::class, TeacherProfile::class, StaffProfile::class] as $model) {
            $photo = $model::query()->where('person_id', $personId)->value('photo');
            if (! empty($photo)) {
                return trim((string) $photo);
            }
        }

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function rejectGateTap(
        Person $person,
        PersonCredential $credential,
        array $data,
        Carbon $now,
        string $reason,
    ): array {
        $rejected = AttendanceEvent::query()->create([
            'event_uuid' => (string) Str::uuid(),
            'person_id' => $person->id,
            'credential_id' => $credential->id,
            'device_id' => $data['device_id'] ?? null,
            'event_type' => $data['event_type'],
            'event_time' => $now,
            'source' => $data['source'] ?? 'RFID',
            'validation_status' => 'REJECTED',
            'reject_reason' => $reason,
            'created_at' => $now,
        ]);

        return [
            'ok' => false,
            'message' => "Tap ditolak: {$reason}",
            'event' => $rejected,
            'person' => $person,
        ];
    }
}