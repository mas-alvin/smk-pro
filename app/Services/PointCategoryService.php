<?php

namespace App\Services;

use App\Models\AchievementCategory;
use App\Models\ViolationCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class PointCategoryService
{
    /**
     * Ambil daftar kategori prestasi terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, AchievementCategory>,
     *     summary: array<string, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedAchievements(int $perPage, string $level, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedLevel = trim($level);
        $trimmedSearch = trim($search);

        $query = AchievementCategory::query()
            ->select(AchievementCategory::LIST_COLUMNS)
            ->orderByDesc('default_points')
            ->orderBy('name');

        if (in_array($trimmedLevel, ['Sekolah', 'Lembaga', 'Kabupaten', 'Provinsi / Nasional'], true)) {
            $query->where('level', $trimmedLevel);
        }

        if ($trimmedSearch !== '') {
            $query->where('name', 'like', '%'.$trimmedSearch.'%');
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => [
                'total_categories' => AchievementCategory::query()->count(),
                'max_weight' => (int) (AchievementCategory::query()->max('default_points') ?? 0),
            ],
            'selected_columns' => AchievementCategory::LIST_COLUMNS,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getAchievementLazyDetail(AchievementCategory $category): array
    {
        $loaded = AchievementCategory::query()
            ->select(AchievementCategory::LAZY_DETAIL_COLUMNS)
            ->findOrFail($category->id);

        return [
            'id' => $loaded->id,
            'description' => $loaded->description ?? '',
            'selected_columns' => AchievementCategory::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{record: AchievementCategory, summary: array<string, int>}
     */
    public function createAchievement(array $data): array
    {
        $created = AchievementCategory::query()->create([
            'name' => trim((string) $data['name']),
            'level' => $data['level'],
            'default_points' => (int) $data['default_points'],
            'description' => ($data['description'] ?? null) ?: 'Kategori penghargaan resmi sekolah.',
        ]);

        return [
            'record' => AchievementCategory::query()->select(AchievementCategory::LIST_COLUMNS)->findOrFail($created->id),
            'summary' => [
                'total_categories' => AchievementCategory::query()->count(),
                'max_weight' => (int) (AchievementCategory::query()->max('default_points') ?? 0),
            ],
        ];
    }

    /**
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function deleteAchievement(AchievementCategory $category): array
    {
        if ($category->transactions()->exists()) {
            throw ValidationException::withMessages([
                'category' => 'Kategori prestasi sudah tercatat pada riwayat poin siswa dan tidak dapat dihapus.',
            ]);
        }

        $deletedId = $category->id;
        $deletedName = $category->name;
        $category->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => [
                'total_categories' => AchievementCategory::query()->count(),
                'max_weight' => (int) (AchievementCategory::query()->max('default_points') ?? 0),
            ],
        ];
    }

    /**
     * Ambil daftar kategori pelanggaran terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, ViolationCategory>,
     *     summary: array<string, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedViolations(int $perPage, string $severity, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedSeverity = trim($severity);
        $trimmedSearch = trim($search);

        $query = ViolationCategory::query()
            ->select(ViolationCategory::LIST_COLUMNS)
            ->orderByDesc('default_points')
            ->orderBy('name');

        if (in_array($trimmedSeverity, ['Ringan', 'Sedang', 'Berat'], true)) {
            $query->where('severity', $trimmedSeverity);
        }

        if ($trimmedSearch !== '') {
            $query->where('name', 'like', '%'.$trimmedSearch.'%');
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => [
                'total_categories' => ViolationCategory::query()->count(),
                'heavy_count' => ViolationCategory::query()->where('severity', 'Berat')->count(),
                'max_weight' => (int) (ViolationCategory::query()->max('default_points') ?? 0),
            ],
            'selected_columns' => ViolationCategory::LIST_COLUMNS,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getViolationLazyDetail(ViolationCategory $category): array
    {
        $loaded = ViolationCategory::query()
            ->select(ViolationCategory::LAZY_DETAIL_COLUMNS)
            ->findOrFail($category->id);

        return [
            'id' => $loaded->id,
            'default_sanction' => $loaded->default_sanction ?? '',
            'selected_columns' => ViolationCategory::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{record: ViolationCategory, summary: array<string, int>}
     */
    public function createViolation(array $data): array
    {
        $created = ViolationCategory::query()->create([
            'name' => trim((string) $data['name']),
            'severity' => $data['severity'],
            'default_points' => (int) $data['default_points'],
            'default_sanction' => ($data['default_sanction'] ?? null) ?: 'Pembinaan Guru BK',
        ]);

        return [
            'record' => ViolationCategory::query()->select(ViolationCategory::LIST_COLUMNS)->findOrFail($created->id),
            'summary' => [
                'total_categories' => ViolationCategory::query()->count(),
                'heavy_count' => ViolationCategory::query()->where('severity', 'Berat')->count(),
                'max_weight' => (int) (ViolationCategory::query()->max('default_points') ?? 0),
            ],
        ];
    }

    /**
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function deleteViolation(ViolationCategory $category): array
    {
        if ($category->transactions()->exists()) {
            throw ValidationException::withMessages([
                'category' => 'Kategori pelanggaran sudah tercatat pada riwayat kasus siswa dan tidak dapat dihapus.',
            ]);
        }

        $deletedId = $category->id;
        $deletedName = $category->name;
        $category->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => [
                'total_categories' => ViolationCategory::query()->count(),
                'heavy_count' => ViolationCategory::query()->where('severity', 'Berat')->count(),
                'max_weight' => (int) (ViolationCategory::query()->max('default_points') ?? 0),
            ],
        ];
    }
}
