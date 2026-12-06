<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\BkFollowUp;
use App\Models\ClassStudent;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Semester;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BkFollowUpService
{
    /**
     * Ambil daftar terpadu seluruh siswa beserta status risiko & tindak lanjut BK dalam 1 tabel.
     *
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $page = max(1, (int) ($filters['page'] ?? 1));
        $search = trim((string) ($filters['search'] ?? ''));
        $risk = (string) ($filters['risk_level'] ?? 'all');
        $followUpStatus = (string) ($filters['follow_up_status'] ?? 'all');
        $classId = (string) ($filters['class_id'] ?? 'all');
        $campus = (string) ($filters['campus'] ?? 'all');
        $dateFrom = trim((string) ($filters['date_from'] ?? ''));
        $dateTo = trim((string) ($filters['date_to'] ?? ''));

        $studentsQuery = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->when($campus !== 'all', fn ($q) => $q->where('unit_placement', $campus))
            ->when($classId !== 'all', fn ($q) => $q->whereHas('activeClassEnrollment', fn ($eq) => $eq->where('class_id', (int) $classId)))
            ->when($search !== '', fn ($q) => $q->where(function ($sq) use ($search): void {
                $sq->where('full_name', 'like', "%{$search}%")
                    ->orWhere('identity_number', 'like', "%{$search}%");
            }))
            ->orderBy('full_name');

        $allStudents = $studentsQuery->get();
        $personIds = $allStudents->pluck('id')->all();

        $attendanceStats = $this->aggregatePersonAttendance($personIds, $dateFrom, $dateTo);

        $latestFollowUps = BkFollowUp::query()
            ->with(['counselor:id,full_name'])
            ->when(count($personIds) > 0, fn ($q) => $q->whereIn('student_person_id', $personIds))
            ->orderByDesc('id')
            ->get()
            ->unique('student_person_id')
            ->keyBy('student_person_id');

        $mapped = $allStudents->map(function (Person $student) use ($attendanceStats, $latestFollowUps): array {
            $stat = $attendanceStats->get($student->id);
            $alpha = (int) ($stat['absent_count'] ?? 0);
            $late = (int) ($stat['late_count'] ?? 0);
            $present = (int) ($stat['present_count'] ?? 0);
            $sick = (int) ($stat['sick_count'] ?? 0);
            $leave = (int) ($stat['leave_count'] ?? 0);

            $totalAttendance = $present + $late + $sick + $leave + $alpha;

            /** @var BkFollowUp|null $latest */
            $latest = $latestFollowUps->get($student->id);
            $computedRisk = $totalAttendance === 0
                ? 'NO_DATA'
                : (($alpha >= 3 || $late >= 5)
                    ? 'CRITICAL'
                    : (($alpha >= 1 || $late >= 2) ? 'WARNING' : 'SAFE'));

            $effectiveRisk = $latest?->risk_level ?: $computedRisk;
            $effectiveAlpha = max($alpha, (int) ($latest?->alpha_count ?? 0));
            $effectiveLate = max($late, (int) ($latest?->late_count ?? 0));
            $needsFollowUp = ($alpha >= 1 || $late >= 2) && $latest === null;
            $statusCategory = $latest !== null
                ? 'FOLLOWED_UP'
                : ($needsFollowUp ? 'NEEDS_ACTION' : ($totalAttendance === 0 ? 'NO_DATA' : 'SAFE'));

            $defaultActionLabel = match ($statusCategory) {
                'NEEDS_ACTION' => 'Belum Ditindaklanjuti',
                'NO_DATA' => 'Belum Ada Data Absensi',
                default => 'Tidak Perlu Tindak Lanjut',
            };

            return [
                'id' => $latest?->id,
                'student_person_id' => $student->id,
                'student_name' => $student->full_name,
                'identity_number' => $student->identity_number,
                'unit_placement' => $student->unit_placement,
                'class_id' => $student->activeClassEnrollment?->class_id,
                'class_name' => $student->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                'counselor_name' => $latest?->counselor?->full_name ?? '-',
                'risk_level' => $effectiveRisk,
                'action_type' => $latest?->action_type ?? $defaultActionLabel,
                'follow_up_status' => $statusCategory,
                'needs_follow_up' => $needsFollowUp,
                'present_count' => $present,
                'sick_count' => $sick,
                'leave_count' => $leave,
                'alpha_count' => $effectiveAlpha,
                'consecutive_alpha' => (int) ($latest?->consecutive_alpha ?? $alpha),
                'late_count' => $effectiveLate,
                'followed_up_at' => $latest?->followed_up_at?->format('Y-m-d H:i'),
                'sort_priority' => ($needsFollowUp ? 100000 : ($latest !== null ? 50000 : ($totalAttendance > 0 ? 1000 : 0))) + ($effectiveAlpha * 100) + $effectiveLate,
            ];
        });

        $filtered = $mapped
            ->when($risk !== 'all', fn (Collection $col) => $col->where('risk_level', $risk))
            ->when($followUpStatus !== 'all', fn (Collection $col) => $col->where('follow_up_status', $followUpStatus))
            ->sortByDesc('sort_priority')
            ->values();

        $total = $filtered->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $safePage = min($page, $lastPage);
        $sliced = $filtered->forPage($safePage, $perPage)->values()->all();

        $studentOptions = $mapped->map(fn (array $row): array => [
            'id' => $row['student_person_id'],
            'full_name' => $row['student_name'],
            'unit_placement' => $row['unit_placement'],
            'class_name' => $row['class_name'],
            'alpha_count' => $row['alpha_count'],
            'late_count' => $row['late_count'],
            'suggested_risk' => $row['risk_level'],
        ])->values()->all();

        return [
            'items' => $sliced,
            'meta' => [
                'current_page' => $safePage,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $total,
            ],
            'summary' => [
                'total_follow_ups' => BkFollowUp::query()->count(),
                'total_students' => $mapped->count(),
                'needs_action_count' => $mapped->where('follow_up_status', 'NEEDS_ACTION')->count(),
                'followed_up_count' => $mapped->where('follow_up_status', 'FOLLOWED_UP')->count(),
                'critical_count' => $mapped->where('risk_level', 'CRITICAL')->count(),
                'warning_count' => $mapped->where('risk_level', 'WARNING')->count(),
                'safe_count' => $mapped->where('risk_level', 'SAFE')->count(),
                'no_data_count' => $mapped->where('risk_level', 'NO_DATA')->count(),
            ],
            'student_options' => $studentOptions,
            'class_options' => $this->getActiveClassOptions(),
        ];
    }

    /**
     * Rekap absensi siswa terpadu per rombel dan rentang tanggal.
     *
     * @return array<string, mixed>
     */
    public function getStudentAttendanceRecap(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $classId = (string) ($filters['class_id'] ?? 'all');
        $campus = (string) ($filters['campus'] ?? 'all');
        $dateFrom = trim((string) ($filters['date_from'] ?? now()->startOfMonth()->toDateString()));
        $dateTo = trim((string) ($filters['date_to'] ?? now()->toDateString()));

        $paginator = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->when($campus !== 'all', fn ($q) => $q->where('unit_placement', $campus))
            ->when($classId !== 'all', fn ($q) => $q->whereHas('activeClassEnrollment', fn ($eq) => $eq->where('class_id', (int) $classId)))
            ->when($search !== '', fn ($q) => $q->where(function ($sq) use ($search): void {
                $sq->where('full_name', 'like', "%{$search}%")
                    ->orWhere('identity_number', 'like', "%{$search}%");
            }))
            ->orderBy('full_name')
            ->paginate($perPage);

        $personIds = collect($paginator->items())->pluck('id')->all();
        $stats = $this->aggregatePersonAttendance($personIds, $dateFrom, $dateTo);

        $items = collect($paginator->items())->map(function (Person $student) use ($stats): array {
            $s = $stats->get($student->id, []);
            $present = (int) ($s['present_count'] ?? 0);
            $late = (int) ($s['late_count'] ?? 0);
            $sick = (int) ($s['sick_count'] ?? 0);
            $leave = (int) ($s['leave_count'] ?? 0);
            $absent = (int) ($s['absent_count'] ?? 0);
            $totalDays = $present + $late + $sick + $leave + $absent;
            $pct = $totalDays > 0 ? round((($present + $late) / $totalDays) * 100, 1) : 100.0;

            return [
                'person_id' => $student->id,
                'full_name' => $student->full_name,
                'identity_number' => $student->identity_number,
                'unit_placement' => $student->unit_placement,
                'class_name' => $student->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                'present_count' => $present,
                'late_count' => $late,
                'sick_count' => $sick,
                'leave_count' => $leave,
                'absent_count' => $absent,
                'total_days' => $totalDays,
                'attendance_pct' => $pct,
            ];
        })->values()->all();

        $allStudentBase = Attendance::query()
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT')->where('status', 'ACTIVE'))
            ->when($campus !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('unit_placement', $campus)))
            ->when($classId !== 'all', fn ($q) => $q->whereHas('person.activeClassEnrollment', fn ($eq) => $eq->where('class_id', (int) $classId)))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('attendance_date', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('attendance_date', '<=', $dateTo));

        return [
            'items' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => [
                'total_students' => $paginator->total(),
                'present_total' => (clone $allStudentBase)->whereIn('attendance_status', ['PRESENT', 'AUTO', 'OFFICIAL_DUTY'])->count(),
                'late_total' => (clone $allStudentBase)->where('attendance_status', 'LATE')->count(),
                'absent_total' => (clone $allStudentBase)->where('attendance_status', 'ABSENT')->count(),
            ],
            'class_options' => $this->getActiveClassOptions(),
        ];
    }

    /**
     * Rekap absensi guru & staf terpadu per rombel/kampus dan rentang tanggal.
     *
     * @return array<string, mixed>
     */
    public function getTeacherAttendanceRecap(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $classId = (string) ($filters['class_id'] ?? 'all');
        $campus = (string) ($filters['campus'] ?? 'all');
        $dateFrom = trim((string) ($filters['date_from'] ?? now()->startOfMonth()->toDateString()));
        $dateTo = trim((string) ($filters['date_to'] ?? now()->toDateString()));

        $teacherNamesForClass = [];
        $homeroomIdsForClass = [];
        if ($classId !== 'all') {
            $cid = (int) $classId;
            $teacherNamesForClass = AcademicSchedule::query()
                ->where('class_id', $cid)
                ->pluck('teacher_name')
                ->unique()
                ->all();
            $homeroomIdsForClass = HomeroomAssignment::query()
                ->where('class_id', $cid)
                ->where('is_active', true)
                ->pluck('homeroom_person_id')
                ->all();
        }

        $paginator = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->with(['teacherProfile:id,person_id,main_subject,role_title'])
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->when($campus !== 'all', fn ($q) => $q->where('unit_placement', $campus))
            ->when($classId !== 'all', function ($q) use ($teacherNamesForClass, $homeroomIdsForClass): void {
                $q->where(function ($sub) use ($teacherNamesForClass, $homeroomIdsForClass): void {
                    if (count($teacherNamesForClass) > 0) {
                        $sub->whereIn('full_name', $teacherNamesForClass);
                    }
                    if (count($homeroomIdsForClass) > 0) {
                        $sub->orWhereIn('id', $homeroomIdsForClass);
                    }
                    if (count($teacherNamesForClass) === 0 && count($homeroomIdsForClass) === 0) {
                        $sub->whereRaw('1 = 0');
                    }
                });
            })
            ->when($search !== '', fn ($q) => $q->where(function ($sq) use ($search): void {
                $sq->where('full_name', 'like', "%{$search}%")
                    ->orWhere('identity_number', 'like', "%{$search}%");
            }))
            ->orderBy('full_name')
            ->paginate($perPage);

        $personIds = collect($paginator->items())->pluck('id')->all();
        $stats = $this->aggregatePersonAttendance($personIds, $dateFrom, $dateTo);

        $items = collect($paginator->items())->map(function (Person $teacher) use ($stats): array {
            $s = $stats->get($teacher->id, []);
            $present = (int) ($s['present_count'] ?? 0);
            $late = (int) ($s['late_count'] ?? 0);
            $official = (int) ($s['official_duty_count'] ?? 0);
            $sickLeave = (int) ($s['sick_count'] ?? 0) + (int) ($s['leave_count'] ?? 0);
            $absent = (int) ($s['absent_count'] ?? 0);
            $totalDays = $present + $late + $official + $sickLeave + $absent;
            $pct = $totalDays > 0 ? round((($present + $late + $official) / $totalDays) * 100, 1) : 100.0;

            return [
                'person_id' => $teacher->id,
                'full_name' => $teacher->full_name,
                'identity_number' => $teacher->identity_number,
                'unit_placement' => $teacher->unit_placement,
                'main_subject' => $teacher->teacherProfile?->main_subject ?? '-',
                'role_title' => $teacher->teacherProfile?->role_title ?? 'Guru Pengampu',
                'present_count' => $present,
                'late_count' => $late,
                'official_duty_count' => $official,
                'sick_leave_count' => $sickLeave,
                'absent_count' => $absent,
                'total_days' => $totalDays,
                'attendance_pct' => $pct,
            ];
        })->values()->all();

        $allTeacherBase = Attendance::query()
            ->whereHas('person', fn ($q) => $q->where('person_type', 'TEACHER')->where('status', 'ACTIVE'))
            ->when($campus !== 'all', fn ($q) => $q->whereHas('person', fn ($pq) => $pq->where('unit_placement', $campus)))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('attendance_date', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('attendance_date', '<=', $dateTo));

        return [
            'items' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => [
                'total_teachers' => $paginator->total(),
                'present_total' => (clone $allTeacherBase)->whereIn('attendance_status', ['PRESENT', 'AUTO'])->count(),
                'late_total' => (clone $allTeacherBase)->where('attendance_status', 'LATE')->count(),
                'absent_total' => (clone $allTeacherBase)->where('attendance_status', 'ABSENT')->count(),
            ],
            'class_options' => $this->getActiveClassOptions(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_follow_ups' => BkFollowUp::query()->count(),
            'critical_count' => BkFollowUp::query()->where('risk_level', 'CRITICAL')->count(),
            'warning_count' => BkFollowUp::query()->where('risk_level', 'WARNING')->count(),
            'safe_count' => BkFollowUp::query()->where('risk_level', 'SAFE')->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(BkFollowUp $followUp): array
    {
        return [
            'id' => $followUp->id,
            'notes' => $followUp->notes,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function create(array $data): array
    {
        $record = DB::transaction(function () use ($data): BkFollowUp {
            $yearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;
            $semester = Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->first()
                ?? Semester::query()->firstOrCreate(
                    ['academic_year_id' => $yearId, 'name' => 'GANJIL'],
                    ['start_date' => '2026-07-13', 'end_date' => '2026-12-19', 'is_active' => true],
                );
            $counselor = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->firstOrFail();
            $classId = $data['class_id']
                ?? ClassStudent::query()->where('person_id', (int) $data['student_person_id'])->value('class_id')
                ?? SchoolClass::query()->firstOrFail()->id;

            $created = BkFollowUp::query()->create([
                'follow_up_uuid' => (string) Str::uuid(),
                'student_person_id' => (int) $data['student_person_id'],
                'counselor_person_id' => $counselor->id,
                'class_id' => (int) $classId,
                'academic_year_id' => $yearId,
                'semester_id' => $semester->id,
                'risk_level' => $data['risk_level'],
                'action_type' => $data['action_type'],
                'alpha_count' => (int) ($data['alpha_count'] ?? 0),
                'consecutive_alpha' => (int) ($data['consecutive_alpha'] ?? 0),
                'late_count' => (int) ($data['late_count'] ?? 0),
                'followed_up_at' => now(),
                'notes' => $data['notes'] ?? null,
            ]);

            return $created->load([
                'student:id,full_name,unit_placement',
                'counselor:id,full_name',
                'schoolClass:id,class_name',
            ]);
        });

        return [
            'record' => $record,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function delete(BkFollowUp $followUp): array
    {
        $id = $followUp->id;
        DB::transaction(function () use ($followUp): void {
            $followUp->delete();
        });

        return [
            'deleted_id' => $id,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @param  array<int, int>  $personIds
     * @return Collection<int, array<string, int>>
     */
    private function aggregatePersonAttendance(array $personIds, string $dateFrom, string $dateTo): Collection
    {
        if (count($personIds) === 0) {
            return collect();
        }

        return Attendance::query()
            ->selectRaw("
                person_id,
                SUM(CASE WHEN attendance_status IN ('PRESENT', 'AUTO') THEN 1 ELSE 0 END) as present_count,
                SUM(CASE WHEN attendance_status = 'LATE' THEN 1 ELSE 0 END) as late_count,
                SUM(CASE WHEN attendance_status = 'OFFICIAL_DUTY' THEN 1 ELSE 0 END) as official_duty_count,
                SUM(CASE WHEN attendance_status = 'SICK' THEN 1 ELSE 0 END) as sick_count,
                SUM(CASE WHEN attendance_status IN ('LEAVE', 'EXCUSED') THEN 1 ELSE 0 END) as leave_count,
                SUM(CASE WHEN attendance_status = 'ABSENT' THEN 1 ELSE 0 END) as absent_count
            ")
            ->whereIn('person_id', $personIds)
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('attendance_date', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('attendance_date', '<=', $dateTo))
            ->groupBy('person_id')
            ->get()
            ->mapWithKeys(fn ($row): array => [
                (int) $row->person_id => [
                    'present_count' => (int) $row->present_count,
                    'late_count' => (int) $row->late_count,
                    'official_duty_count' => (int) $row->official_duty_count,
                    'sick_count' => (int) $row->sick_count,
                    'leave_count' => (int) $row->leave_count,
                    'absent_count' => (int) $row->absent_count,
                ],
            ]);
    }

    /**
     * @return array<int, array{id: int, class_name: string, campus_unit: string}>
     */
    private function getActiveClassOptions(): array
    {
        return SchoolClass::query()
            ->select(['id', 'class_name', 'campus_unit'])
            ->where('status', 'ACTIVE')
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $c): array => [
                'id' => $c->id,
                'class_name' => $c->class_name,
                'campus_unit' => $c->campus_unit,
            ])
            ->values()
            ->all();
    }
}
