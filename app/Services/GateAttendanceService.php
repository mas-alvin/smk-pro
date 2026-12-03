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
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GateAttendanceService
{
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
            ])
            ->with([
                'person:id,full_name,person_type,unit_placement,identity_number',
                'person.activeClassEnrollment:id,person_id,class_id',
                'person.activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->whereDate('attendance_date', $date)
            ->when($status !== 'all', fn ($q) => $q->where('attendance_status', $status))
            ->when($personType !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('person_type', $personType)))
            ->when($campus !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('unit_placement', $campus)))
            ->when($search !== '', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('full_name', 'like', "%{$search}%")->orWhere('identity_number', 'like', "%{$search}%")))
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
            'summary' => $this->getDailySummary($date, $personType),
            'person_options' => $personOptions,
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getDailySummary(string $date, string $personType = 'all'): array
    {
        $base = Attendance::query()
            ->whereDate('attendance_date', $date)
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
                ->with(['person:id,full_name,person_type,educational_unit_uuid,guardian_phone,status'])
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
                $rejected = AttendanceEvent::query()->create([
                    'event_uuid' => (string) Str::uuid(),
                    'person_id' => $person->id,
                    'credential_id' => $credential->id,
                    'device_id' => $data['device_id'] ?? null,
                    'event_type' => $data['event_type'],
                    'event_time' => $now,
                    'source' => $data['source'] ?? 'RFID',
                    'validation_status' => 'REJECTED',
                    'reject_reason' => 'Kartu diblokir atau nonaktif.',
                    'created_at' => $now,
                ]);

                return [
                    'ok' => false,
                    'message' => 'Tap ditolak: Kartu diblokir atau nonaktif.',
                    'event' => $rejected,
                ];
            }

            $rule = AttendanceRule::query()
                ->where('person_type', $person->person_type)
                ->where('status', 'ACTIVE')
                ->first();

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
                $onTimeEnd = $rule?->on_time_end ?? '07:00:00';
                $isLate = $now->format('H:i:s') > $onTimeEnd;
                $attendance->first_check_in_event_id = $attendance->first_check_in_event_id ?? $event->id;
                $attendance->first_check_in_at = $attendance->first_check_in_at ?? $now;
                $attendance->attendance_status = $isLate ? 'LATE' : 'PRESENT';
                $attendance->notes = $isLate ? 'Terlambat tap gerbang.' : 'Tap gerbang tepat waktu.';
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
            $person = Person::query()->findOrFail((int) $data['person_id']);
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
                    'notes' => $data['notes'] ?? 'Input manual presensi.',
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
}
