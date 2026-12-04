<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\BkFollowUp;
use App\Models\ClassStudent;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\Semester;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BkFollowUpService
{
    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $risk = (string) ($filters['risk_level'] ?? 'all');

        $query = BkFollowUp::query()
            ->select([
                'id',
                'follow_up_uuid',
                'student_person_id',
                'counselor_person_id',
                'class_id',
                'risk_level',
                'action_type',
                'alpha_count',
                'consecutive_alpha',
                'late_count',
                'followed_up_at',
            ])
            ->with([
                'student:id,full_name,unit_placement',
                'counselor:id,full_name',
                'schoolClass:id,class_name',
            ])
            ->when($risk !== 'all', fn ($q) => $q->where('risk_level', $risk))
            ->when($search !== '', fn ($q) => $q->whereHas('student', fn ($sq) => $sq->where('full_name', 'like', "%{$search}%")))
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage);

        $attendanceStats = Attendance::query()
            ->selectRaw("person_id, SUM(CASE WHEN attendance_status = 'ABSENT' THEN 1 ELSE 0 END) as alpha_total, SUM(CASE WHEN attendance_status = 'LATE' THEN 1 ELSE 0 END) as late_total")
            ->groupBy('person_id')
            ->get()
            ->keyBy('person_id');

        $studentOptions = Person::query()
            ->select(['id', 'full_name', 'unit_placement'])
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->orderBy('full_name')
            ->limit(150)
            ->get()
            ->map(function (Person $s) use ($attendanceStats): array {
                $stat = $attendanceStats->get($s->id);
                $alpha = (int) ($stat->alpha_total ?? 0);
                $late = (int) ($stat->late_total ?? 0);
                $riskLevel = ($alpha >= 3 || $late >= 5) ? 'CRITICAL' : (($alpha >= 1 || $late >= 2) ? 'WARNING' : 'SAFE');

                return [
                    'id' => $s->id,
                    'full_name' => $s->full_name,
                    'unit_placement' => $s->unit_placement,
                    'class_name' => $s->activeClassEnrollment?->schoolClass?->class_name ?? '-',
                    'alpha_count' => $alpha,
                    'late_count' => $late,
                    'suggested_risk' => $riskLevel,
                ];
            })
            ->values()
            ->all();

        $followedUpStudentIds = BkFollowUp::query()
            ->pluck('student_person_id')
            ->unique()
            ->all();

        $autoTriage = collect($studentOptions)
            ->filter(fn (array $s): bool => ($s['alpha_count'] >= 1 || $s['late_count'] >= 2) && ! in_array($s['id'], $followedUpStudentIds, true))
            ->sortByDesc(fn (array $s): int => ($s['alpha_count'] * 10) + $s['late_count'])
            ->take(10)
            ->values()
            ->all();

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
            'student_options' => $studentOptions,
            'auto_triage' => $autoTriage,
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
                'notes' => $data['notes'],
                'followed_up_at' => now(),
            ]);

            return $created->load(['student:id,full_name,unit_placement', 'counselor:id,full_name', 'schoolClass:id,class_name']);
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
}
