<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class PengaturanController extends Controller
{
    /**
     * Display Lembaga & Unit Kerja Pendidikan.
     */
    public function lembaga(): Response
    {
        $campuses = [
            [
                'code' => 'KMP-01-PTR',
                'name' => 'Kampus Putra (Pondok & SMK)',
                'address' => 'Jl. Raya Pegantenan Km. 7, Plakpak, Pegantenan, Pamekasan, Jawa Timur',
                'leader' => 'K.H. Moh. Hasan Basri, Lc., M.Pd.I.',
                'units' => 'SMK RPL, SMK TKJ, Diniyah Ula & Wustha',
                'students' => 312,
                'status' => 'ACTIVE',
            ],
            [
                'code' => 'KMP-02-PTR',
                'name' => 'Kampus Putri (Pondok & SMK)',
                'address' => 'Jl. Raya Plakpak Barat No. 12, Pegantenan, Pamekasan, Jawa Timur',
                'leader' => 'Nyai Hj. Nurul Laili',
                'units' => 'SMK Tata Busana, Tahfidz Putri, Diniyah Putri',
                'students' => 230,
                'status' => 'ACTIVE',
            ],
        ];

        $units = [
            [
                'code' => 'UNIT-SMK',
                'name' => 'SMK Al-Mujtama\' Pro',
                'level' => 'SMK (Kejuruan Teknologi & Bisnis)',
                'npsn' => '69981234',
                'principal' => 'H. Mulyadi, S.E.',
                'status' => 'ACTIVE',
            ],
            [
                'code' => 'UNIT-PNDK',
                'name' => 'Pondok Pesantren Al-Mujtama\' Pusat',
                'level' => 'Pondok Salaf & Tahfidzul Qur\'an',
                'npsn' => 'PP-0829103',
                'principal' => 'K.H. Moh. Hasan Basri, Lc.',
                'status' => 'ACTIVE',
            ],
        ];

        return Inertia::render('Pengaturan/Lembaga', compact('campuses', 'units'));
    }

    /**
     * Display Aplikasi Satelit & OAuth 2.0 Clients.
     */
    public function satelit(): Response
    {
        $applications = [
            [
                'code' => 'smk_attendance',
                'name' => 'SMK Attendance (RFID Gate & Presensi)',
                'client_id' => 'smk-gate-att-prod-2026',
                'redirect_uri' => 'https://attendance.almujtama.sch.id/oauth/callback',
                'scope' => 'read:people read:cards write:attendance_events',
                'status' => 'ACTIVE',
                'connected_devices' => '4 Terminal',
            ],
            [
                'code' => 'smk_akademik',
                'name' => 'SMK Akademik Core (KBM & Kurikulum)',
                'client_id' => 'smk-akad-core-prod-2026',
                'redirect_uri' => 'https://akademik.almujtama.sch.id/oauth/callback',
                'scope' => 'read:classes read:teachers write:grades',
                'status' => 'ACTIVE',
                'connected_devices' => 'Web App',
            ],
            [
                'code' => 'portal_wali_santri',
                'name' => 'Portal Mobile Wali Santri & Orang Tua',
                'client_id' => 'portal-wali-mobile-2026',
                'redirect_uri' => 'https://wali.almujtama.sch.id/auth/sso/callback',
                'scope' => 'read:student_records read:attendance_summary',
                'status' => 'ACTIVE',
                'connected_devices' => 'Mobile App',
            ],
            [
                'code' => 'cbt_exam_center',
                'name' => 'CBT Exam & Ujian Kejuruan',
                'client_id' => 'cbt-exam-secure-2026',
                'redirect_uri' => 'https://cbt.almujtama.sch.id/sso/login',
                'scope' => 'read:students read:classes',
                'status' => 'ACTIVE',
                'connected_devices' => 'Lab Server',
            ],
        ];

        return Inertia::render('Pengaturan/Satelit', compact('applications'));
    }

    /**
     * Display Pengaturan Umum Sistem.
     */
    public function setting(): Response
    {
        $settings = [
            'app_name' => 'E-Al-Mujtama\' Pro - Sistem Akademik Pusat',
            'academic_year' => '2026/2027',
            'semester' => 'Ganjil',
            'gate_open_time' => '05:30',
            'gate_ontime_limit' => '06:45',
            'gate_tolerance_minutes' => 15,
            'gate_night_curfew' => '21:30',
            'tap_debounce_seconds' => 10,
            'api_rate_limit' => '60 req/minute',
            'dapodik_sync' => 'Otomatis (Pukul 02:00 WIB)',
            'backup_retention_days' => 30,
        ];

        return Inertia::render('Pengaturan/Setting', compact('settings'));
    }

    /**
     * Display RBAC roles, permission matrix, and multi-app user assignments.
     */
    public function rbac(): Response
    {
        return Inertia::render('Pengaturan/Rbac');
    }
}
