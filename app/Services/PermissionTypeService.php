<?php

namespace App\Services;

use App\Models\PermissionType;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PermissionTypeService
{
    /**
     * Ambil daftar jenis perizinan terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, PermissionType>,
     *     summary: array<string, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $statusFilter, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedStatus = trim($statusFilter);
        $trimmedSearch = trim($search);

        $query = PermissionType::query()
            ->select(PermissionType::LIST_COLUMNS)
            ->orderByDesc('is_active')
            ->orderBy('code');

        if ($trimmedStatus === 'active') {
            $query->where('is_active', true);
        } elseif ($trimmedStatus === 'inactive') {
            $query->where('is_active', false);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('approver_role', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => PermissionType::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom deskripsi secara lazy ketika detail dibuka.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(PermissionType $permissionType): array
    {
        $loaded = PermissionType::query()
            ->select(PermissionType::LAZY_DETAIL_COLUMNS)
            ->findOrFail($permissionType->id);

        return [
            'id' => $loaded->id,
            'description' => $loaded->description ?? '',
            'selected_columns' => PermissionType::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Tambah master jenis perizinan baru.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: PermissionType, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): PermissionType {
            return PermissionType::query()->create([
                'code' => strtoupper(preg_replace('/\s+/', '_', trim((string) $data['code'])) ?? ''),
                'name' => trim((string) $data['name']),
                'attendance_impact' => $data['attendance_impact'],
                'requires_attachment' => (bool) $data['requires_attachment'],
                'free_gate' => (bool) $data['free_gate'],
                'approver_role' => ($data['approver_role'] ?? null) ?: 'Wali Kelas & Guru BK',
                'description' => ($data['description'] ?? null) ?: 'Jenis izin resmi siswa SMK.',
                'is_active' => true,
            ]);
        });

        return [
            'record' => PermissionType::query()->select(PermissionType::LIST_COLUMNS)->findOrFail($created->id),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Ubah status aktif/nonaktif jenis perizinan.
     *
     * @return array{record: PermissionType, summary: array<string, int>}
     */
    public function toggleActive(PermissionType $permissionType): array
    {
        $permissionType->update(['is_active' => ! $permissionType->is_active]);

        return [
            'record' => PermissionType::query()->select(PermissionType::LIST_COLUMNS)->findOrFail($permissionType->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus jenis perizinan jika belum dipakai pada pengajuan izin.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function delete(PermissionType $permissionType): array
    {
        if ($permissionType->permissions()->exists()) {
            throw ValidationException::withMessages([
                'permission_type' => 'Jenis perizinan masih digunakan pada data pengajuan izin siswa. Nonaktifkan saja jika tidak dipakai lagi.',
            ]);
        }

        $deletedId = $permissionType->id;
        $deletedName = $permissionType->name;
        $permissionType->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_types' => PermissionType::query()->count(),
            'active_count' => PermissionType::query()->where('is_active', true)->count(),
            'free_gate_count' => PermissionType::query()->where('free_gate', true)->count(),
            'attachment_count' => PermissionType::query()->where('requires_attachment', true)->count(),
        ];
    }
}
