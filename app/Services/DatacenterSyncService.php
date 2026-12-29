<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\ClassStudent;
use App\Models\Major;
use App\Models\Person;
use App\Models\SchoolClass;
use App\Models\StaffProfile;
use App\Models\StudentProfile;
use App\Models\TeacherProfile;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class DatacenterSyncService
{
    public const UNIT_UUID_PUTRA = '11111111-1111-4111-8111-111111111101';

    public const UNIT_UUID_PUTRI = '22222222-2222-4222-8222-222222222202';

    public static function deterministicUuid(int $centralPersonId): string
    {
        return sprintf('01950000-0000-7000-8000-%012d', $centralPersonId);
    }

    /**
     * Tarik seluruh siswa dan guru/staf lembaga SMKS-AMT dari database datacenter (db_simponi) ke smk_pro.
     *
     * @return array{ok: bool, students: int, teachers: int, staff: int, pruned: int, message: string}
     */
    public function syncAllFromDatacenter(bool $pruneNonMatching = true): array
    {
        try {
            $dc = DB::connection('datacenter');
            $dc->getPdo();

            if (! Schema::connection('datacenter')->hasTable('institutions')
                || ! Schema::connection('datacenter')->hasTable('persons')) {
                return [
                    'ok' => false,
                    'students' => 0,
                    'teachers' => 0,
                    'staff' => 0,
                    'pruned' => 0,
                    'message' => 'Tabel datacenter backoffice belum tersedia.',
                ];
            }
        } catch (Throwable $e) {
            return [
                'ok' => false,
                'students' => 0,
                'teachers' => 0,
                'staff' => 0,
                'pruned' => 0,
                'message' => 'Koneksi datacenter gagal: '.$e->getMessage(),
            ];
        }

        $smks = $dc->table('institutions')
            ->where('code', 'SMKS-AMT')
            ->whereNull('deleted_at')
            ->first()
            ?? $dc->table('institutions')
                ->where('is_formal', true)
                ->whereNull('deleted_at')
                ->orderBy('id')
                ->first();

        if (! $smks) {
            return [
                'ok' => false,
                'students' => 0,
                'teachers' => 0,
                'staff' => 0,
                'pruned' => 0,
                'message' => 'Lembaga SMKS-AMT belum ditemukan di datacenter backoffice.',
            ];
        }

        $payloads = $this->buildPayloadsFromDatacenter($dc, (int) $smks->id);

        $syncedUuids = [];
        $counts = ['students' => 0, 'teachers' => 0, 'staff' => 0];

        DB::transaction(function () use ($payloads, &$syncedUuids, &$counts, $pruneNonMatching): void {
            foreach ($payloads as $payload) {
                $person = $this->syncPayload($payload);
                $syncedUuids[] = $person->central_user_uuid;

                if ($person->person_type === 'STUDENT') {
                    $counts['students']++;
                } elseif ($person->person_type === 'TEACHER') {
                    $counts['teachers']++;
                } else {
                    $counts['staff']++;
                }
            }

            if ($pruneNonMatching && $syncedUuids !== []) {
                $this->pruneDummyAndRemoved($syncedUuids);
            }
        });

        $prunedCount = 0;
        if ($pruneNonMatching && $syncedUuids !== []) {
            $prunedCount = Person::query()
                ->whereNotIn('central_user_uuid', $syncedUuids)
                ->count();
        }

        return [
            'ok' => true,
            'students' => $counts['students'],
            'teachers' => $counts['teachers'],
            'staff' => $counts['staff'],
            'pruned' => $prunedCount,
            'message' => "Sinkronisasi datacenter selesai: {$counts['students']} siswa, {$counts['teachers']} guru, {$counts['staff']} staf.",
        ];
    }

    /**
     * Upsert satu data siswa/guru/staf yang diterima dari Backoffice (via push webhook maupun pull seeder).
     *
     * @param  array<string, mixed>  $payload
     */
    public function syncPayload(array $payload): Person
    {
        return DB::transaction(function () use ($payload): Person {
            $centralUuid = trim((string) ($payload['central_user_uuid'] ?? ''));
            if ($centralUuid === '' && ! empty($payload['central_person_id'])) {
                $centralUuid = self::deterministicUuid((int) $payload['central_person_id']);
            }
            if ($centralUuid === '') {
                $centralUuid = (string) Str::uuid();
            }

            $personType = strtoupper(trim((string) ($payload['person_type'] ?? 'STUDENT')));
            if (! in_array($personType, ['STUDENT', 'TEACHER', 'STAFF'], true)) {
                $personType = 'STUDENT';
            }

            $gender = $this->normalizeGender($payload['gender'] ?? null);
            $unitPlacement = trim((string) ($payload['unit_placement'] ?? ''));
            if ($unitPlacement === '') {
                $unitPlacement = $gender === 'P' ? 'Putri' : 'Putra';
            }
            $isPutri = $unitPlacement === 'Putri' || ($unitPlacement === 'Lintas Unit Pa/Pi' && $gender === 'P');

            $identityNumber = trim((string) ($payload['identity_number'] ?? ''));
            if ($identityNumber === '') {
                $identityNumber = 'SMK-'.substr($centralUuid, -8);
            }

            $person = Person::query()->where('central_user_uuid', $centralUuid)->first()
                ?? Person::query()->where('identity_number', $identityNumber)->where('person_type', $personType)->first()
                ?? new Person;

            $person->fill([
                'central_user_uuid' => $centralUuid,
                'educational_unit_uuid' => $isPutri ? self::UNIT_UUID_PUTRI : self::UNIT_UUID_PUTRA,
                'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                'unit_placement' => $unitPlacement,
                'person_type' => $personType,
                'full_name' => trim((string) ($payload['full_name'] ?? 'Tanpa Nama')),
                'gender' => $gender,
                'identity_number' => $identityNumber,
                'guardian_phone' => $this->nullableLimit($payload['guardian_phone'] ?? ($payload['phone'] ?? null), 30),
                'status' => $this->normalizeStatus($payload['status'] ?? 'ACTIVE'),
                'notes' => $payload['notes'] ?? null,
                'synced_at' => now(),
            ]);
            $person->save();

            if ($personType === 'STUDENT') {
                $this->syncStudentProfile($person, $payload);
                $this->syncStudentClassEnrollment($person, $payload);
            } elseif ($personType === 'TEACHER') {
                $this->syncTeacherProfile($person, $payload);
            } else {
                $this->syncStaffProfile($person, $payload, $unitPlacement);
            }

            return $person->fresh(['studentProfile', 'teacherProfile', 'staffProfile']) ?? $person;
        });
    }

    public function removeByCentralUuid(string $centralUserUuid): bool
    {
        return DB::transaction(function () use ($centralUserUuid): bool {
            $person = Person::query()->where('central_user_uuid', $centralUserUuid)->first();
            if (! $person) {
                return false;
            }

            ClassStudent::query()
                ->where('person_id', $person->id)
                ->where('enrollment_status', 'ACTIVE')
                ->update([
                    'enrollment_status' => 'INACTIVE',
                    'end_date' => now()->toDateString(),
                ]);

            $person->update([
                'status' => 'INACTIVE',
                'synced_at' => now(),
            ]);

            return true;
        });
    }

    private function syncStudentProfile(Person $person, array $payload): void
    {
        StudentProfile::query()->updateOrCreate(
            ['person_id' => $person->id],
            [
                'birth_place' => $this->nullableLimit($payload['birth_place'] ?? null, 120),
                'birth_date' => $this->nullableLimit($payload['birth_date'] ?? null, 60),
                'religion' => $this->nullableLimit($payload['religion'] ?? 'Islam', 40) ?? 'Islam',
                'phone' => $this->nullableLimit($payload['phone'] ?? ($payload['guardian_phone'] ?? null), 30),
                'address' => $this->nullableLimit($payload['address'] ?? null, 255),
                'entry_year' => $this->nullableLimit((string) ($payload['entry_year'] ?? ''), 30),
                'guardian_name' => $this->nullableLimit($payload['guardian_name'] ?? null, 140),
                'guardian_relation' => $this->nullableLimit($payload['guardian_relation'] ?? null, 60),
                'guardian_job' => $this->nullableLimit($payload['guardian_job'] ?? null, 100),
                'sso_account' => $this->nullableLimit($payload['email'] ?? null, 160),
            ],
        );
    }

    private function syncStudentClassEnrollment(Person $person, array $payload): void
    {
        $rombel = $this->extractRombel($payload['rombel'] ?? null, $payload['notes'] ?? null);
        if ($rombel === null) {
            return;
        }

        $activeYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->orderByDesc('id')->first();

        if (! $activeYear) {
            return;
        }

        $parsed = $this->parseRombelMeta($rombel, $person->gender);
        $majorId = $this->resolveMajorId($parsed['major_code']);
        if (! $majorId) {
            return;
        }

        $schoolClass = SchoolClass::query()->firstOrCreate(
            [
                'academic_year_id' => $activeYear->id,
                'campus_unit' => $parsed['campus_unit'],
                'class_code' => $parsed['class_code'],
            ],
            [
                'class_uuid' => (string) Str::uuid(),
                'major_id' => $majorId,
                'class_name' => $rombel,
                'grade_level' => $parsed['grade_level'],
                'homeroom_teacher_name' => 'Belum Ditentukan',
                'capacity' => 45,
                'students_count' => 0,
                'status' => 'ACTIVE',
                'notes' => 'Rombel tersinkronisasi dari Data Center Backoffice',
            ],
        );

        $enrollmentStatus = $person->status === 'ACTIVE' ? 'ACTIVE' : 'COMPLETED';

        if ($enrollmentStatus === 'ACTIVE') {
            ClassStudent::query()
                ->where('academic_year_id', $activeYear->id)
                ->where('person_id', $person->id)
                ->where('class_id', '!=', $schoolClass->id)
                ->where('enrollment_status', 'ACTIVE')
                ->update([
                    'enrollment_status' => 'TRANSFERRED',
                    'end_date' => now()->toDateString(),
                ]);
        }

        ClassStudent::query()->updateOrCreate(
            [
                'academic_year_id' => $activeYear->id,
                'class_id' => $schoolClass->id,
                'person_id' => $person->id,
            ],
            [
                'start_date' => $activeYear->start_date ?? now()->toDateString(),
                'enrollment_status' => $enrollmentStatus,
            ],
        );

        $activeCount = ClassStudent::query()
            ->where('class_id', $schoolClass->id)
            ->where('enrollment_status', 'ACTIVE')
            ->count();

        $schoolClass->update(['students_count' => $activeCount]);
    }

    private function syncTeacherProfile(Person $person, array $payload): void
    {
        TeacherProfile::query()->updateOrCreate(
            ['person_id' => $person->id],
            [
                'teacher_category' => $this->nullableLimit($payload['teacher_category'] ?? 'Pendidik (Guru)', 80) ?? 'Pendidik (Guru)',
                'main_subject' => $this->nullableLimit($payload['main_subject'] ?? 'Pendidikan & Kejuruan', 140) ?? 'Pendidikan & Kejuruan',
                'role_title' => $this->nullableLimit($payload['role_title'] ?? 'Guru Mata Pelajaran', 140),
                'phone' => $this->nullableLimit($payload['phone'] ?? ($payload['guardian_phone'] ?? null), 30),
                'education' => $this->nullableLimit($payload['education'] ?? null, 120),
                'employment_status' => $this->nullableLimit($payload['employment_status'] ?? 'GTY', 80),
                'join_year' => $this->nullableLimit((string) ($payload['join_year'] ?? ''), 20),
                'birth_place' => $this->nullableLimit($payload['birth_place'] ?? null, 120),
                'birth_date' => $this->nullableLimit($payload['birth_date'] ?? null, 60),
                'address' => $this->nullableLimit($payload['address'] ?? null, 255),
                'sso_account' => $this->nullableLimit($payload['email'] ?? null, 160),
                'cross_campus' => (bool) ($payload['cross_campus'] ?? false),
            ],
        );
    }

    private function syncStaffProfile(Person $person, array $payload, string $unitPlacement): void
    {
        $staffData = [
            'position_title' => $this->nullableLimit($payload['role_title'] ?? 'Staf Kependidikan', 140) ?? 'Staf Kependidikan',
            'work_unit' => 'Tata Usaha & Operasional SMK',
            'sso_role' => null,
            'campus_location' => 'Unit SMK '.$unitPlacement,
            'duty_status' => $person->status === 'ACTIVE' ? 'Aktif' : 'Nonaktif',
            'phone' => $this->nullableLimit($payload['phone'] ?? ($payload['guardian_phone'] ?? null), 30),
        ];

        if (Schema::hasColumn('staff_profiles', 'sso_account')) {
            $staffData['sso_account'] = $this->nullableLimit($payload['email'] ?? null, 160);
        }

        StaffProfile::query()->updateOrCreate(
            ['person_id' => $person->id],
            $staffData,
        );
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildPayloadsFromDatacenter(ConnectionInterface $dc, int $institutionId): array
    {
        $payloads = [];

        $studentRows = $dc->table('student_institutions as si')
            ->join('students as st', 'st.id', '=', 'si.student_id')
            ->join('persons as p', 'p.id', '=', 'st.person_id')
            ->leftJoin('users as u', 'u.id', '=', 'p.user_id')
            ->leftJoin('reference_values as g', 'g.id', '=', 'p.gender_id')
            ->leftJoin('reference_values as rel', 'rel.id', '=', 'p.religion_id')
            ->leftJoin('reference_values as es', 'es.id', '=', 'si.enrollment_status_id')
            ->where('si.institution_id', $institutionId)
            ->whereNull('si.deleted_at')
            ->whereNull('st.deleted_at')
            ->whereNull('p.deleted_at')
            ->select([
                'p.id as central_person_id',
                'p.full_name',
                'p.nik',
                'p.birth_place',
                'p.birth_date',
                'g.code as gender_code',
                'rel.name as religion_name',
                'st.nisn',
                'st.nipd',
                'si.entry_year',
                'si.is_active as enrollment_active',
                'si.notes',
                'es.code as enrollment_status_code',
                'u.email as user_email',
            ])
            ->orderBy('p.id')
            ->get();

        $personIds = $studentRows->pluck('central_person_id')->all();

        $personnelRows = $dc->table('personnel_positions as pp')
            ->join('personnels as pr', 'pr.id', '=', 'pp.personnel_id')
            ->join('persons as p', 'p.id', '=', 'pr.person_id')
            ->leftJoin('users as u', 'u.id', '=', 'p.user_id')
            ->leftJoin('reference_values as g', 'g.id', '=', 'p.gender_id')
            ->leftJoin('reference_values as edu', 'edu.id', '=', 'pr.last_education_id')
            ->leftJoin('reference_values as cat', 'cat.id', '=', 'pp.personnel_category_id')
            ->leftJoin('reference_values as pst', 'pst.id', '=', 'pp.personnel_status_id')
            ->leftJoin('reference_values as pos', 'pos.id', '=', 'pp.position_id')
            ->where('pp.institution_id', $institutionId)
            ->whereNull('pp.deleted_at')
            ->whereNull('pr.deleted_at')
            ->whereNull('p.deleted_at')
            ->select([
                'p.id as central_person_id',
                'p.full_name',
                'p.nik',
                'p.birth_place',
                'p.birth_date',
                'g.code as gender_code',
                'pr.nip',
                'pr.niy',
                'pr.nuptk',
                'pr.study_program',
                'pr.join_date',
                'pr.is_active as personnel_active',
                'edu.name as education_name',
                'cat.code as category_code',
                'cat.name as category_name',
                'pst.code as employment_code',
                'pos.code as position_code',
                'pos.name as position_name',
                'pp.is_main',
                'pp.is_active as position_active',
                'u.email as user_email',
            ])
            ->orderByDesc('pp.is_main')
            ->orderBy('p.id')
            ->get()
            ->unique('central_person_id');

        $allPersonIds = array_values(array_unique(array_merge($personIds, $personnelRows->pluck('central_person_id')->all())));

        $addresses = $this->loadMainAddresses($dc, $allPersonIds);
        $contacts = $this->loadMainContacts($dc, $allPersonIds);
        $guardians = $this->loadGuardians($dc, $personIds);

        foreach ($studentRows as $row) {
            $pid = (int) $row->central_person_id;
            $gender = $row->gender_code === 'FEMALE' ? 'P' : ($row->gender_code === 'MALE' ? 'L' : null);
            $rombel = $this->extractRombel(null, $row->notes);
            $guardian = $guardians[$pid] ?? null;

            $payloads[] = [
                'central_person_id' => $pid,
                'central_user_uuid' => self::deterministicUuid($pid),
                'person_type' => 'STUDENT',
                'full_name' => $row->full_name,
                'gender' => $gender,
                'identity_number' => $row->nisn ?: ($row->nipd ?: ($row->nik ?: 'SMK-S-'.$pid)),
                'phone' => $contacts[$pid]['MOBILE'] ?? $contacts[$pid]['WHATSAPP'] ?? $contacts[$pid]['PHONE'] ?? null,
                'guardian_phone' => $contacts[$pid]['MOBILE'] ?? $contacts[$pid]['WHATSAPP'] ?? $contacts[$pid]['PHONE'] ?? null,
                'email' => $contacts[$pid]['EMAIL'] ?? $row->user_email,
                'address' => $addresses[$pid] ?? null,
                'birth_place' => $row->birth_place,
                'birth_date' => $row->birth_date,
                'religion' => $row->religion_name ?: 'Islam',
                'entry_year' => $row->entry_year,
                'guardian_name' => $guardian['name'] ?? null,
                'guardian_relation' => $guardian['relation'] ?? null,
                'guardian_job' => $guardian['job'] ?? null,
                'rombel' => $rombel,
                'unit_placement' => $gender === 'P' ? 'Putri' : 'Putra',
                'status' => $this->mapDcStudentStatus($row->enrollment_status_code, (bool) $row->enrollment_active),
                'notes' => $row->notes,
            ];
        }

        foreach ($personnelRows as $row) {
            $pid = (int) $row->central_person_id;
            $gender = $row->gender_code === 'FEMALE' ? 'P' : ($row->gender_code === 'MALE' ? 'L' : null);
            $isTendik = $row->category_code === 'TENDIK';

            $payloads[] = [
                'central_person_id' => $pid,
                'central_user_uuid' => self::deterministicUuid($pid),
                'person_type' => $isTendik ? 'STAFF' : 'TEACHER',
                'full_name' => $row->full_name,
                'gender' => $gender,
                'identity_number' => $row->nip ?: ($row->niy ?: ($row->nuptk ?: ($row->nik ?: 'SMK-P-'.$pid))),
                'phone' => $contacts[$pid]['MOBILE'] ?? $contacts[$pid]['WHATSAPP'] ?? $contacts[$pid]['PHONE'] ?? null,
                'guardian_phone' => $contacts[$pid]['MOBILE'] ?? $contacts[$pid]['WHATSAPP'] ?? $contacts[$pid]['PHONE'] ?? null,
                'email' => $contacts[$pid]['EMAIL'] ?? $row->user_email,
                'address' => $addresses[$pid] ?? null,
                'birth_place' => $row->birth_place,
                'birth_date' => $row->birth_date,
                'teacher_category' => $row->category_name ?: 'Pendidik (Guru)',
                'main_subject' => $row->study_program ?: 'Pendidikan & Kejuruan',
                'role_title' => $row->position_name ?: 'Guru Mata Pelajaran',
                'education' => $row->education_name,
                'employment_status' => $row->employment_code ?: 'GTY',
                'join_year' => $row->join_date ? substr((string) $row->join_date, 0, 4) : null,
                'unit_placement' => $gender === 'P' ? 'Putri' : 'Putra',
                'status' => ($row->personnel_active && $row->position_active) ? 'ACTIVE' : 'INACTIVE',
            ];
        }

        return $payloads;
    }

    /**
     * @param  list<int>  $personIds
     * @return array<int, string>
     */
    private function loadMainAddresses(ConnectionInterface $dc, array $personIds): array
    {
        if ($personIds === []) {
            return [];
        }

        $rows = $dc->table('person_addresses')
            ->whereIn('person_id', $personIds)
            ->whereNull('deleted_at')
            ->orderByDesc('is_main')
            ->orderBy('id')
            ->get(['person_id', 'address', 'hamlet', 'rt', 'rw']);

        $out = [];
        foreach ($rows as $row) {
            $pid = (int) $row->person_id;
            if (isset($out[$pid])) {
                continue;
            }
            $parts = array_filter([
                trim((string) $row->address),
                $row->hamlet ? 'Dsn. '.$row->hamlet : null,
                ($row->rt || $row->rw) ? 'RT '.($row->rt ?: '-').'/RW '.($row->rw ?: '-') : null,
            ]);
            if ($parts !== []) {
                $out[$pid] = implode(', ', $parts);
            }
        }

        return $out;
    }

    /**
     * @param  list<int>  $personIds
     * @return array<int, array<string, string>>
     */
    private function loadMainContacts(ConnectionInterface $dc, array $personIds): array
    {
        if ($personIds === []) {
            return [];
        }

        $rows = $dc->table('person_contacts as pc')
            ->join('reference_values as rv', 'rv.id', '=', 'pc.contact_type_id')
            ->whereIn('pc.person_id', $personIds)
            ->whereNull('pc.deleted_at')
            ->orderByDesc('pc.is_main')
            ->orderBy('pc.id')
            ->get(['pc.person_id', 'rv.code as type_code', 'pc.value']);

        $out = [];
        foreach ($rows as $row) {
            $pid = (int) $row->person_id;
            if (! isset($out[$pid][$row->type_code]) && trim((string) $row->value) !== '') {
                $out[$pid][$row->type_code] = trim((string) $row->value);
            }
        }

        return $out;
    }

    /**
     * @param  list<int>  $personIds
     * @return array<int, array{name: ?string, relation: ?string, job: ?string}>
     */
    private function loadGuardians(ConnectionInterface $dc, array $personIds): array
    {
        if ($personIds === []) {
            return [];
        }

        $rows = $dc->table('person_families as pf')
            ->leftJoin('reference_values as rel', 'rel.id', '=', 'pf.relation_type_id')
            ->leftJoin('reference_values as occ', 'occ.id', '=', 'pf.occupation_id')
            ->whereIn('pf.person_id', $personIds)
            ->whereNull('pf.deleted_at')
            ->orderByRaw("CASE rel.code WHEN 'GUARDIAN' THEN 1 WHEN 'FATHER' THEN 2 WHEN 'MOTHER' THEN 3 ELSE 4 END")
            ->get(['pf.person_id', 'pf.name', 'rel.name as relation_name', 'occ.name as job_name']);

        $out = [];
        foreach ($rows as $row) {
            $pid = (int) $row->person_id;
            if (! isset($out[$pid]) && trim((string) $row->name) !== '') {
                $out[$pid] = [
                    'name' => trim((string) $row->name),
                    'relation' => $row->relation_name,
                    'job' => $row->job_name,
                ];
            }
        }

        return $out;
    }

    /**
     * Hapus data person dummy yang tidak berasal dari Backoffice saat sinkronisasi penuh dijalankan.
     *
     * @param  list<string>  $syncedUuids
     */
    private function pruneDummyAndRemoved(array $syncedUuids): void
    {
        $staleIds = Person::query()
            ->whereNotIn('central_user_uuid', $syncedUuids)
            ->pluck('id')
            ->all();

        if ($staleIds !== []) {
            Person::query()->whereIn('id', $staleIds)->delete();
        }

        // Bersihkan kelas dummy lama yang sudah tidak punya siswa aktif (beserta jadwal dummy-nya via cascade)
        $classIdsWithStudents = ClassStudent::query()->select('class_id');

        $dummyClassIds = SchoolClass::query()
            ->whereNotIn('id', $classIdsWithStudents)
            ->get(['id', 'class_code', 'notes'])
            ->filter(fn (SchoolClass $c): bool => str_starts_with((string) $c->class_code, '26-')
                || $c->notes !== 'Rombel tersinkronisasi dari Data Center Backoffice')
            ->pluck('id')
            ->all();

        if ($dummyClassIds !== []) {
            SchoolClass::query()->whereIn('id', $dummyClassIds)->delete();
        }
    }

    private function extractRombel(?string $rombel, ?string $notes): ?string
    {
        $direct = trim((string) $rombel);
        if ($direct !== '') {
            return $direct;
        }

        if ($notes && preg_match('/Rombel:\s*([^|\n]+)/i', $notes, $m) === 1) {
            $found = trim($m[1]);

            return $found !== '' ? $found : null;
        }

        return null;
    }

    /**
     * @return array{grade_level: string, major_code: string, campus_unit: string, class_code: string}
     */
    private function parseRombelMeta(string $rombel, ?string $gender): array
    {
        $upper = strtoupper(trim($rombel));

        $grade = match (true) {
            str_starts_with($upper, 'XII') => 'XII',
            str_starts_with($upper, 'XI') => 'XI',
            default => 'X',
        };

        $majorCode = str_contains($upper, 'TBS') ? 'TBS' : 'PPLG';

        $campusUnit = match (true) {
            str_contains($upper, 'PUTRI'), str_contains($upper, 'TBS'), preg_match('/\bB$/', $upper) === 1 => 'Putri',
            str_contains($upper, 'PUTRA'), preg_match('/\bA$/', $upper) === 1 => 'Putra',
            default => $gender === 'P' ? 'Putri' : 'Putra',
        };

        return [
            'grade_level' => $grade,
            'major_code' => $majorCode,
            'campus_unit' => $campusUnit,
            'class_code' => Str::limit(Str::upper(Str::slug($rombel, '-')), 40, ''),
        ];
    }

    private function resolveMajorId(string $majorCode): ?int
    {
        $id = Major::query()->where('code', $majorCode)->value('id')
            ?? Major::query()->where('status', 'ACTIVE')->value('id')
            ?? Major::query()->value('id');

        if ($id) {
            return (int) $id;
        }

        $major = Major::query()->create([
            'uuid' => (string) Str::uuid(),
            'code' => $majorCode,
            'name' => $majorCode === 'TBS' ? 'Tata Busana' : 'Pengembangan Perangkat Lunak & Gim',
            'campus_scope' => $majorCode === 'TBS' ? 'Putri' : 'Putra & Putri',
            'status' => 'ACTIVE',
        ]);

        return $major->id;
    }

    private function mapDcStudentStatus(?string $code, bool $isActive): string
    {
        if (! $isActive) {
            return match (strtoupper((string) $code)) {
                'GRADUATED' => 'GRADUATED',
                'TRANSFERRED' => 'MUTATED',
                default => 'INACTIVE',
            };
        }

        return match (strtoupper((string) $code)) {
            'GRADUATED' => 'GRADUATED',
            'TRANSFERRED' => 'MUTATED',
            'DROPPED' => 'INACTIVE',
            default => 'ACTIVE',
        };
    }

    private function normalizeGender(mixed $raw): ?string
    {
        $val = strtoupper(trim((string) $raw));

        return match ($val) {
            'L', 'MALE', 'LAKI-LAKI' => 'L',
            'P', 'FEMALE', 'PEREMPUAN' => 'P',
            default => null,
        };
    }

    private function normalizeStatus(mixed $raw): string
    {
        $val = strtoupper(trim((string) $raw));

        return in_array($val, ['ACTIVE', 'GRADUATED', 'MUTATED', 'INACTIVE'], true)
            ? $val
            : 'ACTIVE';
    }

    private function nullableLimit(mixed $value, int $max): ?string
    {
        $trimmed = trim((string) $value);
        if ($trimmed === '') {
            return null;
        }

        return Str::limit($trimmed, $max, '');
    }
}
