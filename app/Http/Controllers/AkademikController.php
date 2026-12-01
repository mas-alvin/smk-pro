<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;

class AkademikController extends Controller
{
    /**
     * Get shared common data for academic pages.
     *
     * @return array<string, mixed>
     */
    protected function getCommonData(): array
    {
        return [
            'activeYear' => [
                'name' => '2026/2027',
                'semester' => 'Ganjil',
                'status' => 'ACTIVE',
            ],
            'campuses' => [
                ['id' => 'all', 'name' => 'Semua Kampus'],
                ['id' => 'putra', 'name' => 'SMK Kampus Putra'],
                ['id' => 'putri', 'name' => 'SMK Kampus Putri'],
            ],
            'stats' => [
                'total_classes' => 18,
                'total_subjects' => 34,
                'active_teachers' => 28,
                'weekly_schedules' => 72,
            ],
            'classes' => [
                ['code' => 'X-RPL-1', 'name' => 'X RPL 1', 'campus' => 'Putra', 'homeroom' => 'Danang Prasetyo, M.Pd', 'students_count' => 32],
                ['code' => 'X-TKJ-1', 'name' => 'X TKJ 1', 'campus' => 'Putra', 'homeroom' => 'Wahyu Hidayat, S.Kom', 'students_count' => 30],
                ['code' => 'XI-RPL-1', 'name' => 'XI RPL 1', 'campus' => 'Putra', 'homeroom' => 'Siti Aminah, M.Kom', 'students_count' => 30],
                ['code' => 'XI-TKJ-2', 'name' => 'XI TKJ 2', 'campus' => 'Putra', 'homeroom' => 'Budi Santoso, S.T', 'students_count' => 28],
                ['code' => 'XII-RPL-1', 'name' => 'XII RPL 1', 'campus' => 'Putra', 'homeroom' => 'Ahmad Fauzi, S.Kom', 'students_count' => 32],
                ['code' => 'X-TB-1', 'name' => 'X Tata Busana 1', 'campus' => 'Putri', 'homeroom' => 'Nur Lailatul, S.Pd', 'students_count' => 26],
                ['code' => 'XI-TB-1', 'name' => 'XI Tata Busana 1', 'campus' => 'Putri', 'homeroom' => 'Fatimah Zahra, M.Pd', 'students_count' => 25],
            ],
            'subjects' => [
                ['code' => 'RPL-301', 'name' => 'Pemrograman Web & Perangkat Bergerak', 'type' => 'Kejuruan Produktif', 'hours' => 6, 'lead_teacher' => 'Ahmad Fauzi, S.Kom'],
                ['code' => 'RPL-202', 'name' => 'Basis Data & Pemodelan SQL', 'type' => 'Kejuruan Produktif', 'hours' => 4, 'lead_teacher' => 'Siti Aminah, M.Kom'],
                ['code' => 'TKJ-204', 'name' => 'Administrasi Sistem Jaringan', 'type' => 'Kejuruan Produktif', 'hours' => 6, 'lead_teacher' => 'Budi Santoso, S.T'],
                ['code' => 'TB-103', 'name' => 'Desain Busana & Kriya Tekstil', 'type' => 'Kejuruan Produktif', 'hours' => 6, 'lead_teacher' => 'Nur Lailatul, S.Pd'],
                ['code' => 'UMUM-01', 'name' => 'Bahasa Indonesia & Literasi Teknis', 'type' => 'Muatan Nasional', 'hours' => 3, 'lead_teacher' => 'Sri Wahyuni, S.Pd'],
                ['code' => 'UMUM-02', 'name' => 'Matematika Terapan & Logika Komputasi', 'type' => 'Muatan Nasional', 'hours' => 4, 'lead_teacher' => 'Agus Priyono, M.Si'],
                ['code' => 'PKK-301', 'name' => 'Proyek Kreatif & Kewirausahaan', 'type' => 'Kejuruan', 'hours' => 5, 'lead_teacher' => 'Hendra Wijaya, S.Pd'],
            ],
        ];
    }

    /**
     * Display Sesi Pembelajaran & Jurnal Mengajar Hari Ini.
     */
    public function sesi(Request $request): View
    {
        $data = $this->getCommonData();
        $data['currentRoute'] = 'akademik.sesi';

        $data['todaySessions'] = [
            [
                'id' => 1,
                'session_uuid' => 'sess-uuid-001',
                'subject_name' => 'Pemrograman Web & Perangkat Bergerak',
                'subject_code' => 'RPL-301',
                'class_name' => 'XII RPL 1',
                'campus' => 'Kampus Putra',
                'teacher_name' => 'Ahmad Fauzi, S.Kom',
                'room_name' => 'Lab Komputer RPL 1',
                'start_time' => '07:30',
                'end_time' => '09:45',
                'status' => 'IN_PROGRESS',
                'journal_status' => 'DRAFT',
                'learning_material' => 'Implementasi REST API & Authentication JWT di Laravel',
                'learning_objective' => 'Siswa mampu mengonfigurasi rute API, controller, dan middleware JWT.',
                'students_count' => 32,
                'attendance_summary' => [
                    'present' => 30,
                    'late' => 1,
                    'official_duty' => 1,
                    'absent' => 0,
                ],
            ],
            [
                'id' => 2,
                'session_uuid' => 'sess-uuid-002',
                'subject_name' => 'Administrasi Sistem Jaringan',
                'subject_code' => 'TKJ-204',
                'class_name' => 'XI TKJ 2',
                'campus' => 'Kampus Putra',
                'teacher_name' => 'Budi Santoso, S.T',
                'room_name' => 'Lab Jaringan & Server',
                'start_time' => '07:30',
                'end_time' => '09:00',
                'status' => 'COMPLETED',
                'journal_status' => 'SUBMITTED',
                'learning_material' => 'Routing Dinamis OSPF pada Router Mikrotik',
                'learning_objective' => 'Siswa dapat menganalisis dan mengonfigurasi single-area OSPF routing.',
                'students_count' => 28,
                'attendance_summary' => [
                    'present' => 28,
                    'late' => 0,
                    'official_duty' => 0,
                    'absent' => 0,
                ],
            ],
            [
                'id' => 3,
                'session_uuid' => 'sess-uuid-003',
                'subject_name' => 'Basis Data & SQL Lanjutan',
                'subject_code' => 'RPL-202',
                'class_name' => 'XI RPL 1',
                'campus' => 'Kampus Putra',
                'teacher_name' => 'Siti Aminah, M.Kom',
                'room_name' => 'Lab Komputer RPL 2',
                'start_time' => '10:00',
                'end_time' => '12:15',
                'status' => 'SCHEDULED',
                'journal_status' => 'NOT_STARTED',
                'learning_material' => 'Indexing, Query Optimization, dan Stored Procedures',
                'learning_objective' => 'Siswa memahami efisiensi query dan optimasi database relasional.',
                'students_count' => 30,
                'attendance_summary' => [
                    'present' => 0,
                    'late' => 0,
                    'official_duty' => 0,
                    'absent' => 0,
                ],
            ],
            [
                'id' => 4,
                'session_uuid' => 'sess-uuid-004',
                'subject_name' => 'Desain Busana & Kriya Tekstil',
                'subject_code' => 'TB-103',
                'class_name' => 'X Tata Busana 1',
                'campus' => 'Kampus Putri',
                'teacher_name' => 'Nur Lailatul, S.Pd',
                'room_name' => 'Workshop Tata Busana',
                'start_time' => '13:00',
                'end_time' => '15:15',
                'status' => 'SCHEDULED',
                'journal_status' => 'NOT_STARTED',
                'learning_material' => 'Pola Dasar Busana Anak dan Analisis Proporsi Tubuh',
                'learning_objective' => 'Siswa mampu menggambar pola busana sesuai skala 1:4 dengan tepat.',
                'students_count' => 26,
                'attendance_summary' => [
                    'present' => 0,
                    'late' => 0,
                    'official_duty' => 0,
                    'absent' => 0,
                ],
            ],
        ];

        $data['sampleRoster'] = [
            [
                'nis' => '2011027',
                'name' => 'Randi Pangalila Putra',
                'gate_tap' => '06:42 (Gate 1 Masuk)',
                'gate_status' => 'PRESENT',
                'permission' => null,
                'recommended_status' => 'PRESENT',
                'final_status' => 'PRESENT',
                'is_overridden' => false,
                'override_reason' => null,
            ],
            [
                'nis' => '2011028',
                'name' => 'Salsa Bila Ramadhani',
                'gate_tap' => '06:48 (Gate 2 Masuk)',
                'gate_status' => 'PRESENT',
                'permission' => null,
                'recommended_status' => 'PRESENT',
                'final_status' => 'PRESENT',
                'is_overridden' => false,
                'override_reason' => null,
            ],
            [
                'nis' => '2011029',
                'name' => 'Muhammad Zaky Al-Faruq',
                'gate_tap' => 'Tidak Ada Tap',
                'gate_status' => 'NO_TAP',
                'permission' => 'TUGAS_LUAR: Piket Inventaris & Lomba LKS (Disetujui Waka)',
                'recommended_status' => 'OFFICIAL_DUTY',
                'final_status' => 'OFFICIAL_DUTY',
                'is_overridden' => false,
                'override_reason' => null,
            ],
            [
                'nis' => '2011030',
                'name' => 'Aisyah Nurul Izzah',
                'gate_tap' => '07:18 (Gate 1 Masuk)',
                'gate_status' => 'LATE',
                'permission' => null,
                'recommended_status' => 'LATE',
                'final_status' => 'LATE',
                'is_overridden' => false,
                'override_reason' => null,
            ],
            [
                'nis' => '2011031',
                'name' => 'Dimas Arya Pratama',
                'gate_tap' => 'Tidak Ada Tap',
                'gate_status' => 'NO_TAP',
                'permission' => null,
                'recommended_status' => 'ABSENT',
                'final_status' => 'ABSENT',
                'is_overridden' => false,
                'override_reason' => null,
            ],
            [
                'nis' => '2011032',
                'name' => 'Farhan Rizky Maulana',
                'gate_tap' => '06:51 (Gate 1 Masuk)',
                'gate_status' => 'PRESENT',
                'permission' => null,
                'recommended_status' => 'PRESENT',
                'final_status' => 'PRESENT',
                'is_overridden' => false,
                'override_reason' => null,
            ],
        ];

        return view('akademik.sesi', $data);
    }

    /**
     * Display Jadwal Pelajaran Mingguan.
     */
    public function jadwal(Request $request): View
    {
        $data = $this->getCommonData();
        $data['currentRoute'] = 'akademik.jadwal';

        $data['selectedClassFilter'] = $request->query('kelas', 'all');

        return view('akademik.jadwal', $data);
    }

    /**
     * Display Manajemen Kelas & Rombel.
     */
    public function rombel(Request $request): View
    {
        $data = $this->getCommonData();
        $data['currentRoute'] = 'akademik.rombel';

        return view('akademik.rombel', $data);
    }

    /**
     * Display Kurikulum & Mata Pelajaran.
     */
    public function mapel(Request $request): View
    {
        $data = $this->getCommonData();
        $data['currentRoute'] = 'akademik.mapel';

        return view('akademik.mapel', $data);
    }

    /**
     * Display Kalender Global / Akademik.
     */
    public function kalender(Request $request): View
    {
        $data = $this->getCommonData();
        $data['currentRoute'] = 'akademik.kalender';

        $data['events'] = [
            ['title' => 'Ujian Tengah Semester (UTS) Ganjil', 'date' => '06 - 12 Oktober 2026', 'type' => 'EXAM', 'badge' => 'Ujian'],
            ['title' => 'Pekan Lomba Kompetensi Siswa (LKS) SMK', 'date' => '20 - 24 Oktober 2026', 'type' => 'EVENT', 'badge' => 'Kegiatan'],
            ['title' => 'Libur Nasional Maulid Nabi Muhammad SAW', 'date' => '28 Oktober 2026', 'type' => 'HOLIDAY', 'badge' => 'Libur Nasional'],
            ['title' => 'Ujian Akhir Semester (UAS) Ganjil', 'date' => '01 - 10 Desember 2026', 'type' => 'EXAM', 'badge' => 'Ujian'],
            ['title' => 'Pembagian Rapor Semester Ganjil', 'date' => '18 Desember 2026', 'type' => 'ACADEMIC', 'badge' => 'Akademik'],
        ];

        return view('akademik.kalender', $data);
    }
}
