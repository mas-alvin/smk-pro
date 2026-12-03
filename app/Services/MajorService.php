<?php

namespace App\Services;

use App\Models\Major;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MajorService
{
    /**
     * Ambil daftar Jurusan terpaginasi beserta ringkasan ringan dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Major>,
     *     summary: array<string, mixed>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $status, string $campusScope, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $normalizedStatus = strtoupper(trim($status));
        $trimmedCampus = trim($campusScope);
        $trimmedSearch = trim($search);

        $query = Major::query()
            ->select(Major::LIST_COLUMNS)
            ->orderByRaw("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('code');

        if (in_array($normalizedStatus, ['ACTIVE', 'INACTIVE'], true)) {
            $query->where('status', $normalizedStatus);
        }

        if (in_array($trimmedCampus, ['Putra & Putri', 'Putra', 'Putri'], true)) {
            $query->where('campus_scope', $trimmedCampus);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('head_name', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => Major::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom tambahan (description) yang belum ada di state klien.
     */
    public function getLazyDetail(Major $major): Major
    {
        return Major::query()
            ->select(Major::LAZY_DETAIL_COLUMNS)
            ->findOrFail($major->id);
    }

    /**
     * Simpan Jurusan baru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Major, summary: array<string, mixed>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): Major {
            return Major::query()->create([
                'code' => strtoupper(trim((string) $data['code'])),
                'name' => $data['name'],
                'field' => $data['field'] ?? null,
                'campus_scope' => $data['campus_scope'],
                'head_name' => $data['head_name'],
                'accreditation' => $data['accreditation'],
                'spmb_quota' => (int) $data['spmb_quota'],
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);
        });

        return [
            'record' => Major::query()->select(Major::DETAIL_COLUMNS)->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data Jurusan secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Major, summary: array<string, mixed>}
     */
    public function update(Major $major, array $data): array
    {
        $updated = DB::transaction(function () use ($major, $data): Major {
            $major->update([
                'code' => strtoupper(trim((string) $data['code'])),
                'name' => $data['name'],
                'field' => $data['field'] ?? null,
                'campus_scope' => $data['campus_scope'],
                'head_name' => $data['head_name'],
                'accreditation' => $data['accreditation'],
                'spmb_quota' => (int) $data['spmb_quota'],
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);

            return Major::query()
                ->select(Major::DETAIL_COLUMNS)
                ->findOrFail($major->id);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus Jurusan (menolak bila masih memiliki data rombel terkait).
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, mixed>}
     *
     * @throws ValidationException
     */
    public function delete(Major $major): array
    {
        if ($major->schoolClasses()->exists()) {
            throw ValidationException::withMessages([
                'major' => ['Jurusan tidak dapat dihapus karena masih memiliki data rombel terkait.'],
            ]);
        }

        $deletedId = $major->id;
        $deletedName = $major->name;
        $major->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan jurusan dengan agregasi ringan.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $stats = Major::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw("SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) as active_count")
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'ACTIVE' THEN spmb_quota ELSE 0 END), 0) as active_quota")
            ->selectRaw("SUM(CASE WHEN accreditation LIKE 'A%' THEN 1 ELSE 0 END) as accredited_a_count")
            ->first();

        return [
            'total_count' => (int) ($stats?->total_count ?? 0),
            'active_count' => (int) ($stats?->active_count ?? 0),
            'active_quota' => (int) ($stats?->active_quota ?? 0),
            'accredited_a_count' => (int) ($stats?->accredited_a_count ?? 0),
        ];
    }
}
