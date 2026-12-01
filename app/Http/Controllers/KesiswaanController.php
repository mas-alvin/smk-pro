<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class KesiswaanController extends Controller
{
    /**
     * Display E-Perizinan Santri & Tugas Luar Sekolah.
     */
    public function perizinan(): Response
    {
        $stats = [
            'total_requests' => 28,
            'approved' => 21,
            'pending' => 5,
            'duty_outside' => 8,
        ];

        $permissions = [
            [
                'id' => 'PRZ-2026-001',
                'student_name' => 'Randi Pangalila Putra',
                'nis' => '2024001',
                'class' => 'XII RPL 1',
                'campus' => 'Putra',
                'type' => 'TUGAS_LUAR',
                'type_label' => 'Tugas Luar & Piket',
                'start_date' => '30 Nov 2026 (06:30)',
                'end_date' => '30 Nov 2026 (12:00)',
                'duration' => 'Setengah Hari',
                'reason' => 'Piket Instalasi Jaringan & Server Lab Komputer Unit Baru',
                'approver' => 'Ahmad Fauzi, S.Kom. (Kaprog RPL)',
                'attendance_impact' => 'Dikecualikan (OFFICIAL_DUTY)',
                'status' => 'APPROVED',
            ],
            [
                'id' => 'PRZ-2026-002',
                'student_name' => 'Salsa Bila Ramadhani',
                'nis' => '2024002',
                'class' => 'XI TKJ 2',
                'campus' => 'Putri',
                'type' => 'SAKIT',
                'type_label' => 'Sakit / Rawat Asrama',
                'start_date' => '29 Nov 2026',
                'end_date' => '30 Nov 2026',
                'duration' => '2 Hari',
                'reason' => 'Demam tinggi dan istirahat di ruang isolasi UKS Pondok Putri',
                'approver' => 'Ustazah Fatimah Azzahra (BK Putri)',
                'attendance_impact' => 'Tidak Alpa (SICK)',
                'status' => 'APPROVED',
            ],
            [
                'id' => 'PRZ-2026-003',
                'student_name' => 'Muhammad Zaky Al-Faruq',
                'nis' => '2024003',
                'class' => 'XII RPL 1',
                'campus' => 'Putra',
                'type' => 'LOMBA/KEGIATAN',
                'type_label' => 'Lomba / Mewakili Sekolah',
                'start_date' => '01 Des 2026',
                'end_date' => '03 Des 2026',
                'duration' => '3 Hari',
                'reason' => 'Delegasi LKS SMK Tingkat Jawa Timur Bidang Web Technologies',
                'approver' => 'H. Mulyadi, S.E. (Waka Kesiswaan)',
                'attendance_impact' => 'Izin Resmi (EXCUSED)',
                'status' => 'APPROVED',
            ],
            [
                'id' => 'PRZ-2026-004',
                'student_name' => 'Aisyah Putri Azzahra',
                'nis' => '2024004',
                'class' => 'X TB 1',
                'campus' => 'Putri',
                'type' => 'DISPENSASI',
                'type_label' => 'Dispensasi Jam KBM',
                'start_date' => '30 Nov 2026 (09:30)',
                'end_date' => '30 Nov 2026 (11:30)',
                'duration' => '2 Jam Pelajaran',
                'reason' => 'Persiapan pameran kriya dan uji coba mesin jahit bordir digital',
                'approver' => 'Dewi Sartika, S.Sn. (Guru Produktif)',
                'attendance_impact' => 'Dispensasi Kelas (EXCUSED)',
                'status' => 'APPROVED',
            ],
            [
                'id' => 'PRZ-2026-005',
                'student_name' => 'Faris Dimas Hidayatullah',
                'nis' => '2024005',
                'class' => 'XI TKJ 1',
                'campus' => 'Putra',
                'type' => 'IZIN',
                'type_label' => 'Izin Keluarga Mandiri',
                'start_date' => '02 Des 2026',
                'end_date' => '02 Des 2026',
                'duration' => '1 Hari',
                'reason' => 'Menghadiri walimatul ursy keluarga kandung di Bangkalan',
                'approver' => 'Menunggu Verifikasi Pengasuh',
                'attendance_impact' => 'Menunggu Persetujuan',
                'status' => 'SUBMITTED',
            ],
            [
                'id' => 'PRZ-2026-006',
                'student_name' => 'Bahrul Ulum As-Suyuthi',
                'nis' => '2024007',
                'class' => 'X RPL 2',
                'campus' => 'Putra',
                'type' => 'TUGAS_LUAR',
                'type_label' => 'Tugas Luar & Piket',
                'start_date' => '30 Nov 2026 (13:00)',
                'end_date' => '30 Nov 2026 (16:00)',
                'duration' => 'Sesi Siang',
                'reason' => 'Piket pemeliharaan CCTV dan RFID terminal gate pos keamanan',
                'approver' => 'Komandan Subhan (Koordinator Satpam)',
                'attendance_impact' => 'Dikecualikan (OFFICIAL_DUTY)',
                'status' => 'APPROVED',
            ],
            [
                'id' => 'PRZ-2026-007',
                'student_name' => 'Nabila Syakirah',
                'nis' => '2024006',
                'class' => 'XII TB 2',
                'campus' => 'Putri',
                'type' => 'IZIN',
                'type_label' => 'Izin Pulang Asrama',
                'start_date' => '28 Nov 2026',
                'end_date' => '29 Nov 2026',
                'duration' => '2 Hari',
                'reason' => 'Permintaan pulang tanpa surat keterangan dokter/wali resmi',
                'approver' => 'Ustadzah Halimah (Lurah Asrama Putri)',
                'attendance_impact' => 'Tidak Disetujui (Alpa jika tidak hadir)',
                'status' => 'REJECTED',
            ],
        ];

        return Inertia::render('Kesiswaan/Perizinan', compact('stats', 'permissions'));
    }

    /**
     * Display Catatan Disiplin & Takzir Pelanggaran Santri.
     */
    public function takzir(): Response
    {
        $stats = [
            'total_violations' => 38,
            'active_cases' => 7,
            'resolved_cases' => 31,
            'highest_points' => 25,
        ];

        $violations = [
            [
                'id' => 'TKZ-2026-011',
                'student_name' => 'Ahmad Raziqin',
                'nis' => '2024018',
                'class' => 'X RPL 1',
                'campus' => 'Putra',
                'category' => 'Ringan',
                'points' => 5,
                'violation' => 'Terlambat masuk halaqah tahfidz shubuh 15 menit',
                'date' => '30 Nov 2026',
                'counselor' => 'Ust. Ilham Wahyudi, S.Psi.',
                'sanction' => 'Membaca Al-Qur\'an 1 Juz di serambi masjid',
                'status' => 'Dalam Pembinaan',
            ],
            [
                'id' => 'TKZ-2026-012',
                'student_name' => 'Dimas Maulana Akbar',
                'nis' => '2024029',
                'class' => 'XI TKJ 1',
                'campus' => 'Putra',
                'category' => 'Sedang',
                'points' => 15,
                'violation' => 'Membawa perangkat gawai tanpa izin lab ke kamar asrama',
                'date' => '27 Nov 2026',
                'counselor' => 'Ustadz Ridwan Al-Mansyur',
                'sanction' => 'Penyitaan sementara & piket kebersihan asrama 3 hari',
                'status' => 'Selesai Dibina',
            ],
            [
                'id' => 'TKZ-2026-013',
                'student_name' => 'Putri Ayu Wandira',
                'nis' => '2024045',
                'class' => 'X TB 2',
                'campus' => 'Putri',
                'category' => 'Ringan',
                'points' => 5,
                'violation' => 'Atribut seragam pramuka tidak lengkap pada upacara',
                'date' => '28 Nov 2026',
                'counselor' => 'Ustazah Fatimah Azzahra',
                'sanction' => 'Peringatan lisan & resume tata tertib santriwati',
                'status' => 'Selesai Dibina',
            ],
            [
                'id' => 'TKZ-2026-014',
                'student_name' => 'Fauzan Hafiz',
                'nis' => '2024033',
                'class' => 'XII RPL 1',
                'campus' => 'Putra',
                'category' => 'Sedang',
                'points' => 20,
                'violation' => 'Tidak mengikuti KBM sesi kejuruan tanpa keterangan (bolos)',
                'date' => '24 Nov 2026',
                'counselor' => 'Ahmad Fauzi, S.Kom.',
                'sanction' => 'Surat Peringatan 1 (SP1) & hafalan Juz 30',
                'status' => 'Dalam Pembinaan',
            ],
            [
                'id' => 'TKZ-2026-015',
                'student_name' => 'Indah Permatasari',
                'nis' => '2024052',
                'class' => 'XI TB 2',
                'campus' => 'Putri',
                'category' => 'Ringan',
                'points' => 5,
                'violation' => 'Terlambat kembali ke asrama putri setelah jam kunjungan wali',
                'date' => '23 Nov 2026',
                'counselor' => 'Ustadzah Halimah As-Sa\'diyah',
                'sanction' => 'Takzir piket dapur umum pondok',
                'status' => 'Selesai Dibina',
            ],
        ];

        return Inertia::render('Kesiswaan/Takzir', compact('stats', 'violations'));
    }

    /**
     * Display Manajemen Asrama & Kamar Santri Mukim.
     */
    public function asrama(): Response
    {
        $stats = [
            'total_dorms' => 10,
            'total_capacity' => 480,
            'mukim_students' => 432,
            'occupancy_rate' => '90%',
        ];

        $dormitories = [
            [
                'code' => 'KMR-GZ-01',
                'building' => 'Gedung Al-Ghazali (Putra)',
                'room_name' => 'Kamar 01 - Abu Bakar Ash-Shiddiq',
                'campus' => 'Putra',
                'capacity' => 16,
                'occupied' => 15,
                'supervisor' => 'Ust. Ridwan Al-Mansyur',
                'status' => 'Tersedia 1 Bed',
            ],
            [
                'code' => 'KMR-GZ-02',
                'building' => 'Gedung Al-Ghazali (Putra)',
                'room_name' => 'Kamar 02 - Umar Bin Khattab',
                'campus' => 'Putra',
                'capacity' => 16,
                'occupied' => 16,
                'supervisor' => 'Ust. Ridwan Al-Mansyur',
                'status' => 'Kapasitas Penuh',
            ],
            [
                'code' => 'KMR-IS-01',
                'building' => 'Gedung Ibnu Sina (Putra)',
                'room_name' => 'Kamar 01 - Utsman Bin Affan',
                'campus' => 'Putra',
                'capacity' => 14,
                'occupied' => 13,
                'supervisor' => 'Ust. Farid Wajdi',
                'status' => 'Tersedia 1 Bed',
            ],
            [
                'code' => 'KMR-KJ-01',
                'building' => 'Gedung Khadijah (Putri)',
                'room_name' => 'Kamar 01 - Siti Khadijah Al-Kubra',
                'campus' => 'Putri',
                'capacity' => 18,
                'occupied' => 18,
                'supervisor' => 'Ustadzah Halimah',
                'status' => 'Kapasitas Penuh',
            ],
            [
                'code' => 'KMR-AY-01',
                'building' => 'Gedung Aisyah (Putri)',
                'room_name' => 'Kamar 01 - Ummul Mukminin Aisyah',
                'campus' => 'Putri',
                'capacity' => 18,
                'occupied' => 16,
                'supervisor' => 'Ustadzah Nurul',
                'status' => 'Tersedia 2 Bed',
            ],
        ];

        return Inertia::render('Kesiswaan/Asrama', compact('stats', 'dormitories'));
    }

    /**
     * Display Riwayat Prestasi Siswa Berbasis Poin.
     */
    public function prestasi(): Response
    {
        return Inertia::render('Kesiswaan/Prestasi');
    }

    /**
     * Display Katalog Kategori & Bobot Poin Prestasi.
     */
    public function prestasiKategori(): Response
    {
        return Inertia::render('Kesiswaan/PrestasiKategori');
    }

    /**
     * Display Peringkat Akumulasi Poin Prestasi Siswa.
     */
    public function prestasiPeringkat(): Response
    {
        return Inertia::render('Kesiswaan/PrestasiPeringkat');
    }

    /**
     * Display Manajemen Pelanggaran, Kategori & Poin Disiplin Siswa.
     */
    public function pelanggaran(): Response
    {
        return Inertia::render('Kesiswaan/Pelanggaran');
    }
}
