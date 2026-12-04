<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\SchoolClass;
use App\Models\Subject;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AcademicScheduleService
{
    public function __construct(private readonly SystemSettingService $settingService) {}

    /**
     * Ambil seluruh slot jadwal 1 rombel pada tahun ajaran terpilih (dibatasi maksimal 30 slot seminggu).
     *
     * @return array{
     *     slots: Collection<int, AcademicSchedule>,
     *     options: array<string, mixed>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getMatrixData(?int $classId, ?int $academicYearId): array
    {
        $options = $this->getOptions();
        $resolvedYearId = $academicYearId ?: ($options['default_academic_year_id'] ?? null);
        $resolvedClassId = $classId ?: ($options['default_class_id'] ?? null);

        if (! $resolvedYearId || ! $resolvedClassId) {
            return [
                'slots' => new Collection,
                'options' => $options,
                'selected_columns' => AcademicSchedule::LIST_COLUMNS,
            ];
        }

        $slots = AcademicSchedule::query()
            ->select(AcademicSchedule::LIST_COLUMNS)
            ->with(['subject:id,subject_code,subject_name', 'schoolClass:id,class_name'])
            ->where('academic_year_id', $resolvedYearId)
            ->where('class_id', $resolvedClassId)
            ->orderByRaw("CASE day_name WHEN 'SABTU' THEN 1 WHEN 'AHAD' THEN 2 WHEN 'SENIN' THEN 3 WHEN 'SELASA' THEN 4 WHEN 'RABU' THEN 5 WHEN 'KAMIS' THEN 6 WHEN 'JUMAT' THEN 7 ELSE 8 END")
            ->orderBy('jp_slot')
            ->limit(30)
            ->get();

        return [
            'slots' => $slots,
            'options' => $options,
            'selected_columns' => AcademicSchedule::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil daftar jadwal terpaginasi untuk Tab Tabel Rinci.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, AcademicSchedule>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, ?int $classId, ?int $academicYearId, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedSearch = trim($search);

        $query = AcademicSchedule::query()
            ->select(AcademicSchedule::LIST_COLUMNS)
            ->with(['subject:id,subject_code,subject_name', 'schoolClass:id,class_name'])
            ->orderByRaw("CASE day_name WHEN 'SABTU' THEN 1 WHEN 'AHAD' THEN 2 WHEN 'SENIN' THEN 3 WHEN 'SELASA' THEN 4 WHEN 'RABU' THEN 5 WHEN 'KAMIS' THEN 6 WHEN 'JUMAT' THEN 7 ELSE 8 END")
            ->orderBy('jp_slot');

        if ($academicYearId) {
            $query->where('academic_year_id', $academicYearId);
        }

        if ($classId) {
            $query->where('class_id', $classId);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('teacher_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('room_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('subject', function ($sq) use ($trimmedSearch): void {
                        $sq->where('subject_name', 'like', '%'.$trimmedSearch.'%')
                            ->orWhere('subject_code', 'like', '%'.$trimmedSearch.'%');
                    });
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'selected_columns' => AcademicSchedule::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA kolom catatan slot jadwal yang belum ada di state klien.
     */
    public function getLazyDetail(AcademicSchedule $schedule): AcademicSchedule
    {
        return AcademicSchedule::query()
            ->select(AcademicSchedule::LAZY_DETAIL_COLUMNS)
            ->findOrFail($schedule->id);
    }

    /**
     * Validasi anti-bentrok guru, ruang, dan slot rombel sebelum menyimpan jadwal.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws ValidationException
     */
    private function ensureNoScheduleConflict(array $data, ?int $ignoreScheduleId = null): void
    {
        $base = AcademicSchedule::query()
            ->where('academic_year_id', (int) $data['academic_year_id'])
            ->where('day_name', $data['day_name'])
            ->where('jp_slot', $data['jp_slot']);

        if ($ignoreScheduleId !== null) {
            $base->where('id', '!=', $ignoreScheduleId);
        }

        $teacherConflict = (clone $base)
            ->where('teacher_name', $data['teacher_name'])
            ->with('schoolClass:id,class_name')
            ->first();

        if ($teacherConflict) {
            $otherClass = $teacherConflict->schoolClass?->class_name ?? 'rombel lain';
            throw ValidationException::withMessages([
                'teacher_name' => ["Bentrok jadwal: {$data['teacher_name']} sudah mengajar di {$otherClass} pada {$data['day_name']} {$data['jp_slot']}."],
            ]);
        }

        $roomConflict = (clone $base)
            ->where('room_name', $data['room_name'])
            ->with('schoolClass:id,class_name')
            ->first();

        if ($roomConflict) {
            $otherClass = $roomConflict->schoolClass?->class_name ?? 'rombel lain';
            throw ValidationException::withMessages([
                'room_name' => ["Bentrok ruangan: {$data['room_name']} sudah dipakai {$otherClass} pada {$data['day_name']} {$data['jp_slot']}."],
            ]);
        }
    }

    /**
     * Alokasikan atau timpa slot jadwal rombel secara atomik.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): AcademicSchedule
    {
        $this->ensureNoScheduleConflict($data);

        $created = DB::transaction(function () use ($data): AcademicSchedule {
            AcademicSchedule::query()
                ->where('academic_year_id', (int) $data['academic_year_id'])
                ->where('class_id', (int) $data['class_id'])
                ->where('day_name', $data['day_name'])
                ->where('jp_slot', $data['jp_slot'])
                ->delete();

            return AcademicSchedule::query()->create([
                'academic_year_id' => (int) $data['academic_year_id'],
                'class_id' => (int) $data['class_id'],
                'subject_id' => (int) $data['subject_id'],
                'teacher_name' => $data['teacher_name'],
                'campus_unit' => $data['campus_unit'],
                'day_name' => $data['day_name'],
                'jp_slot' => $data['jp_slot'],
                'time_range' => $this->settingService->resolveJpTimeRange((string) $data['campus_unit'], (string) $data['jp_slot']),
                'jp_count' => (int) ($data['jp_count'] ?? 2),
                'category' => $data['category'],
                'room_name' => $data['room_name'],
                'notes' => $data['notes'] ?? null,
                'status' => 'ACTIVE',
            ]);
        });

        return AcademicSchedule::query()
            ->select(AcademicSchedule::DETAIL_COLUMNS)
            ->with(['subject:id,subject_code,subject_name', 'schoolClass:id,class_name'])
            ->findOrFail($created->id);
    }

    /**
     * Perbarui slot jadwal dengan validasi anti-bentrok.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(AcademicSchedule $schedule, array $data): AcademicSchedule
    {
        $this->ensureNoScheduleConflict($data, $schedule->id);

        return DB::transaction(function () use ($schedule, $data): AcademicSchedule {
            $schedule->update([
                'academic_year_id' => (int) $data['academic_year_id'],
                'class_id' => (int) $data['class_id'],
                'subject_id' => (int) $data['subject_id'],
                'teacher_name' => $data['teacher_name'],
                'campus_unit' => $data['campus_unit'],
                'day_name' => $data['day_name'],
                'jp_slot' => $data['jp_slot'],
                'time_range' => $this->settingService->resolveJpTimeRange((string) $data['campus_unit'], (string) $data['jp_slot']),
                'jp_count' => (int) ($data['jp_count'] ?? 2),
                'category' => $data['category'],
                'room_name' => $data['room_name'],
                'notes' => $data['notes'] ?? null,
            ]);

            return AcademicSchedule::query()
                ->select(AcademicSchedule::DETAIL_COLUMNS)
                ->with(['subject:id,subject_code,subject_name', 'schoolClass:id,class_name'])
                ->findOrFail($schedule->id);
        });
    }

    /**
     * Hapus slot jadwal.
     *
     * @return array{deleted_id: int}
     */
    public function delete(AcademicSchedule $schedule): array
    {
        $deletedId = $schedule->id;
        $schedule->delete();

        return ['deleted_id' => $deletedId];
    }

    /**
     * @return array<string, mixed>
     */
    public function getOptions(): array
    {
        $years = AcademicYear::query()
            ->select(['id', 'name', 'is_active'])
            ->orderByDesc('is_active')
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (AcademicYear $year): array => [
                'id' => $year->id,
                'name' => $year->name,
                'is_active' => (bool) $year->is_active,
            ])
            ->all();

        $classes = SchoolClass::query()
            ->select(['id', 'class_code', 'class_name', 'campus_unit', 'homeroom_teacher_name', 'major_id'])
            ->with('major:id,code,name')
            ->where('status', 'ACTIVE')
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('class_code')
            ->get()
            ->map(fn (SchoolClass $schoolClass): array => [
                'id' => $schoolClass->id,
                'class_code' => $schoolClass->class_code,
                'class_name' => $schoolClass->class_name,
                'campus_unit' => $schoolClass->campus_unit,
                'homeroom_teacher_name' => $schoolClass->homeroom_teacher_name,
                'major_name' => $schoolClass->major ? "{$schoolClass->major->name} ({$schoolClass->major->code})" : '-',
            ])
            ->all();

        $subjects = Subject::query()
            ->select(['id', 'subject_code', 'subject_name', 'subject_type', 'lead_teacher_name'])
            ->where('status', 'ACTIVE')
            ->orderBy('subject_code')
            ->get()
            ->map(fn (Subject $subject): array => [
                'id' => $subject->id,
                'subject_code' => $subject->subject_code,
                'subject_name' => $subject->subject_name,
                'subject_type' => $subject->subject_type,
                'lead_teacher_name' => $subject->lead_teacher_name,
            ])
            ->all();

        $defaultYear = collect($years)->firstWhere('is_active', true) ?? ($years[0] ?? null);
        $defaultClass = $classes[0] ?? null;

        return [
            'academic_year_options' => $years,
            'class_options' => $classes,
            'subject_options' => $subjects,
            'default_academic_year_id' => $defaultYear['id'] ?? null,
            'default_class_id' => $defaultClass['id'] ?? null,
        ];
    }
}
