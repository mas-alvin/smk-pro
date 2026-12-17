import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import {
    ArrowRight,
    Bell,
    BookOpen,
    Calendar,
    ChevronDown,
    ClipboardCheck,
    Clock,
    Cpu,
    FileBarChart2,
    GraduationCap,
    Home,
    IdCard,
    LayoutGrid,
    Lock,
    LogOut,
    Menu,
    MessageSquare,
    Monitor,
    Moon,
    Radio,
    ScanLine,
    Search,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Sun,
    Trophy,
    User,
    UserCheck,
    Users,
    Wrench,
    X,
    Zap,
    CreditCard,
} from 'lucide-react';
import { BreadcrumbContext } from '../components/common/BreadcrumbContext';
import { syncAuthContext } from '../store/slices/authSlice';
import {
    applyStyleTemplate,
    applyThemeMode,
    getStoredStyleTemplate,
    getStoredThemeMode,
    initThemeWatcher,
} from '../utils/theme';
import {
    setMobileSidebarOpen,
    setSearchOpen,
    setSearchQuery,
    toggleSidebar,
} from '../store/slices/uiSlice';

const SidebarStyleContext = React.createContext(false);

function NavSectionLabel({ label }) {
    const isClean = React.useContext(SidebarStyleContext);
    return (
        <div className="desktop-sidebar-hide-collapsed px-4 pt-3.5 pb-1 overflow-hidden">
            <p className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap max-w-xs max-h-5 opacity-100 translate-x-0 ${
                isClean ? 'text-slate-400 dark:text-slate-500' : 'text-white/70 dark:text-emerald-200/60'
            }`}>
                {label}
            </p>
        </div>
    );
}

function SidebarNavItem({ href, active, title, icon: Icon, badge = null, onClick }) {
    const isClean = React.useContext(SidebarStyleContext);
    const activeCls = isClean
        ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold'
        : 'border-lime-300 dark:border-emerald-400 bg-black/25 dark:bg-emerald-900/45 text-lime-300 dark:text-emerald-300 font-semibold';
    const inactiveCls = isClean
        ? 'border-transparent font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
        : 'border-transparent font-medium text-white/70 hover:text-white hover:bg-white/10 dark:text-emerald-100/75 dark:hover:bg-emerald-900/35';
    const iconCls = active
        ? (isClean ? 'text-emerald-700 dark:text-emerald-400' : 'text-lime-300 dark:text-emerald-300')
        : (isClean ? 'text-slate-400 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-white' : 'text-white/70 group-hover:text-white');

    return (
        <Link
            href={href}
            title={title}
            onClick={onClick}
            className={`desktop-sidebar-nav-item group flex items-center text-xs relative shrink-0 cursor-pointer w-full justify-between px-4 py-2 border-l-[3px] rounded-none transition-colors ${active ? activeCls : inactiveCls}`}
        >
            <div className="desktop-sidebar-nav-item-inner flex items-center min-w-0 gap-2.5">
                <span className={`shrink-0 flex items-center justify-center w-5 h-5 transition-colors ${iconCls}`}>
                    <Icon className="w-4 h-4" />
                </span>
                <span className="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap truncate">
                    {title}
                </span>
            </div>
            {badge ? (
                <span
                    className={`desktop-sidebar-hide-collapsed px-1.5 py-0.5 rounded-sm text-[10px] font-bold ${
                        isClean
                            ? (active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')
                            : (active ? 'bg-lime-300/20 text-lime-200' : 'bg-emerald-950/60 text-white/70')
                    }`}
                >
                    {badge}
                </span>
            ) : null}
        </Link>
    );
}

function SidebarNavGroup({ title, icon: Icon, active, defaultOpen, children }) {
    const isClean = React.useContext(SidebarStyleContext);
    const [open, setOpen] = useState(Boolean(defaultOpen));

    useEffect(() => {
        if (active) setOpen(true);
    }, [active]);

    const activeCls = isClean
        ? 'is-group-active border-transparent text-slate-900 dark:text-white font-semibold'
        : 'is-group-active border-transparent text-white font-semibold';
    const inactiveCls = isClean
        ? 'border-transparent font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
        : 'border-transparent font-medium text-white/70 hover:text-white hover:bg-white/10 dark:text-emerald-100/75 dark:hover:bg-emerald-900/35';
    const iconCls = active
        ? (isClean ? 'text-emerald-700 dark:text-emerald-400' : 'text-white')
        : (isClean ? 'text-slate-400 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-white' : 'text-white/70 group-hover:text-white');

    return (
        <div className="space-y-0.5">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className={`desktop-sidebar-nav-item group flex items-center text-xs relative shrink-0 cursor-pointer w-full justify-between px-4 py-2 border-l-[3px] rounded-none transition-colors ${active ? activeCls : inactiveCls}`}
            >
                <div className="desktop-sidebar-nav-item-inner flex items-center min-w-0 gap-2.5">
                    <span className={`shrink-0 flex items-center justify-center w-5 h-5 transition-colors ${iconCls}`}>
                        <Icon className="w-4 h-4" />
                    </span>
                    <span className="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap truncate">
                        {title}
                    </span>
                </div>
                <ChevronDown
                    className={`desktop-sidebar-hide-collapsed sidebar-accordion-chevron w-3.5 h-3.5 ${
                        isClean ? 'text-slate-400 dark:text-slate-500' : 'text-white/70'
                    } ${open ? 'is-open' : ''}`}
                />
            </button>

            <div className={`sidebar-accordion ${open ? 'is-open' : ''}`}>
                <div className="overflow-hidden">
                    <div className="relative py-0.5 space-y-0.5">
                        <div
                            aria-hidden="true"
                            className={`absolute left-[26px] top-1.5 bottom-1.5 w-px pointer-events-none ${
                                isClean ? 'bg-slate-200 dark:bg-slate-700' : 'bg-white/30 dark:bg-emerald-200/20'
                            }`}
                        />
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

function SidebarSubItem({ href, active, children, onClick, external = false }) {
    const isClean = React.useContext(SidebarStyleContext);
    const className = `group/sub relative flex items-center text-xs w-full pl-11 pr-4 py-2 border-l-[3px] rounded-none transition-colors truncate ${
        isClean
            ? (active
                ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'border-transparent font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/70')
            : (active
                ? 'border-lime-300 dark:border-emerald-400 bg-black/25 dark:bg-emerald-900/45 text-lime-300 dark:text-emerald-300 font-semibold'
                : 'border-transparent font-medium text-white/70 hover:text-white hover:bg-white/10 dark:text-emerald-100/75 dark:hover:bg-emerald-900/35')
    }`;
    const indicator = (
        <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-[23px] top-1/2 -translate-y-1/2 w-3 h-px transition-colors ${
                isClean
                    ? (active ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700 group-hover/sub:bg-slate-400')
                    : (active ? 'bg-lime-300/90 dark:bg-emerald-400/90' : 'bg-white/30 group-hover/sub:bg-white/60')
            }`}
        />
    );

    if (external) {
        return (
            <a href={href} onClick={onClick} className={className}>
                {indicator}
                <span className="truncate">{children}</span>
            </a>
        );
    }

    return (
        <Link href={href} onClick={onClick} className={className}>
            {indicator}
            <span className="truncate">{children}</span>
        </Link>
    );
}

function SidebarContent({ mobile = false, styleTemplate = 'emerald_classic' }) {
    const dispatch = useDispatch();
    const { url, props } = usePage();
    const isClean = styleTemplate === 'clean_neutral';
    const institution = props.institution || {};
    const terms = institution.terms || {};
    const user = props.auth?.user || { name: 'Super Admin', role: 'Administrator Pusat', initials: 'SA' };
    const profileUrl = props.auth?.profile_url || 'http://localhost:5251/profile';

    const closeMobile = () => {
        if (mobile) dispatch(setMobileSidebarOpen(false));
    };

    const isPath = (prefix) => url === prefix || url.startsWith(`${prefix}/`);
    const isExact = (target) => url === target;

    const isSiswaActive = isPath('/civitas/siswa') || isExact('/siswa');
    const isGuruActive = isPath('/civitas/guru') || isExact('/guru');
    const isKurikulumActive =
        isExact('/akademik') ||
        isExact('/admin/akademik') ||
        isPath('/akademik/tahun-ajaran') ||
        isPath('/akademik/jurusan') ||
        isPath('/akademik/jadwal') ||
        isPath('/akademik/rombel') ||
        isPath('/akademik/mapel') ||
        isPath('/admin/akademik/jadwal') ||
        isPath('/admin/akademik/rombel') ||
        isPath('/admin/akademik/mapel');
    const isPresensiHarianActive =
        isPath('/presensi/siswa') || isPath('/presensi/mapel') || isPath('/presensi/guru');
    const isPresensiRfidActive =
        isPath('/presensi/timeline') ||
        isPath('/presensi/gate') ||
        isPath('/presensi/jadwal') ||
        isPath('/presensi/otomatis') ||
        isPath('/presensi/notifikasi');
    const isSistemActive =
        isPath('/pengaturan/rbac') || isPath('/pengaturan/setting') || isPath('/pengaturan/kartu') || isPath('/profil') || isExact('/pengaturan') || isExact('/setting');
    const brandName = institution.name || 'e-SMK MT Pro';
    const hasProSuffix = /\bpro\b/i.test(brandName);

    return (
        <SidebarStyleContext.Provider value={isClean}>
            <aside
                className={`w-full flex flex-col h-screen shrink-0 overflow-hidden select-none transition-colors duration-200 ${
                    isClean
                        ? 'bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                        : 'bg-[#044735] dark:bg-[#06281f] border-r border-emerald-950/30 dark:border-emerald-950/80 text-white'
                }`}
            >
                {/* Brand / Logo Lembaga */}
                <div className={`desktop-sidebar-brand-header h-14 flex items-center justify-between border-b shrink-0 px-4 ${
                    isClean ? 'border-slate-200 dark:border-slate-800' : 'border-white/15 dark:border-emerald-900/50'
                }`}>
                    <Link
                        href="/admin/dashboard"
                        onClick={closeMobile}
                        className="desktop-sidebar-brand-link flex items-center gap-2.5 group overflow-hidden"
                    >
                        <div className="w-11 h-11 p-1 flex items-center justify-center shrink-0">
                            <img
                                src="/images/logo-almujtama.png"
                                alt={`Logo ${institution.name || "E-SMK AMT"}`}
                                className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                            />
                        </div>
                        <div className="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap max-w-[165px]">
                            <h1 className={`font-bold text-[13px] tracking-tight truncate flex items-center gap-1 ${
                                isClean ? 'text-slate-900 dark:text-white' : 'text-white'
                            }`}>
                                {brandName}
                                {!hasProSuffix ? (
                                    <span className={`font-semibold text-xs ${isClean ? 'text-emerald-700 dark:text-emerald-400' : 'text-white'}`}>
                                        PRO
                                    </span>
                                ) : null}
                            </h1>
                            <p className={`text-[9px] font-semibold tracking-wider uppercase truncate ${
                                isClean ? 'text-emerald-700 dark:text-emerald-400' : 'text-emerald-100/90'
                            }`}>
                                {institution.subtitle || 'Sistem Informasi Akademik'}
                            </p>
                        </div>
                    </Link>

                    {mobile ? (
                        <button
                            type="button"
                            onClick={() => dispatch(setMobileSidebarOpen(false))}
                            aria-label="Tutup Sidebar"
                            className={`ml-auto lg:hidden p-1 cursor-pointer ${
                                isClean ? 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white' : 'text-white/80 hover:text-white'
                            }`}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    ) : null}
                </div>

                {/* Categorized Entity Dropdown Navigation */}
                <div className={`desktop-sidebar-nav-container flex-1 overflow-y-auto space-y-0.5 text-xs px-0 py-2 ${
                    isClean ? '' : 'sidebar-dark-scroll'
                }`}>
                <NavSectionLabel label="NAVIGASI UTAMA" />
                <SidebarNavItem
                    href="/admin/dashboard"
                    active={url === '/' || isExact('/admin/dashboard')}
                    title="Dashboard"
                    icon={LayoutGrid}
                    onClick={closeMobile}
                />

                <NavSectionLabel label="MANAJEMEN PENGGUNA & CIVITAS" />
                <SidebarNavGroup
                    title={`Manajemen ${terms.student || 'Siswa'}`}
                    icon={Users}
                    active={isSiswaActive}
                    defaultOpen={isSiswaActive}
                >
                    <SidebarSubItem
                        href="/civitas/siswa"
                        active={isExact('/civitas/siswa') || isExact('/siswa') || (isPath('/civitas/siswa') && !isPath('/civitas/siswa/mutasi'))}
                        onClick={closeMobile}
                    >
                        Data {terms.student || 'Siswa'}
                    </SidebarSubItem>
                    <SidebarSubItem href="/civitas/siswa/mutasi" active={isPath('/civitas/siswa/mutasi')} onClick={closeMobile}>
                        Mutasi &amp; Alumni
                    </SidebarSubItem>
                </SidebarNavGroup>

                <SidebarNavGroup
                    title={`Manajemen ${terms.teacher_label || 'Guru'}`}
                    icon={UserCheck}
                    active={isGuruActive}
                    defaultOpen={isGuruActive}
                >
                    <SidebarSubItem href="/civitas/guru" active={isExact('/civitas/guru') || isExact('/guru')} onClick={closeMobile}>
                        Data {terms.teacher_label || 'Guru'}
                    </SidebarSubItem>
                    <SidebarSubItem href="/civitas/guru/penugasan" active={isPath('/civitas/guru/penugasan')} onClick={closeMobile}>
                        Penugasan Unit &amp; Lokasi
                    </SidebarSubItem>
                    <SidebarSubItem href="/civitas/guru/wali-bk" active={isPath('/civitas/guru/wali-bk')} onClick={closeMobile}>
                        Wali Kelas &amp; BK
                    </SidebarSubItem>
                </SidebarNavGroup>

                <SidebarNavItem
                    href="/civitas/staf"
                    active={isPath('/civitas/staf') || isExact('/staf')}
                    title="Pengurus & Staf"
                    icon={IdCard}
                    onClick={closeMobile}
                />

                <NavSectionLabel label="AKADEMIK & KURIKULUM" />
                <SidebarNavItem
                    href="/akademik/kalender"
                    active={isPath('/akademik/kalender') || isPath('/admin/akademik/kalender')}
                    title="Kalender Akademik"
                    icon={Calendar}
                    onClick={closeMobile}
                />
                <SidebarNavGroup
                    title="Kurikulum & KBM"
                    icon={GraduationCap}
                    active={isKurikulumActive}
                    defaultOpen={isKurikulumActive}
                >
                    <SidebarSubItem
                        href="/akademik/tahun-ajaran"
                        active={isPath('/akademik/tahun-ajaran')}
                        onClick={closeMobile}
                    >
                        Tahun Ajaran
                    </SidebarSubItem>
                    <SidebarSubItem
                        href="/akademik/jurusan"
                        active={isPath('/akademik/jurusan')}
                        onClick={closeMobile}
                    >
                        Jurusan &amp; Kompetensi
                    </SidebarSubItem>
                    <SidebarSubItem
                        href="/akademik/jadwal"
                        active={isExact('/akademik') || isExact('/admin/akademik') || isExact('/akademik/jadwal') || isExact('/admin/akademik/jadwal')}
                        onClick={closeMobile}
                    >
                        Jadwal Pelajaran
                    </SidebarSubItem>
                    <SidebarSubItem
                        href="/akademik/rombel"
                        active={isPath('/akademik/rombel') || isPath('/admin/akademik/rombel')}
                        onClick={closeMobile}
                    >
                        Rombel (Kelas)
                    </SidebarSubItem>
                    <SidebarSubItem
                        href="/akademik/mapel"
                        active={isPath('/akademik/mapel') || isPath('/admin/akademik/mapel')}
                        onClick={closeMobile}
                    >
                        Mata Pelajaran
                    </SidebarSubItem>
                </SidebarNavGroup>
                <SidebarNavItem
                    href="/akademik/kenaikan"
                    active={isPath('/akademik/kenaikan')}
                    title="Kenaikan & Kelulusan"
                    icon={Cpu}
                    onClick={closeMobile}
                />

                <NavSectionLabel label="PRESENSI & KEHADIRAN" />
                <SidebarNavItem
                    href="/presensi"
                    active={isExact('/presensi')}
                    title="Monitoring Presensi"
                    icon={ClipboardCheck}
                    onClick={closeMobile}
                />
                <SidebarNavGroup
                    title="Rekap Absensi"
                    icon={FileBarChart2}
                    active={isPath('/presensi/rekap')}
                    defaultOpen={isPath('/presensi/rekap')}
                >
                    <SidebarSubItem href="/presensi/rekap" active={isExact('/presensi/rekap')} onClick={closeMobile}>
                        Rekap &amp; Tindak Lanjut BK
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/rekap/siswa" active={isPath('/presensi/rekap/siswa')} onClick={closeMobile}>
                        Rekap Absensi {terms.student || 'Siswa'}
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/rekap/guru" active={isPath('/presensi/rekap/guru')} onClick={closeMobile}>
                        Rekap Absensi {terms.teacher_label || 'Guru'}
                    </SidebarSubItem>
                </SidebarNavGroup>
                <SidebarNavGroup
                    title="Presensi Harian & Mapel"
                    icon={BookOpen}
                    active={isPresensiHarianActive}
                    defaultOpen={isPresensiHarianActive}
                >
                    <SidebarSubItem href="/presensi/siswa" active={isPath('/presensi/siswa')} onClick={closeMobile}>
                        Presensi {terms.student || 'Siswa'}
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/mapel" active={isPath('/presensi/mapel')} onClick={closeMobile}>
                        Absensi &amp; Jurnal Mapel
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/guru" active={isPath('/presensi/guru')} onClick={closeMobile}>
                        Presensi Guru &amp; Staf
                    </SidebarSubItem>
                </SidebarNavGroup>

                <SidebarNavGroup
                    title="Gerbang RFID & Aturan"
                    icon={Radio}
                    active={isPresensiRfidActive}
                    defaultOpen={isPresensiRfidActive}
                >
                    <SidebarSubItem href="/presensi/timeline" active={isPath('/presensi/timeline')} onClick={closeMobile}>
                        Stand Absen (Timeline)
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/gate" active={isPath('/presensi/gate')} onClick={closeMobile}>
                        Terminal Gerbang
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/jadwal" active={isPath('/presensi/jadwal')} onClick={closeMobile}>
                        Jadwal Presensi &amp; Jam
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/otomatis" active={isPath('/presensi/otomatis')} onClick={closeMobile}>
                        Presensi Otomatis (Piket)
                    </SidebarSubItem>
                    <SidebarSubItem href="/presensi/notifikasi" active={isPath('/presensi/notifikasi')} onClick={closeMobile}>
                        Notifikasi Wali &amp; Pesan
                    </SidebarSubItem>
                </SidebarNavGroup>

                <NavSectionLabel label="KESISWAAN & DISIPLIN" />
                <SidebarNavGroup
                    title="Manajemen Perizinan"
                    icon={ClipboardCheck}
                    active={isPath('/kesiswaan/perizinan') || isExact('/kesiswaan')}
                    defaultOpen={isPath('/kesiswaan/perizinan') || isExact('/kesiswaan')}
                >
                    <SidebarSubItem href="/kesiswaan/perizinan" active={isExact('/kesiswaan/perizinan') || isExact('/kesiswaan')} onClick={closeMobile}>
                        Perizinan
                    </SidebarSubItem>
                    <SidebarSubItem href="/kesiswaan/perizinan/jenis" active={isPath('/kesiswaan/perizinan/jenis')} onClick={closeMobile}>
                        Jenis Perizinan
                    </SidebarSubItem>
                </SidebarNavGroup>
                <SidebarNavGroup
                    title="Manajemen Prestasi"
                    icon={Trophy}
                    active={isPath('/kesiswaan/prestasi')}
                    defaultOpen={isPath('/kesiswaan/prestasi')}
                >
                    <SidebarSubItem href="/kesiswaan/prestasi" active={isExact('/kesiswaan/prestasi')} onClick={closeMobile}>
                        Riwayat Prestasi
                    </SidebarSubItem>
                    <SidebarSubItem href="/kesiswaan/prestasi/kategori" active={isPath('/kesiswaan/prestasi/kategori')} onClick={closeMobile}>
                        Kategori Prestasi
                    </SidebarSubItem>
                    <SidebarSubItem href="/kesiswaan/prestasi/peringkat" active={isPath('/kesiswaan/prestasi/peringkat')} onClick={closeMobile}>
                        Peringkat Poin Siswa
                    </SidebarSubItem>
                </SidebarNavGroup>
                <SidebarNavGroup
                    title="Manajemen Pelanggaran"
                    icon={ShieldAlert}
                    active={isPath('/kesiswaan/pelanggaran') || isPath('/kesiswaan/takzir')}
                    defaultOpen={isPath('/kesiswaan/pelanggaran') || isPath('/kesiswaan/takzir')}
                >
                    <SidebarSubItem href="/kesiswaan/pelanggaran" active={isExact('/kesiswaan/pelanggaran')} onClick={closeMobile}>
                        Log Pelanggaran Siswa
                    </SidebarSubItem>
                    <SidebarSubItem href="/kesiswaan/pelanggaran/kategori" active={isPath('/kesiswaan/pelanggaran/kategori')} onClick={closeMobile}>
                        Kategori &amp; Bobot Pelanggaran
                    </SidebarSubItem>
                    <SidebarSubItem href="/kesiswaan/pelanggaran/akumulasi" active={isPath('/kesiswaan/pelanggaran/akumulasi')} onClick={closeMobile}>
                        Akumulasi Poin Pelanggaran
                    </SidebarSubItem>
                </SidebarNavGroup>
                <SidebarNavItem
                    href="/kesiswaan/persetujuan-bk"
                    active={isPath('/kesiswaan/persetujuan-bk')}
                    title="Persetujuan BK"
                    icon={ShieldCheck}
                    onClick={closeMobile}
                />

                <NavSectionLabel label="PENGATURAN & AKSES" />
                <SidebarNavGroup
                    title="Akses & Sistem"
                    icon={Settings}
                    active={isSistemActive}
                    defaultOpen={isSistemActive}
                >
                    <SidebarSubItem href="/pengaturan/rbac" active={isPath('/pengaturan/rbac')} onClick={closeMobile}>
                        Role &amp; Hak Akses
                    </SidebarSubItem>
                    <SidebarSubItem href="/pengaturan/kartu" active={isPath('/pengaturan/kartu')} onClick={closeMobile}>
                        Manajemen Kartu
                    </SidebarSubItem>
                    <SidebarSubItem
                        href="/pengaturan/setting"
                        active={isPath('/pengaturan/setting') || isExact('/pengaturan') || isExact('/setting')}
                        onClick={closeMobile}
                    >
                        Pengaturan Sistem
                    </SidebarSubItem>
                    <SidebarSubItem href={profileUrl} external active={isPath('/profil')} onClick={closeMobile}>
                        Profil Akun Saya
                    </SidebarSubItem>
                </SidebarNavGroup>
            </div>

            {/* Sidebar Profile Footer */}
            <div className={`p-3 border-t shrink-0 ${
                isClean
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                    : 'border-white/15 dark:border-emerald-900/50 bg-black/15 dark:bg-black/25'
            }`}>
                <div className="desktop-sidebar-profile-wrap flex items-center justify-between gap-2">
                    <Link href="/profil" onClick={closeMobile} className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity">
                        <div className="relative shrink-0">
                            <img
                                src={user.avatar_url || '/images/default-avatar.svg'}
                                alt={user.name}
                                onError={(e) => {
                                    e.currentTarget.src = '/images/default-avatar.svg';
                                }}
                                className={`w-8 h-8 rounded-full object-cover border ${
                                    isClean ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700' : 'bg-white/15 border-white/25'
                                }`}
                            />
                            <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 bg-lime-400 border-2 rounded-full ${
                                isClean ? 'border-white dark:border-slate-900' : 'border-[#044735] dark:border-[#06281f]'
                            }`} />
                        </div>

                        <div className="desktop-sidebar-hide-collapsed overflow-hidden whitespace-nowrap max-w-[125px]">
                            <p className={`font-semibold text-xs truncate leading-tight ${
                                isClean ? 'text-slate-900 dark:text-slate-100' : 'text-white'
                            }`}>{user.name}</p>
                            <p className={`text-[10px] font-medium truncate leading-tight mt-0.5 ${
                                isClean ? 'text-slate-500 dark:text-slate-400' : 'text-emerald-100/90'
                            }`}>
                                {user.role}
                            </p>
                        </div>
                    </Link>

                    <Link
                        href="/"
                        title="Keluar Sistem"
                        aria-label="Keluar Sistem"
                        className={`desktop-sidebar-hide-collapsed p-1.5 rounded-sm transition-colors shrink-0 inline-flex ${
                            isClean
                                ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:bg-slate-800'
                                : 'text-white/80 hover:text-white hover:bg-white/10'
                        }`}
                    >
                        <LogOut className="w-4 h-4" />
                    </Link>
                </div>
            </div>
        </aside>
        </SidebarStyleContext.Provider>
    );
}

const QUICK_LINKS = [
    { label: 'Data Siswa', desc: 'Daftar induk dan profil lengkap', href: '/civitas/siswa', icon: Users },
    { label: 'Tahun Ajaran', desc: 'Aktivasi periode tahun ajaran & semester', href: '/akademik/tahun-ajaran', icon: Calendar },
    { label: 'Jurusan & Kompetensi', desc: 'Master kompetensi keahlian & Kaprog', href: '/akademik/jurusan', icon: Cpu },
    { label: 'Kenaikan & Kelulusan', desc: 'Promosi kelas & penetapan alumni', href: '/akademik/kenaikan', icon: GraduationCap },
    { label: 'Kalender Akademik', desc: 'Event PKL/Magang, ujian & target rombel', href: '/akademik/kalender', icon: Calendar },
    { label: 'Stand Absen (Timeline)', desc: 'Kiosk scan kartu RFID, countdown jadwal & timeline real-time', href: '/presensi/timeline', icon: ScanLine },
    { label: 'Rekap & Tindak Lanjut BK', desc: 'Rekapitulasi alpa, telat & tindak lanjut Guru BK', href: '/presensi/rekap', icon: FileBarChart2 },
    { label: 'Rekap Absensi Siswa', desc: 'Akumulasi kehadiran siswa per rombel & tanggal', href: '/presensi/rekap/siswa', icon: FileBarChart2 },
    { label: 'Rekap Absensi Guru', desc: 'Akumulasi kehadiran guru per rombel & tanggal', href: '/presensi/rekap/guru', icon: FileBarChart2 },
    { label: 'Jadwal Presensi & Jam', desc: 'Minimal check-in, terlambat & maksimal check-out', href: '/presensi/jadwal', icon: Clock },
    { label: 'Presensi Otomatis', desc: 'Jadwal piket sekolah & tugas operasional terus-menerus', href: '/presensi/otomatis', icon: Zap },
    { label: 'Absensi & Jurnal Mapel', desc: 'Matriks P1-P16 & tarik data tap gerbang', href: '/presensi/mapel', icon: BookOpen },
    { label: 'Manajemen Perizinan', desc: 'Pengajuan izin siswa & sinkronisasi gerbang', href: '/kesiswaan/perizinan', icon: ClipboardCheck },
    { label: 'Persetujuan BK', desc: 'Approve pelanggaran & perizinan siswa oleh BK', href: '/kesiswaan/persetujuan-bk', icon: ShieldCheck },
    { label: 'Jenis Perizinan', desc: 'Master jenis izin, syarat surat & dampak presensi', href: '/kesiswaan/perizinan/jenis', icon: ClipboardCheck },
    { label: 'Prestasi & Pelanggaran', desc: 'Catatan poin positif & negatif siswa', href: '/kesiswaan/prestasi', icon: Trophy },
    { label: 'Notifikasi Wali & Pesan', desc: 'WhatsApp & Aplikasi Pesan Wali Mandiri', href: '/presensi/notifikasi', icon: MessageSquare },
    { label: 'Role & Hak Akses', desc: 'RBAC multi-role lintas modul', href: '/pengaturan/rbac', icon: Lock },
    { label: 'Manajemen Kartu', desc: 'Upload template kartu & atur posisi layout', href: '/pengaturan/kartu', icon: CreditCard },
    { label: 'Profil Akun Saya', desc: 'Kelola biodata, password, dan katalog aplikasi di Portal Auth SSO', href: '/profil', icon: User, external: true },
];

export default function AppLayout({ title, breadcrumb = [], children }) {
    const dispatch = useDispatch();
    const { props } = usePage();
    const { sidebarCollapsed, mobileSidebarOpen, searchOpen, searchQuery } = useSelector((state) => state.ui);
    const [notifOpen, setNotifOpen] = useState(false);
    const [appsOpen, setAppsOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const serverDefaultTheme = props.ui?.theme_default || 'system';
    const serverDefaultTemplate = props.ui?.style_template || 'emerald_classic';
    const [themeMode, setThemeMode] = useState(() => getStoredThemeMode(serverDefaultTheme));
    const [styleTemplate, setStyleTemplate] = useState(() => getStoredStyleTemplate(serverDefaultTemplate));
    const topRightRef = useRef(null);

    useEffect(() => {
        const stopWatcher = initThemeWatcher(serverDefaultTheme, serverDefaultTemplate);
        setThemeMode(getStoredThemeMode(serverDefaultTheme));
        setStyleTemplate(getStoredStyleTemplate(serverDefaultTemplate));
        const syncThemeListener = (e) => {
            if (e?.detail?.mode) setThemeMode(e.detail.mode);
        };
        const syncStyleListener = (e) => {
            if (e?.detail?.template) setStyleTemplate(e.detail.template);
        };
        window.addEventListener('smk-theme-change', syncThemeListener);
        window.addEventListener('smk-style-change', syncStyleListener);
        return () => {
            stopWatcher();
            window.removeEventListener('smk-theme-change', syncThemeListener);
            window.removeEventListener('smk-style-change', syncStyleListener);
        };
    }, [serverDefaultTheme, serverDefaultTemplate]);

    const handleSelectTheme = (mode) => {
        const res = applyThemeMode(mode);
        setThemeMode(res.mode);
    };

    const handleSelectTemplate = (tmpl) => {
        const next = applyStyleTemplate(tmpl);
        setStyleTemplate(next);
    };

    useEffect(() => {
        if (props.auth?.user || props.institution) {
            dispatch(
                syncAuthContext({
                    user: props.auth?.user,
                    institution: props.institution,
                    applications: props.auth?.applications,
                    currentApp: props.auth?.current_app,
                    profileUrl: props.auth?.profile_url,
                }),
            );
        }
    }, [dispatch, props.auth?.user, props.institution, props.auth?.applications, props.auth?.current_app, props.auth?.profile_url]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                dispatch(setSearchOpen(true));
            } else if (e.key === 'Escape') {
                dispatch(setSearchOpen(false));
                setNotifOpen(false);
                setAppsOpen(false);
                setUserMenuOpen(false);
            }
        };
        const handleClickOutside = (e) => {
            if (topRightRef.current && !topRightRef.current.contains(e.target)) {
                setNotifOpen(false);
                setAppsOpen(false);
                setUserMenuOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [dispatch]);

    const filteredQuickLinks = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return QUICK_LINKS;
        return QUICK_LINKS.filter(
            (item) => item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q),
        );
    }, [searchQuery]);

    const handleSidebarToggle = () => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            dispatch(setMobileSidebarOpen(!mobileSidebarOpen));
        } else {
            dispatch(toggleSidebar());
        }
    };

    const institutionName = props.institution?.name || 'e-SMK MT Pro';
    const copyright = props.institution?.copyright || `Hak Cipta © 2026 ${institutionName}`;
    const user = props.auth?.user || { name: 'Super Admin', role: 'ADMIN_LEMBAGA', initials: 'SA' };
    const roleSegments = String(user.role || 'Admin')
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);
    const primaryRoleLabel = roleSegments[0] || 'Admin';
    const extraRolesCount = Math.max(0, roleSegments.length - 1);
    const profileUrl = props.auth?.profile_url || 'http://localhost:5251/profile';
    const logoutUrl = props.auth?.logout_url || '/auth/logout';
    const applications = props.auth?.applications || [];
    const currentAppCode = props.auth?.current_app?.code || 'SMKS-API';
    const activeInstitutionLabel = user.institution_name || props.auth?.current_app?.institution?.name || "SMKS Al-Mujtama'";
    const maintenanceActive = Boolean(props.maintenance?.active);
    const visibleBreadcrumb = breadcrumb
        .map((c) => (typeof c === 'string' ? { label: c } : c))
        .filter((c) => c?.label && c.label !== 'Beranda');

    return (
        <div className="min-h-full flex flex-row bg-slate-50 dark:bg-[#070b12]">
            <Head title={title ? `${title} — ${institutionName}` : institutionName} />

            {/* Desktop & Tablet Sidebar */}
            <div
                className={`desktop-sidebar-container ${sidebarCollapsed ? 'w-16' : 'w-[240px]'
                    } hidden lg:block shrink-0 sticky top-0 h-screen z-30`}
            >
                <SidebarContent styleTemplate={styleTemplate} />
            </div>

            {/* Mobile Off-Canvas Sidebar Drawer (Smooth Slide-In & Slide-Out) */}
            <div
                className={`fixed inset-0 z-50 lg:hidden flex transition-[visibility] duration-300 ${
                    mobileSidebarOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
                }`}
                role="dialog"
                aria-modal="true"
                aria-hidden={!mobileSidebarOpen}
            >
                <div
                    onClick={() => dispatch(setMobileSidebarOpen(false))}
                    className={`fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity duration-300 ease-out ${
                        mobileSidebarOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                />
                <div
                    className={`relative mr-16 flex w-[240px] max-w-[240px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                    <SidebarContent mobile styleTemplate={styleTemplate} />
                </div>
            </div>

            {/* Main Application Column */}
            <div className="flex-1 flex flex-col min-w-0 min-h-screen">
                {/* TopBar Navbar */}
                <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 px-4 xl:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={handleSidebarToggle}
                            aria-label="Toggle Sidebar"
                            title="Lipat / Buka Sidebar"
                            className="p-2 -ml-1 rounded-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                    </div>

                    <div ref={topRightRef} className="flex items-center gap-2 sm:gap-2.5 shrink-0">

                        <button
                            type="button"
                            onClick={() => dispatch(setSearchOpen(true))}
                            aria-label="Pencarian Global"
                            title="Pencarian Global (Ctrl + K)"
                            className="p-2 rounded-sm text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            <Search className="w-4 h-4" />
                        </button>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setAppsOpen((v) => !v);
                                    setNotifOpen(false);
                                    setUserMenuOpen(false);
                                }}
                                aria-label="Pindah Aplikasi & Penugasan"
                                title="Pindah Aplikasi & Lihat Penugasan"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-colors cursor-pointer text-xs font-semibold"
                            >
                                <LayoutGrid className="w-4 h-4 text-emerald-700" />
                                <span className="hidden xl:inline">Aplikasi</span>
                            </button>

                            {appsOpen ? (
                                <div className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-1.5rem)] bg-white rounded-md shadow-xl border border-slate-200/90 overflow-hidden z-30 text-xs">
                                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                                        <div>
                                            <p className="font-bold text-slate-900">Aplikasi &amp; Tugas Anda</p>
                                            <p className="text-[11px] text-slate-500">Berpindah cepat tanpa login ulang</p>
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                            {applications.length} Akses
                                        </span>
                                    </div>

                                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                                        {applications.length > 0 ? (
                                            applications.map((app) => {
                                                const isCurrent = app.code === currentAppCode;
                                                const roleLabels = Array.isArray(app.roles)
                                                    ? [...new Set(app.roles.map((r) => r.name).filter(Boolean))].join(', ')
                                                    : '';
                                                return (
                                                    <a
                                                        key={app.id}
                                                        href={app.launch_url || app.base_url || '#'}
                                                        onClick={() => setAppsOpen(false)}
                                                        className={`block px-3.5 py-2.5 hover:bg-emerald-50/60 transition-colors ${isCurrent ? 'bg-emerald-50/40' : ''}`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-bold text-slate-900 truncate">{app.name || app.code}</span>
                                                            {isCurrent ? (
                                                                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                                                                    Aktif
                                                                </span>
                                                            ) : (
                                                                <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                                                                    {app.code}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                                            {app.description || "Layanan terintegrasi SSO Al-Mujtama'."}
                                                        </p>
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                            {app.institution?.name ? (
                                                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                                                    {app.institution.name}
                                                                </span>
                                                            ) : null}
                                                            {roleLabels ? (
                                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">
                                                                    {roleLabels}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </a>
                                                );
                                            })
                                        ) : (
                                            <div className="px-3.5 py-4 text-center text-slate-500">
                                                Daftar aplikasi tersedia melalui Portal Profil SSO.
                                            </div>
                                        )}
                                    </div>

                                    <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-100">
                                        <a
                                            href={profileUrl}
                                            className="flex items-center justify-between text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                                        >
                                            <span>Buka Katalog &amp; Profil Lengkap</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </a>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setNotifOpen((v) => !v);
                                    setAppsOpen(false);
                                    setUserMenuOpen(false);
                                }}
                                aria-label="Notifikasi"
                                className="relative p-2 rounded-sm text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <Bell className="w-4 h-4" />
                                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                            </button>
                            {notifOpen ? (
                                <div className="absolute right-0 mt-1.5 w-72 bg-white rounded-sm shadow-lg border border-slate-200/90 py-2 z-30 text-xs">
                                    <p className="px-3 py-1.5 font-bold text-slate-800 border-b border-slate-100">
                                        Notifikasi Sistem Terbaru
                                    </p>
                                    <Link
                                        href="/presensi/gate"
                                        onClick={() => setNotifOpen(false)}
                                        className="block px-3 py-2 hover:bg-slate-50 text-slate-700"
                                    >
                                        4 Terminal Gate RFID aktif dan sinkronisasi normal.
                                    </Link>
                                    <Link
                                        href="/presensi/notifikasi"
                                        onClick={() => setNotifOpen(false)}
                                        className="block px-3 py-2 hover:bg-slate-50 text-slate-700"
                                    >
                                        548 pesan kehadiran hari ini terkirim ke wali.
                                    </Link>
                                </div>
                            ) : null}
                        </div>

                        <div className="relative pl-2.5 border-l border-slate-200">
                            <button
                                type="button"
                                onClick={() => {
                                    setUserMenuOpen((v) => !v);
                                    setAppsOpen(false);
                                    setNotifOpen(false);
                                }}
                                aria-expanded={userMenuOpen}
                                title={`Menu Akun (${activeInstitutionLabel})`}
                                className="flex items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <img
                                    src={user.avatar_url || '/images/default-avatar.svg'}
                                    alt={user.name}
                                    onError={(e) => {
                                        e.currentTarget.src = '/images/default-avatar.svg';
                                    }}
                                    className="w-7 h-7 rounded-full object-cover bg-slate-100 border border-slate-200 shrink-0"
                                />
                                <div className="leading-tight hidden lg:block text-left">
                                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[130px]">{user.name}</p>
                                    <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1 max-w-[135px]">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0" />
                                        <span className="truncate">{primaryRoleLabel}</span>
                                        {extraRolesCount > 0 ? (
                                            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 shrink-0">+{extraRolesCount}</span>
                                        ) : null}
                                    </p>
                                </div>
                                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {userMenuOpen ? (
                                <div className="absolute right-0 mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] bg-white rounded-md shadow-xl border border-slate-200/90 py-1.5 z-30 text-xs">
                                    <div className="px-3.5 py-2.5 border-b border-slate-100">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Akun Aktif • {activeInstitutionLabel}
                                        </p>
                                        <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{user.name}</p>
                                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                                        <p className="text-[11px] font-medium text-emerald-700 truncate mt-0.5">{user.role}</p>
                                    </div>

                                    <div className="py-1">
                                        <a
                                            href={profileUrl}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-900 transition-colors"
                                        >
                                            <User className="w-4 h-4 text-emerald-700 shrink-0" />
                                            <span>Profil &amp; Katalog SSO</span>
                                        </a>
                                        <Link
                                            href="/profil"
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                                        >
                                            <IdCard className="w-4 h-4 text-slate-500 shrink-0" />
                                            <span>Profil Lokal SMK</span>
                                        </Link>
                                        <Link
                                            href="/pengaturan/setting"
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                                        >
                                            <Settings className="w-4 h-4 text-slate-500 shrink-0" />
                                            <span>Pengaturan Sistem</span>
                                        </Link>
                                    </div>

                                    <div className="px-3.5 py-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Tema Tampilan
                                        </p>
                                        <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-sm">
                                            {[
                                                { key: 'light', label: 'Terang', icon: Sun },
                                                { key: 'dark', label: 'Gelap', icon: Moon },
                                                { key: 'system', label: 'Sistem', icon: Monitor },
                                            ].map((opt) => {
                                                const ThemeIcon = opt.icon;
                                                const active = themeMode === opt.key;
                                                return (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => handleSelectTheme(opt.key)}
                                                        className={`flex items-center justify-center gap-1 py-1 rounded-sm text-[11px] font-semibold transition-colors cursor-pointer ${
                                                            active
                                                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs'
                                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <ThemeIcon className="w-3 h-3" />
                                                        <span>{opt.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 pt-1">
                                            Template Sidebar
                                        </p>
                                        <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-sm">
                                            {[
                                                { key: 'emerald_classic', label: 'Hijau Klasik', swatch: 'bg-[#044735] dark:bg-[#06281f]' },
                                                { key: 'clean_neutral', label: 'Putih / Gelap', swatch: 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600' },
                                            ].map((tpl) => {
                                                const active = styleTemplate === tpl.key;
                                                return (
                                                    <button
                                                        key={tpl.key}
                                                        type="button"
                                                        onClick={() => handleSelectTemplate(tpl.key)}
                                                        className={`flex items-center justify-center gap-1.5 py-1 rounded-sm text-[11px] font-semibold transition-colors cursor-pointer ${
                                                            active
                                                                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs'
                                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tpl.swatch}`} />
                                                        <span>{tpl.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-100 mt-1 pt-1">
                                        <a
                                            href={logoutUrl}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-2.5 px-3.5 py-2 font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                                        >
                                            <LogOut className="w-4 h-4 shrink-0" />
                                            <span>Keluar (Logout)</span>
                                        </a>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </header>

                {/* Main Content Area */}
                <main className="flex-1">
                    {maintenanceActive ? (
                        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/80 px-4 xl:px-6 py-2 text-xs text-amber-900 dark:text-amber-200">
                            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 font-medium">
                                    <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <strong>Mode Pemeliharaan Sedang Aktif:</strong> Pengguna non-admin melihat halaman pemeliharaan sementara Anda tetap memiliki akses penuh.
                                </span>
                                <Link href="/pengaturan/setting" className="font-bold underline hover:text-amber-700 dark:hover:text-amber-300">
                                    Kelola di Pengaturan
                                </Link>
                            </div>
                        </div>
                    ) : null}
                    <div className="max-w-[1440px] mx-auto w-full px-4 xl:px-6 py-6 space-y-6">
                        <BreadcrumbContext.Provider value={visibleBreadcrumb}>
                            {children}
                        </BreadcrumbContext.Provider>
                    </div>
                </main>

                <footer className="border-t border-slate-200/80 bg-white px-6 py-3.5 text-center sm:text-left text-xs text-slate-400">
                    {copyright}
                </footer>
            </div>

            {/* Global Command Palette Modal (Ctrl + K) */}
            {searchOpen ? (
                <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center" role="dialog" aria-modal="true">
                    <div
                        onClick={() => dispatch(setSearchOpen(false))}
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
                    />
                    <div className="relative z-10 w-full max-w-xl transform overflow-hidden rounded-sm bg-white shadow-2xl border border-slate-200/90 divide-y divide-slate-100">
                        <div className="relative flex items-center px-4 bg-white">
                            <Search className="w-5 h-5 text-slate-400 shrink-0" />
                            <input
                                type="text"
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => dispatch(setSearchQuery(e.target.value))}
                                className="h-13 w-full border-0 bg-transparent pl-3 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden"
                                placeholder="Cari halaman, jadwal, siswa, atau fitur presensi..."
                            />
                            <button
                                type="button"
                                onClick={() => dispatch(setSearchOpen(false))}
                                className="text-xs text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-sm border border-slate-200 font-mono transition-colors cursor-pointer"
                            >
                                ESC
                            </button>
                        </div>

                        <div className="max-h-80 overflow-y-auto p-2 text-xs bg-white">
                            <p className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Navigasi Cepat
                            </p>
                            {filteredQuickLinks.map((item) => {
                                const ItemIcon = item.icon;
                                const content = (
                                    <>
                                        <span className="w-8 h-8 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
                                            <ItemIcon className="w-4 h-4" />
                                        </span>
                                        <div>
                                            <p className="font-semibold text-slate-800 text-xs">{item.label}</p>
                                            <p className="text-[11px] text-slate-500">{item.desc}</p>
                                        </div>
                                    </>
                                );
                                if (item.external) {
                                    return (
                                        <a
                                            key={item.href}
                                            href={profileUrl}
                                            onClick={() => dispatch(setSearchOpen(false))}
                                            className="flex items-center gap-3 px-3 py-2.5 rounded-sm hover:bg-slate-50 text-slate-700 transition-colors"
                                        >
                                            {content}
                                        </a>
                                    );
                                }
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => dispatch(setSearchOpen(false))}
                                        className="flex items-center gap-3 px-3 py-2.5 rounded-sm hover:bg-slate-50 text-slate-700 transition-colors"
                                    >
                                        {content}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
