<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the main consolidated SMK Pro dashboard with computed analytics and activity history.
     */
    public function index(): Response
    {
        return Inertia::render('Dashboard/Index', [
            'metrics' => [
                'total_students' => 108,
                'boarders_count' => 86,
                'day_students_count' => 22,
                'attendance_rate' => '96.8%',
                'dorm_rooms' => 10,
                'active_permits' => 2,
                'active_classes' => 18,
                'gate_taps_today' => 532,
            ],
            'rombelObservations' => [
                ['program' => 'RPL', 'rombel' => 'X RPL 1', 'gender' => 'Putra', 'attendance' => 97.4, 'students' => 34, 'points' => 45],
                ['program' => 'RPL', 'rombel' => 'XI RPL 1', 'gender' => 'Putra', 'attendance' => 98.6, 'students' => 34, 'points' => 60],
                ['program' => 'RPL', 'rombel' => 'X RPL 2', 'gender' => 'Putri', 'attendance' => 98.2, 'students' => 22, 'points' => 52],
                ['program' => 'RPL', 'rombel' => 'XII RPL 1', 'gender' => 'Putri', 'attendance' => 99.1, 'students' => 22, 'points' => 75],
                ['program' => 'TKJ', 'rombel' => 'X TKJ 1', 'gender' => 'Putra', 'attendance' => 94.5, 'students' => 36, 'points' => 38],
                ['program' => 'TKJ', 'rombel' => 'XI TKJ 2', 'gender' => 'Putra', 'attendance' => 95.8, 'students' => 36, 'points' => 44],
                ['program' => 'TKJ', 'rombel' => 'XI TKJ 1', 'gender' => 'Putri', 'attendance' => 96.4, 'students' => 15, 'points' => 48],
                ['program' => 'TKJ', 'rombel' => 'XII TKJ 2', 'gender' => 'Putri', 'attendance' => 95.2, 'students' => 15, 'points' => 42],
                ['program' => 'DKV', 'rombel' => 'X DKV 1', 'gender' => 'Putra', 'attendance' => 95.1, 'students' => 20, 'points' => 35],
                ['program' => 'DKV', 'rombel' => 'XI DKV 1', 'gender' => 'Putra', 'attendance' => 96.3, 'students' => 20, 'points' => 40],
                ['program' => 'DKV', 'rombel' => 'X DKV 2', 'gender' => 'Putri', 'attendance' => 97.5, 'students' => 26, 'points' => 55],
                ['program' => 'DKV', 'rombel' => 'XII DKV 1', 'gender' => 'Putri', 'attendance' => 98.0, 'students' => 26, 'points' => 62],
                ['program' => 'Tata Busana', 'rombel' => 'X TB 1', 'gender' => 'Putra', 'attendance' => 94.8, 'students' => 7, 'points' => 30],
                ['program' => 'Tata Busana', 'rombel' => 'XI TB 1', 'gender' => 'Putra', 'attendance' => 95.4, 'students' => 7, 'points' => 34],
                ['program' => 'Tata Busana', 'rombel' => 'X TB 2', 'gender' => 'Putri', 'attendance' => 98.1, 'students' => 29, 'points' => 68],
                ['program' => 'Tata Busana', 'rombel' => 'XI TB 2', 'gender' => 'Putri', 'attendance' => 97.7, 'students' => 29, 'points' => 58],
                ['program' => 'Akuntansi', 'rombel' => 'X AKL 1', 'gender' => 'Putra', 'attendance' => 93.8, 'students' => 13, 'points' => 28],
                ['program' => 'Akuntansi', 'rombel' => 'XI AKL 1', 'gender' => 'Putra', 'attendance' => 94.6, 'students' => 13, 'points' => 32],
                ['program' => 'Akuntansi', 'rombel' => 'X AKL 2', 'gender' => 'Putri', 'attendance' => 96.9, 'students' => 31, 'points' => 49],
                ['program' => 'Akuntansi', 'rombel' => 'XII AKL 1', 'gender' => 'Putri', 'attendance' => 97.2, 'students' => 31, 'points' => 54],
            ],
            'programDistribution' => [
                ['program' => 'RPL', 'label' => 'Rekayasa Perangkat Lunak', 'male' => 68, 'female' => 44, 'attendanceRate' => 98, 'lateRate' => 2, 'achievementPoints' => 180, 'violationPoints' => 25],
                ['program' => 'TKJ', 'label' => 'Teknik Komputer Jaringan', 'male' => 72, 'female' => 30, 'attendanceRate' => 95, 'lateRate' => 5, 'achievementPoints' => 140, 'violationPoints' => 45],
                ['program' => 'DKV', 'label' => 'Desain Komunikasi Visual', 'male' => 40, 'female' => 52, 'attendanceRate' => 96, 'lateRate' => 4, 'achievementPoints' => 115, 'violationPoints' => 20],
                ['program' => 'Tata Busana', 'label' => 'Tata Busana Industri', 'male' => 14, 'female' => 58, 'attendanceRate' => 97, 'lateRate' => 3, 'achievementPoints' => 155, 'violationPoints' => 15],
                ['program' => 'Akuntansi', 'label' => 'Akuntansi & Keuangan', 'male' => 26, 'female' => 62, 'attendanceRate' => 94, 'lateRate' => 6, 'achievementPoints' => 95, 'violationPoints' => 30],
            ],
            'attendanceBreakdown' => [
                ['label' => 'Hadir Tepat Waktu', 'unitLabel' => 'Tepat Waktu', 'value' => 468, 'color' => '#059669'],
                ['label' => 'Izin / PKL Industri', 'unitLabel' => 'PKL / Izin', 'value' => 38, 'color' => '#2563eb'],
                ['label' => 'Terlambat Tap', 'unitLabel' => 'Terlambat', 'value' => 14, 'color' => '#f59e0b'],
                ['label' => 'Presensi Otomatis', 'unitLabel' => 'Otomatis', 'value' => 12, 'color' => '#7c3aed'],
                ['label' => 'Belum Tap / Alpa', 'unitLabel' => 'Alpa', 'value' => 10, 'color' => '#e11d48'],
            ],
            'recentActivities' => [
                ['id' => 'HIST-01', 'type' => 'PRESENSI', 'title' => 'Tap Masuk Gate Utama Putra #01', 'actor' => 'Randi Pangalila Putra (XII RPL 1)', 'meta' => '06:34:12 WIB • Tepat Waktu', 'href' => '/presensi/rfid', 'time' => '2 mnt lalu'],
                ['id' => 'HIST-02', 'type' => 'PRESTASI', 'title' => 'Juara 1 LKS Web Technologies (+50 Poin)', 'actor' => 'Muhammad Zaky Al-Faruq (XII RPL 1)', 'meta' => 'Diverifikasi Ahmad Fauzi, S.Kom', 'href' => '/kesiswaan/prestasi', 'time' => '18 mnt lalu'],
                ['id' => 'HIST-03', 'type' => 'AKADEMIK', 'title' => 'Jurnal Mapel Pemrograman Web (Pertemuan ke-12)', 'actor' => 'Ahmad Fauzi, S.Kom • Lab RPL 1', 'meta' => '31 Hadir • 1 Izin Lomba', 'href' => '/presensi/mapel/MKB-RPL-01/pertemuan/12', 'time' => '42 mnt lalu'],
                ['id' => 'HIST-04', 'type' => 'PELANGGARAN', 'title' => 'Terlambat Tap Gerbang Pagi (-10 Poin)', 'actor' => 'Faris Dimas Hidayatullah (XI TKJ 1)', 'meta' => 'Dalam Pembinaan Guru Piket', 'href' => '/kesiswaan/pelanggaran', 'time' => '1 jam lalu'],
                ['id' => 'HIST-05', 'type' => 'PERIZINAN', 'title' => 'Dispensasi Lomba LKS Provinsi Disetujui', 'actor' => 'Waka Kesiswaan → Gerbang Otomatis', 'meta' => 'Berlaku 01 Des – 03 Des 2026', 'href' => '/kesiswaan/perizinan', 'time' => '2 jam lalu'],
            ],
            'recentStudents' => [
                ['id' => 'sis-001', 'name' => 'Randi Pangalila Putra', 'nis' => '2011027', 'rombel' => 'XII RPL 1', 'rfid' => 'RFID-SMK-027', 'status' => 'Aktif', 'initial' => 'R'],
                ['id' => 'sis-002', 'name' => 'Salsa Bila Ramadhani', 'nis' => '2011028', 'rombel' => 'XI TKJ 2', 'rfid' => 'RFID-SMK-028', 'status' => 'Aktif', 'initial' => 'S'],
                ['id' => 'sis-003', 'name' => 'Muhammad Zaky Al-Faruq', 'nis' => '2011029', 'rombel' => 'XII RPL 1', 'rfid' => 'RFID-SMK-029', 'status' => 'Tugas Luar', 'initial' => 'M'],
                ['id' => 'sis-004', 'name' => 'Aisyah Nurul Izzah', 'nis' => '2011030', 'rombel' => 'X TB 1', 'rfid' => 'RFID-SMK-030', 'status' => 'Aktif', 'initial' => 'A'],
            ],
        ]);
    }
}
