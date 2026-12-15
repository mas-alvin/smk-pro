<?php

namespace Database\Seeders;

use App\Models\Person;
use Carbon\Carbon;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class BackofficeSyncSeeder extends Seeder
{
    /** @var array<string, array<string, int>> */
    private array $refs = [];

    private const INDONESIAN_MONTHS = [
        'januari' => 1,
        'februari' => 2,
        'maret' => 3,
        'april' => 4,
        'mei' => 5,
        'juni' => 6,
        'juli' => 7,
        'agustus' => 8,
        'september' => 9,
        'oktober' => 10,
        'november' => 11,
        'desember' => 12,
    ];

    /**
     * Sinkronisasi data siswa dan guru dari database lokal smk_pro ke database backoffice (db_simponi).
     */
    public function run(): void
    {
        try {
            $dc = DB::connection('datacenter');
            $dc->getPdo();

            if (! Schema::connection('datacenter')->hasTable('institutions')
                || ! Schema::connection('datacenter')->hasTable('persons')) {
                $this->command?->warn('Tabel datacenter backoffice belum tersedia. Lewati BackofficeSyncSeeder.');

                return;
            }
        } catch (Throwable $e) {
            $this->command?->warn('Koneksi ke database datacenter gagal: '.$e->getMessage());

            return;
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
            $this->command?->warn('Lembaga SMKS-AMT belum tersedia di backoffice. Jalankan InstitutionSeeder di backoffice terlebih dahulu.');

            return;
        }

        $this->loadReferences($dc);

        $people = Person::query()
            ->with([
                'studentProfile',
                'teacherProfile',
                'activeClassEnrollment.schoolClass',
            ])
            ->whereIn('person_type', ['STUDENT', 'TEACHER'])
            ->orderBy('id')
            ->get();

        if ($people->isEmpty()) {
            $this->command?->info('Tidak ada data siswa atau guru di smk_pro untuk disinkronkan.');

            return;
        }

        $now = now();
        $studentCount = 0;
        $teacherCount = 0;
        $syncedIds = [];

        $dc->transaction(function () use ($dc, $people, $smks, $now, &$studentCount, &$teacherCount, &$syncedIds): void {
            foreach ($people as $person) {
                if ($person->person_type === 'STUDENT') {
                    $this->syncStudent($dc, $person, (int) $smks->id, (string) $smks->name, (bool) $smks->is_formal, $now);
                    $studentCount++;
                    $syncedIds[] = $person->id;
                } elseif ($person->person_type === 'TEACHER') {
                    $this->syncTeacher($dc, $person, (int) $smks->id, (string) $smks->name, $now);
                    $teacherCount++;
                    $syncedIds[] = $person->id;
                }
            }
        });

        if ($syncedIds !== []) {
            Person::query()->whereIn('id', $syncedIds)->update(['synced_at' => $now]);
        }

        $this->command?->info("BackofficeSyncSeeder selesai: {$studentCount} siswa dan {$teacherCount} guru tersinkronisasi ke {$smks->code}.");
    }

    private function syncStudent(
        ConnectionInterface $dc,
        Person $person,
        int $institutionId,
        string $institutionName,
        bool $isFormal,
        Carbon $now,
    ): void {
        $profile = $person->studentProfile;
        $activeClass = $person->activeClassEnrollment?->schoolClass;
        $nisn = $this->cleanIdentifier($person->identity_number, 20);

        $existingStudent = $nisn !== null
            ? $dc->table('students')->where('nisn', $nisn)->first()
            : null;

        $personId = $this->upsertPerson(
            $dc,
            $existingStudent?->person_id,
            $person,
            [
                'full_name' => mb_strtoupper(trim($person->full_name)),
                'birth_place' => $profile?->birth_place,
                'birth_date' => $this->parseBirthDate($profile?->birth_date),
                'religion' => $profile?->religion ?? 'Islam',
            ],
            $now,
        );

        $this->upsertMainAddress($dc, $personId, $profile?->address, $now);
        $this->upsertMainContact($dc, $personId, 'MOBILE', $profile?->phone ?: $person->guardian_phone, 'HP Siswa / Wali', $now);
        $this->upsertMainContact($dc, $personId, 'EMAIL', $profile?->sso_account, 'Email SSO SMK', $now);

        $studentPayload = [
            'person_id' => $personId,
            'nisn' => $nisn,
            'updated_by' => 1,
            'updated_at' => $now,
            'deleted_at' => null,
        ];

        $existingByPerson = $existingStudent
            ?? $dc->table('students')->where('person_id', $personId)->first();

        if ($existingByPerson) {
            $dc->table('students')->where('id', $existingByPerson->id)->update($studentPayload);
            $studentId = (int) $existingByPerson->id;
        } else {
            $studentPayload['is_kps_recipient'] = false;
            $studentPayload['is_kip_recipient'] = false;
            $studentPayload['is_pip_eligible'] = false;
            $studentPayload['created_by'] = 1;
            $studentPayload['created_at'] = $now;
            $studentId = (int) $dc->table('students')->insertGetId($studentPayload);
        }

        $enrollmentStatusCode = $this->mapEnrollmentStatusCode((string) $person->status);
        $isActive = $enrollmentStatusCode === 'ACTIVE';
        $entryYear = $this->parseEntryYear($profile?->entry_year, $activeClass?->class_name, $now->year);

        $notesParts = array_filter([
            $activeClass?->class_name ? 'Rombel: '.$activeClass->class_name : null,
            $person->unit_placement ? 'Unit: '.$person->unit_placement : null,
        ]);
        $notes = $notesParts !== [] ? implode(' | ', $notesParts) : null;

        $existingEnrollment = $dc->table('student_institutions')
            ->where('student_id', $studentId)
            ->where('institution_id', $institutionId)
            ->whereNull('deleted_at')
            ->first();

        $hasOtherActiveFormal = $isFormal && $isActive && $dc->table('student_institutions')
            ->where('student_id', $studentId)
            ->where('is_formal', true)
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->when($existingEnrollment, fn ($q) => $q->where('id', '!=', $existingEnrollment->id))
            ->exists();

        $enrollmentPayload = [
            'enrollment_status_id' => $this->refId('ENROLLMENT_STATUS', $enrollmentStatusCode),
            'entry_year' => $entryYear,
            'is_active' => $hasOtherActiveFormal ? false : $isActive,
            'notes' => $notes,
            'updated_by' => 1,
            'updated_at' => $now,
        ];

        if ($existingEnrollment) {
            $dc->table('student_institutions')->where('id', $existingEnrollment->id)->update($enrollmentPayload);
        } else {
            $dc->table('student_institutions')->insert(array_merge($enrollmentPayload, [
                'student_id' => $studentId,
                'institution_id' => $institutionId,
                'is_formal' => $hasOtherActiveFormal ? false : $isFormal,
                'created_by' => 1,
                'created_at' => $now,
            ]));
        }

        $this->upsertHistory(
            $dc,
            $personId,
            $institutionId,
            $institutionName,
            'App\\Models\\Student',
            $studentId,
            'STUDENT',
            $isActive ? 'ACTIVE' : ($enrollmentStatusCode === 'GRADUATED' ? 'GRADUATED' : 'TRANSFERRED'),
            'Peserta Didik '.$institutionName,
            $entryYear,
            "{$entryYear}-07-01",
            $isActive,
            $notes,
            $now,
        );
    }

    private function syncTeacher(
        ConnectionInterface $dc,
        Person $person,
        int $institutionId,
        string $institutionName,
        Carbon $now,
    ): void {
        $profile = $person->teacherProfile;
        $nip = $this->cleanIdentifier($person->identity_number, 30);

        $existingPersonnel = $nip !== null
            ? $dc->table('personnels')->where('nip', $nip)->first()
            : null;

        $personId = $this->upsertPerson(
            $dc,
            $existingPersonnel?->person_id,
            $person,
            [
                'full_name' => trim($person->full_name),
                'birth_place' => $profile?->birth_place,
                'birth_date' => $this->parseBirthDate($profile?->birth_date),
                'religion' => 'Islam',
            ],
            $now,
        );

        $this->upsertMainAddress($dc, $personId, $profile?->address, $now);
        $this->upsertMainContact($dc, $personId, 'MOBILE', $profile?->phone ?: $person->guardian_phone, 'HP Guru', $now);
        $this->upsertMainContact($dc, $personId, 'EMAIL', $profile?->sso_account, 'Email SSO SMK', $now);

        $joinYear = $this->parseJoinYear($profile?->join_year);
        $joinDate = $joinYear ? "{$joinYear}-07-01" : null;
        $isActive = strtoupper((string) $person->status) === 'ACTIVE';

        $personnelPayload = [
            'person_id' => $personId,
            'nip' => $nip,
            'last_education_id' => $this->refId('EDUCATION', $this->mapEducationCode($profile?->education)),
            'study_program' => $profile?->main_subject ? Str::limit($profile->main_subject, 150, '') : null,
            'join_date' => $joinDate,
            'is_active' => $isActive,
            'updated_by' => 1,
            'updated_at' => $now,
            'deleted_at' => null,
        ];

        $existingByPerson = $existingPersonnel
            ?? $dc->table('personnels')->where('person_id', $personId)->first();

        if ($existingByPerson) {
            $dc->table('personnels')->where('id', $existingByPerson->id)->update($personnelPayload);
            $personnelId = (int) $existingByPerson->id;
        } else {
            $personnelPayload['is_certified'] = false;
            $personnelPayload['created_by'] = 1;
            $personnelPayload['created_at'] = $now;
            $personnelId = (int) $dc->table('personnels')->insertGetId($personnelPayload);
        }

        $positionCode = $this->mapPositionCode($profile?->role_title, $profile?->teacher_category);
        $positionId = $this->refId('POSITION', $positionCode) ?? $this->refId('POSITION', 'GURU');

        if ($positionId) {
            $existingPos = $dc->table('personnel_positions')
                ->where('personnel_id', $personnelId)
                ->where('institution_id', $institutionId)
                ->where('position_id', $positionId)
                ->whereNull('deleted_at')
                ->first();

            $hasOtherMain = $dc->table('personnel_positions')
                ->where('personnel_id', $personnelId)
                ->where('is_main', true)
                ->whereNull('deleted_at')
                ->when($existingPos, fn ($q) => $q->where('id', '!=', $existingPos->id))
                ->exists();

            $posPayload = [
                'personnel_category_id' => $this->refId('PERSONNEL_CATEGORY', 'PENDIDIK'),
                'personnel_status_id' => $this->refId('PERSONNEL_STATUS', $this->mapEmploymentCode($profile?->employment_status)),
                'start_date' => $joinDate,
                'is_main' => ! $hasOtherMain,
                'is_active' => $isActive,
                'updated_by' => 1,
                'updated_at' => $now,
            ];

            if ($existingPos) {
                $dc->table('personnel_positions')->where('id', $existingPos->id)->update($posPayload);
            } else {
                $dc->table('personnel_positions')->insert(array_merge($posPayload, [
                    'personnel_id' => $personnelId,
                    'institution_id' => $institutionId,
                    'position_id' => $positionId,
                    'created_by' => 1,
                    'created_at' => $now,
                ]));
            }
        }

        $historyTitle = $profile?->role_title
            ? Str::limit($profile->role_title, 150, '')
            : 'Tenaga Pendidik '.$institutionName;

        $this->upsertHistory(
            $dc,
            $personId,
            $institutionId,
            $institutionName,
            'App\\Models\\Personnel',
            $personnelId,
            'TEACHER',
            $isActive ? 'ACTIVE' : 'COMPLETED',
            $historyTitle,
            $joinYear,
            $joinDate,
            $isActive,
            $profile?->main_subject ? 'Mapel Utama: '.$profile->main_subject : null,
            $now,
        );
    }

    /**
     * @param  array{full_name: string, birth_place: ?string, birth_date: ?string, religion: string}  $details
     */
    private function upsertPerson(
        ConnectionInterface $dc,
        ?int $matchedPersonId,
        Person $source,
        array $details,
        Carbon $now,
    ): int {
        $genderCode = match (strtoupper(trim((string) $source->gender))) {
            'L' => 'MALE',
            'P' => 'FEMALE',
            default => null,
        };

        $payload = [
            'full_name' => $details['full_name'],
            'birth_place' => $details['birth_place'] ? Str::limit(trim($details['birth_place']), 100, '') : null,
            'birth_date' => $details['birth_date'],
            'gender_id' => $this->refId('GENDER', $genderCode),
            'religion_id' => $this->refId('RELIGION', $this->mapReligionCode($details['religion'])),
            'special_needs_id' => $this->refId('SPECIAL_NEEDS', 'NONE'),
            'updated_by' => 1,
            'updated_at' => $now,
            'deleted_at' => null,
        ];

        if ($matchedPersonId !== null) {
            $dc->table('persons')->where('id', $matchedPersonId)->update($payload);

            return $matchedPersonId;
        }

        // Jika identifier belum tercatat di tabel students/personnels, hindari duplikasi berdasar nama persis
        if ($this->cleanIdentifier($source->identity_number, 30) === null) {
            $byName = $dc->table('persons')
                ->whereRaw('LOWER(full_name) = ?', [mb_strtolower($details['full_name'])])
                ->whereNull('deleted_at')
                ->first();

            if ($byName) {
                $dc->table('persons')->where('id', $byName->id)->update($payload);

                return (int) $byName->id;
            }
        }

        $payload['created_by'] = 1;
        $payload['created_at'] = $now;

        return (int) $dc->table('persons')->insertGetId($payload);
    }

    private function upsertMainAddress(ConnectionInterface $dc, int $personId, ?string $address, Carbon $now): void
    {
        $cleanAddress = trim((string) $address);
        if ($cleanAddress === '') {
            return;
        }

        $existingMain = $dc->table('person_addresses')
            ->where('person_id', $personId)
            ->where('is_main', true)
            ->whereNull('deleted_at')
            ->first();

        if ($existingMain) {
            if (! $existingMain->address) {
                $dc->table('person_addresses')->where('id', $existingMain->id)->update([
                    'address' => $cleanAddress,
                    'updated_by' => 1,
                    'updated_at' => $now,
                ]);
            }

            return;
        }

        $dc->table('person_addresses')->insert([
            'person_id' => $personId,
            'residence_type_id' => $this->refId('RESIDENCE_TYPE', 'PESANTREN'),
            'label' => 'Alamat Utama',
            'address' => $cleanAddress,
            'is_main' => true,
            'created_by' => 1,
            'updated_by' => 1,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    private function upsertMainContact(
        ConnectionInterface $dc,
        int $personId,
        string $typeCode,
        ?string $value,
        string $label,
        Carbon $now,
    ): void {
        $cleanValue = trim((string) $value);
        if ($cleanValue === '') {
            return;
        }

        $typeId = $this->refId('CONTACT_TYPE', $typeCode);
        if (! $typeId) {
            return;
        }

        $existingMain = $dc->table('person_contacts')
            ->where('person_id', $personId)
            ->where('contact_type_id', $typeId)
            ->where('is_main', true)
            ->whereNull('deleted_at')
            ->first();

        if ($existingMain) {
            if ($existingMain->value !== $cleanValue) {
                $dc->table('person_contacts')->where('id', $existingMain->id)->update([
                    'value' => $cleanValue,
                    'updated_by' => 1,
                    'updated_at' => $now,
                ]);
            }

            return;
        }

        $dc->table('person_contacts')->insert([
            'person_id' => $personId,
            'contact_type_id' => $typeId,
            'value' => $cleanValue,
            'label' => $label,
            'is_main' => true,
            'is_verified' => false,
            'created_by' => 1,
            'updated_by' => 1,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    private function upsertHistory(
        ConnectionInterface $dc,
        int $personId,
        int $institutionId,
        string $institutionName,
        string $sourceType,
        int $sourceId,
        string $roleCode,
        string $statusCode,
        string $title,
        ?int $startYear,
        ?string $startDate,
        bool $isCurrent,
        ?string $notes,
        Carbon $now,
    ): void {
        $existing = $dc->table('person_histories')
            ->where('person_id', $personId)
            ->where('institution_id', $institutionId)
            ->where('source_type', $sourceType)
            ->where('source_id', $sourceId)
            ->whereNull('deleted_at')
            ->first();

        $payload = [
            'institution_name' => $institutionName,
            'role_type_id' => $this->refId('HISTORY_ROLE', $roleCode),
            'history_status_id' => $this->refId('HISTORY_STATUS', $statusCode),
            'title' => $title,
            'start_year' => $startYear,
            'start_date' => $startDate,
            'is_current' => $isCurrent,
            'notes' => $notes,
            'updated_by' => 1,
            'updated_at' => $now,
        ];

        if ($existing) {
            $dc->table('person_histories')->where('id', $existing->id)->update($payload);

            return;
        }

        $dc->table('person_histories')->insert(array_merge($payload, [
            'person_id' => $personId,
            'institution_id' => $institutionId,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'created_by' => 1,
            'created_at' => $now,
        ]));
    }

    private function loadReferences(ConnectionInterface $dc): void
    {
        $rows = $dc->table('reference_values as rv')
            ->join('reference_types as rt', 'rt.id', '=', 'rv.reference_type_id')
            ->select('rt.code as type_code', 'rv.code as val_code', 'rv.id')
            ->get();

        foreach ($rows as $row) {
            $this->refs[$row->type_code][$row->val_code] = (int) $row->id;
        }
    }

    private function refId(string $type, ?string $code): ?int
    {
        if ($code === null || $code === '') {
            return null;
        }

        return $this->refs[$type][$code] ?? null;
    }

    private function cleanIdentifier(?string $raw, int $maxLen): ?string
    {
        $val = trim((string) $raw);
        if ($val === '') {
            return null;
        }

        return Str::limit($val, $maxLen, '');
    }

    private function parseBirthDate(?string $raw): ?string
    {
        $val = trim((string) $raw);
        if ($val === '') {
            return null;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $val) === 1) {
            return $val;
        }

        if (preg_match('/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/', $val, $m) === 1) {
            $month = self::INDONESIAN_MONTHS[mb_strtolower($m[2])] ?? null;
            if ($month !== null) {
                return sprintf('%04d-%02d-%02d', (int) $m[3], $month, (int) $m[1]);
            }
        }

        try {
            return Carbon::parse($val)->toDateString();
        } catch (Throwable) {
            return null;
        }
    }

    private function parseEntryYear(?string $raw, ?string $className, int $fallbackYear): int
    {
        if ($raw && preg_match('/(20\d{2}|19\d{2})/', $raw, $m) === 1) {
            return (int) $m[1];
        }

        $cls = strtoupper(trim((string) $className));

        return match (true) {
            str_starts_with($cls, 'XII') => $fallbackYear - 2,
            str_starts_with($cls, 'XI') => $fallbackYear - 1,
            default => $fallbackYear,
        };
    }

    private function parseJoinYear(?string $raw): ?int
    {
        if ($raw && preg_match('/(19\d{2}|20\d{2})/', $raw, $m) === 1) {
            return (int) $m[1];
        }

        return null;
    }

    private function mapReligionCode(?string $religion): string
    {
        return match (mb_strtolower(trim((string) $religion))) {
            'kristen' => 'CHRISTIAN',
            'katolik' => 'CATHOLIC',
            'hindu' => 'HINDU',
            'buddha' => 'BUDDHISM',
            'konghucu' => 'CONFUCIAN',
            default => 'ISLAM',
        };
    }

    private function mapEnrollmentStatusCode(string $status): string
    {
        return match (strtoupper(trim($status))) {
            'GRADUATED' => 'GRADUATED',
            'MUTATED', 'TRANSFERRED' => 'TRANSFERRED',
            'DROPPED', 'INACTIVE' => 'DROPPED',
            default => 'ACTIVE',
        };
    }

    private function mapEducationCode(?string $education): string
    {
        $val = strtoupper(trim((string) $education));

        return match (true) {
            str_contains($val, 'S3') => 'S3',
            str_contains($val, 'S2') => 'S2',
            str_contains($val, 'D4') => 'D4',
            str_contains($val, 'D3') => 'D3',
            str_contains($val, 'D2') => 'D2',
            str_contains($val, 'D1') => 'D1',
            default => 'S1',
        };
    }

    private function mapEmploymentCode(?string $employment): string
    {
        $val = strtoupper(trim((string) $employment));

        return match (true) {
            str_contains($val, 'PNS') => 'PNS',
            str_contains($val, 'PPPK') => 'PPPK',
            str_contains($val, 'GTT') => 'GTT',
            str_contains($val, 'HONORER') => 'HONORER',
            str_contains($val, 'KONTRAK') => 'KONTRAK',
            default => 'GTY',
        };
    }

    private function mapPositionCode(?string $roleTitle, ?string $category): string
    {
        $text = mb_strtolower(trim((string) $roleTitle.' '.(string) $category));

        return match (true) {
            str_contains($text, 'kepala sekolah') => 'KEPSEK',
            str_contains($text, 'kurikulum') => 'WAKAKUR',
            str_contains($text, 'kesiswaan') => 'WAKASIS',
            str_contains($text, 'sarpras') => 'WAKASAR',
            str_contains($text, 'humas') => 'WAKAHUM',
            str_contains($text, 'kaprodi'), str_contains($text, 'kepala program') => 'KAPROG',
            str_contains($text, 'wali kelas') => 'WALAS',
            str_contains($text, 'bk'), str_contains($text, 'konselor') => 'BK',
            default => 'GURU',
        };
    }
}
