<?php

namespace App\Services;

use App\Models\AutomaticAttendanceRule;
use App\Models\AutomaticAttendanceRulePerson;
use App\Models\Person;
use Illuminate\Support\Facades\DB;

class AutomaticAttendanceService
{
    /**
     * @return array<string, mixed>
     */
    public function getPaginated(array $filters): array
    {
        $perPage = min(200, max(10, (int) ($filters['per_page'] ?? 10)));
        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? 'all');

        $query = AutomaticAttendanceRule::query()
            ->select([
                'id',
                'activity',
                'days_json',
                'start_date',
                'end_date',
                'is_forever',
                'status_effect',
                'active',
            ])
            ->with(['participants:id,auto_rule_id,person_id', 'participants.person:id,full_name,person_type'])
            ->when($status === 'active', fn ($q) => $q->where('active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('active', false))
            ->when($search !== '', fn ($q) => $q->where('activity', 'like', "%{$search}%"))
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage);

        $personOptions = Person::query()
            ->select(['id', 'full_name', 'person_type', 'unit_placement'])
            ->where('status', 'ACTIVE')
            ->orderBy('full_name')
            ->limit(150)
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'person_type' => $p->person_type,
                'unit_placement' => $p->unit_placement,
            ])
            ->values()
            ->all();

        return [
            'paginator' => $paginator,
            'summary' => $this->getSummary(),
            'person_options' => $personOptions,
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'total_rules' => AutomaticAttendanceRule::query()->count(),
            'active_rules' => AutomaticAttendanceRule::query()->where('active', true)->count(),
            'forever_rules' => AutomaticAttendanceRule::query()->where('is_forever', true)->count(),
            'total_participants' => AutomaticAttendanceRulePerson::query()->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyDetail(AutomaticAttendanceRule $rule): array
    {
        return [
            'id' => $rule->id,
            'notes' => $rule->notes,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function create(array $data): array
    {
        $rule = DB::transaction(function () use ($data): AutomaticAttendanceRule {
            $created = AutomaticAttendanceRule::query()->create([
                'activity' => $data['activity'],
                'days_json' => $data['days_json'],
                'start_date' => $data['is_forever'] ? null : ($data['start_date'] ?? null),
                'end_date' => $data['is_forever'] ? null : ($data['end_date'] ?? null),
                'is_forever' => (bool) $data['is_forever'],
                'status_effect' => $data['status_effect'],
                'active' => $data['active'] ?? true,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach (array_unique($data['person_ids']) as $personId) {
                AutomaticAttendanceRulePerson::query()->create([
                    'auto_rule_id' => $created->id,
                    'person_id' => (int) $personId,
                ]);
            }

            return $created->load(['participants:id,auto_rule_id,person_id', 'participants.person:id,full_name,person_type']);
        });

        return [
            'record' => $rule,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toggleActive(AutomaticAttendanceRule $rule): array
    {
        $updated = DB::transaction(function () use ($rule): AutomaticAttendanceRule {
            $rule->update(['active' => ! $rule->active]);

            return $rule->fresh(['participants:id,auto_rule_id,person_id', 'participants.person:id,full_name,person_type']);
        });

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function delete(AutomaticAttendanceRule $rule): array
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
