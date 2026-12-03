<?php

namespace App\Services;

use App\Models\Dormitory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class DormitoryService
{
    /**
     * @return array{
     *     paginator: LengthAwarePaginator<int, Dormitory>,
     *     summary: array<string, int|string>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $campus, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedCampus = trim($campus);
        $trimmedSearch = trim($search);

        $query = Dormitory::query()
            ->select(Dormitory::LIST_COLUMNS)
            ->orderBy('campus')
            ->orderBy('code');

        if (in_array($trimmedCampus, ['Putra', 'Putri'], true)) {
            $query->where('campus', $trimmedCampus);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('code', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('room_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('building', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('supervisor', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => Dormitory::LIST_COLUMNS,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(Dormitory $dormitory): array
    {
        $loaded = Dormitory::query()
            ->select(Dormitory::LAZY_DETAIL_COLUMNS)
            ->findOrFail($dormitory->id);

        return [
            'id' => $loaded->id,
            'notes' => $loaded->notes ?? '',
            'selected_columns' => Dormitory::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{record: Dormitory, summary: array<string, int|string>}
     */
    public function create(array $data): array
    {
        $capacity = (int) $data['capacity'];
        $occupied = min($capacity, (int) ($data['occupied'] ?? 0));
        $remaining = $capacity - $occupied;

        $created = Dormitory::query()->create([
            'code' => strtoupper(trim((string) $data['code'])),
            'building' => trim((string) $data['building']),
            'room_name' => trim((string) $data['room_name']),
            'campus' => $data['campus'],
            'capacity' => $capacity,
            'occupied' => $occupied,
            'supervisor' => trim((string) $data['supervisor']),
            'status' => $remaining <= 0 ? 'Kapasitas Penuh' : "Tersedia {$remaining} Bed",
            'notes' => $data['notes'] ?? null,
        ]);

        return [
            'record' => Dormitory::query()->select(Dormitory::LIST_COLUMNS)->findOrFail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int|string>}
     */
    public function delete(Dormitory $dormitory): array
    {
        $deletedId = $dormitory->id;
        $deletedName = $dormitory->room_name;
        $dormitory->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int|string>
     */
    public function getSummary(): array
    {
        $totalDorms = Dormitory::query()->count();
        $totalCapacity = (int) Dormitory::query()->sum('capacity');
        $mukimStudents = (int) Dormitory::query()->sum('occupied');
        $rate = $totalCapacity > 0 ? round(($mukimStudents / $totalCapacity) * 100).'%' : '0%';

        return [
            'total_dorms' => $totalDorms,
            'total_capacity' => $totalCapacity,
            'mukim_students' => $mukimStudents,
            'occupancy_rate' => $rate,
        ];
    }
}
