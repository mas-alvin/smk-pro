<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\Person;
use App\Models\TeacherUnitAssignment;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TeacherAssignmentService
{
    /**
     * Ambil daftar penugasan unit & lokasi terpaginasi.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, TeacherUnitAssignment>,
     *     summary: array<string, int>,
     *     teacher_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedSearch = trim($search);

        $query = TeacherUnitAssignment::query()
            ->select(TeacherUnitAssignment::LIST_COLUMNS)
            ->with(['person:id,full_name,unit_placement'])
            ->orderByDesc('id');

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('morning_subject', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('afternoon_subject', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('person', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $teacherOptions = Person::query()
            ->select(['id', 'full_name', 'unit_placement'])
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->with(['teacherProfile:id,person_id,main_subject'])
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'unit_placement' => $p->unit_placement,
                'main_subject' => $p->teacherProfile?->main_subject ?? '',
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'teacher_options' => $teacherOptions,
            'selected_columns' => TeacherUnitAssignment::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil detail catatan lazy penugasan unit.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(TeacherUnitAssignment $assignment): array
    {
        $loaded = TeacherUnitAssignment::query()
            ->select(TeacherUnitAssignment::LAZY_DETAIL_COLUMNS)
            ->findOrFail($assignment->id);

        return [
            'id' => $loaded->id,
            'notes' => $loaded->notes ?? '',
            'selected_columns' => TeacherUnitAssignment::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Tarik prefill jadwal mengajar guru langsung dari tabel Jadwal KBM.
     *
     * @return array<string, mixed>
     */
    public function getSchedulePrefill(int $personId): array
    {
        $teacher = Person::query()
            ->select(['id', 'full_name', 'unit_placement'])
            ->with(['teacherProfile:id,person_id,main_subject'])
            ->where('person_type', 'TEACHER')
            ->findOrFail($personId);

        $shortKey = trim((string) Str::before($teacher->full_name, ','));

        $matched = AcademicSchedule::query()
            ->select(['id', 'day_name', 'jp_slot', 'room_name', 'class_id', 'subject_id'])
            ->with(['schoolClass:id,class_name,campus_unit', 'subject:id,subject_name'])
            ->where(function ($q) use ($teacher, $shortKey): void {
                $q->where('teacher_name', $teacher->full_name);
                if ($shortKey !== '') {
                    $q->orWhere('teacher_name', 'like', '%'.$shortKey.'%');
                }
            })
            ->orderBy('id')
            ->limit(10)
            ->get();

        if ($matched->isEmpty()) {
            return [
                'matched_count' => 0,
                'placement_label' => $teacher->unit_placement,
                'morning_unit' => 'Unit SMK Putra',
                'morning_time' => '07:30 - 09:45 WIB',
                'morning_subject' => $teacher->teacherProfile?->main_subject ?? '',
                'morning_room' => 'Ruang Teori / Lab SMK',
                'afternoon_unit' => 'Unit SMK Putri',
                'afternoon_time' => '10:30 - 12:45 WIB',
                'afternoon_subject' => '',
                'afternoon_room' => 'Ruang Teori / Lab Putri',
            ];
        }

        $first = $matched->first();
        $second = $matched->skip(1)->first() ?? $first;

        return [
            'matched_count' => $matched->count(),
            'placement_label' => $teacher->unit_placement,
            'morning_unit' => 'Unit SMK '.($first->schoolClass?->campus_unit ?? 'Putra'),
            'morning_time' => $first->jp_slot.' ('.$first->day_name.')',
            'morning_subject' => ($first->subject?->subject_name ?? '-').' ('.($first->schoolClass?->class_name ?? '-').')',
            'morning_room' => $first->room_name,
            'afternoon_unit' => 'Unit SMK '.($second->schoolClass?->campus_unit ?? 'Putri'),
            'afternoon_time' => $second->jp_slot.' ('.$second->day_name.')',
            'afternoon_subject' => ($second->subject?->subject_name ?? '-').' ('.($second->schoolClass?->class_name ?? '-').')',
            'afternoon_room' => $second->room_name,
        ];
    }

    /**
     * Simpan atau perbarui penugasan unit guru secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: TeacherUnitAssignment, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function save(array $data): array
    {
        $saved = DB::transaction(function () use ($data): TeacherUnitAssignment {
            $person = Person::query()
                ->where('person_type', 'TEACHER')
                ->findOrFail((int) $data['person_id']);

            $assignment = TeacherUnitAssignment::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'placement_label' => $data['placement_label'],
                    'morning_unit' => $data['morning_unit'],
                    'morning_time' => $data['morning_time'],
                    'morning_subject' => $data['morning_subject'],
                    'morning_room' => $data['morning_room'],
                    'afternoon_unit' => $data['afternoon_unit'] ?? null,
                    'afternoon_time' => $data['afternoon_time'] ?? null,
                    'afternoon_subject' => $data['afternoon_subject'] ?? null,
                    'afternoon_room' => $data['afternoon_room'] ?? null,
                    'notes' => $data['notes'] ?? 'Evaluasi tap RFID dihitung terpisah antara Unit SMK Putra dan Unit SMK Putri.',
                ],
            );

            $isCrossCampus = str_contains(strtolower((string) $data['placement_label']), 'lintas')
                || ($data['morning_unit'] !== $data['afternoon_unit'] && ! empty($data['afternoon_subject']));

            if ($person->teacherProfile) {
                $person->teacherProfile->update(['cross_campus' => $isCrossCampus]);
            }

            return $assignment;
        });

        return [
            'record' => TeacherUnitAssignment::query()
                ->select(TeacherUnitAssignment::LIST_COLUMNS)
                ->with(['person:id,full_name,unit_placement'])
                ->findOrFail($saved->id),
            'detail' => $this->getLazyDetail($saved),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'guru_lintas_unit' => TeacherUnitAssignment::query()->count(),
            'total_guru' => Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->count(),
        ];
    }
}
