<?php

namespace App\Services;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\AttendanceDevice;
use App\Models\AttendancePermissionPerson;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\SchoolClass;
use Carbon\CarbonInterface;

class AttendanceCalendarGuardService
{
    public function __construct(private readonly SystemSettingService $settingService) {}

    /**
     * @var array<string, string>
     */
    private const array DAY_MAP = [
        'Sun' => 'AHAD',
        'Mon' => 'SENIN',
        'Tue' => 'SELASA',
        'Wed' => 'RABU',
        'Thu' => 'KAMIS',
        'Fri' => 'JUMAT',
        'Sat' => 'SABTU',
    ];

    public function resolveDayName(CarbonInterface $date): string
    {
        return self::DAY_MAP[$date->format('D')] ?? 'SENIN';
    }

    public function gradeToRoman(int|string|null $grade): ?string
    {
        if ($grade === null) {
            return null;
        }

        return match ((string) $grade) {
            '10', 'X' => 'X',
            '11', 'XI' => 'XI',
            '12', 'XII' => 'XII',
            default => (string) $grade,
        };
    }

    /**
     * Memeriksa apakah tanggal tertentu valid untuk kegiatan belajar mengajar / presensi.
     *
     * @return array{allowed: bool, reason: string|null, day_name: string}
     */
    public function validateAttendanceDate(
        CarbonInterface $date,
        ?Person $person = null,
        ?SchoolClass $schoolClass = null,
        ?AttendanceDevice $device = null,
        bool $isManualCorrection = false,
    ): array {
        $dayName = $this->resolveDayName($date);
        $yearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->value('id');

        if ($person && $person->status !== 'ACTIVE' && ! $isManualCorrection) {
            return [
                'allowed' => false,
                'reason' => "Civitas berstatus {$person->status} (tidak aktif).",
                'day_name' => $dayName,
            ];
        }

        $weeklyHolidays = $this->settingService->getWeeklyHolidays();
        if (in_array($dayName, $weeklyHolidays, true)) {
            return [
                'allowed' => false,
                'reason' => "Hari {$dayName} adalah hari libur mingguan sekolah.",
                'day_name' => $dayName,
            ];
        }

        $resolvedClass = $schoolClass ?? $person?->activeClassEnrollment?->schoolClass;

        $blockingEvent = $this->findBlockingCalendarEvent($date, $person, $resolvedClass, $yearId);
        if ($blockingEvent !== null) {
            $label = $blockingEvent->event_type === 'PKL' ? 'Masa PKL / Prakerin' : 'Hari Libur Kalender Akademik';

            return [
                'allowed' => false,
                'reason' => "{$label}: {$blockingEvent->title}.",
                'day_name' => $dayName,
            ];
        }

        if ($isManualCorrection) {
            return [
                'allowed' => true,
                'reason' => null,
                'day_name' => $dayName,
            ];
        }

        $examEvent = $this->findActiveExamOrCustomEvent($date, $person, $resolvedClass, $yearId);

        if ($person?->person_type === 'TEACHER') {
            if ($this->isBkCounselor($person)) {
                return [
                    'allowed' => true,
                    'reason' => null,
                    'day_name' => $dayName,
                ];
            }

            if ($this->teacherHasScheduleOnDate($dayName, $person, $device, $yearId) || $examEvent !== null) {
                return [
                    'allowed' => true,
                    'reason' => null,
                    'day_name' => $dayName,
                ];
            }

            return [
                'allowed' => false,
                'reason' => "Guru tidak memiliki jadwal mengajar pada hari {$dayName} (kecuali tim BK).",
                'day_name' => $dayName,
            ];
        }

        if (! $this->hasActiveScheduleOnDate($dayName, $person, $resolvedClass, $yearId) && $examEvent === null) {
            return [
                'allowed' => false,
                'reason' => "Hari {$dayName} tidak memiliki jadwal KBM aktif (hari libur).",
                'day_name' => $dayName,
            ];
        }

        return [
            'allowed' => true,
            'reason' => null,
            'day_name' => $dayName,
        ];
    }

    public function findBlockingApprovedPermission(CarbonInterface $now, Person $person): ?AttendancePermissionPerson
    {
        return AttendancePermissionPerson::query()
            ->with(['permission.permissionType:id,code,name,attendance_impact'])
            ->where('person_id', $person->id)
            ->whereHas('permission', function ($q) use ($now): void {
                $q->where('status', 'APPROVED')
                    ->where('start_at', '<=', $now)
                    ->where('end_at', '>=', $now)
                    ->whereHas('permissionType', function ($pt): void {
                        $pt->whereIn('attendance_impact', ['SICK', 'LEAVE', 'EXCUSED', 'OFFICIAL_DUTY']);
                    });
            })
            ->first();
    }

    public function findActiveAttendanceOverrideEvent(
        CarbonInterface $date,
        ?Person $person = null,
        ?SchoolClass $schoolClass = null,
    ): ?AcademicCalendarEvent {
        $yearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->value('id');
        $resolvedClass = $schoolClass ?? $person?->activeClassEnrollment?->schoolClass;
        $dateString = $date->toDateString();

        $events = AcademicCalendarEvent::query()
            ->with('targetClasses:id')
            ->when($yearId !== null, fn ($q) => $q->where('academic_year_id', $yearId))
            ->whereDate('start_date', '<=', $dateString)
            ->whereDate('end_date', '>=', $dateString)
            ->whereIn('event_type', ['EXAM', 'EVENT'])
            ->where(function ($q): void {
                $q->whereNotNull('custom_min_check_in')
                    ->orWhereNotNull('custom_on_time_end')
                    ->orWhereNotNull('custom_max_check_in')
                    ->orWhereNotNull('custom_min_check_out')
                    ->orWhereNotNull('custom_max_check_out');
            })
            ->orderBy('id')
            ->get();

        foreach ($events as $event) {
            if ($this->eventAppliesToTarget($event, $person, $resolvedClass)) {
                return $event;
            }
        }

        return null;
    }

    public function findBlockingCalendarEvent(
        CarbonInterface $date,
        ?Person $person = null,
        ?SchoolClass $schoolClass = null,
        ?int $academicYearId = null,
    ): ?AcademicCalendarEvent {
        $dateString = $date->toDateString();

        $events = AcademicCalendarEvent::query()
            ->with('targetClasses:id')
            ->when($academicYearId !== null, fn ($q) => $q->where('academic_year_id', $academicYearId))
            ->whereDate('start_date', '<=', $dateString)
            ->whereDate('end_date', '>=', $dateString)
            ->where(function ($q): void {
                $q->where('event_type', 'HOLIDAY')
                    ->orWhere(function ($sub): void {
                        $sub->where('event_type', 'PKL')
                            ->where('affects_attendance', true);
                    });
            })
            ->orderBy('id')
            ->get();

        foreach ($events as $event) {
            if ($this->eventAppliesToTarget($event, $person, $schoolClass)) {
                return $event;
            }
        }

        return null;
    }

    public function hasActiveScheduleOnDate(
        string $dayName,
        ?Person $person = null,
        ?SchoolClass $schoolClass = null,
        ?int $academicYearId = null,
    ): bool {
        $baseQuery = AcademicSchedule::query()
            ->when($academicYearId !== null, fn ($q) => $q->where('academic_year_id', $academicYearId))
            ->whereRaw('UPPER(day_name) = ?', [strtoupper($dayName)])
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'ACTIVE');
            });

        if ($person?->person_type === 'STUDENT' && $schoolClass !== null) {
            return (clone $baseQuery)->where('class_id', $schoolClass->id)->exists();
        }

        return $baseQuery->exists();
    }

    public function isBkCounselor(Person $person): bool
    {
        $isHomeroomCounselor = HomeroomAssignment::query()
            ->where('counselor_person_id', $person->id)
            ->where('is_active', true)
            ->exists();

        if ($isHomeroomCounselor) {
            return true;
        }

        $person->loadMissing('teacherProfile:id,person_id,main_subject,role_title');
        $subject = strtolower((string) ($person->teacherProfile?->main_subject ?? ''));
        $roleTitle = strtolower((string) ($person->teacherProfile?->role_title ?? ''));

        return str_contains($subject, 'bimbingan konseling')
            || preg_match('/\bbk\b/i', $subject) === 1
            || str_contains($roleTitle, 'bimbingan konseling')
            || preg_match('/\bbk\b/i', $roleTitle) === 1;
    }

    private function teacherHasScheduleOnDate(
        string $dayName,
        Person $person,
        ?AttendanceDevice $device,
        ?int $academicYearId,
    ): bool {
        $query = AcademicSchedule::query()
            ->when($academicYearId !== null, fn ($q) => $q->where('academic_year_id', $academicYearId))
            ->whereRaw('UPPER(day_name) = ?', [strtoupper($dayName)])
            ->where('teacher_name', $person->full_name)
            ->where(function ($q): void {
                $q->whereNull('status')->orWhere('status', 'ACTIVE');
            });

        if ($device !== null) {
            $desc = strtolower((string) ($device->location_description ?? ''));
            if (str_contains($desc, 'putra')) {
                $query->where('campus_unit', 'Putra');
            } elseif (str_contains($desc, 'putri')) {
                $query->where('campus_unit', 'Putri');
            }
        }

        return $query->exists();
    }

    private function findActiveExamOrCustomEvent(
        CarbonInterface $date,
        ?Person $person,
        ?SchoolClass $schoolClass,
        ?int $academicYearId,
    ): ?AcademicCalendarEvent {
        $dateString = $date->toDateString();

        $events = AcademicCalendarEvent::query()
            ->with('targetClasses:id')
            ->when($academicYearId !== null, fn ($q) => $q->where('academic_year_id', $academicYearId))
            ->whereDate('start_date', '<=', $dateString)
            ->whereDate('end_date', '>=', $dateString)
            ->where('event_type', 'EXAM')
            ->orderBy('id')
            ->get();

        foreach ($events as $event) {
            if ($this->eventAppliesToTarget($event, $person, $schoolClass)) {
                return $event;
            }
        }

        return null;
    }

    private function eventAppliesToTarget(AcademicCalendarEvent $event, ?Person $person, ?SchoolClass $schoolClass): bool
    {
        if ($event->scope_type === 'ALL') {
            return true;
        }

        if ($person !== null && $person->person_type !== 'STUDENT' && $schoolClass === null) {
            return false;
        }

        if ($schoolClass === null) {
            return false;
        }

        return match ($event->scope_type) {
            'JURUSAN' => (int) $schoolClass->major_id === (int) $event->major_id,
            'TINGKAT' => $this->gradeToRoman($schoolClass->grade_level) === (string) $event->grade_level,
            'ROMBEL' => $event->targetClasses->contains('id', $schoolClass->id),
            default => false,
        };
    }
}
