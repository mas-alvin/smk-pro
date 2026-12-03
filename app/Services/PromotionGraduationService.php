<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\ClassPromotion;
use App\Models\ClassStudent;
use App\Models\GraduationBatch;
use App\Models\GraduationBatchStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PromotionGraduationService
{
    /**
     * Daftar kolom proyeksi minimal kandidat kenaikan & kelulusan.
     *
     * @var array<int, string>
     */
    public const CANDIDATE_PROJECTED_COLUMNS = [
        'people.id',
        'people.full_name',
        'people.identity_number',
        'people.unit_placement',
        'people.status',
        'classes.id as class_id',
        'classes.class_name',
        'classes.grade_level',
        'majors.id as major_id',
        'majors.code as major_code',
        'majors.name as major_name',
    ];

    /**
     * Ambil daftar kandidat kenaikan atau kelulusan secara terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Person>,
     *     summary: array<string, int>,
     *     class_options: array<int, array{id: int, class_name: string, grade_level: string, campus_unit: string, major_id: int}>,
     *     major_options: array<int, array{id: int, code: string, name: string}>,
     *     grade12_ids: array<int, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedCandidates(
        string $tab,
        int $perPage,
        ?int $fromClassId,
        ?int $majorId,
        ?int $grade12ClassId,
        string $search,
    ): array {
        $clampedPerPage = max(10, min(200, $perPage));
        $normalizedTab = $tab === 'graduation' ? 'graduation' : 'promotion';
        $trimmedSearch = trim($search);

        $query = Person::query()
            ->select(self::CANDIDATE_PROJECTED_COLUMNS)
            ->join('class_students', function ($join): void {
                $join->on('class_students.person_id', '=', 'people.id')
                    ->where('class_students.enrollment_status', '=', 'ACTIVE');
            })
            ->join('classes', 'classes.id', '=', 'class_students.class_id')
            ->join('majors', 'majors.id', '=', 'classes.major_id')
            ->where('people.person_type', 'STUDENT')
            ->where('people.status', 'ACTIVE')
            ->orderByRaw("CASE classes.grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('classes.class_name')
            ->orderBy('people.full_name');

        if ($normalizedTab === 'promotion') {
            if ($fromClassId) {
                $query->where('classes.id', $fromClassId);
            }
        } else {
            $query->where('classes.grade_level', 'XII');

            if ($majorId) {
                $query->where('majors.id', $majorId);
            }

            if ($grade12ClassId) {
                $query->where('classes.id', $grade12ClassId);
            }
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('people.full_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('people.identity_number', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('classes.class_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('majors.code', 'like', '%'.$trimmedSearch.'%');
            });
        }

        $classOptions = SchoolClass::query()
            ->select(['id', 'class_name', 'grade_level', 'campus_unit', 'major_id'])
            ->where('status', 'ACTIVE')
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $class): array => [
                'id' => $class->id,
                'class_name' => $class->class_name,
                'grade_level' => $class->grade_level,
                'campus_unit' => $class->campus_unit,
                'major_id' => $class->major_id,
            ])
            ->all();

        $majorOptions = Major::query()
            ->select(['id', 'code', 'name'])
            ->where('status', 'ACTIVE')
            ->orderBy('code')
            ->get()
            ->map(fn (Major $major): array => [
                'id' => $major->id,
                'code' => $major->code,
                'name' => $major->name,
            ])
            ->all();

        $grade12Ids = [];
        if ($normalizedTab === 'graduation') {
            $grade12Ids = Person::query()
                ->join('class_students', function ($join): void {
                    $join->on('class_students.person_id', '=', 'people.id')
                        ->where('class_students.enrollment_status', '=', 'ACTIVE');
                })
                ->join('classes', 'classes.id', '=', 'class_students.class_id')
                ->where('people.person_type', 'STUDENT')
                ->where('people.status', 'ACTIVE')
                ->where('classes.grade_level', 'XII')
                ->pluck('people.id')
                ->map(fn ($id): int => (int) $id)
                ->values()
                ->all();
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'class_options' => $classOptions,
            'major_options' => $majorOptions,
            'grade12_ids' => $grade12Ids,
            'selected_columns' => Person::PROMOTION_LIST_COLUMNS,
        ];
    }

    /**
     * Ambil daftar riwayat kenaikan kelas atau kelulusan secara terpaginasi.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, ClassPromotion|GraduationBatch>,
     *     history_type: string,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedHistory(string $historyType, int $perPage, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $normalizedType = $historyType === 'graduation' ? 'graduation' : 'promotion';
        $trimmedSearch = trim($search);

        if ($normalizedType === 'promotion') {
            $query = ClassPromotion::query()
                ->select(ClassPromotion::LIST_COLUMNS)
                ->with([
                    'fromClass:id,class_name',
                    'toClass:id,class_name',
                    'executedByPerson:id,full_name',
                ])
                ->orderByDesc('executed_at')
                ->orderByDesc('id');

            if ($trimmedSearch !== '') {
                $query->where(function ($sub) use ($trimmedSearch): void {
                    $sub->where('executed_by_name', 'like', '%'.$trimmedSearch.'%')
                        ->orWhereHas('fromClass', fn ($q) => $q->where('class_name', 'like', '%'.$trimmedSearch.'%'))
                        ->orWhereHas('toClass', fn ($q) => $q->where('class_name', 'like', '%'.$trimmedSearch.'%'));
                });
            }

            return [
                'paginator' => $query->paginate($clampedPerPage),
                'history_type' => 'promotion',
                'selected_columns' => ClassPromotion::LIST_COLUMNS,
            ];
        }

        $query = GraduationBatch::query()
            ->select(GraduationBatch::LIST_COLUMNS)
            ->with(['decidedByPerson:id,full_name'])
            ->orderByDesc('graduated_at')
            ->orderByDesc('id');

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('generation_label', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('decided_by_name', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'history_type' => 'graduation',
            'selected_columns' => GraduationBatch::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA detail lazy riwayat kenaikan / kelulusan ketika modal detail dibuka.
     *
     * @return array<string, mixed>
     */
    public function getHistoryLazyDetail(string $type, int $id): array
    {
        if ($type === 'graduation') {
            $batch = GraduationBatch::query()
                ->select(GraduationBatch::LAZY_DETAIL_COLUMNS)
                ->with([
                    'students' => function ($q): void {
                        $q->select(['id', 'graduation_batch_id', 'person_id', 'last_class_id', 'career_status'])
                            ->with([
                                'person:id,full_name,identity_number,unit_placement',
                                'lastClass:id,class_name',
                            ]);
                    },
                ])
                ->findOrFail($id);

            return [
                'id' => $batch->id,
                'type' => 'graduation',
                'notes' => $batch->notes,
                'students' => $batch->students->map(fn (GraduationBatchStudent $item): array => [
                    'person_id' => $item->person_id,
                    'full_name' => $item->person?->full_name,
                    'identity_number' => $item->person?->identity_number,
                    'unit_placement' => $item->person?->unit_placement,
                    'last_class_name' => $item->lastClass?->class_name,
                    'career_status' => $item->career_status,
                ])->all(),
                'selected_columns' => GraduationBatch::LAZY_DETAIL_COLUMNS,
            ];
        }

        $promotion = ClassPromotion::query()
            ->select(ClassPromotion::LAZY_DETAIL_COLUMNS)
            ->findOrFail($id);

        return [
            'id' => $promotion->id,
            'type' => 'promotion',
            'notes' => $promotion->notes,
            'selected_columns' => ClassPromotion::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Eksekusi kenaikan kelas secara atomik dalam transaksi.
     *
     * @param  array<string, mixed>  $data
     * @return array{promoted_total: int, promotions_created: int, to_class_name: string, summary: array<string, int>}
     */
    public function promoteStudents(array $data, ?string $actorName = null): array
    {
        $personIds = array_values(array_unique(array_map('intval', (array) ($data['person_ids'] ?? []))));
        $toClassId = (int) $data['to_class_id'];
        $notes = isset($data['notes']) ? trim((string) $data['notes']) : null;

        $result = DB::transaction(function () use ($personIds, $toClassId, $notes, $actorName): array {
            $targetClass = SchoolClass::query()
                ->select(['id', 'academic_year_id', 'class_name', 'status', 'students_count'])
                ->findOrFail($toClassId);

            if ($targetClass->status !== 'ACTIVE') {
                throw ValidationException::withMessages([
                    'to_class_id' => 'Rombel tujuan harus berstatus aktif.',
                ]);
            }

            $enrollments = ClassStudent::query()
                ->select(['id', 'academic_year_id', 'class_id', 'person_id', 'enrollment_status'])
                ->whereIn('person_id', $personIds)
                ->where('enrollment_status', 'ACTIVE')
                ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT')->where('status', 'ACTIVE'))
                ->lockForUpdate()
                ->get();

            if ($enrollments->count() !== count($personIds)) {
                throw ValidationException::withMessages([
                    'person_ids' => 'Sebagian siswa terpilih tidak memiliki status aktif pada rombel asal.',
                ]);
            }

            $alreadyInTarget = $enrollments->firstWhere('class_id', $toClassId);
            if ($alreadyInTarget) {
                throw ValidationException::withMessages([
                    'to_class_id' => 'Sebagian siswa terpilih sudah berada pada rombel tujuan '.$targetClass->class_name.'.',
                ]);
            }

            $today = now()->toDateString();
            $groupedCounts = [];
            $executorName = $actorName ?: 'Administrator Kurikulum';
            $targetYearId = $targetClass->academic_year_id;

            foreach ($enrollments as $enrollment) {
                $fromId = (int) $enrollment->class_id;
                $groupedCounts[$fromId] = ($groupedCounts[$fromId] ?? 0) + 1;

                $enrollment->update([
                    'enrollment_status' => 'PROMOTED',
                    'end_date' => $today,
                ]);

                ClassStudent::query()->updateOrCreate(
                    [
                        'academic_year_id' => $targetYearId,
                        'class_id' => $targetClass->id,
                        'person_id' => $enrollment->person_id,
                    ],
                    [
                        'start_date' => $today,
                        'end_date' => null,
                        'enrollment_status' => 'ACTIVE',
                    ],
                );
            }

            $promotionsCreated = 0;
            foreach ($groupedCounts as $fromClassId => $count) {
                ClassPromotion::query()->create([
                    'academic_year_id' => $targetYearId,
                    'from_class_id' => $fromClassId,
                    'to_class_id' => $targetClass->id,
                    'promoted_count' => $count,
                    'executed_by_person_id' => null,
                    'executed_by_name' => $executorName,
                    'executed_at' => now(),
                    'notes' => $notes ?: 'Proses kenaikan kelas ke rombel '.$targetClass->class_name,
                ]);
                $promotionsCreated++;

                $fromClass = SchoolClass::query()->find($fromClassId);
                if ($fromClass) {
                    $fromClass->update([
                        'students_count' => max(0, (int) $fromClass->students_count - $count),
                    ]);
                }
            }

            $totalPromoted = $enrollments->count();
            $targetClass->update([
                'students_count' => (int) $targetClass->students_count + $totalPromoted,
            ]);

            return [
                'promoted_total' => $totalPromoted,
                'promotions_created' => $promotionsCreated,
                'to_class_name' => $targetClass->class_name,
            ];
        });

        return [
            ...$result,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Tetapkan kelulusan angkatan tingkat XII lintas jurusan secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{batch: GraduationBatch, total_graduated: int, summary: array<string, int>}
     */
    public function graduateStudents(array $data, ?string $actorName = null): array
    {
        $selectAllGrade12 = (bool) ($data['select_all_grade12'] ?? false);
        $requestedIds = array_values(array_unique(array_map('intval', (array) ($data['person_ids'] ?? []))));
        $generationLabel = trim((string) $data['generation_label']);
        $notes = isset($data['notes']) ? trim((string) $data['notes']) : null;

        $batch = DB::transaction(function () use ($selectAllGrade12, $requestedIds, $generationLabel, $notes, $actorName): GraduationBatch {
            $enrollmentQuery = ClassStudent::query()
                ->select(['class_students.id', 'class_students.academic_year_id', 'class_students.class_id', 'class_students.person_id'])
                ->join('classes', 'classes.id', '=', 'class_students.class_id')
                ->join('people', 'people.id', '=', 'class_students.person_id')
                ->where('class_students.enrollment_status', 'ACTIVE')
                ->where('people.person_type', 'STUDENT')
                ->where('people.status', 'ACTIVE')
                ->where('classes.grade_level', 'XII');

            if (! $selectAllGrade12) {
                if (count($requestedIds) === 0) {
                    throw ValidationException::withMessages([
                        'person_ids' => 'Pilih minimal satu kandidat tingkat XII untuk ditetapkan lulus.',
                    ]);
                }

                $enrollmentQuery->whereIn('class_students.person_id', $requestedIds);
            }

            $enrollments = $enrollmentQuery->lockForUpdate()->get();

            if ($enrollments->isEmpty()) {
                throw ValidationException::withMessages([
                    'person_ids' => 'Tidak ada kandidat aktif tingkat XII yang memenuhi syarat kelulusan.',
                ]);
            }

            if (! $selectAllGrade12 && $enrollments->count() !== count($requestedIds)) {
                throw ValidationException::withMessages([
                    'person_ids' => 'Sebagian siswa yang dipilih bukan siswa aktif tingkat XII.',
                ]);
            }

            $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? (int) $enrollments->first()->academic_year_id;

            $decidedByName = $actorName ?: 'Kepala SMK Al-Mujtama';
            $now = now();

            $createdBatch = GraduationBatch::query()->create([
                'academic_year_id' => $activeYearId,
                'educational_unit_uuid' => null,
                'generation_label' => $generationLabel,
                'total_graduated' => $enrollments->count(),
                'decided_by_person_id' => null,
                'decided_by_name' => $decidedByName,
                'graduated_at' => $now,
                'notes' => $notes ?: 'Penetapan kelulusan tingkat XII angkatan '.$generationLabel.'.',
            ]);

            $classDecrements = [];
            $personIdsToGraduate = [];

            foreach ($enrollments as $enrollment) {
                $classId = (int) $enrollment->class_id;
                $classDecrements[$classId] = ($classDecrements[$classId] ?? 0) + 1;
                $personIdsToGraduate[] = (int) $enrollment->person_id;

                GraduationBatchStudent::query()->create([
                    'graduation_batch_id' => $createdBatch->id,
                    'person_id' => $enrollment->person_id,
                    'last_class_id' => $classId,
                    'career_status' => 'BELUM_TERDATA',
                    'created_at' => $now,
                ]);
            }

            ClassStudent::query()
                ->whereIn('id', $enrollments->pluck('id')->all())
                ->update([
                    'enrollment_status' => 'GRADUATED',
                    'end_date' => $now->toDateString(),
                ]);

            Person::query()
                ->whereIn('id', $personIdsToGraduate)
                ->update([
                    'status' => 'GRADUATED',
                ]);

            foreach ($classDecrements as $classId => $count) {
                $class = SchoolClass::query()->find($classId);
                if ($class) {
                    $class->update([
                        'students_count' => max(0, (int) $class->students_count - $count),
                    ]);
                }
            }

            return GraduationBatch::query()
                ->select(GraduationBatch::LIST_COLUMNS)
                ->findOrFail($createdBatch->id);
        });

        return [
            'batch' => $batch,
            'total_graduated' => $batch->total_graduated,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung statistik ringkas dari database tanpa mengambil baris mentah.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $activeStudents = Person::query()
            ->join('class_students', function ($join): void {
                $join->on('class_students.person_id', '=', 'people.id')
                    ->where('class_students.enrollment_status', '=', 'ACTIVE');
            })
            ->where('people.person_type', 'STUDENT')
            ->where('people.status', 'ACTIVE')
            ->count();

        $grade12Candidates = Person::query()
            ->join('class_students', function ($join): void {
                $join->on('class_students.person_id', '=', 'people.id')
                    ->where('class_students.enrollment_status', '=', 'ACTIVE');
            })
            ->join('classes', 'classes.id', '=', 'class_students.class_id')
            ->where('people.person_type', 'STUDENT')
            ->where('people.status', 'ACTIVE')
            ->where('classes.grade_level', 'XII')
            ->count();

        $availableClasses = SchoolClass::query()
            ->where('status', 'ACTIVE')
            ->count();

        $alumniCount = Person::query()
            ->where('person_type', 'STUDENT')
            ->where('status', 'GRADUATED')
            ->count();

        return [
            'active_students' => $activeStudents,
            'grade12_candidates' => $grade12Candidates,
            'available_classes_count' => $availableClasses,
            'alumni_count' => $alumniCount,
        ];
    }
}
