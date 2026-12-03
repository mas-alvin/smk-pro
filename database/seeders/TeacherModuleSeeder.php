<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\HomeroomAssignment;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\SchoolClass;
use App\Models\TeacherProfile;
use App\Models\TeacherUnitAssignment;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class TeacherModuleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $activeYearId = AcademicYear::query()->where('is_active', true)->value('id')
            ?? AcademicYear::query()->first()?->id;

        if (! $activeYearId) {
            return;
        }

        $teachers = [
            [
                'identity_number' => '198604122015031001',
                'full_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'gender' => 'L',
                'unit' => 'Lintas Unit Pa/Pi',
                'category' => 'Guru Produktif Kejuruan',
                'subject' => 'Pemrograman Web & Perangkat Bergerak',
                'role' => 'Wakasek Kurikulum & Wali Kelas XII PPLG 1',
                'phone' => '0812-3456-0001',
                'education' => 'S2 Teknik Informatika ITS',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2015',
                'sso' => 'ahmad.fauzi@almujtama.sch.id',
                'cross_campus' => true,
                'rfid_uid' => 'GR-001-A1',
            ],
            [
                'identity_number' => '198908172017012002',
                'full_name' => 'Dewi Sartika, S.Sn.',
                'gender' => 'P',
                'unit' => 'Putri',
                'category' => 'Guru Produktif Kejuruan',
                'subject' => 'Desain Busana, Pola Digital & Garmen',
                'role' => 'Kaprodi Tata Busana & Wali Kelas XII TBS 1',
                'phone' => '0813-4455-0002',
                'education' => 'S1 Pendidikan Tata Busana UNESA',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2017',
                'sso' => 'dewi.sartika@almujtama.sch.id',
                'cross_campus' => false,
                'rfid_uid' => 'GR-002-B2',
            ],
            [
                'identity_number' => '199103212018081003',
                'full_name' => 'Budi Santoso, S.T.',
                'gender' => 'L',
                'unit' => 'Lintas Unit Pa/Pi',
                'category' => 'Guru Produktif Kejuruan',
                'subject' => 'Dasar Pemrograman & Logika Gim',
                'role' => 'Wali Kelas XI PPLG 1 & Pembina Ekskul Coding',
                'phone' => '0852-9988-0003',
                'education' => 'S1 Teknik Komputer Universitas Brawijaya',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2018',
                'sso' => 'budi.santoso@almujtama.sch.id',
                'cross_campus' => true,
                'rfid_uid' => 'GR-003-C3',
            ],
            [
                'identity_number' => '199206152019032004',
                'full_name' => 'Siti Aminah, M.Kom.',
                'gender' => 'P',
                'unit' => 'Lintas Unit Pa/Pi',
                'category' => 'Guru Produktif Kejuruan',
                'subject' => 'Basis Data, API & Pemodelan Gim',
                'role' => 'Wali Kelas X PPLG 2 & Koordinator Lab IT',
                'phone' => '0857-2233-0004',
                'education' => 'S2 Ilmu Komputer UGM',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2019',
                'sso' => 'siti.aminah@almujtama.sch.id',
                'cross_campus' => true,
                'rfid_uid' => 'GR-004-D4',
            ],
            [
                'identity_number' => '199011042018011005',
                'full_name' => 'Ilham Wahyudi, S.Psi.',
                'gender' => 'L',
                'unit' => 'Putra',
                'category' => 'Guru BK / Konselor',
                'subject' => 'Bimbingan Konseling & Karir',
                'role' => 'Koordinator Konselor BK Unit Putra',
                'phone' => '0821-7766-0005',
                'education' => 'S1 Psikologi Universitas Airlangga',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2018',
                'sso' => 'ilham.wahyudi@almujtama.sch.id',
                'cross_campus' => false,
                'rfid_uid' => 'GR-005-E5',
            ],
            [
                'identity_number' => '199402192020072006',
                'full_name' => 'Fatimah Azzahra, S.Psi.',
                'gender' => 'P',
                'unit' => 'Putri',
                'category' => 'Guru BK / Konselor',
                'subject' => 'Bimbingan Konseling & Pembinaan Siswa',
                'role' => 'Konselor BK Unit SMK Putri',
                'phone' => '0819-3322-0006',
                'education' => 'S1 Bimbingan dan Konseling UM',
                'employment' => 'Guru Tetap Yayasan (GTY)',
                'join_year' => '2020',
                'sso' => 'fatimah.azzahra@almujtama.sch.id',
                'cross_campus' => false,
                'rfid_uid' => 'GR-006-F6',
            ],
        ];

        $teacherPersons = [];
        foreach ($teachers as $item) {
            $isPutriOnly = $item['unit'] === 'Putri';
            $person = Person::query()->updateOrCreate(
                ['identity_number' => $item['identity_number']],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $isPutriOnly
                        ? '22222222-2222-4222-8222-222222222202'
                        : '11111111-1111-4111-8111-111111111101',
                    'unit_code' => $isPutriOnly ? 'UNIT-SMK-PI' : 'UNIT-SMK-PA',
                    'unit_placement' => $item['unit'],
                    'person_type' => 'TEACHER',
                    'full_name' => $item['full_name'],
                    'gender' => $item['gender'],
                    'guardian_phone' => $item['phone'],
                    'status' => 'ACTIVE',
                    'synced_at' => now(),
                ],
            );

            TeacherProfile::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'teacher_category' => $item['category'],
                    'main_subject' => $item['subject'],
                    'role_title' => $item['role'],
                    'phone' => $item['phone'],
                    'education' => $item['education'],
                    'employment_status' => $item['employment'],
                    'join_year' => $item['join_year'],
                    'birth_place' => 'Pamekasan, Jawa Timur',
                    'birth_date' => '12 April 1988',
                    'address' => 'Komplek Pendidik Pesantren Al-Mujtama, Pamekasan',
                    'sso_account' => $item['sso'],
                    'cross_campus' => $item['cross_campus'],
                ],
            );

            PersonCredential::query()->updateOrCreate(
                ['credential_type' => 'RFID', 'credential_value' => $item['rfid_uid']],
                [
                    'person_id' => $person->id,
                    'status' => 'ACTIVE',
                    'is_active' => true,
                    'issued_at' => now()->subYear(),
                ],
            );

            $teacherPersons[$item['full_name']] = $person;
        }

        // Seed TeacherUnitAssignment records for cross-unit teachers
        $ahmad = $teacherPersons['Ahmad Fauzi, S.Kom., M.T.'] ?? null;
        $budi = $teacherPersons['Budi Santoso, S.T.'] ?? null;
        $siti = $teacherPersons['Siti Aminah, M.Kom.'] ?? null;

        if ($ahmad) {
            TeacherUnitAssignment::query()->updateOrCreate(
                ['person_id' => $ahmad->id],
                [
                    'placement_label' => 'Lintas Unit Pa/Pi',
                    'morning_unit' => 'Unit SMK Putra',
                    'morning_time' => '07:30 - 09:45 WIB',
                    'morning_subject' => 'Pemrograman Web & Perangkat Bergerak (XII PPLG 1)',
                    'morning_room' => 'Lab PPLG 1 Putra',
                    'afternoon_unit' => 'Unit SMK Putri',
                    'afternoon_time' => '10:30 - 12:30 WIB',
                    'afternoon_subject' => 'Review Proyek UKK Web (XII PPLG 2)',
                    'afternoon_room' => 'Lab Komputer Putri',
                    'notes' => 'Evaluasi tap RFID dihitung terpisah antara Gate Utama Putra dan Gate Utama Putri.',
                ],
            );
        }

        if ($budi) {
            TeacherUnitAssignment::query()->updateOrCreate(
                ['person_id' => $budi->id],
                [
                    'placement_label' => 'Lintas Unit Pa/Pi',
                    'morning_unit' => 'Unit SMK Putra',
                    'morning_time' => '07:30 - 09:45 WIB',
                    'morning_subject' => 'Dasar Pemrograman & Logika Gim (XI PPLG 1)',
                    'morning_room' => 'Lab Coding Putra',
                    'afternoon_unit' => 'Unit SMK Putri',
                    'afternoon_time' => '11:00 - 12:30 WIB',
                    'afternoon_subject' => 'Klinik Logika Pemrograman (XI PPLG 2)',
                    'afternoon_room' => 'Lab Multimedia Putri',
                    'notes' => 'Wajib tap keluar pada Gate Putra sebelum sesi siang di Unit Putri.',
                ],
            );
        }

        if ($siti) {
            TeacherUnitAssignment::query()->updateOrCreate(
                ['person_id' => $siti->id],
                [
                    'placement_label' => 'Lintas Unit Pa/Pi',
                    'morning_unit' => 'Unit SMK Putri',
                    'morning_time' => '07:30 - 09:50 WIB',
                    'morning_subject' => 'Basis Data, API & Pemodelan Gim (X PPLG 2)',
                    'morning_room' => 'Lab Komputer Putri',
                    'afternoon_unit' => 'Unit SMK Putra',
                    'afternoon_time' => '10:30 - 12:00 WIB',
                    'afternoon_subject' => 'Asistensi Basis Data (X PPLG 1)',
                    'afternoon_room' => 'Lab PPLG 2 Putra',
                    'notes' => 'Jadwal lintas unit terintegrasi dengan jadwal KBM mingguan.',
                ],
            );
        }

        // Seed HomeroomAssignment rows aligned with existing SchoolClasses
        $classes = SchoolClass::query()->where('academic_year_id', $activeYearId)->get();
        $counselorPutra = $teacherPersons['Ilham Wahyudi, S.Psi.'] ?? $ahmad;
        $counselorPutri = $teacherPersons['Fatimah Azzahra, S.Psi.'] ?? $teacherPersons['Dewi Sartika, S.Sn.'] ?? $ahmad;

        foreach ($classes as $idx => $schoolClass) {
            if (HomeroomAssignment::query()->where('academic_year_id', $activeYearId)->where('class_id', $schoolClass->id)->where('is_active', true)->exists()) {
                continue;
            }

            $homeroom = $teacherPersons[$schoolClass->homeroom_teacher_name]
                ?? ($schoolClass->campus_unit === 'Putri' ? ($teacherPersons['Dewi Sartika, S.Sn.'] ?? $ahmad) : $ahmad);
            $counselor = $schoolClass->campus_unit === 'Putri' ? $counselorPutri : $counselorPutra;

            if ($homeroom && $counselor) {
                HomeroomAssignment::query()->create([
                    'assignment_uuid' => (string) Str::uuid(),
                    'class_id' => $schoolClass->id,
                    'academic_year_id' => $activeYearId,
                    'homeroom_person_id' => $homeroom->id,
                    'counselor_person_id' => $counselor->id,
                    'sk_number' => 'SK/WK/2026/'.str_pad((string) ($idx + 1), 3, '0', STR_PAD_LEFT),
                    'start_date' => '2026-07-13',
                    'is_active' => true,
                    'notes' => 'Penetapan Wali Kelas dan Konselor BK Tahun Ajaran Aktif.',
                ]);
            }
        }
    }
}
