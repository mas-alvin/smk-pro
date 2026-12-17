<?php

namespace Database\Seeders;

use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use App\Services\SystemSettingService;
use Illuminate\Database\Seeder;

class SystemSettingsModuleSeeder extends Seeder
{
    public function run(): void
    {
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

        app(SystemSettingService::class)->ensureCoreSettings();
    }
}
