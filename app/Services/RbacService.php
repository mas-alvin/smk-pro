<?php

namespace App\Services;

use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class RbacService
{
    /**
     * @return array<string, mixed>
     */
    public function getOverview(): array
    {
        $roles = RbacRole::query()
            ->select(['id', 'role_code', 'role_name', 'scope_label', 'permissions_json'])
            ->withCount('userRoles')
            ->orderBy('id')
            ->get()
            ->map(fn (RbacRole $r): array => [
                'id' => $r->id,
                'role_code' => $r->role_code,
                'role_name' => $r->role_name,
                'scope_label' => $r->scope_label,
                'permissions_json' => $r->permissions_json ?? [],
                'users_count' => (int) ($r->user_roles_count ?? 0),
            ])
            ->values()
            ->all();

        $assignments = RbacUserRole::query()
            ->select(['id', 'user_id', 'rbac_role_id', 'unit_scope', 'status'])
            ->with(['user:id,name,email', 'role:id,role_code,role_name'])
            ->orderByDesc('id')
            ->get()
            ->map(fn (RbacUserRole $ur): array => [
                'id' => $ur->id,
                'user_id' => $ur->user_id,
                'user_name' => $ur->user?->name,
                'user_email' => $ur->user?->email,
                'rbac_role_id' => $ur->rbac_role_id,
                'role_name' => $ur->role?->role_name,
                'unit_scope' => $ur->unit_scope,
                'status' => $ur->status,
            ])
            ->values()
            ->all();

        $users = User::query()
            ->select(['id', 'name', 'email'])
            ->orderBy('name')
            ->limit(100)
            ->get()
            ->toArray();

        return [
            'roles' => $roles,
            'assignments' => $assignments,
            'user_options' => $users,
            'permission_catalog' => self::getPermissionCatalog(),
            'summary' => [
                'total_roles' => count($roles),
                'total_assignments' => count($assignments),
            ],
        ];
    }

    /**
     * @return array<int, array{group: string, permissions: array<int, array{key: string, label: string}>}>
     */
    public static function getPermissionCatalog(): array
    {
        return [
            [
                'group' => 'Beranda & Profil',
                'permissions' => [
                    ['key' => 'dashboard.view', 'label' => 'Lihat Dashboard Analitik'],
                    ['key' => 'profil.manage', 'label' => 'Kelola Profil Akun'],
                ],
            ],
            [
                'group' => 'Akademik & Kurikulum',
                'permissions' => [
                    ['key' => 'akademik.tahun_ajaran.manage', 'label' => 'Tahun Ajaran'],
                    ['key' => 'akademik.jurusan.manage', 'label' => 'Jurusan & Kompetensi'],
                    ['key' => 'akademik.rombel.manage', 'label' => 'Rombel (Kelas)'],
                    ['key' => 'akademik.mapel.manage', 'label' => 'Mata Pelajaran'],
                    ['key' => 'akademik.jadwal.manage', 'label' => 'Jadwal Pelajaran'],
                    ['key' => 'akademik.kalender.manage', 'label' => 'Kalender Akademik'],
                    ['key' => 'akademik.kenaikan.manage', 'label' => 'Kenaikan & Kelulusan'],
                ],
            ],
            [
                'group' => 'Civitas (Siswa, Guru & Staf)',
                'permissions' => [
                    ['key' => 'civitas.siswa.manage', 'label' => 'Data Siswa & Cetak Kartu'],
                    ['key' => 'civitas.rfid.manage', 'label' => 'Kartu RFID Siswa'],
                    ['key' => 'civitas.mutasi.manage', 'label' => 'Mutasi & Alumni'],
                    ['key' => 'civitas.guru.manage', 'label' => 'Data Guru & Cetak Kartu'],
                    ['key' => 'civitas.penugasan.manage', 'label' => 'Penugasan Lintas Unit'],
                    ['key' => 'civitas.wali_bk.manage', 'label' => 'Plotting Wali Kelas & BK'],
                    ['key' => 'civitas.staf.manage', 'label' => 'Pengurus & Staf'],
                ],
            ],
            [
                'group' => 'Kesiswaan & Disiplin',
                'permissions' => [
                    ['key' => 'kesiswaan.perizinan.manage', 'label' => 'Perizinan Siswa'],
                    ['key' => 'kesiswaan.perizinan_jenis.manage', 'label' => 'Jenis Perizinan'],
                    ['key' => 'kesiswaan.prestasi.manage', 'label' => 'Prestasi & Poin Positif'],
                    ['key' => 'kesiswaan.pelanggaran.manage', 'label' => 'Pelanggaran & Akumulasi'],
                    ['key' => 'kesiswaan.takzir.manage', 'label' => 'Takzir & Pembinaan'],
                    ['key' => 'kesiswaan.asrama.manage', 'label' => 'Asrama / Pondok'],
                ],
            ],
            [
                'group' => 'Presensi & Gerbang RFID',
                'permissions' => [
                    ['key' => 'presensi.monitoring.view', 'label' => 'Monitoring Presensi'],
                    ['key' => 'presensi.rekap_bk.manage', 'label' => 'Rekap Presensi (BK)'],
                    ['key' => 'presensi.siswa.manage', 'label' => 'Presensi Harian Siswa'],
                    ['key' => 'presensi.guru.manage', 'label' => 'Presensi Guru & Staf'],
                    ['key' => 'presensi.mapel.manage', 'label' => 'Absensi & Jurnal Mapel'],
                    ['key' => 'presensi.rfid.manage', 'label' => 'Presensi RFID Gerbang'],
                    ['key' => 'presensi.gate.manage', 'label' => 'Terminal Gerbang'],
                    ['key' => 'presensi.otomatis.manage', 'label' => 'Presensi Otomatis (Piket)'],
                    ['key' => 'presensi.jadwal.manage', 'label' => 'Jadwal Presensi & Cronjob'],
                    ['key' => 'presensi.notifikasi.manage', 'label' => 'Notifikasi Wali'],
                ],
            ],
            [
                'group' => 'Pengaturan Sistem',
                'permissions' => [
                    ['key' => 'pengaturan.lembaga.manage', 'label' => 'Identitas & Unit Lembaga'],
                    ['key' => 'pengaturan.satelit.manage', 'label' => 'Aplikasi Satelit / SSO'],
                    ['key' => 'pengaturan.rbac.manage', 'label' => 'Role & Hak Akses'],
                    ['key' => 'pengaturan.kartu.manage', 'label' => 'Manajemen Kartu'],
                    ['key' => 'pengaturan.setting.manage', 'label' => 'Pengaturan Sistem'],
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getLazyRoleDetail(RbacRole $role): array
    {
        return [
            'id' => $role->id,
            'description' => $role->description,
        ];
    }

    public function createRole(array $data): RbacRole
    {
        return DB::transaction(fn (): RbacRole => RbacRole::query()->create([
            'role_code' => $data['role_code'],
            'role_name' => $data['role_name'],
            'scope_label' => $data['scope_label'],
            'permissions_json' => array_values(array_unique($data['permissions_json'])),
            'description' => $data['description'] ?? null,
        ]));
    }

    public function updateRole(RbacRole $role, array $data): RbacRole
    {
        return DB::transaction(function () use ($role, $data): RbacRole {
            $role->update([
                'role_name' => $data['role_name'],
                'scope_label' => $data['scope_label'],
                'permissions_json' => array_values(array_unique($data['permissions_json'])),
                'description' => $data['description'] ?? null,
            ]);

            return $role->fresh();
        });
    }

    public function assignUserRole(array $data): RbacUserRole
    {
        return DB::transaction(fn (): RbacUserRole => RbacUserRole::query()->updateOrCreate(
            [
                'user_id' => (int) $data['user_id'],
                'rbac_role_id' => (int) $data['rbac_role_id'],
            ],
            [
                'unit_scope' => $data['unit_scope'],
                'status' => 'ACTIVE',
            ],
        ));
    }

    public function revokeAssignment(RbacUserRole $assignment): int
    {
        $id = $assignment->id;
        DB::transaction(fn () => $assignment->delete());

        return $id;
    }
}
