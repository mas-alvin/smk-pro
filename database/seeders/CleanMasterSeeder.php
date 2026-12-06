<?php

namespace Database\Seeders;

use App\Models\AcademicSchedule;
use App\Models\AcademicYear;
use App\Models\AchievementCategory;
use App\Models\AttendanceDevice;
use App\Models\AttendanceRule;
use App\Models\CardTemplate;
use App\Models\ClassStudent;
use App\Models\Dormitory;
use App\Models\HomeroomAssignment;
use App\Models\Major;
use App\Models\PermissionType;
use App\Models\Person;
use App\Models\PersonCredential;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\StaffProfile;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\User;
use App\Models\ViolationCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CleanMasterSeeder extends Seeder
{
    public function run(): void
    {
        // 1. User Admin Utama
        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@smkpro.sch.id'],
            [
                'name' => 'Super Admin',
                'password' => bcrypt('password'),
            ],
        );

        // 2. Tahun Ajaran (Hanya 2026/2027 Ganjil - Simulasi)
        $currYear = AcademicYear::query()->firstOrCreate(
            ['name' => '2026/2027'],
            [
                'uuid' => (string) Str::uuid(),
                'start_date' => '2026-07-13',
                'end_date' => '2027-06-19',
                'is_active' => true,
                'status' => 'ACTIVE',
                'notes' => 'Tahun ajaran berjalan saat ini (simulasi semester Ganjil).',
            ],
        );

        // Semester GANJIL 2026/2027 (aktif)
        Semester::query()->firstOrCreate(
            ['academic_year_id' => $currYear->id, 'name' => 'GANJIL'],
            [
                'start_date' => $currYear->start_date,
                'end_date' => substr((string) $currYear->start_date, 0, 4).'-12-20',
                'is_active' => true,
            ],
        );

        // Semester GENAP 2026/2027 (disiapkan non-aktif, tanpa data simulasi)
        Semester::query()->firstOrCreate(
            ['academic_year_id' => $currYear->id, 'name' => 'GENAP'],
            [
                'start_date' => substr((string) $currYear->end_date, 0, 4).'-01-05',
                'end_date' => $currYear->end_date,
                'is_active' => false,
            ],
        );

        // 3. Dua Jurusan: PPLG (Putra & Putri) dan TBS (Putri)
        $pplg = Major::query()->firstOrCreate(
            ['code' => 'PPLG'],
            [
                'uuid' => (string) Str::uuid(),
                'name' => 'Pengembangan Perangkat Lunak & Gim',
                'campus_scope' => 'Putra & Putri',
                'head_name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'status' => 'ACTIVE',
            ],
        );

        $tbs = Major::query()->firstOrCreate(
            ['code' => 'TBS'],
            [
                'uuid' => (string) Str::uuid(),
                'name' => 'Tata Busana',
                'campus_scope' => 'Putri',
                'head_name' => 'Dewi Sartika, S.Sn.',
                'status' => 'ACTIVE',
            ],
        );

        // 4. Guru (terdaftar di tahun ajaran sekarang)
        $teacherDefs = [
            ['Ahmad Fauzi, S.Kom., M.T.', 'L', 'Putra', 'Pemrograman Web & Basis Data'],
            ['Budi Santoso, S.T.', 'L', 'Putra', 'Pemrograman Gim & Mobile'],
            ['Hendra Wijaya, S.Pd.', 'L', 'Putra', 'Matematika Terapan'],
            ['M. Arif Rahman, S.Ag.', 'L', 'Putra', 'Pendidikan Agama Islam'],
            ['Rizky Pratama, S.Kom.', 'L', 'Putra', 'Jaringan & Cloud Computing'],
            ['Dedi Kurniawan, S.Pd.', 'L', 'Putra', 'Bahasa Indonesia'],
            ['Fajar Nugroho, S.Pd.', 'L', 'Putra', 'Pendidikan Jasmani'],
            ['Imam Syafi\'i, S.Pd.', 'L', 'Putra', 'Bahasa Inggris'],
            ['Siti Nurhaliza, S.Pd.', 'P', 'Putri', 'Bahasa Inggris'],
            ['Dewi Sartika, S.Sn.', 'P', 'Putri', 'Desain Busana & Pola'],
            ['Rina Wulandari, S.Kom.', 'P', 'Putri', 'Pemrograman Berorientasi Objek'],
            ['Nurul Hidayah, S.Pd.', 'P', 'Putri', 'Matematika Terapan'],
            ['Fatimah Az-Zahra, S.Pd.I.', 'P', 'Putri', 'Pendidikan Agama Islam'],
            ['Kartika Sari, S.Sn.', 'P', 'Putri', 'Teknologi Menjahit & Tekstil'],
            ['Lestari Putri, S.Pd.', 'P', 'Putri', 'Bahasa Indonesia'],
            ['Ayu Permatasari, S.Kom.', 'P', 'Putri', 'Desain Antarmuka UI/UX'],
            ['Maya Puspita, S.Pd.', 'P', 'Putri', 'PKK & Kewirausahaan'],
            ['Ustadz Hanif, S.Psi.', 'L', 'Putra', 'Bimbingan Konseling'],
        ];

        $teacherCities = ['Surabaya', 'Malang', 'Sidoarjo', 'Gresik', 'Pasuruan', 'Mojokerto', 'Jombang', 'Kediri'];
        $teacherStreets = [
            'Jl. Ahmad Yani No. 12',
            'Jl. Diponegoro No. 45',
            'Jl. Sudirman No. 88',
            'Jl. Merdeka Selatan No. 19',
            'Jl. KH. Hasyim Asy\'ari No. 7',
            'Jl. Sunan Ampel No. 23',
        ];

        $teachers = [];
        foreach ($teacherDefs as $idx => [$name, $gender, $campus, $subject]) {
            $unitUuid = $campus === 'Putra' ? '11111111-1111-4111-8111-111111111101' : '22222222-2222-4222-8222-222222222202';
            $nip = '1988'.str_pad((string) ($idx + 101), 14, '0', STR_PAD_LEFT);
            $city = $teacherCities[$idx % count($teacherCities)];
            $street = $teacherStreets[$idx % count($teacherStreets)];
            $birthYear = 1982 + ($idx % 12);
            $birthMonth = str_pad((string) (($idx % 12) + 1), 2, '0', STR_PAD_LEFT);
            $birthDay = str_pad((string) (($idx % 25) + 1), 2, '0', STR_PAD_LEFT);
            $phone = '0813'.str_pad((string) (50000000 + $idx), 8, '0', STR_PAD_LEFT);
            $ssoSlug = Str::slug(explode(',', $name)[0], '.');

            $person = Person::query()->firstOrCreate(
                ['identity_number' => $nip],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $unitUuid,
                    'unit_code' => $campus === 'Putra' ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                    'unit_placement' => $campus,
                    'person_type' => 'TEACHER',
                    'full_name' => $name,
                    'gender' => $gender,
                    'guardian_phone' => $phone,
                    'status' => 'ACTIVE',
                ],
            );
            TeacherProfile::query()->updateOrCreate(
                ['person_id' => $person->id],
                [
                    'teacher_category' => 'GURU_TETAP',
                    'main_subject' => $subject,
                    'role_title' => 'Guru Pengampu',
                    'phone' => $phone,
                    'education' => str_contains($name, 'M.T.') ? 'S2 Teknik Informatika' : 'S1 Pendidikan / Kejuruan',
                    'employment_status' => 'GTY',
                    'join_year' => '2024',
                    'birth_place' => $city,
                    'birth_date' => "{$birthYear}-{$birthMonth}-{$birthDay}",
                    'address' => "{$street}, {$city}, Jawa Timur",
                    'sso_account' => "{$ssoSlug}@smkpro.sch.id",
                    'cross_campus' => false,
                ],
            );
            PersonCredential::query()->firstOrCreate(
                ['person_id' => $person->id, 'credential_type' => 'RFID'],
                [
                    'credential_value' => 'RFID-GRU-'.str_pad((string) ($idx + 1), 4, '0', STR_PAD_LEFT),
                    'is_active' => true,
                    'status' => 'ACTIVE',
                    'issued_at' => now(),
                ],
            );
            $teachers[] = $person;
        }

        // Pengurus / Staf
        $staffDefs = [
            ['H. Mulyadi, S.E.', 'L', 'Putra', 'Kepala Tata Usaha'],
            ['Siti Aminah, A.Md.', 'P', 'Putri', 'Staf Administrasi & Keuangan'],
        ];
        foreach ($staffDefs as $idx => [$name, $gender, $campus, $roleTitle]) {
            $unitUuid = $campus === 'Putra' ? '11111111-1111-4111-8111-111111111101' : '22222222-2222-4222-8222-222222222202';
            $person = Person::query()->firstOrCreate(
                ['identity_number' => 'STF-2026-0'.($idx + 1)],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => $unitUuid,
                    'unit_code' => $campus === 'Putra' ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                    'unit_placement' => $campus,
                    'person_type' => 'STAFF',
                    'full_name' => $name,
                    'gender' => $gender,
                    'status' => 'ACTIVE',
                ],
            );
            StaffProfile::query()->firstOrCreate(
                ['person_id' => $person->id],
                [
                    'position_title' => $roleTitle,
                    'work_unit' => 'Tata Usaha',
                    'campus_location' => $campus,
                    'duty_status' => 'ACTIVE',
                ],
            );
        }

        // 5. Mata Pelajaran
        $subjectDefs = [
            ['UMM-PAI', 'Pendidikan Agama & Budi Pekerti', null, 'UMUM', 3, 'M. Arif Rahman, S.Ag.'],
            ['UMM-BIND', 'Bahasa Indonesia', null, 'UMUM', 3, 'Dedi Kurniawan, S.Pd.'],
            ['UMM-BING', 'Bahasa Inggris', null, 'UMUM', 3, 'Siti Nurhaliza, S.Pd.'],
            ['UMM-MTK', 'Matematika Terapan', null, 'UMUM', 4, 'Hendra Wijaya, S.Pd.'],
            ['UMM-PJOK', 'Pendidikan Jasmani & Olahraga', null, 'UMUM', 2, 'Fajar Nugroho, S.Pd.'],
            ['UMM-PKK', 'Projek Kreatif & Kewirausahaan', null, 'UMUM', 3, 'Maya Puspita, S.Pd.'],
            ['PPLG-WEB', 'Pemrograman Web & API', $pplg->id, 'KEJURUAN', 6, 'Ahmad Fauzi, S.Kom., M.T.'],
            ['PPLG-PBO', 'Pemrograman Berorientasi Objek', $pplg->id, 'KEJURUAN', 4, 'Rina Wulandari, S.Kom.'],
            ['PPLG-DB', 'Basis Data & SQL', $pplg->id, 'KEJURUAN', 4, 'Ahmad Fauzi, S.Kom., M.T.'],
            ['PPLG-GIM', 'Pengembangan Gim & Mobile', $pplg->id, 'KEJURUAN', 4, 'Budi Santoso, S.T.'],
            ['PPLG-UIUX', 'Desain Antarmuka UI/UX', $pplg->id, 'KEJURUAN', 3, 'Ayu Permatasari, S.Kom.'],
            ['PPLG-CLD', 'Infrastruktur Cloud & DevOps', $pplg->id, 'KEJURUAN', 3, 'Rizky Pratama, S.Kom.'],
            ['TBS-POLA', 'Pembuatan Pola & Desain Busana', $tbs->id, 'KEJURUAN', 6, 'Dewi Sartika, S.Sn.'],
            ['TBS-JAHIT', 'Teknologi Menjahit Industri', $tbs->id, 'KEJURUAN', 6, 'Kartika Sari, S.Sn.'],
            ['TBS-TEKSTIL', 'Pengetahuan Bahan Tekstil', $tbs->id, 'KEJURUAN', 4, 'Kartika Sari, S.Sn.'],
            ['TBS-BUTIK', 'Produksi Busana Butik & Kebaya', $tbs->id, 'KEJURUAN', 4, 'Dewi Sartika, S.Sn.'],
        ];

        $subjects = [];
        foreach ($subjectDefs as [$code, $name, $majorId, $type, $hours, $lead]) {
            $subjects[$code] = Subject::query()->firstOrCreate(
                ['subject_code' => $code],
                [
                    'subject_name' => $name,
                    'major_id' => $majorId,
                    'subject_type' => $type,
                    'weekly_hours' => $hours,
                    'lead_teacher_name' => $lead,
                    'status' => 'ACTIVE',
                ],
            );
        }

        // 6. Rombel & Siswa (PPLG Putra 1-3, PPLG Putri 1-3, TBS Putri 1-3)
        $classSpecs = [
            ['PPLG-PA-10', 'X PPLG Putra', 10, 'Putra', $pplg->id, 27],
            ['PPLG-PA-11', 'XI PPLG Putra', 11, 'Putra', $pplg->id, 26],
            ['PPLG-PA-12', 'XII PPLG Putra', 12, 'Putra', $pplg->id, 28],
            ['PPLG-PI-10', 'X PPLG Putri', 10, 'Putri', $pplg->id, 27],
            ['PPLG-PI-11', 'XI PPLG Putri', 11, 'Putri', $pplg->id, 26],
            ['PPLG-PI-12', 'XII PPLG Putri', 12, 'Putri', $pplg->id, 28],
            ['TBS-PI-10', 'X TBS Putri', 10, 'Putri', $tbs->id, 26],
            ['TBS-PI-11', 'XI TBS Putri', 11, 'Putri', $tbs->id, 27],
            ['TBS-PI-12', 'XII TBS Putri', 12, 'Putri', $tbs->id, 25],
        ];

        $maleNames = ['Ahmad', 'Randi', 'Faris', 'Bagus', 'Ilham', 'Zaky', 'Rizki', 'Fajar', 'Dimas', 'Reza', 'Hafiz', 'Arif', 'Naufal', 'Bayu', 'Dani'];
        $femaleNames = ['Aisyah', 'Salsa', 'Siti', 'Putri', 'Dewi', 'Nadia', 'Zahra', 'Fitri', 'Kartika', 'Rahma', 'Indah', 'Lestari', 'Maya', 'Nisa', 'Rina'];
        $lastNames = ['Pratama', 'Hidayatullah', 'Saputra', 'Ramadhani', 'Azzahra', 'Setiawan', 'Fauzan', 'Kurniawan', 'Nugroho', 'Salsabila'];

        $counselor = $teachers[count($teachers) - 1];
        $currClasses = [];

        foreach ([$currYear] as $yearObj) {  // HANYA 2026/2027 GANJIL
            $yearPrefix = '26';
            $isCurr = true;

            foreach ($classSpecs as $cIdx => [$codeSuffix, $className, $grade, $campus, $majorId, $studentCount]) {
                $teacher = $teachers[$cIdx % (count($teachers) - 1)];
                $fullClassCode = "{$yearPrefix}-{$codeSuffix}";
                $fullClassName = $isCurr ? $className : "$className ({$yearObj->name})";

                $schoolClass = SchoolClass::query()->firstOrCreate(
                    ['class_code' => $fullClassCode],
                    [
                        'class_uuid' => (string) Str::uuid(),
                        'academic_year_id' => $yearObj->id,
                        'major_id' => $majorId,
                        'class_name' => $fullClassName,
                        'grade_level' => $grade,
                        'campus_unit' => $campus,
                        'homeroom_teacher_name' => $teacher->full_name,
                        'capacity' => 30,
                        'students_count' => $studentCount,
                        'status' => $isCurr ? 'ACTIVE' : 'ARCHIVED',
                    ],
                );

                // Plotting Wali Kelas (diperbolehkan)
                HomeroomAssignment::query()->firstOrCreate(
                    ['class_id' => $schoolClass->id, 'academic_year_id' => $yearObj->id],
                    [
                        'assignment_uuid' => (string) Str::uuid(),
                        'homeroom_person_id' => $teacher->id,
                        'counselor_person_id' => $counselor->id,
                        'sk_number' => "SK-WK/{$yearPrefix}/0".($cIdx + 1),
                        'start_date' => $yearObj->start_date,
                        'end_date' => $yearObj->end_date,
                        'is_active' => $isCurr,
                    ],
                );

                if ($isCurr) {
                    $currClasses[$codeSuffix] = $schoolClass;
                }

                $existingCount = ClassStudent::query()->where('class_id', $schoolClass->id)->count();
                if ($existingCount === 0) {
                    $unitUuid = $campus === 'Putra' ? '11111111-1111-4111-8111-111111111101' : '22222222-2222-4222-8222-222222222202';
                    $firstPool = $campus === 'Putra' ? $maleNames : $femaleNames;

                    for ($s = 1; $s <= $studentCount; $s++) {
                        $nisn = "00{$yearPrefix}".str_pad((string) ($cIdx + 1), 2, '0', STR_PAD_LEFT).str_pad((string) $s, 4, '0', STR_PAD_LEFT);
                        $fullName = $firstPool[($s + $cIdx) % count($firstPool)].' '.$lastNames[($s * 3 + $cIdx) % count($lastNames)].' '.$s;
                        $birthCities = ['Surabaya', 'Sidoarjo', 'Malang', 'Pasuruan', 'Gresik', 'Lamongan', 'Mojokerto', 'Kediri', 'Blitar', 'Jember'];
                        $guardianJobs = ['Wiraswasta', 'Guru', 'Pegawai Swasta', 'Petani', 'Pedagang', 'ASN / PNS'];
                        $city = $birthCities[($s + $cIdx) % count($birthCities)];
                        $birthYear = 2008 + (12 - $grade);
                        $birthMonth = str_pad((string) ((($s + $cIdx) % 12) + 1), 2, '0', STR_PAD_LEFT);
                        $birthDay = str_pad((string) ((($s * 2) % 28) + 1), 2, '0', STR_PAD_LEFT);
                        $studentPhone = '0857'.str_pad((string) ($cIdx * 1000 + $s), 8, '0', STR_PAD_LEFT);

                        $student = Person::query()->create([
                            'central_user_uuid' => (string) Str::uuid(),
                            'educational_unit_uuid' => $unitUuid,
                            'unit_code' => $campus === 'Putra' ? 'UNIT-SMK-PA' : 'UNIT-SMK-PI',
                            'unit_placement' => $campus,
                            'person_type' => 'STUDENT',
                            'full_name' => $fullName,
                            'gender' => $campus === 'Putra' ? 'L' : 'P',
                            'identity_number' => $nisn,
                            'guardian_phone' => '0812'.str_pad((string) ($cIdx * 100 + $s), 8, '0', STR_PAD_LEFT),
                            'status' => $isCurr ? 'ACTIVE' : 'GRADUATED',
                        ]);

                        StudentProfile::query()->create([
                            'person_id' => $student->id,
                            'birth_place' => $city,
                            'birth_date' => "{$birthYear}-{$birthMonth}-{$birthDay}",
                            'religion' => 'Islam',
                            'phone' => $studentPhone,
                            'address' => 'Jl. Pesantren No. '.(($s % 40) + 1).", Kel. Sumberrejo, {$city}, Jawa Timur",
                            'entry_year' => '20'.$yearPrefix,
                            'guardian_name' => 'Bpk/Ibu '.$lastNames[($s * 3 + $cIdx) % count($lastNames)],
                            'guardian_relation' => 'Orang Tua',
                            'guardian_job' => $guardianJobs[($s + $cIdx) % count($guardianJobs)],
                            'sso_account' => strtolower(str_replace(' ', '.', $fullName)).'@siswa.smkpro.sch.id',
                        ]);

                        PersonCredential::query()->create([
                            'person_id' => $student->id,
                            'credential_type' => 'RFID',
                            'credential_value' => "RFID-SIS-{$nisn}",
                            'is_active' => true,
                            'status' => 'ACTIVE',
                            'issued_at' => now(),
                        ]);

                        ClassStudent::query()->create([
                            'class_id' => $schoolClass->id,
                            'person_id' => $student->id,
                            'academic_year_id' => $yearObj->id,
                            'enrollment_status' => $isCurr ? 'ACTIVE' : 'COMPLETED',
                            'start_date' => $yearObj->start_date,
                        ]);
                    }
                }
            }
        }

        // 7. Jadwal KBM Harian (Tanpa Bentrok Guru, Rombel, Maupun Ruangan) — Lengkap Putra & Putri Semua Hari
        if (AcademicSchedule::query()->count() === 0) {
            $days = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];
            $slots = [
                ['JP1', '07:30 - 08:40'],
                ['JP2', '08:40 - 09:50'],
                ['JP3', '10:10 - 11:15'],
            ];

            $classKeys = array_keys($currClasses);
            $pplgCodes = ['PPLG-WEB', 'PPLG-PBO', 'PPLG-DB', 'PPLG-GIM', 'PPLG-UIUX', 'PPLG-CLD', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PJOK', 'UMM-PKK'];
            $tbsCodes = ['TBS-POLA', 'TBS-JAHIT', 'TBS-TEKSTIL', 'TBS-BUTIK', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PKK'];

            foreach ($days as $dIdx => $day) {
                foreach ($slots as $sIdx => [$jpSlot, $timeRange]) {
                    foreach ($classKeys as $rIdx => $cKey) {
                        $schoolClass = $currClasses[$cKey];
                        $isTbs = str_starts_with($cKey, 'TBS');
                        $pool = $isTbs ? $tbsCodes : $pplgCodes;
                        $subCode = $pool[($dIdx * 3 + $sIdx + $rIdx) % count($pool)];
                        $subject = $subjects[$subCode];

                        // Pastikan guru unik pada slot (day, jpSlot) dengan offset rIdx
                        $teacher = $teachers[($rIdx + $dIdx * 3 + $sIdx) % count($teachers)];

                        AcademicSchedule::query()->create([
                            'schedule_uuid' => (string) Str::uuid(),
                            'academic_year_id' => $currYear->id,
                            'class_id' => $schoolClass->id,
                            'subject_id' => $subject->id,
                            'teacher_name' => $teacher->full_name,
                            'campus_unit' => $schoolClass->campus_unit,
                            'day_name' => $day,
                            'jp_slot' => $jpSlot,
                            'time_range' => $timeRange,
                            'jp_count' => 2,
                            'category' => $subject->subject_type,
                            'room_name' => "R. {$schoolClass->class_name}",
                        ]);
                    }
                }
            }
        }

        // 8. Master Data Pendukung Non-Transaksi
        AttendanceDevice::query()->firstOrCreate(
            ['device_code' => 'GATE-PA-01'],
            [
                'educational_unit_uuid' => '11111111-1111-4111-8111-111111111101',
                'device_name' => 'Gerbang Utama Putra #01',
                'device_type' => 'RFID_GATE',
                'device_token_hash' => hash('sha256', 'GATE-PA-01'),
                'location_description' => 'Kampus Putra',
                'status' => 'ACTIVE',
            ],
        );

        AttendanceDevice::query()->firstOrCreate(
            ['device_code' => 'GATE-PI-01'],
            [
                'educational_unit_uuid' => '22222222-2222-4222-8222-222222222202',
                'device_name' => 'Gerbang Utama Putri #01',
                'device_type' => 'RFID_GATE',
                'device_token_hash' => hash('sha256', 'GATE-PI-01'),
                'location_description' => 'Kampus Putri',
                'status' => 'ACTIVE',
            ],
        );

        AttendanceRule::query()->firstOrCreate(
            ['rule_code' => 'RULE-STUDENT-DEFAULT'],
            [
                'person_type' => 'STUDENT',
                'min_check_in' => '06:30:00',
                'on_time_end' => '07:00:00',
                'max_check_in' => '07:30:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '17:30:00',
                'night_curfew' => '21:00:00',
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        AttendanceRule::query()->firstOrCreate(
            ['rule_code' => 'RULE-TEACHER-DEFAULT'],
            [
                'person_type' => 'TEACHER',
                'min_check_in' => '06:15:00',
                'on_time_end' => '07:00:00',
                'max_check_in' => '08:00:00',
                'min_check_out' => '15:00:00',
                'max_check_out' => '18:00:00',
                'night_curfew' => null,
                'debounce_seconds' => 15,
                'status' => 'ACTIVE',
            ],
        );

        PermissionType::query()->firstOrCreate(
            ['code' => 'IZIN-SAKIT'],
            ['name' => 'Izin Sakit', 'attendance_impact' => 'SICK', 'requires_attachment' => true, 'is_active' => true],
        );
        PermissionType::query()->firstOrCreate(
            ['code' => 'IZIN-LOMBA'],
            ['name' => 'Dispensasi Lomba / Dinas', 'attendance_impact' => 'OFFICIAL_DUTY', 'requires_attachment' => true, 'is_active' => true],
        );

        AchievementCategory::query()->firstOrCreate(
            ['name' => 'Juara Lomba LKS / Olimpiade'],
            ['level' => 'Provinsi / Nasional', 'default_points' => 50, 'description' => 'Prestasi akademik dan kejuruan tingkat provinsi/nasional.'],
        );

        ViolationCategory::query()->firstOrCreate(
            ['name' => 'Terlambat Masuk Sekolah'],
            ['severity' => 'Ringan', 'default_points' => 10, 'default_sanction' => 'Teguran lisan dan pembinaan pagi.'],
        );

        Dormitory::query()->firstOrCreate(
            ['code' => 'ASR-PA-01'],
            ['building' => 'Gedung Al-Fatih', 'room_name' => 'Kamar 101', 'campus' => 'Putra', 'capacity' => 25, 'occupied' => 0, 'supervisor' => 'Ustadz Hanif'],
        );

        // 9. Template Kartu Default (Portrait & Landscape)
        CardTemplate::query()->firstOrCreate(
            ['name' => 'Template Kartu Pelajar Landscape 2026'],
            [
                'orientation' => 'LANDSCAPE',
                'target_type' => 'STUDENT',
                'layout_config_json' => [
                    'photo' => ['label' => 'Foto Profil', 'x' => 7, 'y' => 26, 'fontSize' => 12, 'color' => '#0f172a', 'visible' => true, 'sample' => 'FOTO'],
                    'full_name' => ['label' => 'Nama Lengkap', 'x' => 35, 'y' => 28, 'fontSize' => 15, 'color' => '#0f172a', 'visible' => true, 'sample' => 'Ahmad Raziqin'],
                    'identity_number' => ['label' => 'NIS / NIP', 'x' => 35, 'y' => 42, 'fontSize' => 11, 'color' => '#334155', 'visible' => true, 'sample' => 'NIS 2026001'],
                    'class_or_unit' => ['label' => 'Kelas / Unit', 'x' => 35, 'y' => 54, 'fontSize' => 11, 'color' => '#047857', 'visible' => true, 'sample' => 'XII PPLG Putra'],
                    'rfid_uid' => ['label' => 'UID Kartu RFID', 'x' => 35, 'y' => 68, 'fontSize' => 10, 'color' => '#475569', 'visible' => true, 'sample' => 'RFID-SMK-001'],
                    'qr_code' => ['label' => 'QR Code', 'x' => 78, 'y' => 58, 'fontSize' => 10, 'color' => '#0f172a', 'visible' => true, 'sample' => 'QR'],
                ],
                'is_active' => true,
                'notes' => 'Template standar kartu pelajar orientasi mendatar.',
            ],
        );

        CardTemplate::query()->firstOrCreate(
            ['name' => 'Template Kartu Pelajar Portrait 2026'],
            [
                'orientation' => 'PORTRAIT',
                'target_type' => 'STUDENT',
                'layout_config_json' => [
                    'photo' => ['label' => 'Foto Profil', 'x' => 30, 'y' => 20, 'fontSize' => 12, 'color' => '#0f172a', 'visible' => true, 'sample' => 'FOTO'],
                    'full_name' => ['label' => 'Nama Lengkap', 'x' => 12, 'y' => 56, 'fontSize' => 14, 'color' => '#0f172a', 'visible' => true, 'sample' => 'Ahmad Raziqin'],
                    'identity_number' => ['label' => 'NIS / NIP', 'x' => 12, 'y' => 65, 'fontSize' => 11, 'color' => '#334155', 'visible' => true, 'sample' => 'NIS 2026001'],
                    'class_or_unit' => ['label' => 'Kelas / Unit', 'x' => 12, 'y' => 73, 'fontSize' => 11, 'color' => '#047857', 'visible' => true, 'sample' => 'XII PPLG Putra'],
                    'rfid_uid' => ['label' => 'UID Kartu RFID', 'x' => 12, 'y' => 82, 'fontSize' => 10, 'color' => '#475569', 'visible' => true, 'sample' => 'RFID-SMK-001'],
                    'qr_code' => ['label' => 'QR Code', 'x' => 70, 'y' => 76, 'fontSize' => 10, 'color' => '#0f172a', 'visible' => true, 'sample' => 'QR'],
                ],
                'is_active' => false,
                'notes' => 'Template kartu pelajar orientasi tegak.',
            ],
        );

        // 10. Daftarkan Semua Menu & Fitur ke RBAC Permissions
        $allMenuPermissions = [
            'dashboard.view',
            'akademik.tahun_ajaran.manage',
            'akademik.jurusan.manage',
            'akademik.rombel.manage',
            'akademik.mapel.manage',
            'akademik.jadwal.manage',
            'akademik.kalender.manage',
            'akademik.kenaikan.manage',
            'civitas.siswa.manage',
            'civitas.rfid.manage',
            'civitas.mutasi.manage',
            'civitas.guru.manage',
            'civitas.penugasan.manage',
            'civitas.wali_bk.manage',
            'civitas.staf.manage',
            'kesiswaan.perizinan.manage',
            'kesiswaan.perizinan_jenis.manage',
            'kesiswaan.prestasi.manage',
            'kesiswaan.pelanggaran.manage',
            'kesiswaan.takzir.manage',
            'kesiswaan.persetujuan_bk.manage',
            'kesiswaan.asrama.manage',
            'presensi.monitoring.view',
            'presensi.rekap_bk.manage',
            'presensi.siswa.manage',
            'presensi.guru.manage',
            'presensi.mapel.manage',
            'presensi.rfid.manage',
            'presensi.gate.manage',
            'presensi.otomatis.manage',
            'presensi.jadwal.manage',
            'presensi.notifikasi.manage',
            'pengaturan.lembaga.manage',
            'pengaturan.satelit.manage',
            'pengaturan.rbac.manage',
            'pengaturan.kartu.manage',
            'pengaturan.setting.manage',
        ];

        $superRole = RbacRole::query()->updateOrCreate(
            ['role_code' => 'SUPER_ADMIN'],
            [
                'role_name' => 'Administrator Pusat',
                'scope_label' => 'Global Semua Unit',
                'permissions_json' => $allMenuPermissions,
                'description' => 'Akses penuh seluruh menu, fitur, dan pengaturan sistem.',
            ],
        );

        RbacRole::query()->updateOrCreate(
            ['role_code' => 'WAKA_KESISWAAN'],
            [
                'role_name' => 'Waka Kesiswaan & BK',
                'scope_label' => 'Kesiswaan & Presensi',
                'permissions_json' => [
                    'dashboard.view',
                    'kesiswaan.perizinan.manage',
                    'kesiswaan.perizinan_jenis.manage',
                    'kesiswaan.prestasi.manage',
                    'kesiswaan.pelanggaran.manage',
                    'kesiswaan.takzir.manage',
                    'kesiswaan.persetujuan_bk.manage',
                    'kesiswaan.asrama.manage',
                    'presensi.monitoring.view',
                    'presensi.rekap_bk.manage',
                    'presensi.siswa.manage',
                    'presensi.notifikasi.manage',
                ],
                'description' => 'Mengelola perizinan, poin prestasi/pelanggaran, takzir, asrama, dan rekap BK.',
            ],
        );

        RbacRole::query()->updateOrCreate(
            ['role_code' => 'GURU_PENGAMPU'],
            [
                'role_name' => 'Guru Mata Pelajaran & Wali Kelas',
                'scope_label' => 'Akademik & Jurnal Mapel',
                'permissions_json' => [
                    'dashboard.view',
                    'akademik.jadwal.manage',
                    'akademik.kalender.manage',
                    'civitas.wali_bk.manage',
                    'presensi.mapel.manage',
                    'presensi.siswa.manage',
                ],
                'description' => 'Mengisi jurnal pertemuan, presensi mapel, dan melihat jadwal serta rombel perwalian.',
            ],
        );

        RbacUserRole::query()->firstOrCreate(
            ['user_id' => $admin->id, 'rbac_role_id' => $superRole->id],
            ['unit_scope' => 'Semua Unit', 'status' => 'ACTIVE'],
        );
    }
}
