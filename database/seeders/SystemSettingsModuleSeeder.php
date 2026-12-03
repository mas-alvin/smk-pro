<?php

namespace Database\Seeders;

use App\Models\InstitutionUnit;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\SatelliteApp;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Database\Seeder;

class SystemSettingsModuleSeeder extends Seeder
{
    public function run(): void
    {
        InstitutionUnit::query()->firstOrCreate(
            ['code' => 'UNIT-SMK-PA'],
            [
                'kind' => 'CAMPUS',
                'name' => 'Unit Sekolah SMK Putra',
                'leader' => 'K.H. Moh. Hasan Basri, Lc., M.Pd.I.',
                'address' => 'Jl. Raya Pegantenan Km. 7, Plakpak, Pegantenan, Pamekasan, Jawa Timur',
                'students_count' => 210,
                'status' => 'ACTIVE',
            ],
        );

        InstitutionUnit::query()->firstOrCreate(
            ['code' => 'UNIT-SMK-PI'],
            [
                'kind' => 'CAMPUS',
                'name' => 'Unit Sekolah SMK Putri',
                'leader' => 'Nyai Hj. Nurul Laili',
                'address' => 'Jl. Raya Plakpak Barat No. 12, Pegantenan, Pamekasan, Jawa Timur',
                'students_count' => 332,
                'status' => 'ACTIVE',
            ],
        );

        InstitutionUnit::query()->firstOrCreate(
            ['code' => 'UNIT-SMK'],
            [
                'kind' => 'UNIT',
                'name' => "SMK Al-Mujtama' Pro",
                'npsn' => '69981234',
                'level' => 'SMK (Kejuruan Teknologi & Bisnis)',
                'leader' => 'H. Mulyadi, S.E.',
                'status' => 'ACTIVE',
            ],
        );

        SatelliteApp::query()->firstOrCreate(
            ['code' => 'smk_attendance'],
            [
                'name' => 'SMK Attendance (RFID Gate & Presensi)',
                'client_id' => 'smk-gate-att-prod-2026',
                'redirect_uri' => 'https://attendance.almujtama.sch.id/oauth/callback',
                'scope' => 'read:people read:cards write:attendance_events',
                'connected_devices' => '4 Terminal',
                'status' => 'ACTIVE',
            ],
        );

        SatelliteApp::query()->firstOrCreate(
            ['code' => 'smk_akademik'],
            [
                'name' => 'SMK Akademik Core (KBM & Kurikulum)',
                'client_id' => 'smk-akad-core-prod-2026',
                'redirect_uri' => 'https://akademik.almujtama.sch.id/oauth/callback',
                'scope' => 'read:classes read:teachers write:grades',
                'connected_devices' => 'Web App',
                'status' => 'ACTIVE',
            ],
        );

        $superAdminRole = RbacRole::query()->firstOrCreate(
            ['role_code' => 'SUPER_ADMIN'],
            [
                'role_name' => 'Administrator Pusat',
                'scope_label' => 'Global Semua Unit',
                'permissions_json' => ['akademik.*', 'civitas.*', 'kesiswaan.*', 'presensi.*', 'pengaturan.*'],
                'description' => 'Akses penuh seluruh modul dan pengaturan sistem.',
            ],
        );

        RbacRole::query()->firstOrCreate(
            ['role_code' => 'WAKA_KESISWAAN'],
            [
                'role_name' => 'Waka Kesiswaan & BK',
                'scope_label' => 'Kesiswaan & Presensi',
                'permissions_json' => ['kesiswaan.*', 'presensi.rekap', 'presensi.monitoring'],
                'description' => 'Mengelola perizinan, poin kedisiplinan, takzir, asrama, dan tindak lanjut BK.',
            ],
        );

        RbacRole::query()->firstOrCreate(
            ['role_code' => 'GURU_PENGAMPU'],
            [
                'role_name' => 'Guru Mata Pelajaran',
                'scope_label' => 'Akademik & Jurnal Mapel',
                'permissions_json' => ['akademik.jadwal.view', 'presensi.mapel.*'],
                'description' => 'Mengisi jurnal pertemuan dan presensi siswa per mata pelajaran.',
            ],
        );

        $firstUser = User::query()->first();
        if ($firstUser) {
            RbacUserRole::query()->firstOrCreate(
                ['user_id' => $firstUser->id, 'rbac_role_id' => $superAdminRole->id],
                ['unit_scope' => 'Semua Unit', 'status' => 'ACTIVE'],
            );
        }

        $defaults = [
            ['setting_key' => 'school_name', 'setting_group' => 'GENERAL', 'label' => 'Nama Lembaga', 'setting_value' => "SMK Al-Mujtama' Pro", 'value_type' => 'string'],
            ['setting_key' => 'wa_gateway_enabled', 'setting_group' => 'NOTIFICATION', 'label' => 'Aktifkan Gateway WhatsApp Wali', 'setting_value' => 'true', 'value_type' => 'boolean'],
            ['setting_key' => 'auto_absent_cutoff', 'setting_group' => 'ATTENDANCE', 'label' => 'Batas Waktu Cutoff Alpa Harian', 'setting_value' => '08:30', 'value_type' => 'string'],
            ['setting_key' => 'rfid_debounce_seconds', 'setting_group' => 'ATTENDANCE', 'label' => 'Jeda Anti-Duplikasi Tap RFID (Detik)', 'setting_value' => '15', 'value_type' => 'integer'],
        ];

        foreach ($defaults as $row) {
            SystemSetting::query()->firstOrCreate(['setting_key' => $row['setting_key']], $row);
        }
    }
}
