<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class CivitasController extends Controller
{
    /**
     * Shared statistic metrics for Civitas Data Center.
     *
     * @return array<string, mixed>
     */
    protected function getCivitasStats(): array
    {
        return [
            'total_siswa' => 542,
            'siswa_putra' => 312,
            'siswa_putri' => 230,
            'santri_mukim' => 420,
            'santri_non_mukim' => 122,
            'rfid_terdaftar' => 538,
            'rfid_coverage' => '99.2%',
            'total_guru' => 48,
            'guru_lintas_kampus' => 6,
            'total_staf' => 28,
            'mutasi_masuk' => 14,
            'mutasi_keluar' => 3,
            'alumni_lulus' => 168,
        ];
    }

    /**
     * Shared student directory dataset.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function getStudentsData(): array
    {
        return [
            [
                'id' => 'sis-001',
                'nis' => '2024001',
                'nisn' => '0081234567',
                'name' => 'Randi Pangalila Putra',
                'gender' => 'L',
                'campus' => 'Putra',
                'rombel' => 'XII RPL 1',
                'type' => 'Mukim',
                'dorm' => 'Asrama Al-Ghazali (Kamar 04)',
                'rfid_uid' => 'E2:80:68:5A',
                'status' => 'Aktif',
                'sso_account' => 'randi.p@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-002',
                'nis' => '2024002',
                'nisn' => '0081234568',
                'name' => 'Salsa Bila Ramadhani',
                'gender' => 'P',
                'campus' => 'Putri',
                'rombel' => 'XI TKJ 2',
                'type' => 'Mukim',
                'dorm' => 'Asrama Khadijah (Kamar 02)',
                'rfid_uid' => 'C4:12:88:9F',
                'status' => 'Aktif',
                'sso_account' => 'salsa.ramadhani@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-003',
                'nis' => '2024003',
                'nisn' => '0081234569',
                'name' => 'Muhammad Zaky Al-Faruq',
                'gender' => 'L',
                'campus' => 'Putra',
                'rombel' => 'XII RPL 1',
                'type' => 'Mukim',
                'dorm' => 'Asrama Ibnu Sina (Kamar 01)',
                'rfid_uid' => 'A9:44:32:1B',
                'status' => 'Tugas Luar',
                'sso_account' => 'zaky.alfaruq@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-004',
                'nis' => '2024004',
                'nisn' => '0081234570',
                'name' => 'Aisyah Putri Azzahra',
                'gender' => 'P',
                'campus' => 'Putri',
                'rombel' => 'X TB 1',
                'type' => 'Non-Mukim',
                'dorm' => 'Laju (Plakpak, Pamekasan)',
                'rfid_uid' => 'F1:90:54:2C',
                'status' => 'Aktif',
                'sso_account' => 'aisyah.putri@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-005',
                'nis' => '2024005',
                'nisn' => '0081234571',
                'name' => 'Faris Dimas Hidayatullah',
                'gender' => 'L',
                'campus' => 'Putra',
                'rombel' => 'XI TKJ 1',
                'type' => 'Mukim',
                'dorm' => 'Asrama Al-Ghazali (Kamar 07)',
                'rfid_uid' => 'D8:71:09:44',
                'status' => 'Aktif',
                'sso_account' => 'faris.dimas@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-006',
                'nis' => '2024006',
                'nisn' => '0081234572',
                'name' => 'Nabila Syakirah',
                'gender' => 'P',
                'campus' => 'Putri',
                'rombel' => 'XII TB 2',
                'type' => 'Mukim',
                'dorm' => 'Asrama Aisyah (Kamar 05)',
                'rfid_uid' => 'B3:35:77:8E',
                'status' => 'Izin Resmi',
                'sso_account' => 'nabila.syakirah@almujtama.sch.id',
                'photo' => null,
            ],
            [
                'id' => 'sis-007',
                'nis' => '2024007',
                'nisn' => '0081234573',
                'name' => 'Bahrul Ulum As-Suyuthi',
                'gender' => 'L',
                'campus' => 'Putra',
                'rombel' => 'X RPL 2',
                'type' => 'Non-Mukim',
                'dorm' => 'Laju (Pegantenan)',
                'rfid_uid' => 'E7:22:90:1D',
                'status' => 'Aktif',
                'sso_account' => 'bahrul.ulum@almujtama.sch.id',
                'photo' => null,
            ],
        ];
    }

    /**
     * Display Direktori Siswa Aktif.
     */
    public function siswa(): Response
    {
        $stats = $this->getCivitasStats();
        $students = $this->getStudentsData();

        return Inertia::render('Civitas/Siswa/Index', compact('stats', 'students'));
    }

    /**
     * Display Detail Siswa 360° (Biodata, Foto, Presensi, Prestasi, & RFID).
     */
    public function siswaShow(string $id): Response
    {
        $students = $this->getStudentsData();
        $base = collect($students)->firstWhere('id', $id) ?? $students[0];

        $student = array_merge($base, [
            'birth_place' => 'Pamekasan, Jawa Timur',
            'birth_date' => '14 Agustus 2009',
            'religion' => 'Islam',
            'address' => 'Jl. Raya Pegantenan Km. 6, Kec. Pegantenan, Kab. Pamekasan',
            'phone' => '0852-3344-5566',
            'entry_year' => '2024 / 2025',
            'homeroom_teacher' => 'Ahmad Fauzi, S.Kom., M.T.',
            'major' => str_contains((string) $base['rombel'], 'TKJ')
                ? 'Teknik Komputer & Jaringan (TKJ)'
                : (str_contains((string) $base['rombel'], 'TB') ? 'Tata Busana (TB)' : 'Rekayasa Perangkat Lunak (RPL)'),
            'guardian_name' => 'H. Abdul Karim',
            'guardian_relation' => 'Ayah Kandung',
            'guardian_phone' => '0812-3456-7890',
            'guardian_job' => 'Wiraswasta',
            'attendance_rate' => '98.4%',
            'present_days' => 118,
            'late_days' => 2,
            'absent_days' => 0,
            'achievement_points' => 65,
            'violation_points' => 5,
        ]);

        $attendanceHistory = [
            ['date' => '01 Des 2026', 'tap_in' => '06:34:12', 'tap_out' => '15:12:04', 'terminal' => 'Gate Utama Putra #01', 'status' => 'Hadir Tepat Waktu'],
            ['date' => '30 Nov 2026', 'tap_in' => '06:39:40', 'tap_out' => '15:15:21', 'terminal' => 'Gate Utama Putra #01', 'status' => 'Hadir Tepat Waktu'],
            ['date' => '29 Nov 2026', 'tap_in' => '07:08:11', 'tap_out' => '15:10:09', 'terminal' => 'Gate Utama Putra #02', 'status' => 'Terlambat 8 Menit'],
            ['date' => '28 Nov 2026', 'tap_in' => '06:31:55', 'tap_out' => '15:09:44', 'terminal' => 'Gate Utama Putra #01', 'status' => 'Hadir Tepat Waktu'],
        ];

        $pointLogs = [
            ['date' => '25 Nov 2026', 'type' => 'PRESTASI', 'category' => 'Kehadiran Sempurna', 'description' => 'Kehadiran penuh tanpa alpa bulan November', 'points' => '+30 Poin'],
            ['date' => '10 Nov 2026', 'type' => 'PRESTASI', 'category' => 'Lomba LKS', 'description' => 'Finalis LKS Tingkat Kabupaten Bidang Web Design', 'points' => '+35 Poin'],
            ['date' => '29 Nov 2026', 'type' => 'PELANGGARAN', 'category' => 'Keterlambatan', 'description' => 'Terlambat apel pagi 8 menit', 'points' => '-5 Poin'],
        ];

        return Inertia::render('Civitas/Siswa/Show', compact('student', 'attendanceHistory', 'pointLogs'));
    }

    /**
     * Display Kartu RFID Siswa & Perangkat Pintar.
     */
    public function siswaRfid(): Response
    {
        $stats = $this->getCivitasStats();

        $cards = [
            [
                'uid' => 'E2:80:68:5A',
                'owner' => 'Randi Pangalila Putra',
                'role' => 'Siswa (XII RPL 1)',
                'campus' => 'Putra',
                'type' => 'Mifare Classic 1K',
                'issued_at' => '15 Juli 2024',
                'last_tap' => 'Hari Ini 06:48 WIB',
                'terminal' => 'Gate Utama Putra (Inbound-01)',
                'status' => 'Aktif',
            ],
            [
                'uid' => 'C4:12:88:9F',
                'owner' => 'Salsa Bila Ramadhani',
                'role' => 'Siswa (XI TKJ 2)',
                'campus' => 'Putri',
                'type' => 'Mifare Classic 1K',
                'issued_at' => '17 Juli 2024',
                'last_tap' => 'Hari Ini 06:42 WIB',
                'terminal' => 'Gate Utama Putri (Inbound-01)',
                'status' => 'Aktif',
            ],
            [
                'uid' => 'A9:44:32:1B',
                'owner' => 'Muhammad Zaky Al-Faruq',
                'role' => 'Siswa (XII RPL 1)',
                'campus' => 'Putra',
                'type' => 'Mifare Ultralight C',
                'issued_at' => '15 Juli 2024',
                'last_tap' => 'Kemarin 17:15 WIB',
                'terminal' => 'Pos Satpam Barat (Outbound-02)',
                'status' => 'Aktif',
            ],
            [
                'uid' => 'F1:90:54:2C',
                'owner' => 'Aisyah Putri Azzahra',
                'role' => 'Siswa (X TB 1)',
                'campus' => 'Putri',
                'type' => 'Mifare Classic 1K',
                'issued_at' => '12 Juli 2025',
                'last_tap' => 'Hari Ini 06:55 WIB',
                'terminal' => 'Gate Utama Putri (Inbound-02)',
                'status' => 'Aktif',
            ],
            [
                'uid' => '99:AA:BB:CC',
                'owner' => 'Kartu Cadangan #01',
                'role' => 'Cadangan Standby',
                'campus' => 'Data Center Pusat',
                'type' => 'Mifare Classic 1K',
                'issued_at' => '01 Jan 2026',
                'last_tap' => '-',
                'terminal' => 'Loket Pendaftaran',
                'status' => 'Belum Ditautkan',
            ],
            [
                'uid' => '77:88:99:00',
                'owner' => 'Kartu Dilaporkan Hilang',
                'role' => 'Siswa (M. Rizky - Mutasi)',
                'campus' => 'Putra',
                'type' => 'Mifare Classic 1K',
                'issued_at' => '20 Juli 2024',
                'last_tap' => '14 Nov 2025',
                'terminal' => 'Gate Utama Putra',
                'status' => 'Terblokir',
            ],
        ];

        return Inertia::render('Civitas/Siswa/Rfid', compact('stats', 'cards'));
    }

    /**
     * Display Mutasi & Alumni.
     */
    public function siswaMutasi(): Response
    {
        $stats = $this->getCivitasStats();

        $mutations = [
            [
                'name' => 'Fahmi Ahmad Maulana',
                'type' => 'Mutasi Masuk',
                'date' => '10 Jan 2026',
                'from_to' => 'Dari: SMK TI Global Malang',
                'target_class' => 'XI RPL 1 (Kampus Putra)',
                'status' => 'Terverifikasi & Aktif',
                'notes' => 'Pindahan domisili orang tua ke Pamekasan. Berkas Dapodik lengkap.',
            ],
            [
                'name' => 'Dewi Nur Halimah',
                'type' => 'Mutasi Masuk',
                'date' => '05 Jan 2026',
                'from_to' => 'Dari: MA Al-Inayah Surabaya',
                'target_class' => 'X TB 2 (Kampus Putri)',
                'status' => 'Menunggu Surat Pengesahan',
                'notes' => 'Verifikasi transkrip nilai semester gasal sedang diproses dinas.',
            ],
            [
                'name' => 'Rizal Fikri Pratama',
                'type' => 'Mutasi Keluar',
                'date' => '18 Des 2025',
                'from_to' => 'Ke: SMK Negeri 2 Bangkalan',
                'target_class' => 'Kelas Asal: XI TKJ 2',
                'status' => 'Selesai (Surat Keluar Diterbitkan)',
                'notes' => 'Bebas tanggungan pondok dan perpustakaan telah disahkan.',
            ],
        ];

        $alumniHighlights = [
            [
                'generation' => 'Angkatan 2025 (Al-Fatih)',
                'total_graduated' => 168,
                'kerja' => '54% (Industri Software & Network)',
                'kuliah' => '32% (PTN & Kampus Islam)',
                'wirausaha' => '14% (Kriya & Bisnis Digital)',
            ],
        ];

        return Inertia::render('Civitas/Siswa/Mutasi', compact('stats', 'mutations', 'alumniHighlights'));
    }

    /**
     * Display Data Induk Pendidik (Guru & Asatidz).
     */
    public function guru(): Response
    {
        $stats = $this->getCivitasStats();

        $teachers = [
            [
                'id' => 'gur-001',
                'nip' => '198804152015051001',
                'niy' => 'AM-2015-081',
                'name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'gender' => 'L',
                'homebase' => 'Kampus Putra',
                'type' => 'Guru Produktif Kejuruan',
                'subject' => 'Pemrograman Web & Mobile',
                'role' => 'Wali Kelas XII RPL 1 & Kaprog RPL',
                'phone' => '0812-3456-7890',
                'sso_account' => 'ahmad.fauzi@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => true,
            ],
            [
                'id' => 'gur-002',
                'nip' => '199201102019031002',
                'niy' => 'AM-2019-112',
                'name' => 'Budi Santoso, S.T.',
                'gender' => 'L',
                'homebase' => 'Kampus Putra',
                'type' => 'Guru Produktif Kejuruan',
                'subject' => 'Administrasi Server Jaringan',
                'role' => 'Wali Kelas XI TKJ 2 & Tim IT',
                'phone' => '0821-4321-9876',
                'sso_account' => 'budi.santoso@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => false,
            ],
            [
                'id' => 'gur-003',
                'nip' => '198709222014042003',
                'niy' => 'AM-2014-065',
                'name' => 'Siti Nurhaliza, S.Pd.',
                'gender' => 'P',
                'homebase' => 'Kampus Putri',
                'type' => 'Guru Normatif / Adaptif',
                'subject' => 'Bahasa Inggris Kejuruan',
                'role' => 'Koordinator Bahasa Asing',
                'phone' => '0878-1122-3344',
                'sso_account' => 'siti.nurhaliza@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => true,
            ],
            [
                'id' => 'gur-004',
                'nip' => '199003182017082004',
                'niy' => 'AM-2017-094',
                'name' => 'Dewi Sartika, S.Sn.',
                'gender' => 'P',
                'homebase' => 'Kampus Putri',
                'type' => 'Guru Produktif Kejuruan',
                'subject' => 'Desain Busana & Pola Digital',
                'role' => 'Kaprog Tata Busana & Kriya',
                'phone' => '0857-9988-7766',
                'sso_account' => 'dewi.sartika@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => false,
            ],
            [
                'id' => 'gur-005',
                'nip' => '198511052012011005',
                'niy' => 'AM-2012-042',
                'name' => 'K.H. Moh. Hasan Basri, Lc., M.Pd.I.',
                'gender' => 'L',
                'homebase' => 'Lintas Kampus',
                'type' => 'Asatidz Kepondokan Salaf',
                'subject' => 'Fathul Qorib & Ushul Fiqh',
                'role' => 'Pengasuh Pondok & Pembina Diniyah',
                'phone' => '0813-5566-7788',
                'sso_account' => 'hasan.basri@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => true,
            ],
            [
                'id' => 'gur-006',
                'nip' => '199307252020122006',
                'niy' => 'AM-2020-138',
                'name' => 'Ustazah Fatimah Azzahra, S.Psi.',
                'gender' => 'P',
                'homebase' => 'Kampus Putri',
                'type' => 'Konselor BP / BK',
                'subject' => 'Bimbingan Konseling & Karir',
                'role' => 'Konselor BK Putri & Psikolog Sekolah',
                'phone' => '0896-1234-5678',
                'sso_account' => 'fatimah.azzahra@almujtama.sch.id',
                'status' => 'Aktif Mengajar',
                'cross_campus' => false,
            ],
        ];

        return Inertia::render('Civitas/Guru/Index', compact('stats', 'teachers'));
    }

    /**
     * Display Penugasan Kampus (Multi-lokasi Guru sesuai Blueprint).
     */
    public function guruPenugasan(): Response
    {
        $stats = $this->getCivitasStats();

        $assignments = [
            [
                'teacher' => 'Ahmad Fauzi, S.Kom., M.T.',
                'homebase' => 'Kampus Putra',
                'morning_slot' => [
                    'campus' => 'Kampus Putra',
                    'time' => '07:30 - 09:45 WIB',
                    'subject' => 'Pemrograman Web (XII RPL 1)',
                    'room' => 'Lab Komputer 1',
                ],
                'afternoon_slot' => [
                    'campus' => 'Kampus Putri',
                    'time' => '10:30 - 12:45 WIB',
                    'subject' => 'Basis Data & SQL (XI RPL Putri)',
                    'room' => 'Lab RPL Putri',
                ],
                'notes' => 'Wajib tap RFID di Gate Putra (pagi) dan Gate Putri (siang).',
            ],
            [
                'teacher' => 'Siti Nurhaliza, S.Pd.',
                'homebase' => 'Kampus Putri',
                'morning_slot' => [
                    'campus' => 'Kampus Putri',
                    'time' => '07:30 - 09:45 WIB',
                    'subject' => 'Bahasa Inggris (X TB 1)',
                    'room' => 'Ruang 104 Putri',
                ],
                'afternoon_slot' => [
                    'campus' => 'Kampus Putra',
                    'time' => '10:00 - 12:15 WIB',
                    'subject' => 'Bahasa Inggris Teknik (XII TKJ 1)',
                    'room' => 'Ruang 202 Putra',
                ],
                'notes' => 'Perpindahan antar kampus dengan dispensasi 15 menit waktu transit.',
            ],
            [
                'teacher' => 'K.H. Moh. Hasan Basri, Lc., M.Pd.I.',
                'homebase' => 'Lintas Kampus',
                'morning_slot' => [
                    'campus' => 'Masjid Kampus Putra',
                    'time' => '05:30 - 07:00 WIB',
                    'subject' => 'Kajian Kitab Tafsir Jalalain',
                    'room' => 'Serambi Masjid Utama',
                ],
                'afternoon_slot' => [
                    'campus' => 'Musholla Kampus Putri',
                    'time' => '16:00 - 17:30 WIB',
                    'subject' => 'Kajian Akhlaq Lil Banat',
                    'room' => 'Aula Pondok Putri',
                ],
                'notes' => 'Penugasan terintegrasi dengan jadwal kepondokan & tahfidz.',
            ],
        ];

        return Inertia::render('Civitas/Guru/Penugasan', compact('stats', 'assignments'));
    }

    /**
     * Display Wali Kelas & Konselor BK.
     */
    public function guruWaliBk(): Response
    {
        $stats = $this->getCivitasStats();

        $waliClasses = [
            ['class' => 'X RPL 1', 'campus' => 'Putra', 'wali' => 'Bahrudin, S.Kom.', 'students' => 32, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'X RPL 2', 'campus' => 'Putra', 'wali' => 'Farhan Majid, S.Pd.', 'students' => 30, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'XI RPL 1', 'campus' => 'Putra', 'wali' => 'Zainal Abidin, S.Kom.', 'students' => 28, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'XII RPL 1', 'campus' => 'Putra', 'wali' => 'Ahmad Fauzi, S.Kom., M.T.', 'students' => 31, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'X TKJ 1', 'campus' => 'Putra', 'wali' => 'Arif Budiman, S.T.', 'students' => 34, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'XI TKJ 2', 'campus' => 'Putra', 'wali' => 'Budi Santoso, S.T.', 'students' => 32, 'bk' => 'Ust. Ilham Wahyudi, S.Psi.'],
            ['class' => 'X TB 1', 'campus' => 'Putri', 'wali' => 'Dewi Sartika, S.Sn.', 'students' => 29, 'bk' => 'Ustazah Fatimah Azzahra, S.Psi.'],
            ['class' => 'XI TB 2', 'campus' => 'Putri', 'wali' => 'Nurul Hidayati, S.Pd.', 'students' => 30, 'bk' => 'Ustazah Fatimah Azzahra, S.Psi.'],
            ['class' => 'XII TB 1', 'campus' => 'Putri', 'wali' => 'Siti Aminah, S.Sn.', 'students' => 27, 'bk' => 'Ustazah Fatimah Azzahra, S.Psi.'],
        ];

        return Inertia::render('Civitas/Guru/WaliBk', compact('stats', 'waliClasses'));
    }

    /**
     * Display Pengurus & Staf Tenaga Kependidikan.
     */
    public function staf(): Response
    {
        $stats = $this->getCivitasStats();

        $staffMembers = [
            [
                'id' => 'stf-001',
                'name' => 'H. Mulyadi, S.E.',
                'position' => 'Kepala Tata Usaha & Keuangan',
                'unit' => 'Administrasi Pusat',
                'role' => 'Super Administrator (SSO)',
                'campus' => 'Kantor Pusat',
                'phone' => '0812-9988-1122',
                'rfid' => 'ST-001-A1',
                'status' => 'Aktif',
            ],
            [
                'id' => 'stf-002',
                'name' => 'Agus Priyono, S.Kom.',
                'position' => 'Staff IT & Administrator Data Center',
                'unit' => 'Pusat Data & Jaringan',
                'role' => 'Admin Sistem & API Gateway',
                'campus' => 'Server Room Pusat',
                'phone' => '0813-7766-5544',
                'rfid' => 'ST-002-B2',
                'status' => 'Aktif',
            ],
            [
                'id' => 'stf-003',
                'name' => 'Nur Hasanah, S.Pd.',
                'position' => 'Operator Dapodik & Presensi',
                'unit' => 'Bidang Akademik',
                'role' => 'Operator Data Siswa & RFID',
                'campus' => 'Kampus Putra & Putri',
                'phone' => '0822-3344-5566',
                'rfid' => 'ST-003-C3',
                'status' => 'Aktif',
            ],
            [
                'id' => 'stf-004',
                'name' => 'Komandan Subhan',
                'position' => 'Koordinator Keamanan & Gerbang',
                'unit' => 'Satpam & Keamanan Gerbang',
                'role' => 'Operator Terminal Gate RFID',
                'campus' => 'Pos Gerbang Utama Putra',
                'phone' => '0877-6655-4433',
                'rfid' => 'ST-004-D4',
                'status' => 'Bertugas',
            ],
            [
                'id' => 'stf-005',
                'name' => 'Ustadz Ridwan Al-Mansyur',
                'position' => 'Lurah Asrama Pondok Putra',
                'unit' => 'Pengurus Kepondokan',
                'role' => 'Verifikator Izin & Asrama',
                'campus' => 'Asrama Pondok Putra',
                'phone' => '0852-1122-3344',
                'rfid' => 'ST-005-E5',
                'status' => 'Aktif',
            ],
            [
                'id' => 'stf-006',
                'name' => 'Ustadzah Halimah As-Sa\'diyah',
                'position' => 'Lurah Asrama Pondok Putri',
                'unit' => 'Pengurus Kepondokan Putri',
                'role' => 'Verifikator Izin & Asrama',
                'campus' => 'Asrama Pondok Putri',
                'phone' => '0898-7788-9900',
                'rfid' => 'ST-006-F6',
                'status' => 'Aktif',
            ],
        ];

        return Inertia::render('Civitas/Staf/Index', compact('stats', 'staffMembers'));
    }
}
