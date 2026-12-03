<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\SchoolClass;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HomeroomAssignmentService
{
    /**
     * Ambil daftar plotting Wali Kelas & Konselor BK terpaginasi.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, HomeroomAssignment>,
     *     summary: array<string, int>,
     *     class_options: array<int, array<string, mixed>>,
     *     academic_year_options: array<int, array<string, mixed>>,
     *     teacher_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedSearch = trim($search);

        $query = HomeroomAssignment::query()
            ->select(HomeroomAssignment::LIST_COLUMNS)
            ->where('is_active', true)
            ->with([
                'schoolClass:id,class_name,campus_unit,students_count',
                'academicYear:id,name',
                'homeroomPerson:id,full_name',
                'counselorPerson:id,full_name',
            ])
            ->orderByDesc('id');

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('sk_number', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('schoolClass', fn ($q) => $q->where('class_name', 'like', '%'.$trimmedSearch.'%'))
                    ->orWhereHas('homeroomPerson', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'))
                    ->orWhereHas('counselorPerson', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $classOptions = SchoolClass::query()
            ->select(['id', 'class_name', 'campus_unit', 'students_count'])
            ->where('status', 'ACTIVE')
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $c): array => [
                'id' => $c->id,
                'class_name' => $c->class_name,
                'campus_unit' => $c->campus_unit,
                'students_count' => $c->students_count,
            ])
            ->all();

        $yearOptions = AcademicYear::query()
            ->select(['id', 'name', 'is_active'])
            ->orderByDesc('is_active')
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (AcademicYear $y): array => [
                'id' => $y->id,
                'name' => $y->name,
                'is_active' => (bool) $y->is_active,
            ])
            ->all();

        $teacherOptions = Person::query()
            ->select(['id', 'full_name', 'unit_placement'])
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'unit_placement' => $p->unit_placement,
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'class_options' => $classOptions,
            'academic_year_options' => $yearOptions,
            'teacher_options' => $teacherOptions,
            'selected_columns' => HomeroomAssignment::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil catatan lazy SK plotting Wali Kelas.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(HomeroomAssignment $assignment): array
    {
        $loaded = HomeroomAssignment::query()
            ->select(HomeroomAssignment::LAZY_DETAIL_COLUMNS)
            ->findOrFail($assignment->id);

        return [
            'id' => $loaded->id,
            'notes' => $loaded->notes ?? '',
            'selected_columns' => HomeroomAssignment::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Simpan plotting Wali Kelas & BK per rombel secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: HomeroomAssignment, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function save(array $data): array
    {
        $saved = DB::transaction(function () use ($data): HomeroomAssignment {
            $class = SchoolClass::query()->findOrFail((int) $data['class_id']);
            $homeroom = Person::query()->where('person_type', 'TEACHER')->findOrFail((int) $data['homeroom_person_id']);

            HomeroomAssignment::query()
                ->where('class_id', $class->id)
                ->where('academic_year_id', (int) $data['academic_year_id'])
                ->where('is_active', true)
                ->update([
                    'is_active' => false,
                    'end_date' => now()->toDateString(),
                ]);

            $created = HomeroomAssignment::query()->create([
                'assignment_uuid' => (string) Str::uuid(),
                'class_id' => $class->id,
                'academic_year_id' => (int) $data['academic_year_id'],
                'homeroom_person_id' => $homeroom->id,
                'counselor_person_id' => (int) $data['counselor_person_id'],
                'sk_number' => $data['sk_number'] ?? null,
                'start_date' => $data['start_date'],
                'is_active' => true,
                'notes' => $data['notes'] ?? null,
            ]);

            $class->update(['homeroom_teacher_name' => $homeroom->full_name]);

            return $created;
        });

        return [
            'record' => $this->loadProjected($saved->id),
            'detail' => $this->getLazyDetail($saved),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus plotting Wali Kelas & BK.
     *
     * @return array{deleted_id: int, summary: array<string, int>}
     */
    public function delete(HomeroomAssignment $assignment): array
    {
        $deletedId = $assignment->id;
        $assignment->delete();

        return [
            'deleted_id' => $deletedId,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $activeQuery = HomeroomAssignment::query()->where('is_active', true);

        return [
            'total_wali_kelas' => (clone $activeQuery)->count(),
            'total_konselor_bk' => (clone $activeQuery)->distinct('counselor_person_id')->count('counselor_person_id'),
        ];
    }

    private function loadProjected(int $id): HomeroomAssignment
    {
        return HomeroomAssignment::query()
            ->select(HomeroomAssignment::LIST_COLUMNS)
            ->with([
                'schoolClass:id,class_name,campus_unit,students_count',
                'academicYear:id,name',
                'homeroomPerson:id,full_name',
                'counselorPerson:id,full_name',
            ])
            ->findOrFail($id);
    }
}
