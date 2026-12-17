<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AutomaticAttendanceRule;
use App\Models\AutomaticAttendanceRulePerson;
use App\Models\Person;
use App\Models\Semester;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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

        $this->applyRulesForDate(now(), $rule);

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

            $fresh = $rule->fresh(['participants:id,auto_rule_id,person_id', 'participants.person:id,full_name,person_type']);
            if ($fresh && ! $fresh->active) {
                $rpIds = $fresh->participants->pluck('id')->all();
                if ($rpIds !== []) {
                    Attendance::query()
                        ->whereIn('auto_rule_person_id', $rpIds)
                        ->whereDate('attendance_date', now()->toDateString())
                        ->whereNull('first_check_in_at')
                        ->delete();
                }
            }

            return $fresh;
        });

        if ($updated->active) {
            $this->applyRulesForDate(now(), $updated);
        }

        return [
            'record' => $updated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Terapkan aturan presensi otomatis aktif untuk tanggal tertentu agar langsung termonitor di timeline & rekap.
     */
    public function applyRulesForDate(?Carbon $targetDate = null, ?AutomaticAttendanceRule $onlyRule = null): int
    {
        $now = $targetDate?->copy() ?? now();
        $today = $now->toDateString();

        $dayMap = [
            'Sun' => 'Ahad',
            'Mon' => 'Senin',
            'Tue' => 'Selasa',
            'Wed' => 'Rabu',
            'Thu' => 'Kamis',
            'Fri' => 'Jumat',
            'Sat' => 'Sabtu',
        ];
        $todayName = mb_strtolower($dayMap[$now->format('D')] ?? 'Senin');

        $yearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->value('id');
        $semesterId = $yearId
            ? (Semester::query()->where('academic_year_id', $yearId)->where('is_active', true)->value('id')
                ?? Semester::query()->where('academic_year_id', $yearId)->value('id'))
            : null;

        if (! $yearId || ! $semesterId) {
            return 0;
        }

        $autoRules = $onlyRule !== null
            ? collect([$onlyRule->loadMissing(['participants.person:id,educational_unit_uuid,status'])])
            : AutomaticAttendanceRule::query()
                ->where('active', true)
                ->with(['participants.person:id,educational_unit_uuid,status'])
                ->get();

        $applied = 0;

        foreach ($autoRules as $autoRule) {
            if (! $autoRule->active) {
                continue;
            }

            $days = array_map(
                static fn ($d): string => mb_strtolower(trim((string) $d)),
                is_array($autoRule->days_json) ? $autoRule->days_json : [],
            );
            if (! in_array($todayName, $days, true)) {
                continue;
            }

            if (! $autoRule->is_forever && (($autoRule->start_date && $today < $autoRule->start_date->toDateString()) || ($autoRule->end_date && $today > $autoRule->end_date->toDateString()))) {
                continue;
            }

            foreach ($autoRule->participants as $rp) {
                $person = $rp->person;
                if (! $person || $person->status !== 'ACTIVE') {
                    continue;
                }

                $unitUuid = $person->educational_unit_uuid ?: '11111111-1111-4111-8111-111111111101';
                $existing = Attendance::query()
                    ->where('person_id', $person->id)
                    ->whereDate('attendance_date', $today)
                    ->where('educational_unit_uuid', $unitUuid)
                    ->first();

                if (! $existing) {
                    Attendance::query()->create([
                        'attendance_uuid' => (string) Str::uuid(),
                        'person_id' => $person->id,
                        'academic_year_id' => $yearId,
                        'semester_id' => $semesterId,
                        'educational_unit_uuid' => $unitUuid,
                        'attendance_date' => $today,
                        'auto_rule_person_id' => $rp->id,
                        'attendance_status' => $autoRule->status_effect ?: 'AUTO',
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $now,
                        'notes' => "Presensi Otomatis: {$autoRule->activity}",
                    ]);
                    $applied++;
                } elseif ($existing->attendance_status === 'ABSENT' && $existing->first_check_in_at === null) {
                    $existing->update([
                        'auto_rule_person_id' => $rp->id,
                        'attendance_status' => $autoRule->status_effect ?: 'AUTO',
                        'verification_status' => 'VERIFIED',
                        'evaluated_at' => $now,
                        'notes' => "Presensi Otomatis: {$autoRule->activity}",
                    ]);
                    $applied++;
                }
            }
        }

        return $applied;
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
