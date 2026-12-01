<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class PresensiController extends Controller
{
    /**
     * Display Rekap Presensi & Log Tap RFID Terpusat.
     */
    public function index(): Response
    {
        $stats = [
            'attendance_rate' => '97.2%',
            'on_time' => 518,
            'late' => 14,
            'excused' => 10,
        ];

        $records = [
            [
                'id' => 'ATT-2026-081',
                'name' => 'Randi Pangalila Putra',
                'id_number' => '2024001',
                'role' => 'Siswa (XII RPL 1)',
                'campus' => 'Putra',
                'residence_type' => 'Anak Kos',
                'residence_detail' => 'Kos Putra Pak Hendra (Kamar 04)',
                'rfid_uid' => 'E2:80:68:5A',
                'tap_in' => '06:24:18',
                'tap_out' => '16:05:22',
                'gate' => 'Gate Utama Putra #01',
                'status' => 'PRESENT',
                'status_label' => 'Tepat Waktu',
            ],
            [
                'id' => 'ATT-2026-082',
                'name' => 'Salsa Bila Ramadhani',
                'id_number' => '2024002',
                'role' => 'Siswa (XI TKJ 2)',
                'campus' => 'Putri',
                'residence_type' => 'Asrama',
                'residence_detail' => 'Asrama Putri Al-Khadijah (A-102)',
                'rfid_uid' => 'C4:12:88:9F',
                'tap_in' => '-',
                'tap_out' => '-',
                'gate' => 'UKS Putri / Asrama',
                'status' => 'SICK',
                'status_label' => 'Sakit (Disetujui)',
            ],
            [
                'id' => 'ATT-2026-083',
                'name' => 'Muhammad Zaky Al-Faruq',
                'id_number' => '2024003',
                'role' => 'Siswa (XII RPL 1)',
                'campus' => 'Putra',
                'residence_type' => 'Reguler',
                'residence_detail' => 'Pulang Pergi (Orang Tua)',
                'rfid_uid' => 'A9:44:32:1B',
                'tap_in' => '-',
                'tap_out' => '-',
                'gate' => 'Tugas Dinas Luar',
                'status' => 'OFFICIAL_DUTY',
                'status_label' => 'Lomba LKS (Tugas Luar)',
            ],
            [
                'id' => 'ATT-2026-084',
                'name' => 'Aisyah Putri Azzahra',
                'id_number' => '2024004',
                'role' => 'Siswa (X TB 1)',
                'campus' => 'Putri',
                'residence_type' => 'Anak Kos',
                'residence_detail' => 'Kos Putri Melati Bu Dewi (Kamar 07)',
                'rfid_uid' => 'F1:90:54:2C',
                'tap_in' => '06:31:05',
                'tap_out' => '15:45:10',
                'gate' => 'Gate Utama Putri #02',
                'status' => 'PRESENT',
                'status_label' => 'Tepat Waktu',
            ],
            [
                'id' => 'ATT-2026-085',
                'name' => 'Faris Dimas Hidayatullah',
                'id_number' => '2024005',
                'role' => 'Siswa (XI TKJ 1)',
                'campus' => 'Putra',
                'residence_type' => 'Anak Kos',
                'residence_detail' => 'Kos Putra Pak Hendra (Kamar 02)',
                'rfid_uid' => 'D8:71:09:44',
                'tap_in' => '06:52:40',
                'tap_out' => '-',
                'gate' => 'Gate Utama Putra #02',
                'status' => 'LATE',
                'status_label' => 'Terlambat (+7 Mnt)',
            ],
            [
                'id' => 'ATT-2026-086',
                'name' => 'Ahmad Fauzi, S.Kom., M.T.',
                'id_number' => '198804152015051001',
                'role' => 'Guru (Kaprog RPL)',
                'campus' => 'Putra',
                'residence_type' => 'Guru / Staf',
                'residence_detail' => 'Kampus Putra',
                'rfid_uid' => 'G1:88:22:90',
                'tap_in' => '06:15:30',
                'tap_out' => '16:30:11',
                'gate' => 'Gate Utama Putra #01',
                'status' => 'PRESENT',
                'status_label' => 'Tepat Waktu',
            ],
            [
                'id' => 'ATT-2026-087',
                'name' => 'Siti Nurhaliza, S.Pd.',
                'id_number' => '198709222014042003',
                'role' => 'Guru (Bahasa Inggris)',
                'campus' => 'Putri',
                'residence_type' => 'Guru / Staf',
                'residence_detail' => 'Kampus Putri',
                'rfid_uid' => 'H9:33:41:2B',
                'tap_in' => '06:20:15',
                'tap_out' => '15:50:00',
                'gate' => 'Gate Utama Putri #01',
                'status' => 'PRESENT',
                'status_label' => 'Tepat Waktu',
            ],
        ];

        $dormResidents = [
            ['id' => 1, 'name' => 'Randi Pangalila Putra', 'class' => 'XII RPL 1', 'type' => 'Anak Kos', 'location' => 'Kos Putra Pak Hendra (Kamar 04)', 'curator' => 'Bapak Hendra', 'status' => 'PRESENT'],
            ['id' => 2, 'name' => 'Salsa Bila Ramadhani', 'class' => 'XI TKJ 2', 'type' => 'Asrama', 'location' => 'Asrama Putri Al-Khadijah (A-102)', 'curator' => 'Ustadzah Aminah', 'status' => 'SICK'],
            ['id' => 3, 'name' => 'Aisyah Putri Azzahra', 'class' => 'X TB 1', 'type' => 'Anak Kos', 'location' => 'Kos Putri Melati Bu Dewi (Kamar 07)', 'curator' => 'Ibu Dewi', 'status' => 'PRESENT'],
            ['id' => 4, 'name' => 'Faris Dimas Hidayatullah', 'class' => 'XI TKJ 1', 'type' => 'Anak Kos', 'location' => 'Kos Putra Pak Hendra (Kamar 02)', 'curator' => 'Bapak Hendra', 'status' => 'LATE'],
        ];

        return Inertia::render('Presensi/Monitoring', compact('stats', 'records', 'dormResidents'));
    }

    /**
     * Display Terminal Gate Satpam & Monitoring Perangkat.
     */
    public function gate(): Response
    {
        $terminals = [
            [
                'code' => 'GATE-PTRA-01',
                'name' => 'Gate Utama Putra (Inbound-01)',
                'ip' => '192.168.10.21',
                'device_type' => 'RFID 13.56 MHz + Barrier Gate Relay',
                'status' => 'ONLINE',
                'last_ping' => '2 detik yang lalu',
                'today_taps' => 312,
                'location' => 'Pos Satpam Gerbang Depan Putra',
            ],
            [
                'code' => 'GATE-PTRA-02',
                'name' => 'Gate Utama Putra (Outbound-02)',
                'ip' => '192.168.10.22',
                'device_type' => 'RFID 13.56 MHz Mifare Reader',
                'status' => 'ONLINE',
                'last_ping' => '4 detik yang lalu',
                'today_taps' => 208,
                'location' => 'Pos Satpam Gerbang Keluar Putra',
            ],
            [
                'code' => 'GATE-PTRI-01',
                'name' => 'Gate Utama Putri (Inbound-01)',
                'ip' => '192.168.20.15',
                'device_type' => 'RFID 13.56 MHz + Barrier Gate Relay',
                'status' => 'ONLINE',
                'last_ping' => '1 detik yang lalu',
                'today_taps' => 285,
                'location' => 'Pos Satpam Gerbang Kampus Putri',
            ],
            [
                'code' => 'GATE-ASRM-01',
                'name' => 'Terminal Pos Asrama Al-Ghazali',
                'ip' => '192.168.10.35',
                'device_type' => 'Mifare USB Desktop Card Terminal',
                'status' => 'ONLINE',
                'last_ping' => '10 detik yang lalu',
                'today_taps' => 142,
                'location' => 'Meja Piket Asrama Al-Ghazali',
            ],
        ];

        $recentTaps = [
            [
                'name' => 'Randi Pangalila Putra',
                'role' => 'Siswa - XII RPL 1',
                'card_uid' => 'E2:80:68:5A',
                'time' => '16:05:22',
                'terminal' => 'Gate Utama Putra #01',
                'direction' => 'OUT',
                'gate_action' => 'BARRIER_OPENED',
            ],
            [
                'name' => 'Ahmad Fauzi, S.Kom.',
                'role' => 'Guru Kejuruan RPL',
                'card_uid' => 'G1:88:22:90',
                'time' => '16:01:10',
                'terminal' => 'Gate Utama Putra #01',
                'direction' => 'OUT',
                'gate_action' => 'BARRIER_OPENED',
            ],
            [
                'name' => 'Aisyah Putri Azzahra',
                'role' => 'Siswa - X TB 1',
                'card_uid' => 'F1:90:54:2C',
                'time' => '15:45:10',
                'terminal' => 'Gate Utama Putri #01',
                'direction' => 'OUT',
                'gate_action' => 'BARRIER_OPENED',
            ],
        ];

        return Inertia::render('Presensi/TerminalGate', compact('terminals', 'recentTaps'));
    }

    /**
     * Display Presensi Siswa Harian & Anak Kos/Asrama.
     */
    public function siswa(): Response
    {
        return Inertia::render('Presensi/Siswa');
    }

    /**
     * Display Presensi Guru & Staf Multi-Lokasi.
     */
    public function guru(): Response
    {
        return Inertia::render('Presensi/Guru');
    }

    /**
     * Display Level 1 Daftar Mata Pelajaran & Realisasi Tatap Muka.
     */
    public function mapel(): Response
    {
        return Inertia::render('Presensi/Mapel');
    }

    /**
     * Display Level 2 Matriks 16 Pertemuan per Mata Pelajaran.
     */
    public function mapelShow(string $code): Response
    {
        return Inertia::render('Presensi/MapelShow', ['code' => $code]);
    }

    /**
     * Display Level 3 Detail Kehadiran Pertemuan & Sinkron Tap Gerbang.
     */
    public function mapelMeeting(string $code, int $meeting = 12): Response
    {
        return Inertia::render('Presensi/MapelMeeting', [
            'code' => $code,
            'meetingNumber' => max(1, min(16, $meeting)),
        ]);
    }

    /**
     * Display Layar Mesin Tap Presensi RFID Gerbang.
     */
    public function rfid(): Response
    {
        return Inertia::render('Presensi/RfidGerbang');
    }

    /**
     * Display Manajemen Presensi Otomatis Siswa Jadwal Khusus / Piket Pesantren.
     */
    public function otomatis(): Response
    {
        return Inertia::render('Presensi/Otomatis');
    }

    /**
     * Display Jadwal Presensi Minimal, Toleransi Terlambat & Maksimal Check-Out.
     */
    public function jadwal(): Response
    {
        return Inertia::render('Presensi/Jadwal');
    }

    /**
     * Display Notifikasi Wali (WhatsApp & Aplikasi Pesan Wali Mandiri).
     */
    public function notifikasi(): Response
    {
        return Inertia::render('Presensi/NotifikasiWali');
    }
}
