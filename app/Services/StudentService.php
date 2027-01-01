<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\ClassStudent;
use App\Models\GraduationBatchStudent;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\StudentMutation;
use App\Models\StudentPointTransaction;
use App\Models\StudentProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StudentService
{
    /**
     * Ambil daftar siswa terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Person>,
     *     summary: array<string, int|string>,
     *     class_options: array<int, array<string, mixed>>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $campus, string $status, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedCampus = trim($campus);
        $trimmedStatus = trim($status);
        $trimmedSearch = trim($search);

        $query = DB::table('people as p')
            ->leftJoin('class_students as cs', function ($join): void {
                $join->on('cs.person_id', '=', 'p.id')
                    ->where('cs.enrollment_status', '=', 'ACTIVE');
            })
            ->leftJoin('classes as sc', 'sc.id', '=', 'cs.class_id')
            ->leftJoin('majors as m', 'm.id', '=', 'sc.major_id')
            ->leftJoin('person_credentials as pc', function ($join): void {
                $join->on('pc.person_id', '=', 'p.id')
                    ->where('pc.credential_type', '=', 'RFID')
                    ->where('pc.is_active', '=', true);
            })
            ->leftJoin('student_profiles as sp', 'sp.person_id', '=', 'p.id')
            ->select([
                'p.id',
                'p.full_name',
                'p.identity_number',
                'p.gender',
                'p.unit_placement',
                'p.status',
                'sc.id as class_id',
                'sc.class_name',
                'm.code as major_code',
                'm.name as major_name',
                'sc.homeroom_teacher_name',
                'pc.credential_value as rfid_uid',
                'sp.photo',
            ])
            ->where('p.person_type', 'STUDENT')
            ->orderByRaw("CASE WHEN p.status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('p.full_name');

        if (in_array($trimmedCampus, ['Putra', 'Putri'], true)) {
            $query->where('p.unit_placement', $trimmedCampus);
        }

        if ($trimmedStatus === 'GRADUATED') {
            $query->whereIn('p.status', ['GRADUATED', 'ALUMNI']);
        } elseif (in_array($trimmedStatus, ['ACTIVE', 'INACTIVE', 'MUTATED', 'ALUMNI'], true)) {
            $query->where('p.status', $trimmedStatus);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('p.full_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('p.identity_number', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('sc.class_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('pc.credential_value', 'like', '%'.$trimmedSearch.'%');
            });
        }

        $classOptions = $this->getClassOptions();

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'class_options' => $classOptions,
            'selected_columns' => [...Person::STUDENT_LIST_COLUMNS, 'student_profiles.photo'],
        ];
    }

    /**
     * Resolve ID numerik atau alias legacy seperti 'sis-001'.
     */
    public function resolveStudent(int|string $identifier): Person
    {
        if (is_numeric($identifier)) {
            return Person::query()
                ->where('person_type', 'STUDENT')
                ->findOrFail((int) $identifier);
        }

        if (preg_match('/^sis-(\d+)$/', (string) $identifier, $matches) === 1) {
            $offset = max(0, ((int) $matches[1]) - 1);
            $matched = Person::query()
                ->where('person_type', 'STUDENT')
                ->orderBy('id')
                ->skip($offset)
                ->first();

            if ($matched) {
                return $matched;
            }
        }

        return Person::query()
            ->where('person_type', 'STUDENT')
            ->orderBy('id')
            ->firstOrFail();
    }

    /**
     * Ambil detail lazy biodata siswa (dan opsi base info saat halaman Show diakses langsung).
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(int|string $identifier, bool $includeBase = false): array
    {
        $student = $this->resolveStudent($identifier);

        $relations = [
            'studentProfile:'.implode(',', StudentProfile::LAZY_DETAIL_COLUMNS),
            'activeClassEnrollment:id,person_id,class_id,enrollment_status',
            'activeClassEnrollment.schoolClass:id,class_name,major_id,homeroom_teacher_name',
            'activeClassEnrollment.schoolClass.major:id,code,name',
            'activeRfidCredential:id,person_id,credential_value,is_active',
        ];

        $columns = array_values(array_unique([
            ...Person::STUDENT_LIST_COLUMNS,
            ...Person::STUDENT_LAZY_DETAIL_COLUMNS,
        ]));

        $loaded = Person::query()
            ->select($columns)
            ->with($relations)
            ->findOrFail($student->id);

        $profile = $loaded->studentProfile;
        $schoolClass = $loaded->activeClassEnrollment?->schoolClass;

        $payload = [
            'id' => $loaded->id,
            'full_name' => $loaded->full_name,
            'identity_number' => $loaded->identity_number,
            'unit_placement' => $loaded->unit_placement,
            'class_name' => $schoolClass?->class_name,
            'major_code' => $schoolClass?->major?->code,
            'major_name' => $schoolClass?->major?->name,
            'rfid_uid' => $loaded->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
            'guardian_phone' => $loaded->guardian_phone,
            'notes' => $loaded->notes,
            'birth_place' => $profile?->birth_place ?? '',
            'birth_date' => $profile?->birth_date ?? '',
            'religion' => $profile?->religion ?? 'Islam',
            'phone' => $profile?->phone ?? '',
            'address' => $profile?->address ?? '',
            'entry_year' => $profile?->entry_year ?? '',
            'guardian_name' => $profile?->guardian_name ?? '',
            'guardian_relation' => $profile?->guardian_relation ?? 'Ayah Kandung',
            'guardian_job' => $profile?->guardian_job ?? '',
            'sso_account' => $profile?->sso_account ?? '',
            'photo' => $profile?->photo,
            'selected_columns' => Person::STUDENT_LAZY_DETAIL_COLUMNS,
        ];

        if ($includeBase) {
            $attendanceHistory = Attendance::query()
                ->select(['id', 'person_id', 'attendance_date', 'first_check_in_event_id', 'first_check_in_at', 'last_check_out_at', 'attendance_status'])
                ->with(['firstCheckInEvent:id,device_id', 'firstCheckInEvent.device:id,device_name'])
                ->where('person_id', $loaded->id)
                ->orderByDesc('attendance_date')
                ->limit(20)
                ->get()
                ->map(fn (Attendance $att): array => [
                    'date' => $att->attendance_date?->toDateString() ?? '-',
                    'tap_in' => $att->first_check_in_at?->format('H:i:s') ?? '-',
                    'tap_out' => $att->last_check_out_at?->format('H:i:s') ?? '-',
                    'terminal' => $att->firstCheckInEvent?->device?->device_name ?? 'Gerbang Utama',
                    'status' => $att->attendance_status,
                ])
                ->values()
                ->all();

            $pointLogs = StudentPointTransaction::query()
                ->select(['id', 'person_id', 'kind', 'title', 'points', 'status', 'recorded_at'])
                ->where('person_id', $loaded->id)
                ->where(function ($q): void {
                    $q->where('kind', 'PRESTASI')
                        ->orWhereIn('status', ['Disetujui BK', 'Dalam Pembinaan', 'Selesai Dibina', 'Terverifikasi']);
                })
                ->orderByDesc('recorded_at')
                ->orderByDesc('id')
                ->limit(20)
                ->get()
                ->map(fn (StudentPointTransaction $tx): array => [
                    'date' => $tx->recorded_at?->toDateString() ?? '-',
                    'type' => $tx->kind === 'PRESTASI' ? 'Prestasi' : 'Pelanggaran',
                    'title' => $tx->title,
                    'status' => $tx->status,
                    'points' => $tx->kind === 'PRESTASI' ? "+{$tx->points}" : "-{$tx->points}",
                ])
                ->values()
                ->all();

            $payload = array_merge($payload, [
                'full_name' => $loaded->full_name,
                'identity_number' => $loaded->identity_number,
                'gender' => $loaded->gender,
                'unit_placement' => $loaded->unit_placement,
                'status' => $loaded->status,
                'class_id' => $schoolClass?->id,
                'class_name' => $schoolClass?->class_name,
                'major_code' => $schoolClass?->major?->code,
                'major_name' => $schoolClass?->major?->name,
                'homeroom_teacher_name' => $schoolClass?->homeroom_teacher_name,
                'rfid_uid' => $loaded->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
                'attendance_history' => $attendanceHistory,
                'point_logs' => $pointLogs,
                'class_options' => $this->getClassOptions(),
            ]);
        }

        return $payload;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getClassOptions(): array
    {
        return SchoolClass::query()
            ->select(['id', 'class_name', 'campus_unit', 'major_id', 'homeroom_teacher_name'])
            ->with('major:id,code,name')
            ->where('status', 'ACTIVE')
            ->orderByRaw("CASE grade_level WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $class): array => [
                'id' => $class->id,
                'class_name' => $class->class_name,
                'campus_unit' => $class->campus_unit,
                'major_name' => $class->major?->name,
                'homeroom_teacher_name' => $class->homeroom_teacher_name,
            ])
            ->all();
    }

    /**
     * Buat siswa baru beserta profil biodata dan penempatan rombel secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, summary: array<string, int|string>, detail: array<string, mixed>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): Person {
            $schoolClass = SchoolClass::query()->findOrFail((int) $data['class_id']);
            $isPutra = $data['unit_placement'] === 'Putra';
            $activeYearId = $schoolClass->academic_year_id
                ?? AcademicYear::query()->where('is_active', true)->value('id')
                ?? AcademicYear::query()->firstOrFail()->id;

            $person = Person::query()->create([
                'central_user_uuid' => (string) Str::uuid(),
                'educational_unit_uuid' => $isPutra
                    ? '11111111-1111-4111-8111-111111111101'
                    : '22222222-2222-4222-8222-222222222202',
                'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                'unit_placement' => $data['unit_placement'],
                'person_type' => 'STUDENT',
                'full_name' => $data['full_name'],
                'gender' => $data['gender'],
                'identity_number' => trim((string) $data['identity_number']),
                'guardian_phone' => $data['guardian_phone'] ?? null,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
                'synced_at' => now(),
            ]);

            $sso = trim((string) ($data['sso_account'] ?? ''));
            if ($sso === '') {
                $sso = Str::slug((string) $data['full_name'], '.').'@almujtama.sch.id';
            }

            StudentProfile::query()->create([
                'person_id' => $person->id,
                'birth_place' => $data['birth_place'] ?? null,
                'birth_date' => $data['birth_date'] ?? null,
                'religion' => $data['religion'] ?? 'Islam',
                'phone' => $data['phone'] ?? null,
                'address' => $data['address'] ?? null,
                'entry_year' => $data['entry_year'] ?? '2026 / 2027',
                'guardian_name' => $data['guardian_name'] ?? null,
                'guardian_relation' => $data['guardian_relation'] ?? 'Ayah Kandung',
                'guardian_job' => $data['guardian_job'] ?? null,
                'sso_account' => $sso,
                'photo' => $data['photo'] ?? null,
            ]);

            ClassStudent::query()->create([
                'academic_year_id' => $activeYearId,
                'class_id' => $schoolClass->id,
                'person_id' => $person->id,
                'start_date' => now()->toDateString(),
                'enrollment_status' => $data['status'] === 'ACTIVE' ? 'ACTIVE' : 'MOVED',
            ]);

            if ($data['status'] === 'ACTIVE') {
                $schoolClass->increment('students_count');
            }

            $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
            if ($rfidUid !== '' && $rfidUid !== 'BELUM-TAUT') {
                $this->assignRfidCard($person, $rfidUid);
            }

            return $person;
        });

        return [
            'record' => $this->loadProjectedStudent($created->id),
            'detail' => $this->getLazyDetail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data siswa beserta profil, rombel, dan kartu RFID secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, summary: array<string, int|string>, detail: array<string, mixed>}
     */
    public function update(Person $student, array $data): array
    {
        DB::transaction(function () use ($student, $data): void {
            $schoolClass = SchoolClass::query()->findOrFail((int) $data['class_id']);
            $isPutra = $data['unit_placement'] === 'Putra';

            $student->update([
                'educational_unit_uuid' => $isPutra
                    ? '11111111-1111-4111-8111-111111111101'
                    : '22222222-2222-4222-8222-222222222202',
                'unit_code' => $isPutra ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                'unit_placement' => $data['unit_placement'],
                'full_name' => $data['full_name'],
                'gender' => $data['gender'],
                'identity_number' => trim((string) $data['identity_number']),
                'guardian_phone' => $data['guardian_phone'] ?? null,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);

            $sso = trim((string) ($data['sso_account'] ?? ''));
            if ($sso === '') {
                $sso = Str::slug((string) $data['full_name'], '.').'@almujtama.sch.id';
            }

            StudentProfile::query()->updateOrCreate(
                ['person_id' => $student->id],
                [
                    'birth_place' => $data['birth_place'] ?? null,
                    'birth_date' => $data['birth_date'] ?? null,
                    'religion' => $data['religion'] ?? 'Islam',
                    'phone' => $data['phone'] ?? null,
                    'address' => $data['address'] ?? null,
                    'entry_year' => $data['entry_year'] ?? '2026 / 2027',
                    'guardian_name' => $data['guardian_name'] ?? null,
                    'guardian_relation' => $data['guardian_relation'] ?? 'Ayah Kandung',
                    'guardian_job' => $data['guardian_job'] ?? null,
                    'sso_account' => $sso,
                    'photo' => $data['photo'] ?? null,
                ],
            );

            $currentEnrollment = $student->activeClassEnrollment()->first();
            if (! $currentEnrollment || (int) $currentEnrollment->class_id !== (int) $schoolClass->id) {
                if ($currentEnrollment) {
                    $currentEnrollment->update([
                        'enrollment_status' => 'MOVED',
                        'end_date' => now()->toDateString(),
                    ]);
                    SchoolClass::query()->where('id', $currentEnrollment->class_id)->where('students_count', '>', 0)->decrement('students_count');
                }

                $targetYearId = $schoolClass->academic_year_id
                    ?? AcademicYear::query()->where('is_active', true)->value('id')
                    ?? AcademicYear::query()->firstOrFail()->id;

                ClassStudent::query()->updateOrCreate(
                    [
                        'academic_year_id' => $targetYearId,
                        'class_id' => $schoolClass->id,
                        'person_id' => $student->id,
                    ],
                    [
                        'start_date' => now()->toDateString(),
                        'end_date' => null,
                        'enrollment_status' => 'ACTIVE',
                    ],
                );
                $schoolClass->increment('students_count');
            }

            if (array_key_exists('rfid_uid', $data)) {
                $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
                if ($rfidUid !== '' && $rfidUid !== 'BELUM-TAUT') {
                    $this->assignRfidCard($student, $rfidUid);
                }
            }
        });

        return [
            'record' => $this->loadProjectedStudent($student->id),
            'detail' => $this->getLazyDetail($student->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus data siswa jika belum memiliki riwayat kelulusan atau mutasi.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int|string>}
     */
    public function delete(Person $student): array
    {
        if (
            GraduationBatchStudent::query()->where('person_id', $student->id)->exists()
            || StudentMutation::query()->where('person_id', $student->id)->exists()
        ) {
            throw ValidationException::withMessages([
                'student' => 'Siswa memiliki riwayat mutasi atau kelulusan sehingga hanya dapat dinonaktifkan.',
            ]);
        }

        $deletedId = $student->id;
        $deletedName = $student->full_name;

        DB::transaction(function () use ($student): void {
            $enrollment = $student->activeClassEnrollment()->first();
            if ($enrollment) {
                SchoolClass::query()
                    ->where('id', $enrollment->class_id)
                    ->where('students_count', '>', 0)
                    ->decrement('students_count');
            }
            $student->delete();
        });

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan KPI buku induk siswa.
     *
     * @return array<string, int|string>
     */
    public function getSummary(): array
    {
        $total = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->count();
        $putra = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->where('unit_placement', 'Putra')->count();
        $putri = Person::query()->where('person_type', 'STUDENT')->where('status', 'ACTIVE')->where('unit_placement', 'Putri')->count();
        $rfid = PersonCredential::query()
            ->where('credential_type', 'RFID')
            ->where('is_active', true)
            ->whereHas('person', fn ($q) => $q->where('person_type', 'STUDENT')->where('status', 'ACTIVE'))
            ->count();

        $coverage = $total > 0 ? round(($rfid / $total) * 100, 1).'%' : '0%';

        return [
            'total_siswa' => $total,
            'siswa_putra' => $putra,
            'siswa_putri' => $putri,
            'rfid_terdaftar' => $rfid,
            'rfid_coverage' => $coverage,
        ];
    }

    private function loadProjectedStudent(int $personId): Person
    {
        return Person::query()
            ->select(Person::STUDENT_LIST_COLUMNS)
            ->with([
                'studentProfile:id,person_id,photo',
                'activeClassEnrollment:id,person_id,class_id,enrollment_status',
                'activeClassEnrollment.schoolClass:id,class_name,major_id,homeroom_teacher_name',
                'activeClassEnrollment.schoolClass.major:id,code,name',
                'activeRfidCredential:id,person_id,credential_value,is_active',
            ])
            ->findOrFail($personId);
    }

    /**
     * @return array{record: Person, summary: array<string, mixed>, detail: array<string, mixed>}
     */
    public function pairRfid(Person $student, ?string $rfidUid): array
    {
        $cleanUid = $rfidUid !== null ? strtoupper(trim($rfidUid)) : '';

        DB::transaction(function () use ($student, $cleanUid): void {
            if ($cleanUid === '') {
                PersonCredential::query()
                    ->where('person_id', $student->id)
                    ->where('credential_type', 'RFID')
                    ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);

                return;
            }

            $this->assignRfidCard($student, $cleanUid);
        });

        $loaded = $this->loadProjectedStudent($student->id);

        return [
            'record' => $loaded,
            'detail' => $this->getLazyDetail($loaded),
            'summary' => $this->getSummary(),
        ];
    }

    private function assignRfidCard(Person $student, string $rfidUid): void
    {
        $existingOther = PersonCredential::query()
            ->where('credential_type', 'RFID')
            ->where('credential_value', $rfidUid)
            ->where(function ($q) use ($student): void {
                $q->whereNotNull('person_id')->where('person_id', '!=', $student->id);
            })
            ->exists();

        if ($existingOther) {
            throw ValidationException::withMessages([
                'rfid_uid' => "UID kartu {$rfidUid} sedang ditautkan ke civitas lain.",
            ]);
        }

        PersonCredential::query()
            ->where('person_id', $student->id)
            ->where('credential_type', 'RFID')
            ->where('credential_value', '!=', $rfidUid)
            ->update(['is_active' => false, 'status' => 'UNLINKED', 'person_id' => null]);

        PersonCredential::query()->updateOrCreate(
            ['credential_type' => 'RFID', 'credential_value' => $rfidUid],
            [
                'person_id' => $student->id,
                'status' => 'ACTIVE',
                'is_active' => true,
                'block_reason' => null,
                'issued_at' => now(),
                'blocked_at' => null,
            ],
        );
    }
}
