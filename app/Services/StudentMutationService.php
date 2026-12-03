<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\ClassStudent;
use App\Models\GraduationBatch;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\StudentMutation;
use App\Models\StudentMutationStatus;
use App\Models\StudentProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StudentMutationService
{
    /**
     * Ambil riwayat mutasi terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, StudentMutation>,
     *     summary: array<string, int>,
     *     alumni_highlights: array<int, array<string, mixed>>,
     *     active_student_options: array<int, array<string, mixed>>,
     *     class_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $type, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedType = trim($type);
        $trimmedSearch = trim($search);

        $query = StudentMutation::query()
            ->select(StudentMutation::LIST_COLUMNS)
            ->with([
                'person:id,full_name,identity_number,unit_placement',
                'fromClass:id,class_name',
                'targetClass:id,class_name',
            ])
            ->orderByDesc('effective_date')
            ->orderByDesc('id');

        if (in_array($trimmedType, ['MUTATION_IN', 'MUTATION_OUT', 'INTERNAL_TRANSFER'], true)) {
            $query->where('mutation_type', $trimmedType);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('external_school_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('certificate_number', 'like', '%'.$trimmedSearch.'%')
                    ->orWhereHas('person', fn ($q) => $q->where('full_name', 'like', '%'.$trimmedSearch.'%')
                        ->orWhere('identity_number', 'like', '%'.$trimmedSearch.'%'));
            });
        }

        $activeStudentOptions = Person::query()
            ->select(['id', 'full_name', 'identity_number', 'unit_placement'])
            ->where('person_type', 'STUDENT')
            ->where('status', 'ACTIVE')
            ->with([
                'activeClassEnrollment:id,person_id,class_id',
                'activeClassEnrollment.schoolClass:id,class_name',
            ])
            ->orderBy('full_name')
            ->get()
            ->map(fn (Person $p): array => [
                'id' => $p->id,
                'full_name' => $p->full_name,
                'identity_number' => $p->identity_number,
                'unit_placement' => $p->unit_placement,
                'class_name' => $p->activeClassEnrollment?->schoolClass?->class_name ?? '-',
            ])
            ->all();

        $classOptions = SchoolClass::query()
            ->select(['id', 'class_name', 'campus_unit'])
            ->where('status', 'ACTIVE')
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $c): array => [
                'id' => $c->id,
                'class_name' => $c->class_name,
                'campus_unit' => $c->campus_unit,
            ])
            ->all();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'alumni_highlights' => $this->getAlumniHighlights(),
            'active_student_options' => $activeStudentOptions,
            'class_options' => $classOptions,
            'selected_columns' => StudentMutation::LIST_COLUMNS,
        ];
    }

    /**
     * Ambil HANYA detail alasan dan riwayat status mutasi secara lazy.
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(StudentMutation $mutation): array
    {
        $loaded = StudentMutation::query()
            ->select(StudentMutation::LAZY_DETAIL_COLUMNS)
            ->with(['statuses:id,mutation_id,status,notes,changed_by_name,changed_at'])
            ->findOrFail($mutation->id);

        return [
            'id' => $loaded->id,
            'reason' => $loaded->reason,
            'statuses' => $loaded->statuses->map(fn (StudentMutationStatus $st): array => [
                'id' => $st->id,
                'status' => $st->status,
                'notes' => $st->notes,
                'changed_by_name' => $st->changed_by_name,
                'changed_at' => $st->changed_at?->toIso8601String(),
            ])->all(),
            'selected_columns' => StudentMutation::LAZY_DETAIL_COLUMNS,
        ];
    }

    /**
     * Catat mutasi masuk, mutasi keluar, atau pindah rombel secara atomik beserta timeline status.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: StudentMutation, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data, ?string $actorName = null): array
    {
        $created = DB::transaction(function () use ($data, $actorName): StudentMutation {
            $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;

            $type = $data['mutation_type'];
            $operatorName = $actorName ?: 'Operator Akademik';
            $reason = trim((string) ($data['reason'] ?? ''));

            if ($type === 'MUTATION_IN') {
                $targetClass = SchoolClass::query()->findOrFail((int) $data['target_class_id']);
                $unitPlacement = $data['unit_placement'] ?? $targetClass->campus_unit ?? 'Putra';
                $isPutra = $unitPlacement === 'Putra';
                $identityNumber = trim((string) ($data['identity_number'] ?? ''));
                if ($identityNumber === '') {
                    $identityNumber = '0089'.random_int(100000, 999999);
                }

                $person = Person::query()->create([
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutra
                        ? '11111111-1111-4111-8111-111111111101'
                        : '22222222-2222-4222-8222-222222222202',
                    'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                    'unit_placement' => $unitPlacement,
                    'person_type' => 'STUDENT',
                    'full_name' => $data['full_name'],
                    'gender' => $isPutra ? 'L' : 'P',
                    'identity_number' => $identityNumber,
                    'status' => 'ACTIVE',
                    'synced_at' => now(),
                ]);

                StudentProfile::query()->create([
                    'person_id' => $person->id,
                    'entry_year' => '2026 / 2027',
                    'sso_account' => Str::slug((string) $data['full_name'], '.').'@almujtama.sch.id',
                ]);

                ClassStudent::query()->create([
                    'academic_year_id' => $activeYearId,
                    'class_id' => $targetClass->id,
                    'person_id' => $person->id,
                    'start_date' => $data['effective_date'],
                    'enrollment_status' => 'ACTIVE',
                ]);
                $targetClass->increment('students_count');

                $status = $data['verification_status'] ?? 'VERIFIED';

                $mutation = StudentMutation::query()->create([
                    'mutation_uuid' => (string) Str::uuid(),
                    'person_id' => $person->id,
                    'academic_year_id' => $activeYearId,
                    'from_class_id' => null,
                    'target_class_id' => $targetClass->id,
                    'mutation_type' => 'MUTATION_IN',
                    'effective_date' => $data['effective_date'],
                    'external_school_name' => $data['external_school_name'],
                    'certificate_number' => $data['certificate_number'] ?? null,
                    'reason' => $reason ?: 'Mutasi masuk dicatat oleh operator akademik.',
                    'verification_status' => $status,
                    'recorded_by_name' => $operatorName,
                    'approved_at' => $status === 'VERIFIED' ? now() : null,
                ]);

                StudentMutationStatus::query()->create([
                    'mutation_id' => $mutation->id,
                    'status' => $status,
                    'notes' => $reason ?: 'Berkas mutasi masuk dicatat.',
                    'changed_by_name' => $operatorName,
                    'changed_at' => now(),
                    'created_at' => now(),
                ]);

                return $mutation;
            }

            $person = Person::query()
                ->where('person_type', 'STUDENT')
                ->where('status', 'ACTIVE')
                ->findOrFail((int) $data['person_id']);

            $currentEnrollment = $person->activeClassEnrollment()->first();
            $fromClassId = $currentEnrollment?->class_id;

            if ($type === 'MUTATION_OUT') {
                if ($currentEnrollment) {
                    $currentEnrollment->update([
                        'enrollment_status' => 'MUTATED_OUT',
                        'end_date' => $data['effective_date'],
                    ]);
                    SchoolClass::query()->where('id', $currentEnrollment->class_id)->where('students_count', '>', 0)->decrement('students_count');
                }

                $person->update(['status' => 'MUTATED']);

                PersonCredential::query()
                    ->where('person_id', $person->id)
                    ->where('is_active', true)
                    ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);

                $mutation = StudentMutation::query()->create([
                    'mutation_uuid' => (string) Str::uuid(),
                    'person_id' => $person->id,
                    'academic_year_id' => $activeYearId,
                    'from_class_id' => $fromClassId,
                    'target_class_id' => null,
                    'mutation_type' => 'MUTATION_OUT',
                    'effective_date' => $data['effective_date'],
                    'external_school_name' => $data['external_school_name'],
                    'certificate_number' => $data['certificate_number'] ?? null,
                    'reason' => $reason ?: 'Surat mutasi keluar dan bebas tanggungan diterbitkan.',
                    'verification_status' => 'COMPLETED',
                    'recorded_by_name' => $operatorName,
                    'approved_at' => now(),
                ]);

                StudentMutationStatus::query()->create([
                    'mutation_id' => $mutation->id,
                    'status' => 'COMPLETED',
                    'notes' => $reason ?: 'Surat mutasi keluar resmi diterbitkan.',
                    'changed_by_name' => $operatorName,
                    'changed_at' => now(),
                    'created_at' => now(),
                ]);

                return $mutation;
            }

            // INTERNAL_TRANSFER
            $targetClass = SchoolClass::query()->findOrFail((int) $data['target_class_id']);
            if ($fromClassId && $fromClassId === $targetClass->id) {
                throw ValidationException::withMessages([
                    'target_class_id' => 'Rombel tujuan pindah kelas harus berbeda dengan rombel asal.',
                ]);
            }

            if ($currentEnrollment) {
                $currentEnrollment->update([
                    'enrollment_status' => 'MOVED',
                    'end_date' => $data['effective_date'],
                ]);
                SchoolClass::query()->where('id', $currentEnrollment->class_id)->where('students_count', '>', 0)->decrement('students_count');
            }

            $person->update([
                'unit_placement' => $data['unit_placement'] ?? $targetClass->campus_unit ?? $person->unit_placement,
            ]);

            ClassStudent::query()->updateOrCreate(
                [
                    'academic_year_id' => $activeYearId,
                    'class_id' => $targetClass->id,
                    'person_id' => $person->id,
                ],
                [
                    'start_date' => $data['effective_date'],
                    'end_date' => null,
                    'enrollment_status' => 'ACTIVE',
                ],
            );
            $targetClass->increment('students_count');

            $mutation = StudentMutation::query()->create([
                'mutation_uuid' => (string) Str::uuid(),
                'person_id' => $person->id,
                'academic_year_id' => $activeYearId,
                'from_class_id' => $fromClassId,
                'target_class_id' => $targetClass->id,
                'mutation_type' => 'INTERNAL_TRANSFER',
                'effective_date' => $data['effective_date'],
                'external_school_name' => null,
                'certificate_number' => $data['certificate_number'] ?? null,
                'reason' => $reason ?: 'Perpindahan rombel internal SMK.',
                'verification_status' => 'COMPLETED',
                'recorded_by_name' => $operatorName,
                'approved_at' => now(),
            ]);

            StudentMutationStatus::query()->create([
                'mutation_id' => $mutation->id,
                'status' => 'COMPLETED',
                'notes' => $reason ?: 'Perpindahan rombel internal telah disahkan.',
                'changed_by_name' => $operatorName,
                'changed_at' => now(),
                'created_at' => now(),
            ]);

            return $mutation;
        });

        return [
            'record' => $this->loadProjected($created->id),
            'detail' => $this->getLazyDetail($created),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan KPI mutasi dan alumni.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        return [
            'mutasi_masuk' => StudentMutation::query()->where('mutation_type', 'MUTATION_IN')->count(),
            'mutasi_keluar' => StudentMutation::query()->where('mutation_type', 'MUTATION_OUT')->count(),
            'pindah_rombel' => StudentMutation::query()->where('mutation_type', 'INTERNAL_TRANSFER')->count(),
            'alumni_lulus' => Person::query()->where('person_type', 'STUDENT')->where('status', 'GRADUATED')->count(),
        ];
    }

    /**
     * Ringkasan angkatan kelulusan & tracer karir alumni.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getAlumniHighlights(): array
    {
        $batches = GraduationBatch::query()
            ->select(['id', 'generation_label', 'total_graduated'])
            ->withCount([
                'students as kerja_count' => fn ($q) => $q->where('career_status', 'KERJA'),
                'students as kuliah_count' => fn ($q) => $q->where('career_status', 'KULIAH'),
                'students as wirausaha_count' => fn ($q) => $q->where('career_status', 'WIRAUSAHA'),
            ])
            ->orderByDesc('graduated_at')
            ->limit(2)
            ->get();

        return $batches->map(fn (GraduationBatch $batch): array => [
            'generation' => $batch->generation_label,
            'total_graduated' => $batch->total_graduated,
            'kerja' => $batch->kerja_count.' alumni terserap industri',
            'kuliah' => $batch->kuliah_count.' alumni studi lanjut',
            'wirausaha' => $batch->wirausaha_count.' alumni wirausaha mandiri',
        ])->all();
    }

    private function loadProjected(int $id): StudentMutation
    {
        return StudentMutation::query()
            ->select(StudentMutation::LIST_COLUMNS)
            ->with([
                'person:id,full_name,identity_number,unit_placement',
                'fromClass:id,class_name',
                'targetClass:id,class_name',
            ])
            ->findOrFail($id);
    }
}
