<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\AttendanceEvent;
use App\Models\AttendancePermission;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\StudentPointTransaction;

class DashboardService
{
    /**
     * @return array<string, mixed>
     */
    public function getSummary(): array
    {
        $totalStudents = Person::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->count();

        $putraStudents = Person::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->where('unit_placement', 'Putra')
            ->count();

        $putriStudents = max(0, $totalStudents - $putraStudents);

        $today = now()->toDateString();
        $todayAttendances = Attendance::query()
            ->whereDate('attendance_date', $today)
            ->count();

        $todayPresent = Attendance::query()
            ->whereDate('attendance_date', $today)
            ->whereIn('attendance_status', ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'])
            ->count();

        $attendanceRate = $todayAttendances > 0
            ? number_format(($todayPresent / $todayAttendances) * 100, 1).'%'
            : '0.0%';

        $gateTapsToday = AttendanceEvent::query()
            ->whereDate('event_time', $today)
            ->count();

        $activeClasses = SchoolClass::query()->count();
        $activePermits = AttendancePermission::query()->count();

        $recentEvents = AttendanceEvent::query()
            ->select(['id', 'person_id', 'event_type', 'event_time', 'validation_status'])
            ->with(['person:id,full_name,unit_placement'])
            ->orderByDesc('id')
            ->limit(3)
            ->get()
            ->map(fn (AttendanceEvent $ev): array => [
                'id' => 'EV-'.$ev->id,
                'type' => 'PRESENSI',
                'title' => "Tap {$ev->event_type} ({$ev->validation_status})",
                'actor' => $ev->person?->full_name ?? 'Civitas',
                'meta' => $ev->event_time?->format('H:i:s').' WIB • '.($ev->person?->unit_placement ?? '-'),
                'href' => '/presensi/timeline',
                'time' => $ev->event_time?->diffForHumans() ?? 'Baru saja',
            ]);

        $recentPoints = StudentPointTransaction::query()
            ->select(['id', 'person_id', 'kind', 'title', 'points', 'recorded_at'])
            ->with(['person:id,full_name'])
            ->orderByDesc('id')
            ->limit(2)
            ->get()
            ->map(fn (StudentPointTransaction $tx): array => [
                'id' => 'PT-'.$tx->id,
                'type' => $tx->kind === 'PRESTASI' ? 'PRESTASI' : 'PELANGGARAN',
                'title' => "{$tx->title} ({$tx->points} Poin)",
                'actor' => $tx->person?->full_name ?? 'Siswa',
                'meta' => $tx->recorded_at?->toDateString() ?? '-',
                'href' => $tx->kind === 'PRESTASI' ? '/kesiswaan/prestasi' : '/kesiswaan/pelanggaran',
                'time' => $tx->recorded_at?->diffForHumans() ?? 'Baru saja',
            ]);

        $recentActivities = $recentEvents->concat($recentPoints)->values()->all();

        $recentStudents = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement', 'status'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->with(['activeClassEnrollment:id,person_id,class_id', 'activeClassEnrollment.schoolClass:id,class_name'])
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (Person $s): array => [
                'id' => $s->id,
                'name' => $s->full_name,
                'nis' => $s->identity_number ?? '-',
                'rombel' => $s->activeClassEnrollment?->schoolClass?->class_name ?? ($s->unit_placement ?? '-'),
                'status' => $s->status === 'ACTIVE' ? 'Aktif' : $s->status,
                'initial' => mb_strtoupper(mb_substr($s->full_name, 0, 1)),
            ])
            ->values()
            ->all();

        return [
            'metrics' => [
                'total_students' => $totalStudents,
                'boarders_count' => $putraStudents,
                'day_students_count' => $putriStudents,
                'attendance_rate' => $attendanceRate,
                'gate_taps_today' => $gateTapsToday,
                'active_classes' => $activeClasses,
                'active_permits' => $activePermits,
            ],
            'recentActivities' => $recentActivities,
            'recentStudents' => $recentStudents,
        ];
    }
}
