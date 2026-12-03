<?php

namespace App\Services;

use App\Models\AcademicYear;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AcademicYearService
{
    /**
     * Ambil daftar Tahun Ajaran terpaginasi beserta ringkasan ringan dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, AcademicYear>,
     *     summary: array<string, mixed>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $status, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $normalizedStatus = strtoupper(trim($status));
        $trimmedSearch = trim($search);

        $query = AcademicYear::query()
            ->select(AcademicYear::LIST_COLUMNS)
            ->orderByDesc('is_active')
            ->orderByDesc('start_date');

        if (in_array($normalizedStatus, ['ACTIVE', 'SCHEDULED', 'ARCHIVED'], true)) {
            $query->where('status', $normalizedStatus);
        }

        if ($trimmedSearch !== '') {
            $query->where('name', 'like', '%'.$trimmedSearch.'%');
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => AcademicYear::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom tambahan (lazy-loaded) yang belum ada di state klien.
     */
    public function getLazyDetail(AcademicYear $academicYear): AcademicYear
    {
        return AcademicYear::query()
            ->select(AcademicYear::LAZY_DETAIL_COLUMNS)
            ->findOrFail($academicYear->id);
    }

    /**
     * Buat Tahun Ajaran baru secara atomik.
     *
     * @param  array{name: string, start_date: string, end_date: string, status: string, notes?: string|null}  $data
     * @return array{record: AcademicYear, summary: array<string, mixed>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): AcademicYear {
            $willBeActive = $data['status'] === 'ACTIVE';

            if ($willBeActive) {
                AcademicYear::query()
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'ARCHIVED']);
            }

            return AcademicYear::query()->create([
                'name' => $data['name'],
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'is_active' => $willBeActive,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);
        });

        return [
            'record' => AcademicYear::query()->select(AcademicYear::DETAIL_COLUMNS)->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui Tahun Ajaran secara atomik.
     *
     * @param  array{name: string, start_date: string, end_date: string, status: string, notes?: string|null}  $data
     * @return array{record: AcademicYear, summary: array<string, mixed>}
     */
    public function update(AcademicYear $academicYear, array $data): array
    {
        $updated = DB::transaction(function () use ($academicYear, $data): AcademicYear {
            $willBeActive = $data['status'] === 'ACTIVE';

            if ($willBeActive) {
                AcademicYear::query()
                    ->where('id', '!=', $academicYear->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'ARCHIVED']);
            }

            $academicYear->update([
                'name' => $data['name'],
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'is_active' => $willBeActive,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);

            return AcademicYear::query()
                ->select(AcademicYear::DETAIL_COLUMNS)
                ->findOrFail($academicYear->id);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Aktifkan satu Tahun Ajaran secara atomik dan arsipkan periode aktif sebelumnya.
     *
     * @return array{record: AcademicYear, summary: array<string, mixed>}
     */
    public function activate(AcademicYear $academicYear): array
    {
        $activated = DB::transaction(function () use ($academicYear): AcademicYear {
            AcademicYear::query()
                ->where('id', '!=', $academicYear->id)
                ->where('is_active', true)
                ->update(['is_active' => false, 'status' => 'ARCHIVED']);

            $academicYear->update([
                'is_active' => true,
                'status' => 'ACTIVE',
            ]);

            return AcademicYear::query()
                ->select(AcademicYear::LIST_COLUMNS)
                ->findOrFail($academicYear->id);
        });

        return [
            'record' => $activated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus Tahun Ajaran non-aktif (menolak penghapusan periode yang sedang berjalan).
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, mixed>}
     *
     * @throws ValidationException
     */
    public function delete(AcademicYear $academicYear): array
    {
        if ($academicYear->is_active) {
            throw ValidationException::withMessages([
                'academic_year' => ['Tahun ajaran yang sedang aktif tidak dapat dihapus. Aktifkan periode lain terlebih dahulu.'],
            ]);
        }

        $deletedId = $academicYear->id;
        $deletedName = $academicYear->name;
        $academicYear->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan periode dengan agregasi SQL ringan (tanpa SELECT *).
     *
     * @return array<string, mixed>
     */
    public function getSummary(): array
    {
        $activeYear = AcademicYear::query()
            ->select(['id', 'name', 'start_date', 'end_date'])
            ->where('is_active', true)
            ->first();

        $counts = AcademicYear::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw("SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) as active_count")
            ->selectRaw("SUM(CASE WHEN status = 'SCHEDULED' THEN 1 ELSE 0 END) as scheduled_count")
            ->selectRaw("SUM(CASE WHEN status = 'ARCHIVED' THEN 1 ELSE 0 END) as archived_count")
            ->first();

        return [
            'active_year' => $activeYear ? [
                'id' => $activeYear->id,
                'name' => $activeYear->name,
                'start_date' => $activeYear->start_date?->format('Y-m-d'),
                'end_date' => $activeYear->end_date?->format('Y-m-d'),
            ] : null,
            'total_count' => (int) ($counts?->total_count ?? 0),
            'active_count' => (int) ($counts?->active_count ?? 0),
            'scheduled_count' => (int) ($counts?->scheduled_count ?? 0),
            'archived_count' => (int) ($counts?->archived_count ?? 0),
        ];
    }
}
