<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Models\AttendanceRule;
use App\Models\NotificationLog;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\Semester;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GateAttendanceService
{
    public function __construct(private readonly AttendanceCalendarGuardService $calendarGuard) {}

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

        $query = Attendance::query()
            ->select([
                'id',
                'attendance_uuid',
                'person_id',
                'attendance_date',
                'first_check_in_at',
                'last_check_out_at',
                'attendance_status',
                'verification_status',
                'notes',
            ])
            ->with([
                'person:id,full_name,person_type,unit_placement,identity_number',
                'person.activeClassEnrollment:id,person_id,class_id',
                'person.activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->whereDate('attendance_date', '>=', $dateFrom)
            ->whereDate('attendance_date', '<=', $dateTo)
            ->when($status !== 'all', fn ($q) => $q->where('attendance_status', $status))
            ->when($personType !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('person_type', $personType)))
            ->when($campus !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('unit_placement', $campus)))
            ->when($search !== '', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('full_name', 'like', "%{$search}%")->orWhere('identity_number', 'like', "%{$search}%")))
            ->orderByDesc('attendance_date')
            ->orderByDesc('id');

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
            $credential = PersonCredential::query()
                ->with([
                    'person:id,full_name,person_type,educational_unit_uuid,guardian_phone,status',
                    'person.activeClassEnrollment:id,person_id,class_id',
                    'person.activeClassEnrollment.schoolClass:id,major_id,grade_level,class_name',
                ])
                ->where('credential_value', $data['card_uid'])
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

            $effectiveMinCheckIn = $overrideEvent?->custom_min_check_in ?: $rule?->min_check_in;
            $effectiveOnTimeEnd = $overrideEvent?->custom_on_time_end ?: ($rule?->on_time_end ?? '07:00:00');
            $effectiveMaxCheckIn = $overrideEvent?->custom_max_check_in ?: $rule?->max_check_in;
            $effectiveMinCheckOut = $overrideEvent?->custom_min_check_out ?: $rule?->min_check_out;
            $effectiveMaxCheckOut = $overrideEvent?->custom_max_check_out ?: $rule?->max_check_out;
            $overrideLabel = $overrideEvent ? " (Aturan Khusus: {$overrideEvent->title})" : '';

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
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Belum memasuki jam minimal check-in ({$effectiveMinCheckIn}){$overrideLabel}.",
                    );
                }
                if ($effectiveMaxCheckIn && $currentTime > $effectiveMaxCheckIn) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Melewati batas maksimal check-in ({$effectiveMaxCheckIn}){$overrideLabel}.",
                    );
                }
            } else {
                if ($effectiveMinCheckOut && $currentTime < $effectiveMinCheckOut) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Belum memasuki jam minimal check-out ({$effectiveMinCheckOut}){$overrideLabel}.",
                    );
                }
                if ($effectiveMaxCheckOut && $currentTime > $effectiveMaxCheckOut) {
                    return $this->rejectGateTap(
                        $person,
                        $credential,
                        $data,
                        $now,
                        "Melewati batas maksimal check-out ({$effectiveMaxCheckOut}){$overrideLabel}.",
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
            $attendance = Attendance::query()->firstOrNew([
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
                $isLate = $now->format('H:i:s') > $effectiveOnTimeEnd;
                $attendance->first_check_in_event_id = $attendance->first_check_in_event_id ?? $event->id;
                $attendance->first_check_in_at = $attendance->first_check_in_at ?? $now;
                $attendance->attendance_status = $isLate ? 'LATE' : 'PRESENT';
                $attendance->notes = $isLate ? "Terlambat tap gerbang{$overrideLabel}." : "Tap gerbang tepat waktu{$overrideLabel}.";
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
                'event' => $event->load(['person:id,full_name,person_type,unit_placement', 'device:id,device_code,device_name,location_description']),
                'attendance' => $attendance,
            ];
        });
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

            $attendance = Attendance::query()->updateOrCreate(
                [
                    'person_id' => $person->id,
                    'attendance_date' => $data['attendance_date'],
                    'educational_unit_uuid' => $person->educational_unit_uuid,
                ],
                [
                    'attendance_uuid' => (string) Str::uuid(),
                    'academic_year_id' => $yearId,
                    'semester_id' => $semester->id,
                    'attendance_status' => $data['attendance_status'],
                    'verification_status' => 'VERIFIED',
                    'evaluated_at' => now(),
                    'notes' => $finalNotes,
                ],
            );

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
        ];
    }
}
