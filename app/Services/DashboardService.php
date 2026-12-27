<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\AttendanceDevice;
use App\Models\AttendanceEvent;
use App\Models\AttendancePermission;
use App\Models\AttendanceRule;
use App\Models\LessonMeeting;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\StudentPointTransaction;
use Illuminate\Support\Carbon;

class DashboardService
{
    /**
     * Susun ringkasan analitik dan tren periodik khusus siswa (1m, 6m, 1y) dari database nyata.
     *
     * @return array<string, mixed>
     */
    public function getSummary(string $rawPeriod = '1m'): array
    {
        $period = in_array($rawPeriod, ['1m', '6m', '1y'], true) ? $rawPeriod : '1m';
        $now = now('Asia/Jakarta');

        [$startDate, $periodLabel] = match ($period) {
            '6m' => [$now->copy()->subMonths(5)->startOfMonth(), '6 Bulan (Semester)'],
            '1y' => [$now->copy()->subMonths(11)->startOfMonth(), '1 Tahun Ajaran'],
            default => [$now->copy()->subDays(27)->startOfDay(), '1 Bulan Terakhir'],
        };
        $endDate = $now->copy()->endOfDay();

        // 1. Civitas Aktif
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

        $totalTeachers = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->count();

        $totalStaff = Person::query()
            ->where('person_type', 'STAFF')
            ->where('status', 'ACTIVE')
            ->count();

        // 2. Presensi Siswa dalam Periode Terpilih
        $studentAttendances = Attendance::query()
            ->select(['person_id', 'attendance_date', 'attendance_status'])
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT'))
            ->whereBetween('attendance_date', [$startDate->toDateString(), $endDate->toDateString()])
            ->get();

        $totalAtt = $studentAttendances->count();
        $onTimeCount = $studentAttendances->whereIn('attendance_status', ['PRESENT', 'AUTO', 'OFFICIAL_DUTY'])->count();
        $lateCount = $studentAttendances->where('attendance_status', 'LATE')->count();
        $excusedCount = $studentAttendances->whereIn('attendance_status', ['IZIN', 'SAKIT', 'PERMISSION'])->count();
        $absentCount = $studentAttendances->whereIn('attendance_status', ['ALPHA', 'ABSENT'])->count();

        $presentTotal = $onTimeCount + $lateCount;
        $attendanceRate = $totalAtt > 0
            ? number_format(($presentTotal / $totalAtt) * 100, 1).'%'
            : '0.0%';

        // 2b. Presensi Guru & Tendik dalam Periode Terpilih (untuk ring dalam Sunburst)
        $teacherAttendances = Attendance::query()
            ->select(['person_id', 'attendance_date', 'attendance_status'])
            ->whereHas('person', fn ($q) => $q->where('person_type', 'TEACHER'))
            ->whereBetween('attendance_date', [$startDate->toDateString(), $endDate->toDateString()])
            ->get();

        $teacherOnTimeCount = $teacherAttendances->whereIn('attendance_status', ['PRESENT', 'AUTO', 'OFFICIAL_DUTY'])->count();
        $teacherLateCount = $teacherAttendances->where('attendance_status', 'LATE')->count();
        $teacherExcusedCount = $teacherAttendances->whereIn('attendance_status', ['IZIN', 'SAKIT', 'PERMISSION'])->count();
        $teacherAbsentCount = $teacherAttendances->whereIn('attendance_status', ['ALPHA', 'ABSENT'])->count();

        $gateTapsPeriod = AttendanceEvent::query()
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT'))
            ->whereBetween('event_time', [$startDate, $endDate])
            ->count();

        $activeClasses = SchoolClass::query()->where('status', 'ACTIVE')->count();
        $pendingPermits = AttendancePermission::query()->where('status', 'SUBMITTED')->count();
        $periodPermits = AttendancePermission::query()
            ->whereBetween('start_at', [$startDate, $endDate])
            ->count();

        $periodPoints = StudentPointTransaction::query()
            ->select(['person_id', 'kind', 'points', 'recorded_at'])
            ->whereBetween('recorded_at', [$startDate, $endDate])
            ->get();

        $achievementPointsPeriod = (int) $periodPoints->where('kind', 'PRESTASI')->sum('points');
        $violationPointsPeriod = (int) $periodPoints->where('kind', 'PELANGGARAN')->sum('points');

        $journalMeetingsPeriod = LessonMeeting::query()
            ->whereBetween('meeting_date', [$startDate->toDateString(), $endDate->toDateString()])
            ->count();

        $activeGates = AttendanceDevice::query()->where('status', 'ACTIVE')->count();
        $studentRule = AttendanceRule::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->first();
        $checkInWindow = $studentRule
            ? substr((string) $studentRule->min_check_in, 0, 5).' – '.substr((string) ($studentRule->tolerance_end ?: $studentRule->on_time_end), 0, 5)
            : '06:30 – 07:15';

        // 3. Tren Periodik (Mingguan untuk 1m, Bulanan untuk 6m & 1y)
        $trendSeries = $this->buildTrendSeries($period, $now, $studentAttendances);

        // 4. Perbandingan Nyata per Jurusan / Rombel (untuk mode Rombel & Donut Jurusan)
        $attByPerson = $studentAttendances->groupBy('person_id');
        $classes = SchoolClass::query()
            ->with(['major:id,code,name', 'enrollments' => fn ($q) => $q->where('enrollment_status', 'ACTIVE')->select(['id', 'class_id', 'person_id'])])
            ->where('status', 'ACTIVE')
            ->orderBy('class_name')
            ->get();

        $rombelObservations = [];
        foreach ($classes as $cls) {
            $memberIds = $cls->enrollments->pluck('person_id')->all();
            $memberCount = count($memberIds);
            $clsAttTotal = 0;
            $clsPresent = 0;
            foreach ($memberIds as $pid) {
                $rows = $attByPerson->get($pid);
                if (! $rows) {
                    continue;
                }
                $clsAttTotal += $rows->count();
                $clsPresent += $rows->whereIn('attendance_status', ['PRESENT', 'LATE', 'AUTO', 'OFFICIAL_DUTY'])->count();
            }
            $clsRate = $clsAttTotal > 0 ? round(($clsPresent / $clsAttTotal) * 100, 1) : ($memberCount > 0 ? 100.0 : 0.0);
            $rombelObservations[] = [
                'program' => $cls->major?->code ?: ($cls->major?->name ?? 'SMK'),
                'rombel' => $cls->class_name,
                'gender' => $cls->campus_unit === 'Putri' ? 'Putri' : 'Putra',
                'attendance' => $clsRate,
                'students' => $memberCount,
                'points' => 0,
            ];
        }

        $majors = Major::query()
            ->where('status', 'ACTIVE')
            ->with(['schoolClasses' => fn ($q) => $q->where('status', 'ACTIVE')->withCount(['enrollments as active_students_count' => fn ($eq) => $eq->where('enrollment_status', 'ACTIVE')])])
            ->orderBy('code')
            ->get();

        $programDistribution = $majors->map(function (Major $major): array {
            $male = 0;
            $female = 0;
            foreach ($major->schoolClasses as $cls) {
                if ($cls->campus_unit === 'Putri') {
                    $female += (int) ($cls->active_students_count ?? 0);
                } else {
                    $male += (int) ($cls->active_students_count ?? 0);
                }
            }

            return [
                'program' => $major->code ?: $major->name,
                'label' => $major->name,
                'male' => $male,
                'female' => $female,
            ];
        })->values()->all();

        // 5. Siswa Perlu Perhatian BK (akumulasi terlambat / alpa / pelanggaran tertinggi di periode)
        $attentionStudents = $this->buildAttentionStudents($attByPerson, $periodPoints);

        // 6. Aktivitas Terbaru (Presensi, Poin, Perizinan)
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
                'meta' => $ev->event_time?->timezone('Asia/Jakarta')->format('H:i:s').' WIB • '.($ev->person?->unit_placement ?? '-'),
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

        $recentPermits = AttendancePermission::query()
            ->with(['permissionType:id,name', 'persons:id,full_name'])
            ->orderByDesc('id')
            ->limit(2)
            ->get()
            ->map(fn (AttendancePermission $prm): array => [
                'id' => 'PRM-'.$prm->id,
                'type' => 'PERIZINAN',
                'title' => ($prm->permissionType?->name ?? $prm->title).' ('.$prm->status.')',
                'actor' => $prm->persons->pluck('full_name')->implode(', ') ?: 'Siswa',
                'meta' => $prm->start_at?->format('d M Y') ?? '-',
                'href' => '/kesiswaan/perizinan',
                'time' => $prm->created_at?->diffForHumans() ?? 'Baru saja',
            ]);

        $recentActivities = $recentEvents->concat($recentPermits)->concat($recentPoints)->values()->all();

        // 7. Siswa & Kartu RFID Terbaru
        $recentStudents = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement', 'status'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
                'activeRfidCredential:id,person_id,credential_value',
            ])
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (Person $s): array => [
                'id' => $s->id,
                'name' => $s->full_name,
                'nis' => $s->identity_number ?? '-',
                'rombel' => $s->activeClassEnrollment?->schoolClass?->class_name ?? ($s->unit_placement ?? '-'),
                'rfid' => $s->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
                'status' => $s->status === 'ACTIVE' ? 'Aktif' : $s->status,
                'initial' => mb_strtoupper(mb_substr($s->full_name, 0, 1)),
            ])
            ->values()
            ->all();

        return [
            'period' => $period,
            'period_label' => $periodLabel,
            'metrics' => [
                'total_students' => $totalStudents,
                'boarders_count' => $putraStudents,
                'day_students_count' => $putriStudents,
                'total_teachers' => $totalTeachers,
                'total_staff' => $totalStaff,
                'attendance_rate' => $attendanceRate,
                'total_attendance_records' => $totalAtt,
                'present_count' => $onTimeCount,
                'late_count' => $lateCount,
                'excused_count' => $excusedCount,
                'absent_count' => $absentCount,
                'gate_taps_today' => $gateTapsPeriod,
                'active_classes' => $activeClasses,
                'active_permits' => $pendingPermits,
                'period_permits' => $periodPermits,
                'achievement_points_period' => $achievementPointsPeriod,
                'violation_points_period' => $violationPointsPeriod,
                'journal_meetings_period' => $journalMeetingsPeriod,
                'active_gates' => $activeGates,
                'check_in_window' => $checkInWindow,
            ],
            'trendSeries' => $trendSeries,
            'rombelObservations' => $rombelObservations,
            'programDistribution' => $programDistribution,
            'attendanceBreakdown' => [
                ['label' => 'Hadir Tepat Waktu', 'unitLabel' => 'Tepat Waktu', 'value' => $onTimeCount],
                ['label' => 'Terlambat Tap', 'unitLabel' => 'Terlambat', 'value' => $lateCount],
                ['label' => 'Izin / Sakit', 'unitLabel' => 'Izin / Sakit', 'value' => $excusedCount],
                ['label' => 'Alpa / Tanpa Keterangan', 'unitLabel' => 'Alpa', 'value' => $absentCount],
            ],
            'teacherAttendanceBreakdown' => [
                ['label' => 'Hadir Tepat Waktu', 'unitLabel' => 'Tepat Waktu', 'value' => $teacherOnTimeCount],
                ['label' => 'Terlambat Tap', 'unitLabel' => 'Terlambat', 'value' => $teacherLateCount],
                ['label' => 'Izin / Sakit', 'unitLabel' => 'Izin / Sakit', 'value' => $teacherExcusedCount],
                ['label' => 'Alpa / Tanpa Keterangan', 'unitLabel' => 'Alpa', 'value' => $teacherAbsentCount],
            ],
            'attentionStudents' => $attentionStudents,
            'recentActivities' => $recentActivities,
            'recentStudents' => $recentStudents,
        ];
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Attendance>  $attendances
     * @return array<int, array<string, mixed>>
     */
    private function buildTrendSeries(string $period, Carbon $now, $attendances): array
    {
        $buckets = [];

        if ($period === '1m') {
            for ($w = 3; $w >= 0; $w--) {
                $bStart = $now->copy()->subDays(($w * 7) + 6)->startOfDay();
                $bEnd = $now->copy()->subDays($w * 7)->endOfDay();
                $buckets[] = [
                    'label' => 'Mgg '.(4 - $w),
                    'full_label' => $bStart->format('d M').' – '.$bEnd->format('d M'),
                    'start' => $bStart->toDateString(),
                    'end' => $bEnd->toDateString(),
                ];
            }
        } else {
            $monthsCount = $period === '1y' ? 12 : 6;
            for ($m = $monthsCount - 1; $m >= 0; $m--) {
                $monthDate = $now->copy()->subMonths($m);
                $buckets[] = [
                    'label' => $monthDate->locale('id')->translatedFormat('M'),
                    'full_label' => $monthDate->locale('id')->translatedFormat('F Y'),
                    'start' => $monthDate->copy()->startOfMonth()->toDateString(),
                    'end' => $monthDate->copy()->endOfMonth()->toDateString(),
                ];
            }
        }

        $series = [];
        foreach ($buckets as $b) {
            $rows = $attendances->filter(function (Attendance $att) use ($b): bool {
                $d = $att->attendance_date?->toDateString();

                return $d !== null && $d >= $b['start'] && $d <= $b['end'];
            });

            $tot = $rows->count();
            $onTime = $rows->whereIn('attendance_status', ['PRESENT', 'AUTO', 'OFFICIAL_DUTY'])->count();
            $late = $rows->where('attendance_status', 'LATE')->count();
            $excused = $rows->whereIn('attendance_status', ['IZIN', 'SAKIT', 'PERMISSION'])->count();
            $absent = $rows->whereIn('attendance_status', ['ALPHA', 'ABSENT'])->count();
            $rate = $tot > 0 ? round((($onTime + $late) / $tot) * 100, 1) : 0.0;

            $series[] = [
                'label' => $b['label'],
                'full_label' => $b['full_label'],
                'present' => $onTime,
                'late' => $late,
                'excused' => $excused,
                'absent' => $absent,
                'total' => $tot,
                'attendance_rate' => $rate,
            ];
        }

        return $series;
    }

    /**
     * @param  \Illuminate\Support\Collection<int, \Illuminate\Support\Collection<int, Attendance>>  $attByPerson
     * @param  \Illuminate\Support\Collection<int, StudentPointTransaction>  $periodPoints
     * @return array<int, array<string, mixed>>
     */
    private function buildAttentionStudents($attByPerson, $periodPoints): array
    {
        $violationByPerson = $periodPoints
            ->where('kind', 'PELANGGARAN')
            ->groupBy('person_id');

        $candidateIds = $attByPerson->keys()
            ->merge($violationByPerson->keys())
            ->unique()
            ->values();

        if ($candidateIds->isEmpty()) {
            return [];
        }

        $scored = [];
        foreach ($candidateIds as $pid) {
            $attRows = $attByPerson->get($pid);
            $lateCount = $attRows ? $attRows->where('attendance_status', 'LATE')->count() : 0;
            $absentCount = $attRows ? $attRows->where('attendance_status', 'ALPHA')->count() : 0;
            $violPts = $violationByPerson->get($pid)?->sum('points') ?? 0;

            $riskScore = ($absentCount * 3) + $lateCount + ($violPts > 0 ? 1 : 0);
            if ($riskScore > 0) {
                $scored[$pid] = [
                    'late_count' => $lateCount,
                    'absent_count' => $absentCount,
                    'violation_points' => (int) $violPts,
                    'score' => $riskScore,
                ];
            }
        }

        if ($scored === []) {
            return [];
        }

        uasort($scored, fn (array $a, array $b): int => $b['score'] <=> $a['score']);
        $topIds = array_slice(array_keys($scored), 0, 5);

        $students = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->whereIn('id', $topIds)
            ->with(['activeClassEnrollment:id,person_id,class_id', 'activeClassEnrollment.schoolClass:id,class_name'])
            ->get()
            ->keyBy('id');

        $result = [];
        foreach ($topIds as $pid) {
            $s = $students->get($pid);
            if (! $s) {
                continue;
            }
            $meta = $scored[$pid];
            $result[] = [
                'id' => $s->id,
                'name' => $s->full_name,
                'nis' => $s->identity_number ?? '-',
                'rombel' => $s->activeClassEnrollment?->schoolClass?->class_name ?? ($s->unit_placement ?? '-'),
                'late_count' => $meta['late_count'],
                'absent_count' => $meta['absent_count'],
                'violation_points' => $meta['violation_points'],
            ];
        }

        return $result;
    }
}
