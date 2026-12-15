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
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SchoolClass;
use App\Models\Semester;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\User;
use App\Models\ViolationCategory;
use App\Services\DatacenterSyncService;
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

        // 4. Mata Pelajaran
        $subjectDefs = [
            ['UMM-PAI', 'Pendidikan Agama & Budi Pekerti', null, 'UMUM', 3, 'Guru PAI'],
            ['UMM-BIND', 'Bahasa Indonesia', null, 'UMUM', 3, 'Guru Bahasa Indonesia'],
            ['UMM-BING', 'Bahasa Inggris', null, 'UMUM', 3, 'Guru Bahasa Inggris'],
            ['UMM-MTK', 'Matematika Terapan', null, 'UMUM', 4, 'Guru Matematika'],
            ['UMM-PJOK', 'Pendidikan Jasmani & Olahraga', null, 'UMUM', 2, 'Guru PJOK'],
            ['UMM-PKK', 'Projek Kreatif & Kewirausahaan', null, 'UMUM', 3, 'Guru PKK'],
            ['PPLG-WEB', 'Pemrograman Web & API', $pplg->id, 'KEJURUAN', 6, 'Guru Produktif RPL'],
            ['PPLG-PBO', 'Pemrograman Berorientasi Objek', $pplg->id, 'KEJURUAN', 4, 'Guru Produktif RPL'],
            ['PPLG-DB', 'Basis Data & SQL', $pplg->id, 'KEJURUAN', 4, 'Guru Produktif RPL'],
            ['PPLG-GIM', 'Pengembangan Gim & Mobile', $pplg->id, 'KEJURUAN', 4, 'Guru Produktif RPL'],
            ['PPLG-UIUX', 'Desain Antarmuka UI/UX', $pplg->id, 'KEJURUAN', 3, 'Guru Produktif RPL'],
            ['PPLG-CLD', 'Infrastruktur Cloud & DevOps', $pplg->id, 'KEJURUAN', 3, 'Guru Produktif RPL'],
            ['TBS-POLA', 'Pembuatan Pola & Desain Busana', $tbs->id, 'KEJURUAN', 6, 'Guru Produktif TBS'],
            ['TBS-JAHIT', 'Teknologi Menjahit Industri', $tbs->id, 'KEJURUAN', 6, 'Guru Produktif TBS'],
            ['TBS-TEKSTIL', 'Pengetahuan Bahan Tekstil', $tbs->id, 'KEJURUAN', 4, 'Guru Produktif TBS'],
            ['TBS-BUTIK', 'Produksi Busana Butik & Kebaya', $tbs->id, 'KEJURUAN', 4, 'Guru Produktif TBS'],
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

        // 5. Sinkronisasi Civitas (Siswa, Guru, Staf) & Rombel langsung dari Data Center Backoffice
        $syncResult = app(DatacenterSyncService::class)->syncAllFromDatacenter(pruneNonMatching: true);

        // Fallback minimal khusus environment PHPUnit terisolasi tanpa koneksi db_simponi
        if (! $syncResult['ok'] && app()->runningUnitTests()) {
            $testTeacher = Person::query()->firstOrCreate(
                ['identity_number' => 'TEST-GRU-001'],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => DatacenterSyncService::UNIT_UUID_PUTRA,
                    'unit_code' => 'UNIT-SMK-PA',
                    'unit_placement' => 'Putra',
                    'person_type' => 'TEACHER',
                    'full_name' => 'Guru Uji Terisolasi',
                    'gender' => 'L',
                    'guardian_phone' => '081300000001',
                    'status' => 'ACTIVE',
                ],
            );
            TeacherProfile::query()->firstOrCreate(
                ['person_id' => $testTeacher->id],
                [
                    'teacher_category' => 'Pendidik (Guru)',
                    'main_subject' => 'Rekayasa Perangkat Lunak',
                    'role_title' => 'Guru Mata Pelajaran',
                    'phone' => '081300000001',
                    'education' => 'S1',
                    'employment_status' => 'GTY',
                    'join_year' => '2024',
                    'birth_place' => 'Pamekasan',
                    'birth_date' => '1990-01-01',
                    'address' => 'Pamekasan, Jawa Timur',
                ],
            );

            $testClass = SchoolClass::query()->firstOrCreate(
                ['academic_year_id' => $currYear->id, 'campus_unit' => 'Putra', 'class_code' => 'X-RPL-A'],
                [
                    'class_uuid' => (string) Str::uuid(),
                    'major_id' => $pplg->id,
                    'class_name' => 'X RPL A',
                    'grade_level' => 'X',
                    'homeroom_teacher_name' => $testTeacher->full_name,
                    'capacity' => 36,
                    'students_count' => 1,
                    'status' => 'ACTIVE',
                ],
            );

            $testStudent = Person::query()->firstOrCreate(
                ['identity_number' => 'TEST-SIS-001'],
                [
                    'central_user_uuid' => (string) Str::uuid(),
                    'educational_unit_uuid' => DatacenterSyncService::UNIT_UUID_PUTRA,
                    'unit_code' => 'UNIT-SMK-PA',
                    'unit_placement' => 'Putra',
                    'person_type' => 'STUDENT',
                    'full_name' => 'Siswa Uji Terisolasi',
                    'gender' => 'L',
                    'guardian_phone' => '085200000001',
                    'status' => 'ACTIVE',
                ],
            );
            StudentProfile::query()->firstOrCreate(
                ['person_id' => $testStudent->id],
                [
                    'birth_place' => 'Pamekasan',
                    'birth_date' => '2009-01-01',
                    'religion' => 'Islam',
                    'phone' => '085200000001',
                    'address' => 'Pamekasan, Jawa Timur',
                    'entry_year' => '2026',
                ],
            );
            ClassStudent::query()->firstOrCreate(
                ['academic_year_id' => $currYear->id, 'class_id' => $testClass->id, 'person_id' => $testStudent->id],
                ['start_date' => $currYear->start_date, 'enrollment_status' => 'ACTIVE'],
            );
        }

        // 6. Plotting Wali Kelas & Jadwal KBM untuk kelas yang sudah tersinkronisasi
        $teachers = Person::query()->where('person_type', 'TEACHER')->orderBy('id')->get();
        $activeClasses = SchoolClass::query()
            ->where('academic_year_id', $currYear->id)
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        if ($teachers->isNotEmpty() && $activeClasses->isNotEmpty()) {
            $counselor = $teachers->last();

            foreach ($activeClasses as $cIdx => $schoolClass) {
                $teacher = $teachers[$cIdx % $teachers->count()];
                if ($schoolClass->homeroom_teacher_name === 'Belum Ditentukan') {
                    $schoolClass->update(['homeroom_teacher_name' => $teacher->full_name]);
                }

                HomeroomAssignment::query()->firstOrCreate(
                    ['class_id' => $schoolClass->id, 'academic_year_id' => $currYear->id],
                    [
                        'assignment_uuid' => (string) Str::uuid(),
                        'homeroom_person_id' => $teacher->id,
                        'counselor_person_id' => $counselor->id,
                        'sk_number' => 'SK-WK/26/0'.($cIdx + 1),
                        'start_date' => $currYear->start_date,
                        'end_date' => $currYear->end_date,
                        'is_active' => true,
                    ],
                );
            }

            if (AcademicSchedule::query()->count() === 0) {
                $days = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];
                $slots = [
                    ['JP1', '07:30 - 08:40'],
                    ['JP2', '08:40 - 09:50'],
                    ['JP3', '10:10 - 11:15'],
                ];

                $pplgCodes = ['PPLG-WEB', 'PPLG-PBO', 'PPLG-DB', 'PPLG-GIM', 'PPLG-UIUX', 'PPLG-CLD', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PJOK', 'UMM-PKK'];
                $tbsCodes = ['TBS-POLA', 'TBS-JAHIT', 'TBS-TEKSTIL', 'TBS-BUTIK', 'UMM-PAI', 'UMM-BIND', 'UMM-BING', 'UMM-MTK', 'UMM-PKK'];

                foreach ($days as $dIdx => $day) {
                    foreach ($slots as $sIdx => [$jpSlot, $timeRange]) {
                        foreach ($activeClasses as $rIdx => $schoolClass) {
                            $isTbs = str_contains(strtoupper($schoolClass->class_code), 'TBS');
                            $pool = $isTbs ? $tbsCodes : $pplgCodes;
                            $subCode = $pool[($dIdx * 3 + $sIdx + $rIdx) % count($pool)];
                            $subject = $subjects[$subCode];
                            $teacher = $teachers[($rIdx + $dIdx * 3 + $sIdx) % $teachers->count()];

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
