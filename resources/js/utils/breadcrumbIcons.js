import {
    Award,
    BookOpen,
    Building2,
    Calendar,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    Cpu,
    CreditCard,
    FileBarChart2,
    FileText,
    GraduationCap,
    Home,
    IdCard,
    Layers,
    LayoutGrid,
    Lock,
    MessageSquare,
    Radio,
    ScanLine,
    Settings,
    ShieldAlert,
    ShieldCheck,
    TrendingUp,
    Trophy,
    User,
    UserCheck,
    Users,
    Zap,
} from 'lucide-react';
import { NAVIGATION_CATEGORY_LABELS } from '../config/navigation';

const CATEGORY_CRUMB_LABELS = new Set([
    ...NAVIGATION_CATEGORY_LABELS,
    'kurikulum & kbm',
    'akademik & kurikulum',
    'manajemen siswa',
    'manajemen santri',
    'manajemen guru',
    'manajemen asatidz',
    'manajemen pengguna & civitas',
    'presensi harian & mapel',
    'gerbang rfid & aturan',
    'rekap absensi',
    'manajemen perizinan',
    'manajemen prestasi',
    'manajemen pelanggaran',
    'kesiswaan',
    'kesiswaan & kedisiplinan',
    'kesiswaan & disiplin',
    'pengaturan',
    'pengaturan & integrasi',
    'lembaga & satelit',
]);

export function normalizeMenuBreadcrumb(rawBreadcrumb = []) {
    const mapped = (rawBreadcrumb || [])
        .map((c) => (typeof c === 'string' ? { label: c } : c))
        .filter((c) => c?.label && String(c.label).trim().toLowerCase() !== 'beranda');

    const withoutHome = mapped.filter((c) => String(c.label).trim().toLowerCase() !== 'home');

    // Hapus label kategori ketika ada segmen menu spesifik setelahnya agar langsung ke menu
    const directMenuCrumbs = withoutHome.filter((c, idx) => {
        if (withoutHome.length <= 1) return true;
        if (idx === withoutHome.length - 1) return true;
        return !CATEGORY_CRUMB_LABELS.has(String(c.label).trim().toLowerCase());
    });

    return [
        { label: 'Home', href: '/admin/dashboard', isHome: true },
        ...directMenuCrumbs,
    ];
}

export function resolveBreadcrumbIcon(crumb, isLast = false) {
    if (crumb?.icon) return crumb.icon;
    if (crumb?.isHome) return Home;

    const label = String(crumb?.label || '').toLowerCase();
    const href = String(crumb?.href || '').toLowerCase();

    if (label === 'dashboard' || href === '/admin/dashboard') return LayoutGrid;
    if (label.includes('pertemuan ke-')) return CheckCircle2;
    if (label.includes('profil') || href.includes('/profil')) return User;
    if (label.includes('mutasi') || label.includes('kenaikan') || label.includes('kelulusan')) return GraduationCap;
    if (label.includes('siswa') || label.includes('santri') || href.includes('/civitas/siswa')) return Users;
    if (label.includes('guru') || label.includes('wali kelas') || label.includes('penugasan') || href.includes('/civitas/guru')) return UserCheck;
    if (label.includes('staf') || label.includes('pengurus') || href.includes('/civitas/staf')) return IdCard;
    if (label.includes('tahun ajaran') || label.includes('kalender') || label.includes('jadwal')) return Calendar;
    if (label.includes('jurusan')) return Cpu;
    if (label.includes('rombel') || label.includes('kelas')) return Layers;
    if (label.includes('mapel') || label.includes('mata pelajaran')) return BookOpen;
    if (label.includes('timeline') || label.includes('stand absen')) return ScanLine;
    if (label.includes('gate') || label.includes('gerbang')) return Radio;
    if (label.includes('otomatis')) return Zap;
    if (label.includes('notifikasi')) return MessageSquare;
    if (label.includes('rekap') || label.includes('monitoring')) return FileBarChart2;
    if (label.includes('presensi') || label.includes('izin')) return ClipboardCheck;
    if (label.includes('prestasi') || label.includes('peringkat')) return Trophy;
    if (label.includes('pelanggaran') || label.includes('takzir')) return ShieldAlert;
    if (label.includes('persetujuan bk')) return ShieldCheck;
    if (label.includes('asrama')) return Building2;
    if (label.includes('role') || label.includes('akses') || label.includes('rbac')) return Lock;
    if (label.includes('kartu')) return CreditCard;
    if (label.includes('pengaturan')) return Settings;
    if (label.includes('kategori')) return Award;
    if (label.includes('akumulasi')) return TrendingUp;
    if (label.includes('jam')) return Clock;

    return isLast ? FileText : FileText;
}
