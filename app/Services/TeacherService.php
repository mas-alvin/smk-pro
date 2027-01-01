<?php

namespace App\Services;

use App\Models\AcademicSchedule;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\TeacherProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TeacherService
{
    /**
     * Ambil daftar Guru & Asatidz terpaginasi dengan proyeksi kolom minimal.
     *
     * @return array{
     *     paginator: LengthAwarePaginator<int, Person>,
     *     summary: array<string, int>,
     *     selected_columns: array<int, string>
     * }
     */
    public function getPaginatedRecords(int $perPage, string $unit, string $search): array
    {
        $clampedPerPage = max(10, min(200, $perPage));
        $trimmedUnit = trim($unit);
        $trimmedSearch = trim($search);

        $query = DB::table('people as p')
            ->leftJoin('teacher_profiles as tp', 'tp.person_id', '=', 'p.id')
            ->select([
                'p.id',
                'p.full_name',
                'p.identity_number',
                'p.gender',
                'p.unit_placement',
                'p.status',
                'tp.teacher_category',
                'tp.main_subject',
                'tp.role_title',
                'tp.phone',
                'tp.sso_account',
                'tp.cross_campus',
                'tp.photo',
            ])
            ->where('p.person_type', 'TEACHER')
            ->orderByRaw("CASE WHEN p.status = 'ACTIVE' THEN 0 ELSE 1 END")
            ->orderBy('p.full_name');

        if (in_array($trimmedUnit, ['Putra', 'Putri', 'Lintas Unit Pa/Pi'], true)) {
            $query->where('p.unit_placement', $trimmedUnit);
        }

        if ($trimmedSearch !== '') {
            $query->where(function ($sub) use ($trimmedSearch): void {
                $sub->where('p.full_name', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('p.identity_number', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('tp.main_subject', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('tp.role_title', 'like', '%'.$trimmedSearch.'%')
                    ->orWhere('tp.sso_account', 'like', '%'.$trimmedSearch.'%');
            });
        }

        return [
            'paginator' => $query->paginate($clampedPerPage),
            'summary' => $this->getSummary(),
            'selected_columns' => [...Person::TEACHER_LIST_COLUMNS, 'teacher_profiles.photo'],
        ];
    }

    /**
     * Resolve ID numerik atau alias legacy seperti 'gur-001'.
     */
    public function resolveTeacher(int|string $identifier): Person
    {
        if (is_numeric($identifier)) {
            return Person::query()
                ->where('person_type', 'TEACHER')
                ->findOrFail((int) $identifier);
        }

        if (preg_match('/^gur-(\d+)$/', (string) $identifier, $matches) === 1) {
            $offset = max(0, ((int) $matches[1]) - 1);
            $matched = Person::query()
                ->where('person_type', 'TEACHER')
                ->orderBy('id')
                ->skip($offset)
                ->first();

            if ($matched) {
                return $matched;
            }
        }

        return Person::query()
            ->where('person_type', 'TEACHER')
            ->orderBy('id')
            ->firstOrFail();
    }

    /**
     * Ambil detail lazy biodata guru (atau beserta base fields + jadwal untuk halaman Show).
     *
     * @return array<string, mixed>
     */
    public function getLazyDetail(int|string $identifier, bool $includeBase = false): array
    {
        $teacher = $this->resolveTeacher($identifier);

        $personColumns = array_values(array_unique([...Person::TEACHER_LIST_COLUMNS, ...Person::TEACHER_LAZY_DETAIL_COLUMNS]));

        $profileColumns = array_values(array_unique([...TeacherProfile::LIST_COLUMNS, ...TeacherProfile::LAZY_DETAIL_COLUMNS]));

        $loaded = Person::query()
            ->select($personColumns)
            ->with([
                'teacherProfile:'.implode(',', $profileColumns),
                'activeRfidCredential:id,person_id,credential_value',
            ])
            ->findOrFail($teacher->id);

        $profile = $loaded->teacherProfile;

        $payload = [
            'id' => $loaded->id,
            'full_name' => $loaded->full_name,
            'identity_number' => $loaded->identity_number,
            'unit_placement' => $loaded->unit_placement,
            'main_subject' => $profile?->main_subject ?? '',
            'notes' => $loaded->notes ?? '',
            'education' => $profile?->education ?? '',
            'employment_status' => $profile?->employment_status ?? '',
            'join_year' => $profile?->join_year ?? '',
            'birth_place' => $profile?->birth_place ?? '',
            'birth_date' => $profile?->birth_date ?? '',
            'address' => $profile?->address ?? '',
            'photo' => $profile?->photo,
            'rfid_uid' => $loaded->activeRfidCredential?->credential_value ?? 'BELUM-TAUT',
            'selected_columns' => TeacherProfile::LAZY_DETAIL_COLUMNS,
        ];

        if ($includeBase) {
            $shortKey = trim((string) Str::before($loaded->full_name, ','));
            $schedules = AcademicSchedule::query()
                ->select(['id', 'day_name', 'jp_slot', 'jp_count', 'room_name', 'teacher_name', 'class_id', 'subject_id'])
                ->with(['schoolClass:id,class_name,campus_unit', 'subject:id,subject_name'])
                ->where(function ($q) use ($loaded, $shortKey): void {
                    $q->where('teacher_name', $loaded->full_name);
                    if ($shortKey !== '') {
                        $q->orWhere('teacher_name', 'like', '%'.$shortKey.'%');
                    }
                })
                ->orderBy('day_name')
                ->limit(12)
                ->get()
                ->map(fn (AcademicSchedule $s): array => [
                    'day' => $s->day_name,
                    'slot' => $s->jp_slot.' ('.$s->jp_count.' JP)',
                    'subject' => $s->subject?->subject_name ?? '-',
                    'rombel' => $s->schoolClass?->class_name ?? '-',
                    'campus' => $s->schoolClass?->campus_unit ?? '-',
                    'room' => $s->room_name,
                ])
                ->all();

            $payload = array_merge($payload, [
                'full_name' => $loaded->full_name,
                'identity_number' => $loaded->identity_number,
                'gender' => $loaded->gender,
                'unit_placement' => $loaded->unit_placement,
                'status' => $loaded->status,
                'teacher_category' => $profile?->teacher_category,
                'main_subject' => $profile?->main_subject,
                'role_title' => $profile?->role_title,
                'phone' => $profile?->phone,
                'sso_account' => $profile?->sso_account,
                'cross_campus' => (bool) ($profile?->cross_campus ?? false),
                'teaching_schedules' => $schedules,
            ]);
        }

        return $payload;
    }

    /**
     * Tambah data guru baru beserta profil dan kartu RFID opsional secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function create(array $data): array
    {
        $created = DB::transaction(function () use ($data): Person {
            $unit = $data['unit_placement'];
            $isPutriOnly = $unit === 'Putri';
            $crossCampus = (bool) ($data['cross_campus'] ?? ($unit === 'Lintas Unit Pa/Pi'));

            $person = Person::query()->create([
                'central_user_uuid' => (string) Str::uuid(),
                'educational_unit_uuid' => $isPutriOnly
                    ? '22222222-2222-4222-8222-222222222202'
                    : '11111111-1111-4111-8111-111111111101',
                'unit_code' => $isPutriOnly ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                'unit_placement' => $unit,
                'person_type' => 'TEACHER',
                'full_name' => $data['full_name'],
                'gender' => $data['gender'],
                'identity_number' => trim((string) $data['identity_number']),
                'guardian_phone' => $data['phone'] ?? null,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
                'synced_at' => now(),
            ]);

            $sso = trim((string) ($data['sso_account'] ?? ''));
            if ($sso === '') {
                $sso = Str::slug((string) $data['full_name'], '.').'@almujtama.sch.id';
            }

            TeacherProfile::query()->create([
                'person_id' => $person->id,
                'teacher_category' => $data['teacher_category'],
                'main_subject' => $data['main_subject'],
                'role_title' => $data['role_title'] ?? null,
                'phone' => $data['phone'] ?? null,
                'education' => $data['education'] ?? 'S1 Pendidikan / Keahlian',
                'employment_status' => $data['employment_status'] ?? 'Guru Tetap Yayasan (GTY)',
                'join_year' => $data['join_year'] ?? '2026',
                'birth_place' => $data['birth_place'] ?? null,
                'birth_date' => $data['birth_date'] ?? null,
                'address' => $data['address'] ?? null,
                'sso_account' => $sso,
                'cross_campus' => $crossCampus,
                'photo' => $data['photo'] ?? null,
            ]);

            $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
            if ($rfidUid !== '' && $rfidUid !== 'BELUM-TAUT') {
                PersonCredential::query()->updateOrCreate(
                    ['credential_type' => 'RFID', 'credential_value' => $rfidUid],
                    [
                        'person_id' => $person->id,
                        'status' => 'ACTIVE',
                        'is_active' => true,
                        'issued_at' => now(),
                    ],
                );
            }

            return $person;
        });

        return [
            'record' => $this->loadProjected($created->id),
            'detail' => $this->getLazyDetail($created->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Perbarui data guru & profil secara atomik.
     *
     * @param  array<string, mixed>  $data
     * @return array{record: Person, detail: array<string, mixed>, summary: array<string, int>}
     */
    public function update(Person $teacher, array $data): array
    {
        DB::transaction(function () use ($teacher, $data): void {
            $unit = $data['unit_placement'];
            $isPutriOnly = $unit === 'Putri';
            $crossCampus = (bool) ($data['cross_campus'] ?? ($unit === 'Lintas Unit Pa/Pi'));

            $teacher->update([
                'educational_unit_uuid' => $isPutriOnly
                    ? '22222222-2222-4222-8222-222222222202'
                    : '11111111-1111-4111-8111-111111111101',
                'unit_code' => $isPutriOnly ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                'unit_placement' => $unit,
                'full_name' => $data['full_name'],
                'gender' => $data['gender'],
                'identity_number' => trim((string) $data['identity_number']),
                'guardian_phone' => $data['phone'] ?? null,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);

            $sso = trim((string) ($data['sso_account'] ?? ''));
            if ($sso === '') {
                $sso = Str::slug((string) $data['full_name'], '.').'@almujtama.sch.id';
            }

            TeacherProfile::query()->updateOrCreate(
                ['person_id' => $teacher->id],
                [
                    'teacher_category' => $data['teacher_category'],
                    'main_subject' => $data['main_subject'],
                    'role_title' => $data['role_title'] ?? null,
                    'phone' => $data['phone'] ?? null,
                    'education' => $data['education'] ?? 'S1 Pendidikan / Keahlian',
                    'employment_status' => $data['employment_status'] ?? 'Guru Tetap Yayasan (GTY)',
                    'join_year' => $data['join_year'] ?? '2026',
                    'birth_place' => $data['birth_place'] ?? null,
                    'birth_date' => $data['birth_date'] ?? null,
                    'address' => $data['address'] ?? null,
                    'sso_account' => $sso,
                    'cross_campus' => $crossCampus,
                    'photo' => $data['photo'] ?? null,
                ],
            );

            $rfidUid = strtoupper(trim((string) ($data['rfid_uid'] ?? '')));
            if ($rfidUid !== '' && $rfidUid !== 'BELUM-TAUT') {
                PersonCredential::query()->updateOrCreate(
                    ['credential_type' => 'RFID', 'credential_value' => $rfidUid],
                    [
                        'person_id' => $teacher->id,
                        'status' => 'ACTIVE',
                        'is_active' => true,
                        'issued_at' => now(),
                    ],
                );
            }
        });

        return [
            'record' => $this->loadProjected($teacher->id),
            'detail' => $this->getLazyDetail($teacher->id),
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hapus guru jika belum memegang plotting aktif Wali Kelas / Konselor BK.
     *
     * @return array{deleted_id: int, deleted_name: string, summary: array<string, int>}
     */
    public function delete(Person $teacher): array
    {
        if (
            HomeroomAssignment::query()
                ->where('homeroom_person_id', $teacher->id)
                ->orWhere('counselor_person_id', $teacher->id)
                ->exists()
        ) {
            throw ValidationException::withMessages([
                'teacher' => 'Guru masih terdaftar pada plotting Wali Kelas / BK aktif dan tidak dapat dihapus.',
            ]);
        }

        $deletedId = $teacher->id;
        $deletedName = $teacher->full_name;
        $teacher->delete();

        return [
            'deleted_id' => $deletedId,
            'deleted_name' => $deletedName,
            'summary' => $this->getSummary(),
        ];
    }

    /**
     * Hitung ringkasan KPI guru.
     *
     * @return array<string, int>
     */
    public function getSummary(): array
    {
        $total = Person::query()->where('person_type', 'TEACHER')->where('status', 'ACTIVE')->count();
        $lintasUnit = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->whereHas('teacherProfile', fn ($q) => $q->where('cross_campus', true))
            ->count();
        $produktif = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->whereHas('teacherProfile', fn ($q) => $q->where('teacher_category', 'like', '%Produktif%'))
            ->count();
        $waliBk = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->whereHas('teacherProfile', fn ($q) => $q->where(function ($sub): void {
                $sub->where('teacher_category', 'like', '%BK%')
                    ->orWhere('role_title', 'like', '%Wali%')
                    ->orWhere('role_title', 'like', '%Konselor%');
            }))
            ->count();

        return [
            'total_guru' => $total,
            'guru_lintas_unit' => $lintasUnit,
            'guru_produktif' => $produktif,
            'wali_bk_count' => $waliBk,
        ];
    }

    private function loadProjected(int $id): Person
    {
        return Person::query()
            ->select(Person::TEACHER_LIST_COLUMNS)
            ->with(['teacherProfile:'.implode(',', TeacherProfile::LIST_COLUMNS)])
            ->findOrFail($id);
    }
}
