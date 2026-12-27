<?php

namespace App\Services;

use App\Models\Person;
use App\Models\RbacRole;
use App\Models\RbacUserRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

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
            ->orderBy('id')
            ->get()
            ->map(fn (RbacUserRole $ur): array => [
                'id' => $ur->id,
                'user_id' => $ur->user_id,
                'user_name' => $ur->user?->name,
                'user_email' => $ur->user?->email,
                'rbac_role_id' => $ur->rbac_role_id,
                'role_code' => $ur->role?->role_code,
                'role_name' => $ur->role?->role_name,
                'unit_scope' => $ur->unit_scope,
                'status' => $ur->status,
            ])
            ->values()
            ->all();

        $userAssignments = collect($assignments)
            ->groupBy('user_id')
            ->map(function ($rows, $userId): array {
                $first = $rows->first();

                return [
                    'id' => (int) $userId,
                    'user_id' => (int) $userId,
                    'user_name' => $first['user_name'],
                    'user_email' => $first['user_email'],
                    'unit_scope' => $first['unit_scope'],
                    'status' => $first['status'],
                    'rbac_role_ids' => $rows->pluck('rbac_role_id')->unique()->values()->all(),
                    'roles' => $rows->map(fn (array $r): array => [
                        'assignment_id' => $r['id'],
                        'rbac_role_id' => $r['rbac_role_id'],
                        'role_code' => $r['role_code'],
                        'role_name' => $r['role_name'],
                    ])->values()->all(),
                ];
            })
            ->sortBy('user_name')
            ->values()
            ->all();

        $users = User::query()
            ->select(['id', 'name', 'email'])
            ->orderBy('name')
            ->limit(250)
            ->get()
            ->toArray();

        return [
            'roles' => $roles,
            'assignments' => $assignments,
            'user_assignments' => $userAssignments,
            'user_options' => $users,
            'permission_catalog' => self::getPermissionCatalog(),
            'summary' => [
                'total_roles' => count($roles),
                'total_assignments' => count($userAssignments),
            ],
        ];
    }

    /**
     * Katalog permission terstruktur: Modul (group) -> Menu (menus) -> Fitur/Aksi (features).
     * Tetap menyertakan `permissions` datar untuk kompatibilitas API & pencarian.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function getPermissionCatalog(): array
    {
        $catalog = [
            [
                'group' => 'Utama',
                'menus' => [
                    [
                        'menu_key' => 'dashboard',
                        'menu' => 'Dashboard Analitik',
                        'submenu' => 'Menu Utama',
                        'features' => [
                            ['key' => 'dashboard.view', 'label' => 'Lihat Dashboard', 'action' => 'view'],
                            ['key' => 'dashboard.export', 'label' => 'Ekspor Ringkasan', 'action' => 'export'],
                        ],
                    ],
                ],
            ],
            [
                'group' => 'Civitas Sekolah',
                'menus' => [
                    [
                        'menu_key' => 'civitas.siswa',
                        'menu' => 'Data Siswa',
                        'submenu' => 'Manajemen Siswa',
                        'features' => [
                            ['key' => 'civitas.siswa.view', 'label' => 'Lihat Daftar & Detail', 'action' => 'view'],
                            ['key' => 'civitas.siswa.create', 'label' => 'Tambah Siswa', 'action' => 'create'],
                            ['key' => 'civitas.siswa.update', 'label' => 'Edit Biodata & Foto', 'action' => 'update'],
                            ['key' => 'civitas.siswa.delete', 'label' => 'Hapus Siswa', 'action' => 'delete'],
                            ['key' => 'civitas.siswa.print_card', 'label' => 'Cetak Kartu Pelajar', 'action' => 'print_card'],
                        ],
                    ],
                    [
                        'menu_key' => 'civitas.mutasi',
                        'menu' => 'Mutasi & Alumni',
                        'submenu' => 'Manajemen Siswa',
                        'features' => [
                            ['key' => 'civitas.mutasi.view', 'label' => 'Lihat Riwayat Mutasi', 'action' => 'view'],
                            ['key' => 'civitas.mutasi.create', 'label' => 'Catat Mutasi / Keluar', 'action' => 'create'],
                            ['key' => 'civitas.mutasi.delete', 'label' => 'Hapus Mutasi', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'civitas.guru',
                        'menu' => 'Data Guru',
                        'submenu' => 'Guru & Tendik',
                        'features' => [
                            ['key' => 'civitas.guru.view', 'label' => 'Lihat Daftar & Detail', 'action' => 'view'],
                            ['key' => 'civitas.guru.create', 'label' => 'Tambah Guru', 'action' => 'create'],
                            ['key' => 'civitas.guru.update', 'label' => 'Edit Biodata & Foto', 'action' => 'update'],
                            ['key' => 'civitas.guru.delete', 'label' => 'Hapus Guru', 'action' => 'delete'],
                            ['key' => 'civitas.guru.print_card', 'label' => 'Cetak ID Card Guru', 'action' => 'print_card'],
                        ],
                    ],
                    [
                        'menu_key' => 'civitas.staf',
                        'menu' => 'Pengurus & Staf',
                        'submenu' => 'Guru & Tendik',
                        'features' => [
                            ['key' => 'civitas.staf.view', 'label' => 'Lihat Daftar & Detail', 'action' => 'view'],
                            ['key' => 'civitas.staf.create', 'label' => 'Tambah Staf', 'action' => 'create'],
                            ['key' => 'civitas.staf.update', 'label' => 'Edit Biodata & Foto', 'action' => 'update'],
                            ['key' => 'civitas.staf.delete', 'label' => 'Hapus Staf', 'action' => 'delete'],
                            ['key' => 'civitas.staf.print_card', 'label' => 'Cetak ID Card Staf', 'action' => 'print_card'],
                        ],
                    ],
                    [
                        'menu_key' => 'civitas.penugasan',
                        'menu' => 'Penugasan Unit & Lokasi',
                        'submenu' => 'Guru & Tendik',
                        'features' => [
                            ['key' => 'civitas.penugasan.view', 'label' => 'Lihat Penugasan', 'action' => 'view'],
                            ['key' => 'civitas.penugasan.create', 'label' => 'Tambah Penugasan', 'action' => 'create'],
                            ['key' => 'civitas.penugasan.update', 'label' => 'Edit Penugasan', 'action' => 'update'],
                            ['key' => 'civitas.penugasan.delete', 'label' => 'Hapus Penugasan', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'civitas.wali_bk',
                        'menu' => 'Wali Kelas & BK',
                        'submenu' => 'Guru & Tendik',
                        'features' => [
                            ['key' => 'civitas.wali_bk.view', 'label' => 'Lihat Plotting Wali & BK', 'action' => 'view'],
                            ['key' => 'civitas.wali_bk.create', 'label' => 'Tetapkan Wali & BK', 'action' => 'create'],
                            ['key' => 'civitas.wali_bk.update', 'label' => 'Edit Wali & BK', 'action' => 'update'],
                            ['key' => 'civitas.wali_bk.delete', 'label' => 'Hapus Plotting', 'action' => 'delete'],
                        ],
                    ],
                ],
            ],
            [
                'group' => 'Akademik & KBM',
                'menus' => [
                    [
                        'menu_key' => 'akademik.tahun_ajaran',
                        'menu' => 'Tahun Ajaran',
                        'submenu' => 'Master Akademik',
                        'features' => [
                            ['key' => 'akademik.tahun_ajaran.view', 'label' => 'Lihat Tahun Ajaran', 'action' => 'view'],
                            ['key' => 'akademik.tahun_ajaran.create', 'label' => 'Tambah Tahun Ajaran', 'action' => 'create'],
                            ['key' => 'akademik.tahun_ajaran.update', 'label' => 'Edit Tahun Ajaran', 'action' => 'update'],
                            ['key' => 'akademik.tahun_ajaran.activate', 'label' => 'Aktifkan Tahun Ajaran', 'action' => 'activate'],
                            ['key' => 'akademik.tahun_ajaran.delete', 'label' => 'Hapus Tahun Ajaran', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.jurusan',
                        'menu' => 'Jurusan & Kompetensi',
                        'submenu' => 'Master Akademik',
                        'features' => [
                            ['key' => 'akademik.jurusan.view', 'label' => 'Lihat Jurusan', 'action' => 'view'],
                            ['key' => 'akademik.jurusan.create', 'label' => 'Tambah Jurusan', 'action' => 'create'],
                            ['key' => 'akademik.jurusan.update', 'label' => 'Edit Jurusan', 'action' => 'update'],
                            ['key' => 'akademik.jurusan.delete', 'label' => 'Hapus Jurusan', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.rombel',
                        'menu' => 'Rombel (Kelas)',
                        'submenu' => 'Master Akademik',
                        'features' => [
                            ['key' => 'akademik.rombel.view', 'label' => 'Lihat Rombel', 'action' => 'view'],
                            ['key' => 'akademik.rombel.create', 'label' => 'Tambah Rombel', 'action' => 'create'],
                            ['key' => 'akademik.rombel.update', 'label' => 'Edit Rombel', 'action' => 'update'],
                            ['key' => 'akademik.rombel.delete', 'label' => 'Hapus Rombel', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.mapel',
                        'menu' => 'Mata Pelajaran',
                        'submenu' => 'Master Akademik',
                        'features' => [
                            ['key' => 'akademik.mapel.view', 'label' => 'Lihat Mapel', 'action' => 'view'],
                            ['key' => 'akademik.mapel.create', 'label' => 'Tambah Mapel', 'action' => 'create'],
                            ['key' => 'akademik.mapel.update', 'label' => 'Edit Mapel', 'action' => 'update'],
                            ['key' => 'akademik.mapel.delete', 'label' => 'Hapus Mapel', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.jadwal',
                        'menu' => 'Jadwal Pelajaran',
                        'submenu' => 'Jadwal & Agenda KBM',
                        'features' => [
                            ['key' => 'akademik.jadwal.view', 'label' => 'Lihat Jadwal & Matriks', 'action' => 'view'],
                            ['key' => 'akademik.jadwal.create', 'label' => 'Tambah Jadwal', 'action' => 'create'],
                            ['key' => 'akademik.jadwal.update', 'label' => 'Edit Jadwal', 'action' => 'update'],
                            ['key' => 'akademik.jadwal.delete', 'label' => 'Hapus Jadwal', 'action' => 'delete'],
                            ['key' => 'akademik.jadwal.settings', 'label' => 'Atur Hari Libur & JP', 'action' => 'settings'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.kalender',
                        'menu' => 'Kalender Akademik',
                        'submenu' => 'Jadwal & Agenda KBM',
                        'features' => [
                            ['key' => 'akademik.kalender.view', 'label' => 'Lihat Kalender & Agenda', 'action' => 'view'],
                            ['key' => 'akademik.kalender.create', 'label' => 'Tambah Agenda', 'action' => 'create'],
                            ['key' => 'akademik.kalender.update', 'label' => 'Edit Agenda', 'action' => 'update'],
                            ['key' => 'akademik.kalender.delete', 'label' => 'Hapus Agenda', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'akademik.kenaikan',
                        'menu' => 'Kenaikan & Kelulusan',
                        'submenu' => 'Jadwal & Agenda KBM',
                        'features' => [
                            ['key' => 'akademik.kenaikan.view', 'label' => 'Lihat Kandidat & Batch', 'action' => 'view'],
                            ['key' => 'akademik.kenaikan.promote', 'label' => 'Proses Kenaikan Kelas', 'action' => 'promote'],
                            ['key' => 'akademik.kenaikan.graduate', 'label' => 'Proses Kelulusan', 'action' => 'graduate'],
                            ['key' => 'akademik.kenaikan.delete', 'label' => 'Hapus Batch', 'action' => 'delete'],
                        ],
                    ],
                ],
            ],
            [
                'group' => 'Presensi & Kehadiran',
                'menus' => [
                    [
                        'menu_key' => 'presensi.monitoring',
                        'menu' => 'Monitoring Presensi',
                        'submenu' => 'Presensi Harian & KBM',
                        'features' => [
                            ['key' => 'presensi.monitoring.view', 'label' => 'Lihat Monitoring Live', 'action' => 'view'],
                            ['key' => 'presensi.monitoring.export', 'label' => 'Ekspor Monitoring', 'action' => 'export'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.siswa',
                        'menu' => 'Presensi Siswa',
                        'submenu' => 'Presensi Harian & KBM',
                        'features' => [
                            ['key' => 'presensi.siswa.view', 'label' => 'Lihat Log Harian Siswa', 'action' => 'view'],
                            ['key' => 'presensi.siswa.update', 'label' => 'Koreksi Status Siswa', 'action' => 'update'],
                            ['key' => 'presensi.siswa.export', 'label' => 'Ekspor Data Presensi', 'action' => 'export'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.mapel',
                        'menu' => 'Absensi & Jurnal Mapel',
                        'submenu' => 'Presensi Harian & KBM',
                        'features' => [
                            ['key' => 'presensi.mapel.view', 'label' => 'Lihat Jadwal & Matriks', 'action' => 'view'],
                            ['key' => 'presensi.mapel.fill_journal', 'label' => 'Isi Jurnal & Simpan Absen', 'action' => 'fill_journal'],
                            ['key' => 'presensi.mapel.manage_labels', 'label' => 'Kelola Label Siswa', 'action' => 'manage_labels'],
                            ['key' => 'presensi.mapel.manage_meetings', 'label' => 'Atur Pertemuan, UTS/UAS & Pengganti (Admin)', 'action' => 'manage_meetings'],
                            ['key' => 'presensi.mapel.finalize', 'label' => 'Finalisasi Pertemuan', 'action' => 'finalize'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.guru',
                        'menu' => 'Presensi Guru & Staf',
                        'submenu' => 'Presensi Harian & KBM',
                        'features' => [
                            ['key' => 'presensi.guru.view', 'label' => 'Lihat Log Harian Guru', 'action' => 'view'],
                            ['key' => 'presensi.guru.update', 'label' => 'Koreksi Status Guru', 'action' => 'update'],
                            ['key' => 'presensi.guru.export', 'label' => 'Ekspor Data Presensi', 'action' => 'export'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.timeline',
                        'menu' => 'Stand Absen (Timeline)',
                        'submenu' => 'Gerbang RFID & Otomatisasi',
                        'features' => [
                            ['key' => 'presensi.timeline.view', 'label' => 'Lihat Stand Timeline', 'action' => 'view'],
                            ['key' => 'presensi.timeline.tap_manual', 'label' => 'Simulasi / Tap Manual', 'action' => 'tap_manual'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.gate',
                        'menu' => 'Terminal Gerbang',
                        'submenu' => 'Gerbang RFID & Otomatisasi',
                        'features' => [
                            ['key' => 'presensi.gate.view', 'label' => 'Lihat Perangkat Gate', 'action' => 'view'],
                            ['key' => 'presensi.gate.create', 'label' => 'Tambah Perangkat', 'action' => 'create'],
                            ['key' => 'presensi.gate.update', 'label' => 'Edit / Rotate Token', 'action' => 'update'],
                            ['key' => 'presensi.gate.delete', 'label' => 'Hapus Perangkat', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.jadwal',
                        'menu' => 'Jadwal Presensi & Jam',
                        'submenu' => 'Gerbang RFID & Otomatisasi',
                        'features' => [
                            ['key' => 'presensi.jadwal.view', 'label' => 'Lihat Aturan Jam Tap', 'action' => 'view'],
                            ['key' => 'presensi.jadwal.create', 'label' => 'Tambah Aturan Jam', 'action' => 'create'],
                            ['key' => 'presensi.jadwal.update', 'label' => 'Edit Aturan Jam', 'action' => 'update'],
                            ['key' => 'presensi.jadwal.delete', 'label' => 'Hapus Aturan Jam', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.otomatis',
                        'menu' => 'Presensi Otomatis (Piket)',
                        'submenu' => 'Gerbang RFID & Otomatisasi',
                        'features' => [
                            ['key' => 'presensi.otomatis.view', 'label' => 'Lihat Aturan Otomatis', 'action' => 'view'],
                            ['key' => 'presensi.otomatis.create', 'label' => 'Tambah Aturan Otomatis', 'action' => 'create'],
                            ['key' => 'presensi.otomatis.update', 'label' => 'Edit / Toggle Status', 'action' => 'update'],
                            ['key' => 'presensi.otomatis.delete', 'label' => 'Hapus Aturan Otomatis', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.notifikasi',
                        'menu' => 'Notifikasi Wali & Pesan',
                        'submenu' => 'Gerbang RFID & Otomatisasi',
                        'features' => [
                            ['key' => 'presensi.notifikasi.view', 'label' => 'Lihat Log Notifikasi', 'action' => 'view'],
                            ['key' => 'presensi.notifikasi.send', 'label' => 'Kirim / Kirim Ulang Pesan', 'action' => 'send'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.rekap_bk',
                        'menu' => 'Rekap & Tindak Lanjut BK',
                        'submenu' => 'Rekap & Laporan Absensi',
                        'features' => [
                            ['key' => 'presensi.rekap_bk.view', 'label' => 'Lihat Rekap & Catatan BK', 'action' => 'view'],
                            ['key' => 'presensi.rekap_bk.create', 'label' => 'Tambah Tindak Lanjut', 'action' => 'create'],
                            ['key' => 'presensi.rekap_bk.delete', 'label' => 'Hapus Tindak Lanjut', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.rekap_siswa',
                        'menu' => 'Rekap Absensi Siswa',
                        'submenu' => 'Rekap & Laporan Absensi',
                        'features' => [
                            ['key' => 'presensi.rekap_siswa.view', 'label' => 'Lihat Rekap Siswa', 'action' => 'view'],
                            ['key' => 'presensi.rekap_siswa.export', 'label' => 'Ekspor Rekap Siswa', 'action' => 'export'],
                        ],
                    ],
                    [
                        'menu_key' => 'presensi.rekap_guru',
                        'menu' => 'Rekap Absensi Guru',
                        'submenu' => 'Rekap & Laporan Absensi',
                        'features' => [
                            ['key' => 'presensi.rekap_guru.view', 'label' => 'Lihat Rekap Guru', 'action' => 'view'],
                            ['key' => 'presensi.rekap_guru.export', 'label' => 'Ekspor Rekap Guru', 'action' => 'export'],
                        ],
                    ],
                ],
            ],
            [
                'group' => 'Kesiswaan & Disiplin',
                'menus' => [
                    [
                        'menu_key' => 'kesiswaan.perizinan',
                        'menu' => 'Perizinan',
                        'submenu' => 'Perizinan & Layanan BK',
                        'features' => [
                            ['key' => 'kesiswaan.perizinan.view', 'label' => 'Lihat Daftar Perizinan', 'action' => 'view'],
                            ['key' => 'kesiswaan.perizinan.create', 'label' => 'Ajukan Perizinan', 'action' => 'create'],
                            ['key' => 'kesiswaan.perizinan.update', 'label' => 'Edit Perizinan', 'action' => 'update'],
                            ['key' => 'kesiswaan.perizinan.delete', 'label' => 'Hapus / Batalkan Izin', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.persetujuan_bk',
                        'menu' => 'Persetujuan BK',
                        'submenu' => 'Perizinan & Layanan BK',
                        'features' => [
                            ['key' => 'kesiswaan.persetujuan_bk.view', 'label' => 'Lihat Antrean Persetujuan', 'action' => 'view'],
                            ['key' => 'kesiswaan.persetujuan_bk.approve', 'label' => 'Setujui / Tolak Izin', 'action' => 'approve'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.perizinan_jenis',
                        'menu' => 'Jenis Perizinan',
                        'submenu' => 'Perizinan & Layanan BK',
                        'features' => [
                            ['key' => 'kesiswaan.perizinan_jenis.view', 'label' => 'Lihat Jenis Izin', 'action' => 'view'],
                            ['key' => 'kesiswaan.perizinan_jenis.create', 'label' => 'Tambah Jenis Izin', 'action' => 'create'],
                            ['key' => 'kesiswaan.perizinan_jenis.update', 'label' => 'Edit Jenis Izin', 'action' => 'update'],
                            ['key' => 'kesiswaan.perizinan_jenis.delete', 'label' => 'Hapus Jenis Izin', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.prestasi',
                        'menu' => 'Riwayat Prestasi',
                        'submenu' => 'Prestasi Siswa',
                        'features' => [
                            ['key' => 'kesiswaan.prestasi.view', 'label' => 'Lihat Riwayat Prestasi', 'action' => 'view'],
                            ['key' => 'kesiswaan.prestasi.create', 'label' => 'Catat Prestasi Baru', 'action' => 'create'],
                            ['key' => 'kesiswaan.prestasi.delete', 'label' => 'Hapus Catatan Prestasi', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.prestasi_kategori',
                        'menu' => 'Kategori Prestasi',
                        'submenu' => 'Prestasi Siswa',
                        'features' => [
                            ['key' => 'kesiswaan.prestasi_kategori.view', 'label' => 'Lihat Kategori', 'action' => 'view'],
                            ['key' => 'kesiswaan.prestasi_kategori.create', 'label' => 'Tambah Kategori', 'action' => 'create'],
                            ['key' => 'kesiswaan.prestasi_kategori.update', 'label' => 'Edit Kategori', 'action' => 'update'],
                            ['key' => 'kesiswaan.prestasi_kategori.delete', 'label' => 'Hapus Kategori', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.prestasi_peringkat',
                        'menu' => 'Peringkat Poin Siswa',
                        'submenu' => 'Prestasi Siswa',
                        'features' => [
                            ['key' => 'kesiswaan.prestasi_peringkat.view', 'label' => 'Lihat Peringkat Poin', 'action' => 'view'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.pelanggaran',
                        'menu' => 'Log Pelanggaran Siswa',
                        'submenu' => 'Pelanggaran & Pembinaan',
                        'features' => [
                            ['key' => 'kesiswaan.pelanggaran.view', 'label' => 'Lihat Log Pelanggaran', 'action' => 'view'],
                            ['key' => 'kesiswaan.pelanggaran.create', 'label' => 'Catat Pelanggaran', 'action' => 'create'],
                            ['key' => 'kesiswaan.pelanggaran.delete', 'label' => 'Hapus Pelanggaran', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.pelanggaran_kategori',
                        'menu' => 'Kategori & Bobot Pelanggaran',
                        'submenu' => 'Pelanggaran & Pembinaan',
                        'features' => [
                            ['key' => 'kesiswaan.pelanggaran_kategori.view', 'label' => 'Lihat Kategori', 'action' => 'view'],
                            ['key' => 'kesiswaan.pelanggaran_kategori.create', 'label' => 'Tambah Kategori', 'action' => 'create'],
                            ['key' => 'kesiswaan.pelanggaran_kategori.update', 'label' => 'Edit Kategori', 'action' => 'update'],
                            ['key' => 'kesiswaan.pelanggaran_kategori.delete', 'label' => 'Hapus Kategori', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'kesiswaan.pelanggaran_akumulasi',
                        'menu' => 'Akumulasi Poin Pelanggaran',
                        'submenu' => 'Pelanggaran & Pembinaan',
                        'features' => [
                            ['key' => 'kesiswaan.pelanggaran_akumulasi.view', 'label' => 'Lihat Akumulasi Poin', 'action' => 'view'],
                        ],
                    ],
                ],
            ],
            [
                'group' => 'Pengaturan Sistem',
                'menus' => [
                    [
                        'menu_key' => 'pengaturan.rbac',
                        'menu' => 'Role & Hak Akses',
                        'submenu' => 'Menu Langsung',
                        'features' => [
                            ['key' => 'pengaturan.rbac.view', 'label' => 'Lihat Role & Penugasan', 'action' => 'view'],
                            ['key' => 'pengaturan.rbac.create_role', 'label' => 'Buat Role Baru', 'action' => 'create'],
                            ['key' => 'pengaturan.rbac.update_role', 'label' => 'Edit Permission Role', 'action' => 'update'],
                            ['key' => 'pengaturan.rbac.assign', 'label' => 'Tetapkan / Cabut User', 'action' => 'assign'],
                        ],
                    ],
                    [
                        'menu_key' => 'pengaturan.kartu',
                        'menu' => 'Manajemen Kartu',
                        'submenu' => 'Menu Langsung',
                        'features' => [
                            ['key' => 'pengaturan.kartu.view', 'label' => 'Lihat Template Kartu', 'action' => 'view'],
                            ['key' => 'pengaturan.kartu.create', 'label' => 'Buat Template Kartu', 'action' => 'create'],
                            ['key' => 'pengaturan.kartu.update', 'label' => 'Edit Layout Kartu', 'action' => 'update'],
                            ['key' => 'pengaturan.kartu.activate', 'label' => 'Aktifkan Template', 'action' => 'activate'],
                            ['key' => 'pengaturan.kartu.delete', 'label' => 'Hapus Template', 'action' => 'delete'],
                        ],
                    ],
                    [
                        'menu_key' => 'pengaturan.setting',
                        'menu' => 'Pengaturan Sistem',
                        'submenu' => 'Menu Langsung',
                        'features' => [
                            ['key' => 'pengaturan.setting.view', 'label' => 'Lihat Pengaturan Sistem', 'action' => 'view'],
                            ['key' => 'pengaturan.setting.update', 'label' => 'Ubah Pengaturan & Tema', 'action' => 'update'],
                            ['key' => 'pengaturan.setting.backup', 'label' => 'Backup & Unduh Arsip', 'action' => 'backup'],
                        ],
                    ],
                    [
                        'menu_key' => 'profil',
                        'menu' => 'Profil Akun Saya',
                        'submenu' => 'Menu Langsung',
                        'features' => [
                            ['key' => 'profil.view', 'label' => 'Lihat Profil Saya', 'action' => 'view'],
                            ['key' => 'profil.update', 'label' => 'Edit Profil & Password', 'action' => 'update'],
                        ],
                    ],
                ],
            ],
        ];

        return array_map(function (array $group): array {
            $flatPermissions = [];
            foreach ($group['menus'] as $menu) {
                foreach ($menu['features'] as $feature) {
                    $flatPermissions[] = [
                        'key' => $feature['key'],
                        'label' => $menu['menu'].' • '.$feature['label'],
                        'menu' => $menu['menu'],
                        'submenu' => $menu['submenu'],
                    ];
                }
            }
            $group['permissions'] = $flatPermissions;

            return $group;
        }, $catalog);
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
        $userId = (int) $data['user_id'];
        $roleIds = ! empty($data['rbac_role_ids']) && is_array($data['rbac_role_ids'])
            ? array_values(array_unique(array_map('intval', $data['rbac_role_ids'])))
            : [(int) $data['rbac_role_id']];

        return DB::transaction(function () use ($userId, $roleIds, $data): RbacUserRole {
            // Hapus role yang tidak dicentang bila mengirim array multi-role (mode sync penuh)
            if (! empty($data['rbac_role_ids'])) {
                RbacUserRole::query()
                    ->where('user_id', $userId)
                    ->whereNotIn('rbac_role_id', $roleIds)
                    ->delete();
            }

            $last = null;
            foreach ($roleIds as $roleId) {
                $last = RbacUserRole::query()->updateOrCreate(
                    [
                        'user_id' => $userId,
                        'rbac_role_id' => $roleId,
                    ],
                    [
                        'unit_scope' => $data['unit_scope'],
                        'status' => 'ACTIVE',
                    ],
                );
            }

            return $last ?? RbacUserRole::query()->where('user_id', $userId)->firstOrFail();
        });
    }

    /**
     * Sinkronkan seluruh Guru & Staf aktif ke tabel users + role default GURU_PENGAMPU bila belum punya role.
     *
     * @return array{synced_users: int, assigned_roles: int}
     */
    public function syncPersonnelUsers(): array
    {
        $defaultRole = RbacRole::query()->where('role_code', 'GURU_PENGAMPU')->first()
            ?? RbacRole::query()->orderBy('id')->first();

        $people = Person::query()
            ->with(['teacherProfile:id,person_id,sso_account', 'staffProfile:id,person_id,sso_account'])
            ->whereIn('person_type', ['TEACHER', 'STAFF'])
            ->where('status', 'ACTIVE')
            ->orderBy('id')
            ->get();

        $syncedUsers = 0;
        $assignedRoles = 0;

        DB::transaction(function () use ($people, $defaultRole, &$syncedUsers, &$assignedRoles): void {
            $defaultPassword = Hash::make('SmkAmt@2026');

            foreach ($people as $person) {
                $rawEmail = $person->teacherProfile?->sso_account ?: $person->staffProfile?->sso_account;
                $email = strtolower(trim((string) $rawEmail));
                if ($email === '' || ! str_contains($email, '@')) {
                    $slug = Str::slug($person->full_name, '.');
                    $email = ($slug !== '' ? $slug : 'gtk.'.$person->id).'@smkamt.sch.id';
                }

                $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();
                if (! $user) {
                    $user = User::query()->create([
                        'name' => $person->full_name,
                        'email' => $email,
                        'password' => $defaultPassword,
                    ]);
                    $syncedUsers++;
                }

                if ($defaultRole) {
                    $hasAnyRole = RbacUserRole::query()->where('user_id', $user->id)->exists();
                    if (! $hasAnyRole) {
                        RbacUserRole::query()->create([
                            'user_id' => $user->id,
                            'rbac_role_id' => $defaultRole->id,
                            'unit_scope' => $person->unit_placement ?: 'Semua Unit',
                            'status' => 'ACTIVE',
                        ]);
                        $assignedRoles++;
                    }
                }
            }
        });

        return [
            'synced_users' => $syncedUsers,
            'assigned_roles' => $assignedRoles,
        ];
    }

    public function revokeAllUserRoles(int $userId): int
    {
        return (int) DB::transaction(fn () => RbacUserRole::query()->where('user_id', $userId)->delete());
    }

    public function revokeAssignment(RbacUserRole $assignment): int
    {
        $id = $assignment->id;
        DB::transaction(fn () => $assignment->delete());

        return $id;
    }
}
