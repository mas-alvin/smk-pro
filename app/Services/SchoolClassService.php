<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SchoolClassService
{
    /**
     * Ambil daftar Rombel terpaginasi beserta opsi dropdown dan ringkasan agregat.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, SchoolClass>,
     *     summary: array<string, int>,
     *     academic_year_options: array<int, array{id: int, name: string, is_active: bool}>,
     *     major_options: array<int, array{id: int, code: string, name: string}>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $campusUnit, string $gradeLevel, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedCampus = trim($campusUnit);
        $trimmedGrade = strtoupper(trim($gradeLevel));
        $trimmedSearch = trim($search);

        $query = SchoolClass::query()
            ->select(SchoolClass::LIST_COLUMNS)
            ->with(['academicYear:id,name', 'major:id,code'])
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('campus_unit')
            ->orderBy('class_code');

        if (in_array($trimmedCampus, ['Putra', 'Putri'], true)) {
            $query->where('campus_unit', $trimmedCampus);
        }

        if (in_array($trimmedGrade, ['X', 'XI', 'XII'], true)) {
            $query->where('grade_level', $trimmedGrade);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('class_code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('class_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('homeroom_teacher_name', 'like', '%'.$trimmedSearch.'%');
            });
        }

        $yearOptions = AcademicYear::query()
            ->select(['id', 'name', 'is_active'])
            ->orderByDesc('is_active')
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (AcademicYear $year): array => [
                'id' => $year->id,
                'name' => $year->name,
                'is_active' => (bool) $year->is_active,
            ])
            ->all();

        $majorOptions = Major::query()
            ->select(['id', 'code', 'name'])
            ->where('status', 'ACTIVE')
            ->orderBy('code')
            ->get()
            ->map(fn (Major $major): array => [
                'id' => $major->id,
                'code' => $major->code,
                'name' => $major->name,
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'academic_year_options' => $yearOptions,
            'major_options' => $majorOptions,
            'selected_columns' => SchoolClass::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom catatan rombel yang belum ada di state klien.
     */
    public function getLazyDetail(SchoolClass $schoolClass): SchoolClass
    {
        return SchoolClass::query()
            ->select(SchoolClass::LAZY_DETAIL_COLUMNS)
            ->findOrFail($schoolClass->id);
    }

    /**
     * Buat rombel baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: SchoolClass, summary: array<string, int>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): SchoolClass {
            return SchoolClass::query()->create([
                'academic_year_id' => (int) $data['academic_year_id'],
                'major_id' => (int) $data['major_id'],
                'class_code' => strtoupper(trim((string) $data['class_code'])),
                'class_name' => $data['class_name'],
                'grade_level' => $data['grade_level'],
                'campus_unit' => $data['campus_unit'],
                'homeroom_teacher_name' => $data['homeroom_teacher_name'],
                'capacity' => (int) $data['capacity'],
                'students_count' => (int) $data['students_count'],
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);
        });

        return [
            'record' => SchoolClass::query()
                ->select(SchoolClass::DETAIL_COLUMNS)
                ->with(['academicYear:id,name', 'major:id,code'])
                ->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data rombel secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: SchoolClass, summary: array<string, int>}
     */
    public function update(SchoolClass $schoolClass, array $data): array
    {
        $updated = DB::transaction(function () use ($schoolClass, $data): SchoolClass {
            $schoolClass->update([
                'academic_year_id' => (int) $data['academic_year_id'],
                'major_id' => (int) $data['major_id'],
                'class_code' => strtoupper(trim((string) $data['class_code'])),
                'class_name' => $data['class_name'],
                'grade_level' => $data['grade_level'],
                'campus_unit' => $data['campus_unit'],
                'homeroom_teacher_name' => $data['homeroom_teacher_name'],
                'capacity' => (int) $data['capacity'],
                'students_count' => (int) $data['students_count'],
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);

            return SchoolClass::query()
                ->select(SchoolClass::DETAIL_COLUMNS)
                ->with(['academicYear:id,name', 'major:id,code'])
                ->findOrFail($schoolClass->id);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus rombel.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function delete(SchoolClass $schoolClass): array
    {
        if (
            ClassStudent::query()->where('class_id', $schoolClass->id)->exists()
            || ClassPromotion::query()->where('from_class_id', $schoolClass->id)->orWhere('to_class_id', $schoolClass->id)->exists()
            || GraduationBatchStudent::query()->where('last_class_id', $schoolClass->id)->exists()
        ) {
            throw ValidationException::withMessages([
                'school_class' => 'Rombel tidak dapat dihapus karena masih memiliki riwayat siswa, kenaikan kelas, atau kelulusan.',
            ]);
        }

        $deletedId = $schoolClass->id;
        $deletedName = $schoolClass->class_name;
        $schoolClass->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan rombel dan populasi siswa.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $stats = SchoolClass::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('COUNT(DISTINCT homeroom_teacher_name) as homeroom_count')
            ->selectRaw('COALESCE(SUM(students_count), 0) as total_students')
            ->selectRaw("SUM(CASE WHEN campus_unit = 'Putra' THEN 1 ELSE 0 END) as putra_count")
            ->selectRaw("SUM(CASE WHEN campus_unit = 'Putri' THEN 1 ELSE 0 END) as putri_count")
            ->first();

        return [
            'total_count' => (int) ($stats?->total_count ?? 0),
            'homeroom_count' => (int) ($stats?->homeroom_count ?? 0),
            'total_students' => (int) ($stats?->total_students ?? 0),
            'putra_count' => (int) ($stats?->putra_count ?? 0),
            'putri_count' => (int) ($stats?->putri_count ?? 0),
        ];
    }
}
