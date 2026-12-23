import {
    BookOpen,
    Calendar,
    ClipboardCheck,
    Clock,
    Cpu,
    CreditCard,
    FileBarChart2,
    GraduationCap,
    IdCard,
    LayoutGrid,
    Lock,
    MessageSquare,
    Radio,
    ScanLine,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Trophy,
    User,
    UserCheck,
    Users,
    Zap,
} from 'lucide-react';

const FULL_ACCESS_ROLE_CODES = new Set(['SUPER_ADMIN', 'SYS_ADMIN', 'ADMIN_PUSAT']);

const isPath = (url, prefix) => url === prefix || url.startsWith(`${prefix}/`);
const isExact = (url, target) => url === target;

/**
 * Mengecek apakah user memiliki izin fitur/aksi spesifik (mendukung '*', 'modul.*', dan legacy '*.manage').
 */
export function hasActionPermission(permissions = [], requiredPermission = null, roleCode = '') {
    if (!requiredPermission) return true;
    const normalizedRole = String(roleCode || '').trim().toUpperCase();
    if (FULL_ACCESS_ROLE_CODES.has(normalizedRole)) {
        return true;
    }

    // Jika role belum di-assign (array kosong pada mode fallback/dev), izinkan default
    if (!Array.isArray(permissions) || permissions.length === 0) {
        return false;
    }

    return permissions.some((grantedRaw) => {
        const granted = String(grantedRaw || '').trim();
        if (!granted) return false;
        if (granted === '*' || granted === requiredPermission) return true;

        if (granted.endsWith('.*')) {
            const prefix = granted.slice(0, -1);
            return requiredPermission.startsWith(prefix);
        }

        // Legacy: "*.manage" mengizinkan seluruh aksi pada menu tersebut
        if (granted.endsWith('.manage')) {
            const menuPrefix = granted.slice(0, -'manage'.length);
            if (requiredPermission.startsWith(menuPrefix)) {
                return true;
            }
        }

        if (granted === 'presensi.rekap' && requiredPermission.startsWith('presensi.rekap_')) {
            return true;
        }
        if (granted === 'presensi.monitoring' && requiredPermission.startsWith('presensi.monitoring.')) {
            return true;
        }

        return false;
    });
}

/**
 * Mengecek apakah user memiliki akses ke menu sidebar berdasarkan permission RBAC.
 * Menu ditampilkan bila user memiliki minimal satu izin pada menu tersebut (mis. .view atau .create).
 */
export function hasMenuPermission(permissions = [], requiredPermission = null, roleCode = '') {
    if (!requiredPermission) return true;
    if (hasActionPermission(permissions, requiredPermission, roleCode)) {
        return true;
    }

    if (!Array.isArray(permissions) || permissions.length === 0) {
        return false;
    }

    // Jika menu mensyaratkan 'modul.menu.manage' atau 'modul.menu.view', izinkan bila punya salah satu sub-izin 'modul.menu.*'
    const lastDot = requiredPermission.lastIndexOf('.');
    if (lastDot > 0) {
        const menuPrefix = requiredPermission.slice(0, lastDot + 1);
        return permissions.some((p) => String(p || '').trim().startsWith(menuPrefix));
    }

    return false;
}

/**
 * Sumber kebenaran tunggal untuk daftar kategori, sub-menu, item halaman sidebar, dan pencarian cepat (Ctrl+K).
 */
export function buildSidebarSections({ terms = {}, profileUrl = 'http://localhost:5251/profile' } = {}) {
    const studentLabel = terms.student || 'Siswa';
    const teacherLabel = terms.teacher_label || 'Guru';

    return [
        {
            id: 'utama',
            label: 'UTAMA',
            entries: [
                {
                    type: 'item',
                    key: 'dashboard',
                    title: 'Dashboard',
                    desc: 'Ringkasan analitik kehadiran, civitas & agenda harian',
                    href: '/admin/dashboard',
                    icon: LayoutGrid,
                    permission: 'dashboard.view',
                    isActive: (url) => url === '/' || isExact(url, '/admin/dashboard'),
                },
            ],
        },
        {
            id: 'civitas',
            label: 'CIVITAS SEKOLAH',
            entries: [
                {
                    type: 'group',
                    key: 'civitas_siswa_group',
                    title: `Manajemen ${studentLabel}`,
                    icon: Users,
                    items: [
                        {
                            key: 'civitas_siswa',
                            title: `Data ${studentLabel}`,
                            desc: `Daftar induk, profil & kartu ${studentLabel.toLowerCase()}`,
                            href: '/civitas/siswa',
                            icon: Users,
                            permission: 'civitas.siswa.manage',
                            isActive: (url) =>
                                isExact(url, '/civitas/siswa') ||
                                isExact(url, '/siswa') ||
                                (isPath(url, '/civitas/siswa') && !isPath(url, '/civitas/siswa/mutasi')),
                        },
                        {
                            key: 'civitas_mutasi',
                            title: 'Mutasi & Alumni',
                            desc: 'Pencatatan siswa pindah, keluar & alumni',
                            href: '/civitas/siswa/mutasi',
                            icon: GraduationCap,
                            permission: 'civitas.mutasi.manage',
                            isActive: (url) => isPath(url, '/civitas/siswa/mutasi'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'civitas_gtk_group',
                    title: `${teacherLabel} & Tendik`,
                    icon: UserCheck,
                    items: [
                        {
                            key: 'civitas_guru',
                            title: `Data ${teacherLabel}`,
                            desc: `Direktori ${teacherLabel.toLowerCase()} & kartu pengajar`,
                            href: '/civitas/guru',
                            icon: UserCheck,
                            permission: 'civitas.guru.manage',
                            isActive: (url) =>
                                isExact(url, '/civitas/guru') ||
                                isExact(url, '/guru') ||
                                (isPath(url, '/civitas/guru') &&
                                    !isPath(url, '/civitas/guru/penugasan') &&
                                    !isPath(url, '/civitas/guru/wali-bk')),
                        },
                        {
                            key: 'civitas_staf',
                            title: 'Pengurus & Staf',
                            desc: 'Data tenaga kependidikan, TU & staf sekolah',
                            href: '/civitas/staf',
                            icon: IdCard,
                            permission: 'civitas.staf.manage',
                            isActive: (url) => isPath(url, '/civitas/staf') || isExact(url, '/staf'),
                        },
                        {
                            key: 'civitas_penugasan',
                            title: 'Penugasan Unit & Lokasi',
                            desc: 'Pengaturan penempatan unit & tugas guru',
                            href: '/civitas/guru/penugasan',
                            icon: UserCheck,
                            permission: 'civitas.penugasan.manage',
                            isActive: (url) => isPath(url, '/civitas/guru/penugasan'),
                        },
                        {
                            key: 'civitas_wali_bk',
                            title: 'Wali Kelas & BK',
                            desc: 'Plotting wali kelas dan konselor BK pendamping',
                            href: '/civitas/guru/wali-bk',
                            icon: ShieldCheck,
                            permission: 'civitas.wali_bk.manage',
                            isActive: (url) => isPath(url, '/civitas/guru/wali-bk'),
                        },
                    ],
                },
            ],
        },
        {
            id: 'akademik',
            label: 'AKADEMIK & KBM',
            entries: [
                {
                    type: 'group',
                    key: 'akademik_master_group',
                    title: 'Master Akademik',
                    icon: GraduationCap,
                    items: [
                        {
                            key: 'akademik_tahun_ajaran',
                            title: 'Tahun Ajaran',
                            desc: 'Aktivasi periode tahun ajaran & semester aktif',
                            href: '/akademik/tahun-ajaran',
                            icon: Calendar,
                            permission: 'akademik.tahun_ajaran.manage',
                            isActive: (url) =>
                                isPath(url, '/akademik/tahun-ajaran') || isPath(url, '/admin/akademik/tahun-ajaran'),
                        },
                        {
                            key: 'akademik_jurusan',
                            title: 'Jurusan & Kompetensi',
                            desc: 'Master kompetensi keahlian & kepala program',
                            href: '/akademik/jurusan',
                            icon: Cpu,
                            permission: 'akademik.jurusan.manage',
                            isActive: (url) => isPath(url, '/akademik/jurusan') || isPath(url, '/admin/akademik/jurusan'),
                        },
                        {
                            key: 'akademik_rombel',
                            title: 'Rombel (Kelas)',
                            desc: 'Manajemen rombongan belajar & kapasitas kelas',
                            href: '/akademik/rombel',
                            icon: Users,
                            permission: 'akademik.rombel.manage',
                            isActive: (url) => isPath(url, '/akademik/rombel') || isPath(url, '/admin/akademik/rombel'),
                        },
                        {
                            key: 'akademik_mapel',
                            title: 'Mata Pelajaran',
                            desc: 'Daftar mata pelajaran & jam mingguan',
                            href: '/akademik/mapel',
                            icon: BookOpen,
                            permission: 'akademik.mapel.manage',
                            isActive: (url) => isPath(url, '/akademik/mapel') || isPath(url, '/admin/akademik/mapel'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'akademik_jadwal_group',
                    title: 'Jadwal & Agenda KBM',
                    icon: Calendar,
                    items: [
                        {
                            key: 'akademik_jadwal',
                            title: 'Jadwal Pelajaran',
                            desc: 'Matriks jadwal mengajar, slot JP & ruangan',
                            href: '/akademik/jadwal',
                            icon: Clock,
                            permission: 'akademik.jadwal.manage',
                            isActive: (url) =>
                                isExact(url, '/akademik') ||
                                isExact(url, '/admin/akademik') ||
                                isPath(url, '/akademik/jadwal') ||
                                isPath(url, '/admin/akademik/jadwal'),
                        },
                        {
                            key: 'akademik_kalender',
                            title: 'Kalender Akademik',
                            desc: 'Agenda PKL/Magang, ujian & target rombel',
                            href: '/akademik/kalender',
                            icon: Calendar,
                            permission: 'akademik.kalender.manage',
                            isActive: (url) => isPath(url, '/akademik/kalender') || isPath(url, '/admin/akademik/kalender'),
                        },
                        {
                            key: 'akademik_kenaikan',
                            title: 'Kenaikan & Kelulusan',
                            desc: 'Promosi tingkat kelas & penetapan kelulusan',
                            href: '/akademik/kenaikan',
                            icon: GraduationCap,
                            permission: 'akademik.kenaikan.manage',
                            isActive: (url) => isPath(url, '/akademik/kenaikan') || isPath(url, '/admin/akademik/kenaikan'),
                        },
                    ],
                },
            ],
        },
        {
            id: 'presensi',
            label: 'PRESENSI & KEHADIRAN',
            entries: [
                {
                    type: 'group',
                    key: 'presensi_harian_group',
                    title: 'Presensi Harian & KBM',
                    icon: BookOpen,
                    items: [
                        {
                            key: 'presensi_monitoring',
                            title: 'Monitoring Presensi',
                            desc: 'Pantauan langsung kehadiran harian siswa & guru',
                            href: '/presensi',
                            icon: ClipboardCheck,
                            permission: 'presensi.monitoring.view',
                            isActive: (url) => isExact(url, '/presensi'),
                        },
                        {
                            key: 'presensi_siswa',
                            title: `Presensi ${studentLabel}`,
                            desc: `Input & koreksi presensi harian ${studentLabel.toLowerCase()}`,
                            href: '/presensi/siswa',
                            icon: Users,
                            permission: 'presensi.siswa.manage',
                            isActive: (url) => isPath(url, '/presensi/siswa'),
                        },
                        {
                            key: 'presensi_mapel',
                            title: 'Absensi & Jurnal Mapel',
                            desc: 'Matriks pertemuan P1-P16, label & tarik data gerbang',
                            href: '/presensi/mapel',
                            icon: BookOpen,
                            permission: 'presensi.mapel.manage',
                            isActive: (url) => isPath(url, '/presensi/mapel'),
                        },
                        {
                            key: 'presensi_guru',
                            title: 'Presensi Guru & Staf',
                            desc: 'Kehadiran harian tenaga pendidik & staf',
                            href: '/presensi/guru',
                            icon: UserCheck,
                            permission: 'presensi.guru.manage',
                            isActive: (url) => isPath(url, '/presensi/guru'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'presensi_rfid_group',
                    title: 'Gerbang RFID & Otomatisasi',
                    icon: Radio,
                    items: [
                        {
                            key: 'presensi_timeline',
                            title: 'Stand Absen (Timeline)',
                            desc: 'Kiosk scan kartu RFID, countdown fase & timeline real-time',
                            href: '/presensi/timeline',
                            icon: ScanLine,
                            permission: 'presensi.timeline.view',
                            isActive: (url) => isPath(url, '/presensi/timeline'),
                        },
                        {
                            key: 'presensi_gate',
                            title: 'Terminal Gerbang',
                            desc: 'Manajemen perangkat scanner RFID & status gerbang',
                            href: '/presensi/gate',
                            icon: Radio,
                            permission: 'presensi.gate.manage',
                            isActive: (url) => isPath(url, '/presensi/gate'),
                        },
                        {
                            key: 'presensi_jadwal',
                            title: 'Jadwal Presensi & Jam',
                            desc: 'Aturan check-in, toleransi & check-out (fleksibel guru)',
                            href: '/presensi/jadwal',
                            icon: Clock,
                            permission: 'presensi.jadwal.manage',
                            isActive: (url) => isPath(url, '/presensi/jadwal'),
                        },
                        {
                            key: 'presensi_otomatis',
                            title: 'Presensi Otomatis (Piket)',
                            desc: 'Jadwal piket & tugas operasional terus-menerus',
                            href: '/presensi/otomatis',
                            icon: Zap,
                            permission: 'presensi.otomatis.manage',
                            isActive: (url) => isPath(url, '/presensi/otomatis'),
                        },
                        {
                            key: 'presensi_notifikasi',
                            title: 'Notifikasi Wali & Pesan',
                            desc: 'Log notifikasi WhatsApp & pesan otomatis wali murid',
                            href: '/presensi/notifikasi',
                            icon: MessageSquare,
                            permission: 'presensi.notifikasi.manage',
                            isActive: (url) => isPath(url, '/presensi/notifikasi'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'presensi_rekap_group',
                    title: 'Rekap & Laporan Absensi',
                    icon: FileBarChart2,
                    items: [
                        {
                            key: 'presensi_rekap_bk',
                            title: 'Rekap & Tindak Lanjut BK',
                            desc: 'Rekapitulasi alpa, telat & tindak lanjut Guru BK',
                            href: '/presensi/rekap',
                            icon: FileBarChart2,
                            permission: 'presensi.rekap_bk.manage',
                            isActive: (url) => isExact(url, '/presensi/rekap'),
                        },
                        {
                            key: 'presensi_rekap_siswa',
                            title: `Rekap Absensi ${studentLabel}`,
                            desc: `Akumulasi kehadiran ${studentLabel.toLowerCase()} per rombel & tanggal`,
                            href: '/presensi/rekap/siswa',
                            icon: FileBarChart2,
                            permission: 'presensi.rekap_siswa.view',
                            isActive: (url) => isPath(url, '/presensi/rekap/siswa'),
                        },
                        {
                            key: 'presensi_rekap_guru',
                            title: `Rekap Absensi ${teacherLabel}`,
                            desc: `Akumulasi kehadiran ${teacherLabel.toLowerCase()} & staf per periode`,
                            href: '/presensi/rekap/guru',
                            icon: FileBarChart2,
                            permission: 'presensi.rekap_guru.view',
                            isActive: (url) => isPath(url, '/presensi/rekap/guru'),
                        },
                        {
                            key: 'presensi_rekap_label',
                            title: 'Rekap Label Siswa',
                            desc: 'Rekap & monitoring label catatan siswa lintas mapel & pertemuan',
                            href: '/presensi/label',
                            icon: FileBarChart2,
                            permission: 'presensi.mapel.view',
                            isActive: (url) => isPath(url, '/presensi/label'),
                        },
                    ],
                },
            ],
        },
        {
            id: 'kesiswaan',
            label: 'KESISWAAN & DISIPLIN',
            entries: [
                {
                    type: 'group',
                    key: 'kesiswaan_perizinan_group',
                    title: 'Perizinan & Layanan BK',
                    icon: ClipboardCheck,
                    items: [
                        {
                            key: 'kesiswaan_perizinan',
                            title: 'Perizinan',
                            desc: 'Pengajuan izin siswa & sinkronisasi gerbang',
                            href: '/kesiswaan/perizinan',
                            icon: ClipboardCheck,
                            permission: 'kesiswaan.perizinan.manage',
                            isActive: (url) => isExact(url, '/kesiswaan/perizinan') || isExact(url, '/kesiswaan'),
                        },
                        {
                            key: 'kesiswaan_persetujuan_bk',
                            title: 'Persetujuan BK',
                            desc: 'Verifikasi pelanggaran & perizinan oleh Guru BK',
                            href: '/kesiswaan/persetujuan-bk',
                            icon: ShieldCheck,
                            permission: 'kesiswaan.persetujuan_bk.manage',
                            isActive: (url) => isPath(url, '/kesiswaan/persetujuan-bk'),
                        },
                        {
                            key: 'kesiswaan_perizinan_jenis',
                            title: 'Jenis Perizinan',
                            desc: 'Master jenis izin, syarat surat & dampak presensi',
                            href: '/kesiswaan/perizinan/jenis',
                            icon: ClipboardCheck,
                            permission: 'kesiswaan.perizinan_jenis.manage',
                            isActive: (url) => isPath(url, '/kesiswaan/perizinan/jenis'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'kesiswaan_prestasi_group',
                    title: 'Prestasi Siswa',
                    icon: Trophy,
                    items: [
                        {
                            key: 'kesiswaan_prestasi',
                            title: 'Riwayat Prestasi',
                            desc: 'Catatan poin positif & penghargaan siswa',
                            href: '/kesiswaan/prestasi',
                            icon: Trophy,
                            permission: 'kesiswaan.prestasi.manage',
                            isActive: (url) => isExact(url, '/kesiswaan/prestasi'),
                        },
                        {
                            key: 'kesiswaan_prestasi_kategori',
                            title: 'Kategori Prestasi',
                            desc: 'Master kategori & bobot poin prestasi',
                            href: '/kesiswaan/prestasi/kategori',
                            icon: Trophy,
                            permission: 'kesiswaan.prestasi_kategori.manage',
                            isActive: (url) => isPath(url, '/kesiswaan/prestasi/kategori'),
                        },
                        {
                            key: 'kesiswaan_prestasi_peringkat',
                            title: 'Peringkat Poin Siswa',
                            desc: 'Leaderboard capaian poin prestasi siswa',
                            href: '/kesiswaan/prestasi/peringkat',
                            icon: Trophy,
                            permission: 'kesiswaan.prestasi_peringkat.view',
                            isActive: (url) => isPath(url, '/kesiswaan/prestasi/peringkat'),
                        },
                    ],
                },
                {
                    type: 'group',
                    key: 'kesiswaan_pelanggaran_group',
                    title: 'Pelanggaran & Pembinaan',
                    icon: ShieldAlert,
                    items: [
                        {
                            key: 'kesiswaan_pelanggaran',
                            title: 'Log Pelanggaran Siswa',
                            desc: 'Catatan pelanggaran disiplin & pembinaan',
                            href: '/kesiswaan/pelanggaran',
                            icon: ShieldAlert,
                            permission: 'kesiswaan.pelanggaran.manage',
                            isActive: (url) => isExact(url, '/kesiswaan/pelanggaran') || isPath(url, '/kesiswaan/takzir'),
                        },
                        {
                            key: 'kesiswaan_pelanggaran_kategori',
                            title: 'Kategori & Bobot Pelanggaran',
                            desc: 'Master jenis pelanggaran & poin sanksi',
                            href: '/kesiswaan/pelanggaran/kategori',
                            icon: ShieldAlert,
                            permission: 'kesiswaan.pelanggaran_kategori.manage',
                            isActive: (url) => isPath(url, '/kesiswaan/pelanggaran/kategori'),
                        },
                        {
                            key: 'kesiswaan_pelanggaran_akumulasi',
                            title: 'Akumulasi Poin Pelanggaran',
                            desc: 'Rekap total poin pelanggaran & status pembinaan',
                            href: '/kesiswaan/pelanggaran/akumulasi',
                            icon: ShieldAlert,
                            permission: 'kesiswaan.pelanggaran_akumulasi.view',
                            isActive: (url) => isPath(url, '/kesiswaan/pelanggaran/akumulasi'),
                        },
                    ],
                },
            ],
        },
        {
            id: 'pengaturan',
            label: 'PENGATURAN SISTEM',
            entries: [
                {
                    type: 'item',
                    key: 'pengaturan_rbac',
                    title: 'Role & Hak Akses',
                    desc: 'Manajemen role, permission menu & penugasan user',
                    href: '/pengaturan/rbac',
                    icon: Lock,
                    permission: 'pengaturan.rbac.manage',
                    isActive: (url) => isPath(url, '/pengaturan/rbac'),
                },
                {
                    type: 'item',
                    key: 'pengaturan_kartu',
                    title: 'Manajemen Kartu',
                    desc: 'Template kartu siswa & guru serta tata letak cetak',
                    href: '/pengaturan/kartu',
                    icon: CreditCard,
                    permission: 'pengaturan.kartu.manage',
                    isActive: (url) => isPath(url, '/pengaturan/kartu'),
                },
                {
                    type: 'item',
                    key: 'pengaturan_setting',
                    title: 'Pengaturan Sistem',
                    desc: 'Nama aplikasi, tema default, mode pemeliharaan & backup',
                    href: '/pengaturan/setting',
                    icon: Settings,
                    permission: 'pengaturan.setting.manage',
                    isActive: (url) =>
                        isPath(url, '/pengaturan/setting') || isExact(url, '/pengaturan') || isExact(url, '/setting'),
                },
                {
                    type: 'item',
                    key: 'profil_akun',
                    title: 'Profil Akun Saya',
                    desc: 'Kelola biodata, password & katalog aplikasi di Portal Auth SSO',
                    href: profileUrl,
                    external: true,
                    icon: User,
                    permission: 'profil.manage',
                    isActive: (url) => isPath(url, '/profil'),
                },
            ],
        },
    ];
}

/**
 * Memfilter struktur section/sub-menu/item berdasarkan hak akses RBAC user aktif.
 */
export function filterSidebarSections(sections, permissions = [], roleCode = '') {
    return (sections || [])
        .map((section) => {
            const entries = (section.entries || [])
                .map((entry) => {
                    if (entry.type === 'item') {
                        return hasMenuPermission(permissions, entry.permission, roleCode) ? entry : null;
                    }
                    const visibleItems = (entry.items || []).filter((item) =>
                        hasMenuPermission(permissions, item.permission, roleCode),
                    );
                    if (visibleItems.length === 0) return null;
                    return { ...entry, items: visibleItems };
                })
                .filter(Boolean);

            if (entries.length === 0) return null;
            return { ...section, entries };
        })
        .filter(Boolean);
}

/**
 * Menghasilkan daftar item datar untuk modal Pencarian Global (Ctrl+K) lengkap dengan label kategori & sub-menu.
 */
export function flattenSidebarQuickLinks(sections) {
    const links = [];
    for (const section of sections || []) {
        for (const entry of section.entries || []) {
            if (entry.type === 'item') {
                links.push({
                    label: entry.title,
                    desc: entry.desc,
                    href: entry.href,
                    icon: entry.icon,
                    external: Boolean(entry.external),
                    category: section.label,
                    group: null,
                });
            } else if (entry.type === 'group') {
                for (const item of entry.items || []) {
                    links.push({
                        label: item.title,
                        desc: item.desc,
                        href: item.href,
                        icon: item.icon,
                        external: Boolean(item.external),
                        category: section.label,
                        group: entry.title,
                    });
                }
            }
        }
    }
    return links;
}

export const NAVIGATION_CATEGORY_LABELS = [
    'utama',
    'civitas sekolah',
    'akademik & kbm',
    'master akademik',
    'jadwal & agenda kbm',
    'manajemen siswa',
    'manajemen santri',
    'guru & tendik',
    'asatidz & tendik',
    'guru & tenaga kependidikan',
    'asatidz & tenaga kependidikan',
    'presensi & kehadiran',
    'presensi harian & kbm',
    'gerbang rfid & otomatisasi',
    'rekap & laporan absensi',
    'kesiswaan & disiplin',
    'perizinan & layanan bk',
    'prestasi siswa',
    'pelanggaran & pembinaan',
    'pengaturan sistem',
];
