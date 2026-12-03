<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\Major;
use App\Models\Subject;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubjectService
{
    /**
     * Ambil daftar Mata Pelajaran terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Subject>,
     *     summary: array<string, int|float>,
     *     major_options: array<int, array{id: int, code: string, name: string}>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $subjectType, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedType = trim($subjectType);
        $trimmedSearch = trim($search);

        $query = Subject::query()
            ->select(Subject::LIST_COLUMNS)
            ->with('major:id,code')
            ->orderByRaw("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('subject_code');

        if (in_array($trimmedType, ['Kejuruan Produktif', 'Muatan Nasional', 'Kejuruan', 'Mulok'], true)) {
            $query->where('subject_type', $trimmedType);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('subject_code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('subject_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('lead_teacher_name', 'like', '%'.$trimmedSearch.'%');
            });
        }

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
            'major_options' => $majorOptions,
            'selected_columns' => Subject::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom tambahan (description) yang belum ada di state klien.
     */
    public function getLazyDetail(Subject $subject): Subject
    {
        return Subject::query()
            ->select(Subject::LAZY_DETAIL_COLUMNS)
            ->findOrFail($subject->id);
    }

    /**
     * Buat Mata Pelajaran baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Subject, summary: array<string, int|float>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): Subject {
            return Subject::query()->create([
                'subject_code' => strtoupper(trim((string) $data['subject_code'])),
                'subject_name' => $data['subject_name'],
                'major_id' => $data['major_id'] ?? null,
                'subject_type' => $data['subject_type'],
                'weekly_hours' => (int) $data['weekly_hours'],
                'lead_teacher_name' => $data['lead_teacher_name'],
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);
        });

        return [
            'record' => Subject::query()->select(Subject::DETAIL_COLUMNS)->with('major:id,code')->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data Mata Pelajaran secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Subject, summary: array<string, int|float>}
     */
    public function update(Subject $subject, array $data): array
    {
        $updated = DB::transaction(function () use ($subject, $data): Subject {
            $subject->update([
                'subject_code' => strtoupper(trim((string) $data['subject_code'])),
                'subject_name' => $data['subject_name'],
                'major_id' => $data['major_id'] ?? null,
                'subject_type' => $data['subject_type'],
                'weekly_hours' => (int) $data['weekly_hours'],
                'lead_teacher_name' => $data['lead_teacher_name'],
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);

            return Subject::query()
                ->select(Subject::DETAIL_COLUMNS)
                ->with('major:id,code')
                ->findOrFail($subject->id);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus Mata Pelajaran.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int|float>}
     */
    public function delete(Subject $subject): array
    {
        if (AcademicSchedule::query()->where('subject_id', $subject->id)->exists()) {
            throw ValidationException::withMessages([
                'subject' => 'Mata pelajaran tidak dapat dihapus karena masih digunakan pada Jadwal KBM.',
            ]);
        }

        $deletedId = $subject->id;
        $deletedName = $subject->subject_name;
        $subject->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan mata pelajaran secara agregat SQL.
     *
     * @return array<string, int|float>
     */
    public function getSummary(): array
    {
        $stats = Subject::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw("SUM(CASE WHEN subject_type = 'Kejuruan Produktif' THEN 1 ELSE 0 END) as productive_count")
            ->selectRaw("SUM(CASE WHEN subject_type != 'Kejuruan Produktif' THEN 1 ELSE 0 END) as national_count")
            ->selectRaw('COALESCE(SUM(weekly_hours), 0) as total_hours')
            ->selectRaw('COUNT(DISTINCT lead_teacher_name) as teacher_count')
            ->first();

        $totalCount = (int) ($stats?->total_count ?? 0);
        $totalHours = (int) ($stats?->total_hours ?? 0);

        return [
            'total_count' => $totalCount,
            'productive_count' => (int) ($stats?->productive_count ?? 0),
            'national_count' => (int) ($stats?->national_count ?? 0),
            'total_hours' => $totalHours,
            'avg_hours' => $totalCount > 0 ? round($totalHours / $totalCount, 1) : 0.0,
            'teacher_count' => (int) ($stats?->teacher_count ?? 0),
        ];
    }
}
