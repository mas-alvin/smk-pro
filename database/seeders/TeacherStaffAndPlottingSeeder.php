<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\StaffProfile;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Services\DatacenterSyncService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class TeacherStaffAndPlottingSeeder extends Seeder
{
    /**
     * Pastikan data guru (24) & staf (10) tersedia (baik dari Backoffice Data Center maupun fallback lokal),
     * lalu lakukan plotting wali kelas unik (1 kelas = 1 wali kelas berbeda) serta plotting mapel unik
     * (1 mata pelajaran = 1 guru pengampu berbeda).
     */
    public function run(): void
    {
        $this->ensureTeachersAndStaff();
        $this->ensureRfidCredentialsForGtk();
        $this->plotHomeroomTeachers();
        $this->plotSubjectsToUniqueTeachers();
    }

    public function ensureTeachersAndStaff(): void
    {
        $teacherCount = Person::query()
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->count();

        $staffCount = Person::query()
            ->where('person_type', 'STAFF')
            ->where('status', 'ACTIVE')
            ->count();

        if ($teacherCount >= 20 && $staffCount >= 8) {
            return;
        }

        foreach ($this->defaultTeachers() as $row) {
            $isPutri = $row['gender'] === 'P';
            $person = Person::query()->updateOrCreate(
                ['identity_number' => $row['identity_number']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutri ? DatacenterSyncService::UNIT_UUID_PUTRI : DatacenterSyncService::UNIT_UUID_PUTRA,
                    'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                    'unit_placement' => $isPutri ? 'Putri' : 'Putra',
                    'person_type' => 'TEACHER',
                    'full_name' => $row['full_name'],
                    'gender' => $row['gender'],
                    'guardian_phone' => $row['phone'],
                    'status' => 'ACTIVE',
                ],
            );

            TeacherProfile::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'teacher_category' => 'Pendidik (Guru)',
                    'main_subject' => $row['main_subject'],
                    'role_title' => $row['role_title'],
                    'phone' => $row['phone'],
                    'education' => $row['education'],
                    'employment_status' => $row['employment_status'],
                    'join_year' => $row['join_year'],
                    'birth_place' => $row['birth_place'],
                    'birth_date' => $row['birth_date'],
                    'address' => $row['address'],
                    'sso_account' => $row['email'],
                    'cross_campus' => false,
                ],
            );
        }

        foreach ($this->defaultStaff() as $row) {
            $isPutri = $row['gender'] === 'P';
            $unitPlacement = $isPutri ? 'Putri' : 'Putra';
            $person = Person::query()->updateOrCreate(
                ['identity_number' => $row['identity_number']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutri ? DatacenterSyncService::UNIT_UUID_PUTRI : DatacenterSyncService::UNIT_UUID_PUTRA,
                    'unit_code' => $isPutri ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                    'unit_placement' => $unitPlacement,
                    'person_type' => 'STAFF',
                    'full_name' => $row['full_name'],
                    'gender' => $row['gender'],
                    'guardian_phone' => $row['phone'],
                    'status' => 'ACTIVE',
                ],
            );

            StaffProfile::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'position_title' => $row['position_title'],
                    'work_unit' => $row['work_unit'],
                    'sso_role' => null,
                    'campus_location' => 'Unit SMK '.$unitPlacement,
                    'duty_status' => 'Aktif',
                    'phone' => $row['phone'],
                ],
            );
        }
    }

    public function ensureRfidCredentialsForGtk(): void
    {
        $gtkPeople = Person::query()
            ->whereIn('person_type', ['TEACHER', 'STAFF'])
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        foreach ($gtkPeople as $person) {
            $prefix = $person->person_type === 'TEACHER' ? 'RFID-GRU-' : 'RFID-STF-';
            PersonCredential::query()->firstOrCreate(
                ['person_id' => $person->id, 'credential_type' => 'RFID'],
                [
                    'credential_value' => $prefix.str_pad((string) $person->id, 4, '0', STR_PAD_LEFT),
                    'status' => 'ACTIVE',
                    'is_active' => true,
                    'issued_at' => now(),
                ],
            );
        }
    }

    public function plotHomeroomTeachers(): void
    {
        $currYear = AcademicYear::query()->where('is_active', true)->first()
            ?? AcademicYear::query()->orderByDesc('id')->first();

        if (! $currYear) {
            return;
        }

        $activeClasses = SchoolClass::query()
            ->where('academic_year_id', $currYear->id)
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        if ($activeClasses->isEmpty()) {
            return;
        }

        $allTeachers = Person::query()
            ->with('teacherProfile:id,person_id,main_subject,role_title')
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        if ($allTeachers->isEmpty()) {
            return;
        }

        $bkTeachers = $allTeachers->filter(fn (Person $t): bool => $this->isBkTeacher($t))->values();
        $regularTeachers = $allTeachers->reject(fn (Person $t): bool => $this->isBkTeacher($t))->values();
        $pool = $regularTeachers->isNotEmpty() ? $regularTeachers : $allTeachers;

        $bkPutra = $bkTeachers->firstWhere('unit_placement', 'Putra') ?? $bkTeachers->first() ?? $allTeachers->last();
        $bkPutri = $bkTeachers->firstWhere('unit_placement', 'Putri') ?? $bkTeachers->first() ?? $allTeachers->last();

        $usedHomeroomIds = [];

        foreach ($activeClasses as $cIdx => $schoolClass) {
            $preferredUnit = $schoolClass->campus_unit === 'Putri' ? 'Putri' : 'Putra';

            $candidate = $pool->first(
                fn (Person $t): bool => ! in_array($t->id, $usedHomeroomIds, true)
                    && $t->unit_placement === $preferredUnit,
            )
                ?? $pool->first(fn (Person $t): bool => ! in_array($t->id, $usedHomeroomIds, true))
                ?? $pool[$cIdx % $pool->count()];

            $usedHomeroomIds[] = $candidate->id;
            $counselor = $preferredUnit === 'Putri' ? $bkPutri : $bkPutra;

            $schoolClass->update([
                'homeroom_teacher_name' => $candidate->full_name,
            ]);

            HomeroomAssignment::query()->updateOrCreate(
                ['class_id' => $schoolClass->id, 'academic_year_id' => $currYear->id],
                [
                    'assignment_uuid' => (string) Str::uuid(),
                    'homeroom_person_id' => $candidate->id,
                    'counselor_person_id' => $counselor->id,
                    'sk_number' => sprintf('SK-WK/26/%03d', $cIdx + 1),
                    'start_date' => $currYear->start_date,
                    'end_date' => $currYear->end_date,
                    'is_active' => true,
                ],
            );
        }
    }

    /**
     * Pastikan setiap mata pelajaran aktif di-plotting ke 1 guru berbeda (1 Mapel = 1 Guru Unik).
     *
     * @return array<int, Person>
     */
    public function plotSubjectsToUniqueTeachers(): array
    {
        $subjects = Subject::query()
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        $allTeachers = Person::query()
            ->with('teacherProfile:id,person_id,main_subject,role_title')
            ->where('person_type', 'TEACHER')
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        if ($subjects->isEmpty() || $allTeachers->isEmpty()) {
            return [];
        }

        $nonBkTeachers = $allTeachers->reject(fn (Person $t): bool => $this->isBkTeacher($t))->values();
        $pool = $nonBkTeachers->count() >= $subjects->count() ? $nonBkTeachers : $allTeachers;

        $usedTeacherIds = [];
        $mapping = [];

        foreach ($subjects as $idx => $subject) {
            $chosen = $this->pickBestAvailableTeacher($subject, $pool, $usedTeacherIds)
                ?? $pool->first(fn (Person $t): bool => ! in_array($t->id, $usedTeacherIds, true))
                ?? $pool[$idx % $pool->count()];

            $usedTeacherIds[] = $chosen->id;
            $mapping[$subject->id] = $chosen;

            if ($subject->lead_teacher_name !== $chosen->full_name) {
                $subject->update(['lead_teacher_name' => $chosen->full_name]);
            }
        }

        return $mapping;
    }

    /**
     * @param  Collection<int, Person>  $pool
     * @param  list<int>  $usedTeacherIds
     */
    private function pickBestAvailableTeacher(Subject $subject, Collection $pool, array $usedTeacherIds): ?Person
    {
        $keywords = match ($subject->subject_code) {
            'PPLG-WEB', 'PPLG-301' => ['pemrograman web', 'rekayasa perangkat lunak'],
            'PPLG-PBO', 'PPLG-104' => ['berorientasi objek', 'arsitektur rpl', 'pengujian'],
            'PPLG-DB', 'PPLG-202' => ['basis data', 'sql'],
            'PPLG-GIM' => ['gim', 'mobile'],
            'PPLG-UIUX' => ['ui/ux', 'desain antarmuka'],
            'PPLG-CLD' => ['cloud', 'devops', 'jaringan'],
            'TBS-POLA', 'TBS-103' => ['pola', 'desain busana'],
            'TBS-JAHIT', 'TBS-205' => ['menjahit', 'produksi'],
            'TBS-TEKSTIL' => ['tekstil', 'bahan'],
            'TBS-BUTIK' => ['butik', 'kebaya', 'kriya'],
            'UMM-PAI', 'PAI-SMK' => ['agama islam', 'fikih', 'pesantren'],
            'UMM-BIND', 'UMUM-01' => ['bahasa indonesia', 'literasi'],
            'UMM-BING', 'ENG-SMK' => ['bahasa inggris'],
            'UMM-MTK', 'UMUM-02' => ['matematika'],
            'UMM-PJOK' => ['jasmani', 'olahraga'],
            'UMM-PKK', 'PKK-301' => ['kewirausahaan', 'projek kreatif'],
            default => [],
        };

        $available = $pool->filter(fn (Person $t): bool => ! in_array($t->id, $usedTeacherIds, true));

        if ($keywords !== []) {
            foreach ($available as $teacher) {
                $haystack = mb_strtolower(
                    ($teacher->teacherProfile?->main_subject ?? '').' '.($teacher->teacherProfile?->role_title ?? '')
                );
                foreach ($keywords as $kw) {
                    if (str_contains($haystack, $kw)) {
                        return $teacher;
                    }
                }
            }
        }

        // Cocokkan berdasarkan subject_name / lead_teacher_name yang sudah cocok jika masih tersedia
        foreach ($available as $teacher) {
            if (mb_strtolower(trim((string) $subject->lead_teacher_name)) === mb_strtolower(trim($teacher->full_name))) {
                return $teacher;
            }
        }

        return null;
    }

    private function isBkTeacher(Person $person): bool
    {
        $subject = strtolower((string) ($person->teacherProfile?->main_subject ?? ''));
        $role = strtolower((string) ($person->teacherProfile?->role_title ?? ''));

        return str_contains($subject, 'bimbingan konseling')
            || preg_match('/\bbk\b/i', $subject) === 1
            || str_contains($role, 'bimbingan konseling')
            || preg_match('/\bbk\b/i', $role) === 1;
    }

    /**
     * @return list<array<string, string>>
     */
    private function defaultTeachers(): array
    {
        return [
            ['identity_number' => 'NIY-SMK-201501', 'full_name' => 'AHMAD JANUAR BUDIONO S.Kom', 'gender' => 'L', 'phone' => '085130368951', 'email' => 'ahmadjanuarbudiono@gmail.com', 'education' => 'S1', 'main_subject' => 'Pemrograman Web & Rekayasa Perangkat Lunak', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2015', 'birth_place' => 'Pamekasan', 'birth_date' => '1994-01-16', 'address' => 'Jl. Pasarean ABD. HAMID No. 0 KM. 0, Kadur'],
            ['identity_number' => 'NIY-SMK-201001', 'full_name' => 'Drs. H. Moh. Hasan Basri, M.Pd.I.', 'gender' => 'L', 'phone' => '081234500101', 'email' => 'hasan.basri@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Pendidikan Agama Islam', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2010', 'birth_place' => 'Pamekasan', 'birth_date' => '1980-01-10', 'address' => 'Jl. Raya Pegantenan KM. 04, Plakpak, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201401', 'full_name' => 'Ahmad Fauzi, S.Kom., M.T.', 'gender' => 'L', 'phone' => '081234500102', 'email' => 'ahmad.fauzi@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Pemrograman Berorientasi Objek & Arsitektur RPL', 'role_title' => 'Kepala Program Keahlian', 'employment_status' => 'GTY', 'join_year' => '2014', 'birth_place' => 'Surabaya', 'birth_date' => '1985-03-14', 'address' => 'Perum Cendana Blok B-12, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201601', 'full_name' => 'Siti Aminah, M.Kom.', 'gender' => 'P', 'phone' => '081234500103', 'email' => 'siti.aminah@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Basis Data & SQL', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2016', 'birth_place' => 'Sumenep', 'birth_date' => '1988-06-08', 'address' => 'Jl. Trunojoyo No. 45, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201801', 'full_name' => 'Rizky Pratama Putra, S.Kom.', 'gender' => 'L', 'phone' => '081234500104', 'email' => 'rizky.pratama@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Pengembangan Gim & Mobile', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2018', 'birth_place' => 'Malang', 'birth_date' => '1991-09-22', 'address' => 'Jl. Kemayoran No. 18, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201901', 'full_name' => 'Nadia Rahmawati, S.Ds.', 'gender' => 'P', 'phone' => '081234500105', 'email' => 'nadia.rahmawati@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Desain Antarmuka UI/UX', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2019', 'birth_place' => 'Sidoarjo', 'birth_date' => '1993-04-15', 'address' => 'Jl. Dirgahayu No. 27, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201701', 'full_name' => 'Budi Santoso, S.T., M.Cs.', 'gender' => 'L', 'phone' => '081234500106', 'email' => 'budi.santoso@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Infrastruktur Cloud & DevOps', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'PPPK', 'join_year' => '2017', 'birth_place' => 'Sampang', 'birth_date' => '1990-11-19', 'address' => 'Jl. Jokotole No. 89, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201502', 'full_name' => 'Dewi Sartika, S.Sn.', 'gender' => 'P', 'phone' => '081234500107', 'email' => 'dewi.sartika@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Pembuatan Pola & Desain Busana', 'role_title' => 'Kepala Program Keahlian', 'employment_status' => 'GTY', 'join_year' => '2015', 'birth_place' => 'Yogyakarta', 'birth_date' => '1987-08-03', 'address' => 'Jl. Pintu Gerbang No. 11, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201602', 'full_name' => 'Fatimah Zahra, M.Pd.', 'gender' => 'P', 'phone' => '081234500108', 'email' => 'fatimah.zahra@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Teknologi Menjahit Industri', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2016', 'birth_place' => 'Bangkalan', 'birth_date' => '1989-02-20', 'address' => 'Kompleks Asrama Putri Al-Mujtama, Plakpak'],
            ['identity_number' => 'NIY-SMK-201902', 'full_name' => 'Laila Maghfiroh, S.Pd.', 'gender' => 'P', 'phone' => '081234500109', 'email' => 'laila.maghfiroh@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Pengetahuan Bahan Tekstil', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTT', 'join_year' => '2019', 'birth_place' => 'Pamekasan', 'birth_date' => '1992-05-12', 'address' => 'Dusun Bangkes Barat, Kadur, Pamekasan'],
            ['identity_number' => 'NIY-SMK-202001', 'full_name' => 'Khusnul Khotimah, S.Tr.Ds.', 'gender' => 'P', 'phone' => '081234500110', 'email' => 'khusnul.khotimah@smkamt.sch.id', 'education' => 'D4', 'main_subject' => 'Produksi Busana Butik & Kebaya', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2020', 'birth_place' => 'Gresik', 'birth_date' => '1994-12-07', 'address' => 'Jl. Stadion No. 32, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201301', 'full_name' => 'Sri Wahyuni, S.Pd., M.Pd.', 'gender' => 'P', 'phone' => '081234500111', 'email' => 'sri.wahyuni@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Bahasa Indonesia & Literasi', 'role_title' => 'Waka Kurikulum', 'employment_status' => 'PNS', 'join_year' => '2013', 'birth_place' => 'Pamekasan', 'birth_date' => '1986-01-24', 'address' => 'Jl. Kabupaten No. 60, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201702', 'full_name' => 'Siti Nurhaliza, S.Pd.', 'gender' => 'P', 'phone' => '081234500112', 'email' => 'siti.nurhaliza@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Bahasa Inggris Kejuruan', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2017', 'birth_place' => 'Probolinggo', 'birth_date' => '1990-07-11', 'address' => 'Jl. Bonorogo No. 19, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201201', 'full_name' => 'Agus Priyono, S.Si., M.Si.', 'gender' => 'L', 'phone' => '081234500113', 'email' => 'agus.priyono@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Matematika Terapan', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'PNS', 'join_year' => '2012', 'birth_place' => 'Jember', 'birth_date' => '1984-05-09', 'address' => 'Jl. K.H. Agus Salim No. 21, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201802', 'full_name' => 'Fajar Kurniawan, S.Or.', 'gender' => 'L', 'phone' => '081234500114', 'email' => 'fajar.kurniawan@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Pendidikan Jasmani & Olahraga', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2018', 'birth_place' => 'Pamekasan', 'birth_date' => '1992-08-18', 'address' => 'Jl. Segara No. 08, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201603', 'full_name' => 'Hendra Wijaya, S.E., M.M.', 'gender' => 'L', 'phone' => '081234500115', 'email' => 'hendra.wijaya@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Projek Kreatif & Kewirausahaan', 'role_title' => 'Waka Kesiswaan', 'employment_status' => 'GTY', 'join_year' => '2016', 'birth_place' => 'Banyuwangi', 'birth_date' => '1988-10-26', 'address' => 'Jl. Panglegur No. 74, Pamekasan'],
            ['identity_number' => 'NIY-SMK-200901', 'full_name' => 'H. Abdul Aziz, M.Pd.', 'gender' => 'L', 'phone' => '081234500116', 'email' => 'abdul.aziz@smkamt.sch.id', 'education' => 'S2', 'main_subject' => 'Pendidikan Pancasila & Manajemen Sekolah', 'role_title' => 'Kepala Sekolah', 'employment_status' => 'GTY', 'join_year' => '2009', 'birth_place' => 'Pamekasan', 'birth_date' => '1982-04-05', 'address' => 'Kompleks Pondok Pesantren Al-Mujtama, Pegantenan'],
            ['identity_number' => 'NIY-SMK-202101', 'full_name' => 'M. Iqbal Maulana, S.Kom.', 'gender' => 'L', 'phone' => '081234500117', 'email' => 'iqbal.maulana@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Informatika & Jaringan Komputer', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2021', 'birth_place' => 'Pamekasan', 'birth_date' => '1995-07-13', 'address' => 'Dusun Tengah, Plakpak, Pegantenan'],
            ['identity_number' => 'NIY-SMK-202201', 'full_name' => 'Aulia Putri Maharani, S.Kom.', 'gender' => 'P', 'phone' => '081234500118', 'email' => 'aulia.maharani@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Rekayasa Perangkat Lunak & Pengujian', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTT', 'join_year' => '2022', 'birth_place' => 'Sumenep', 'birth_date' => '1996-03-18', 'address' => 'Jl. Amin Jakfar No. 14, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201903', 'full_name' => 'Rina Agustina, S.Pd.', 'gender' => 'P', 'phone' => '081234500119', 'email' => 'rina.agustina@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Sejarah Indonesia & PPKn', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'PPPK', 'join_year' => '2019', 'birth_place' => 'Pasuruan', 'birth_date' => '1991-11-21', 'address' => 'Jl. Dirgahayu Gang III No. 05, Pamekasan'],
            ['identity_number' => 'NIY-SMK-202002', 'full_name' => 'Ust. Syamsul Arifin, S.Ag.', 'gender' => 'L', 'phone' => '081234500120', 'email' => 'syamsul.arifin@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Fikih & Bahasa Arab Pesantren', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2020', 'birth_place' => 'Pamekasan', 'birth_date' => '1993-02-27', 'address' => 'Kompleks Pondok Pesantren Al-Mujtama, Pegantenan'],
            ['identity_number' => 'NIY-SMK-202003', 'full_name' => 'Fitria Ningsih, S.Pd.', 'gender' => 'P', 'phone' => '081234500121', 'email' => 'fitria.ningsih@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Seni Budaya & Kriya Busana', 'role_title' => 'Guru Mata Pelajaran', 'employment_status' => 'GTY', 'join_year' => '2020', 'birth_place' => 'Sampang', 'birth_date' => '1993-09-09', 'address' => 'Jl. Nyalabu Permai No. 17, Pamekasan'],
            ['identity_number' => 'NIY-SMK-201803', 'full_name' => 'Dedi Hermawan, S.Psi.', 'gender' => 'L', 'phone' => '081234500122', 'email' => 'dedi.hermawan@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Bimbingan Konseling (Putra)', 'role_title' => 'Guru BK', 'employment_status' => 'GTY', 'join_year' => '2018', 'birth_place' => 'Malang', 'birth_date' => '1990-12-15', 'address' => 'Jl. Lawangan Daya No. 12, Pamekasan'],
            ['identity_number' => 'NIY-SMK-202102', 'full_name' => 'Nurul Hidayati, S.Psi.', 'gender' => 'P', 'phone' => '081234500123', 'email' => 'nurul.hidayati@smkamt.sch.id', 'education' => 'S1', 'main_subject' => 'Bimbingan Konseling (Putri)', 'role_title' => 'Guru BK', 'employment_status' => 'GTY', 'join_year' => '2021', 'birth_place' => 'Pamekasan', 'birth_date' => '1994-06-13', 'address' => 'Jl. Wahid Hasyim No. 09, Pamekasan'],
        ];
    }

    /**
     * @return list<array<string, string>>
     */
    private function defaultStaff(): array
    {
        return [
            ['identity_number' => 'NIY-STF-201201', 'full_name' => 'H. Subhan Efendi, S.A.P.', 'gender' => 'L', 'phone' => '081234500201', 'position_title' => 'Kepala Tata Usaha', 'work_unit' => 'Tata Usaha & Administrasi Pusat'],
            ['identity_number' => 'NIY-STF-202001', 'full_name' => 'Alvin Pratama, S.Kom.', 'gender' => 'L', 'phone' => '081234500202', 'position_title' => 'Operator Sekolah', 'work_unit' => 'Sistem Informasi & Dapodik'],
            ['identity_number' => 'NIY-STF-201701', 'full_name' => 'Marwah Setyaningrum, S.E.', 'gender' => 'P', 'phone' => '081234500203', 'position_title' => 'Bendahara', 'work_unit' => 'Keuangan & Sarpras SMK'],
            ['identity_number' => 'NIY-STF-202101', 'full_name' => 'Zainal Abidin, A.Md.', 'gender' => 'L', 'phone' => '081234500204', 'position_title' => 'Staf Tata Usaha', 'work_unit' => 'Tata Usaha Unit Putra'],
            ['identity_number' => 'NIY-STF-202102', 'full_name' => 'Halimatus Sa\'diyah, S.Pd.', 'gender' => 'P', 'phone' => '081234500205', 'position_title' => 'Staf Tata Usaha', 'work_unit' => 'Tata Usaha Unit Putri'],
            ['identity_number' => 'NIY-STF-202002', 'full_name' => 'Yulia Kartika, S.I.Pust.', 'gender' => 'P', 'phone' => '081234500206', 'position_title' => 'Pustakawan', 'work_unit' => 'Perpustakaan & Literasi SMK'],
            ['identity_number' => 'NIY-STF-202201', 'full_name' => 'Dimas Prayoga, A.Md.Kom.', 'gender' => 'L', 'phone' => '081234500207', 'position_title' => 'Laboran', 'work_unit' => 'Laboratorium RPL & Jaringan'],
            ['identity_number' => 'NIY-STF-202202', 'full_name' => 'Indah Permatasari, A.Md.', 'gender' => 'P', 'phone' => '081234500208', 'position_title' => 'Laboran', 'work_unit' => 'Bengkel & Workshop Tata Busana'],
            ['identity_number' => 'NIY-STF-201601', 'full_name' => 'Ust. Khoirul Anam', 'gender' => 'L', 'phone' => '081234500209', 'position_title' => 'Pembina Asrama', 'work_unit' => 'Keasramaan & Kedisiplinan Santri'],
            ['identity_number' => 'NIY-STF-201501', 'full_name' => 'Slamet Riyadi', 'gender' => 'L', 'phone' => '081234500210', 'position_title' => 'Keamanan / Satpam', 'work_unit' => 'Keamanan & Gerbang RFID'],
        ];
    }
}
