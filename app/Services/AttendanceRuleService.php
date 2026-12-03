<?php

namespace App\Services;

use App\Models\AttendanceRule;
use Illuminate\Support\Facades\DB;

class AttendanceRuleService
{
    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $personType = (string) ($filters['person_type'] ?? 'all');

        $query = AttendanceRule::query()
            ->select([
                'id',
                'rule_code',
                'person_type',
                'min_check_in',
                'on_time_end',
                'max_check_in',
                'min_check_out',
                'max_check_out',
                'night_curfew',
                'debounce_seconds',
                'status',
            ])
            ->when($personType !== 'all', fn ($q) => $q->where('person_type', $personType))
            ->when($search !== '', fn ($q) => $q->where('rule_code', 'like', "%{$search}%"))
            ->orderBy('id');

        $paginator = $query->paginate($perPage);

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_rules' => AttendanceRule::query()->count(),
            'active_rules' => AttendanceRule::query()->where('status', 'ACTIVE')->count(),
        ];
    }

    public function create(array $data): array
    {
        $record = DB::transaction(function () use ($data): AttendanceRule {
            return AttendanceRule::query()->create([
                'rule_code' => $data['rule_code'],
                'person_type' => $data['person_type'],
                'min_check_in' => $data['min_check_in'],
                'on_time_end' => $data['on_time_end'],
                'max_check_in' => $data['max_check_in'],
                'min_check_out' => $data['min_check_out'],
                'max_check_out' => $data['max_check_out'],
                'night_curfew' => $data['night_curfew'] ?? null,
                'debounce_seconds' => (int) $data['debounce_seconds'],
                'status' => $data['status'] ?? 'ACTIVE',
            ]);
        });

        return [
            'record' => $record,
            'summary' => $this->getSummary(),
        ];
    }

    public function update(AttendanceRule $rule, array $data): array
    {
        $updated = DB::transaction(function () use ($rule, $data): AttendanceRule {
            $rule->update($data);

            return $rule->fresh();
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    public function delete(AttendanceRule $rule): array
    {
        $id = $rule->id;
        DB::transaction(function () use ($rule): void {
            $rule->delete();
        });

        return [
            'deleted_id' => $id,
            'summary' => $this->getSummary(),
        ];
    }
}
