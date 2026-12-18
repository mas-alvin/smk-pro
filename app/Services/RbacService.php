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
     * @return array<int, array{group: string, permissions: array<int, array{key: string, label: string, submenu: string}>}>
     */
    public static function getPermissionCatalog(): array
    {
        return [
            [
                'group' => 'Utama',
                'permissions' => [
                    ['key' => 'dashboard.view', 'label' => 'Dashboard Analitik', 'submenu' => 'Menu Utama'],
                ],
            ],
            [
                'group' => 'Civitas Sekolah',
                'permissions' => [
                    ['key' => 'civitas.siswa.manage', 'label' => 'Data Siswa', 'submenu' => 'Manajemen Siswa'],
                    ['key' => 'civitas.mutasi.manage', 'label' => 'Mutasi & Alumni', 'submenu' => 'Manajemen Siswa'],
                    ['key' => 'civitas.guru.manage', 'label' => 'Data Guru', 'submenu' => 'Guru & Tendik'],
                    ['key' => 'civitas.staf.manage', 'label' => 'Pengurus & Staf', 'submenu' => 'Guru & Tendik'],
                    ['key' => 'civitas.penugasan.manage', 'label' => 'Penugasan Unit & Lokasi', 'submenu' => 'Guru & Tendik'],
                    ['key' => 'civitas.wali_bk.manage', 'label' => 'Wali Kelas & BK', 'submenu' => 'Guru & Tendik'],
                ],
            ],
            [
                'group' => 'Akademik & KBM',
                'permissions' => [
                    ['key' => 'akademik.tahun_ajaran.manage', 'label' => 'Tahun Ajaran', 'submenu' => 'Master Akademik'],
                    ['key' => 'akademik.jurusan.manage', 'label' => 'Jurusan & Kompetensi', 'submenu' => 'Master Akademik'],
                    ['key' => 'akademik.rombel.manage', 'label' => 'Rombel (Kelas)', 'submenu' => 'Master Akademik'],
                    ['key' => 'akademik.mapel.manage', 'label' => 'Mata Pelajaran', 'submenu' => 'Master Akademik'],
                    ['key' => 'akademik.jadwal.manage', 'label' => 'Jadwal Pelajaran', 'submenu' => 'Jadwal & Agenda KBM'],
                    ['key' => 'akademik.kalender.manage', 'label' => 'Kalender Akademik', 'submenu' => 'Jadwal & Agenda KBM'],
                    ['key' => 'akademik.kenaikan.manage', 'label' => 'Kenaikan & Kelulusan', 'submenu' => 'Jadwal & Agenda KBM'],
                ],
            ],
            [
                'group' => 'Presensi & Kehadiran',
                'permissions' => [
                    ['key' => 'presensi.monitoring.view', 'label' => 'Monitoring Presensi', 'submenu' => 'Presensi Harian & KBM'],
                    ['key' => 'presensi.siswa.manage', 'label' => 'Presensi Siswa', 'submenu' => 'Presensi Harian & KBM'],
                    ['key' => 'presensi.mapel.manage', 'label' => 'Absensi & Jurnal Mapel', 'submenu' => 'Presensi Harian & KBM'],
                    ['key' => 'presensi.guru.manage', 'label' => 'Presensi Guru & Staf', 'submenu' => 'Presensi Harian & KBM'],
                    ['key' => 'presensi.timeline.view', 'label' => 'Stand Absen (Timeline)', 'submenu' => 'Gerbang RFID & Otomatisasi'],
                    ['key' => 'presensi.gate.manage', 'label' => 'Terminal Gerbang', 'submenu' => 'Gerbang RFID & Otomatisasi'],
                    ['key' => 'presensi.jadwal.manage', 'label' => 'Jadwal Presensi & Jam', 'submenu' => 'Gerbang RFID & Otomatisasi'],
                    ['key' => 'presensi.otomatis.manage', 'label' => 'Presensi Otomatis (Piket)', 'submenu' => 'Gerbang RFID & Otomatisasi'],
                    ['key' => 'presensi.notifikasi.manage', 'label' => 'Notifikasi Wali & Pesan', 'submenu' => 'Gerbang RFID & Otomatisasi'],
                    ['key' => 'presensi.rekap_bk.manage', 'label' => 'Rekap & Tindak Lanjut BK', 'submenu' => 'Rekap & Laporan Absensi'],
                    ['key' => 'presensi.rekap_siswa.view', 'label' => 'Rekap Absensi Siswa', 'submenu' => 'Rekap & Laporan Absensi'],
                    ['key' => 'presensi.rekap_guru.view', 'label' => 'Rekap Absensi Guru', 'submenu' => 'Rekap & Laporan Absensi'],
                ],
            ],
            [
                'group' => 'Kesiswaan & Disiplin',
                'permissions' => [
                    ['key' => 'kesiswaan.perizinan.manage', 'label' => 'Perizinan', 'submenu' => 'Perizinan & Layanan BK'],
                    ['key' => 'kesiswaan.persetujuan_bk.manage', 'label' => 'Persetujuan BK', 'submenu' => 'Perizinan & Layanan BK'],
                    ['key' => 'kesiswaan.perizinan_jenis.manage', 'label' => 'Jenis Perizinan', 'submenu' => 'Perizinan & Layanan BK'],
                    ['key' => 'kesiswaan.prestasi.manage', 'label' => 'Riwayat Prestasi', 'submenu' => 'Prestasi Siswa'],
                    ['key' => 'kesiswaan.prestasi_kategori.manage', 'label' => 'Kategori Prestasi', 'submenu' => 'Prestasi Siswa'],
                    ['key' => 'kesiswaan.prestasi_peringkat.view', 'label' => 'Peringkat Poin Siswa', 'submenu' => 'Prestasi Siswa'],
                    ['key' => 'kesiswaan.pelanggaran.manage', 'label' => 'Log Pelanggaran Siswa', 'submenu' => 'Pelanggaran & Pembinaan'],
                    ['key' => 'kesiswaan.pelanggaran_kategori.manage', 'label' => 'Kategori & Bobot Pelanggaran', 'submenu' => 'Pelanggaran & Pembinaan'],
                    ['key' => 'kesiswaan.pelanggaran_akumulasi.view', 'label' => 'Akumulasi Poin Pelanggaran', 'submenu' => 'Pelanggaran & Pembinaan'],
                ],
            ],
            [
                'group' => 'Pengaturan Sistem',
                'permissions' => [
                    ['key' => 'pengaturan.rbac.manage', 'label' => 'Role & Hak Akses', 'submenu' => 'Menu Langsung'],
                    ['key' => 'pengaturan.kartu.manage', 'label' => 'Manajemen Kartu', 'submenu' => 'Menu Langsung'],
                    ['key' => 'pengaturan.setting.manage', 'label' => 'Pengaturan Sistem', 'submenu' => 'Menu Langsung'],
                    ['key' => 'profil.manage', 'label' => 'Profil Akun Saya', 'submenu' => 'Menu Langsung'],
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
