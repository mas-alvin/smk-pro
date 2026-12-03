import React, { useEffect, useMemo, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import {
    ArrowLeftRight,
    ArrowRight,
    BookOpen,
    GraduationCap,
    History,
    KeyRound,
    ShieldCheck,
    TrendingUp,
    Users,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ProgramBarChart from '../../components/charts/ProgramBarChart';
import CompositionDonutChart from '../../components/charts/CompositionDonutChart';
import { Badge, Button, Select } from '../../components/ui';
import { setDashboardLiveCache } from '../../store/slices/attendanceSlice';

const HISTORY_TONES = {
    PRESENSI: 'emerald',
    PRESTASI: 'blue',
    AKADEMIK: 'purple',
    PELANGGARAN: 'rose',
    PERIZINAN: 'amber',
};

export default function DashboardIndex() {
    const dispatch = useDispatch();
    const { institution } = usePage().props;
    const {
        dashboardLiveCache,
        dashboardMetrics: fallbackMetrics,
        rombelObservations,
        programDistribution,
        attendanceBreakdown,
        recentActivities: fallbackActivities,
        recentStudents: fallbackStudents,
    } = useSelector((state) => state.attendance);

    useEffect(() => {
        if (dashboardLiveCache?.loaded) return;
        let cancelled = false;
        fetch('/admin/dashboard/summary', { headers: { Accept: 'application/json' } })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (!cancelled && json) {
                    dispatch(setDashboardLiveCache(json));
                }
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [dashboardLiveCache?.loaded, dispatch]);

    const metrics = dashboardLiveCache?.metrics || fallbackMetrics;
    const recentActivities = dashboardLiveCache?.loaded
        ? (dashboardLiveCache.recentActivities || [])
        : fallbackActivities;
    const recentStudents = dashboardLiveCache?.loaded
        ? (dashboardLiveCache.recentStudents || [])
        : fallbackStudents;
    const terms = institution?.terms || {};
    const studentSingular = terms.student || 'Siswa';
    const [historyFilter, setHistoryFilter] = useState('all');

    const filteredHistory = useMemo(
        () => recentActivities.filter((h) => historyFilter === 'all' || h.type === historyFilter),
        [recentActivities, historyFilter],
    );

    return (
        <AppLayout
            title="Dashboard"
            breadcrumb={[{ label: 'Dashboard' }]}
        >
            <PageHeader
                variant="hub"
                icon={TrendingUp}
                title="Dashboard"
                description={`Ringkasan analitik data ${studentSingular.toLowerCase()}, kurikulum KBM, kehadiran gerbang RFID, serta riwayat aktivitas terkini lembaga.`}
            />

            {/* 4 Metric Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title={`TOTAL ${studentSingular.toUpperCase()} AKTIF`}
                    value={metrics.total_students ?? 108}
                    unit={studentSingular}
                    subtitle={`${metrics.boarders_count ?? 86} Putra • ${metrics.day_students_count ?? 22} Putri Terdaftar`}
                    color="blue"
                    icon={Users}
                />
                <StatCard
                    title="KEHADIRAN HARI INI"
                    value={metrics.attendance_rate ?? '96.8%'}
                    subtitle={`${metrics.gate_taps_today ?? 532} Tap RFID Gerbang Tercatat`}
                    color="emerald"
                    icon={ShieldCheck}
                />
                <StatCard
                    title="ROMBEL & KBM AKTIF"
                    value={metrics.active_classes ?? 18}
                    unit="Rombel"
                    subtitle="Terhubung Jadwal & Jurnal Mapel"
                    color="purple"
                    icon={GraduationCap}
                />
                <StatCard
                    title={String(terms.permit_menu || 'E-PERIZINAN').toUpperCase()}
                    value={metrics.active_permits ?? 2}
                    unit="Pengajuan"
                    subtitle="Tersinkron Otomatis ke Gerbang"
                    color="orange"
                    icon={KeyRound}
                />
            </div>

            {/* TanStack Charts Analytics Row (Mean Reducer Bars + shadcn Donut with Text) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-8">
                    <ProgramBarChart observations={rombelObservations} />
                </div>
                <div className="lg:col-span-4">
                    <CompositionDonutChart
                        attendanceBreakdown={attendanceBreakdown}
                        programs={programDistribution}
                    />
                </div>
            </div>

            {/* Bottom Cards (Unified Consistent Card Structure & Padding) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Operational History Feed (7 cols) */}
                <div className="lg:col-span-7 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <div className="w-8 h-8 rounded-sm bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
                                <History className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                    Riwayat Aktivitas &amp; Kejadian Terbaru (History)
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Jejak log presensi gerbang, jurnal mapel, perizinan, prestasi, dan pelanggaran
                                </p>
                            </div>
                        </div>

                        <Select
                            inlinePrefix="Filter:"
                            size="sm"
                            value={historyFilter}
                            onChange={(e) => setHistoryFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Aktivitas' },
                                { value: 'PRESENSI', label: 'Presensi Gate' },
                                { value: 'AKADEMIK', label: 'Jurnal Mapel' },
                                { value: 'PRESTASI', label: 'Prestasi' },
                                { value: 'PELANGGARAN', label: 'Pelanggaran' },
                                { value: 'PERIZINAN', label: 'Perizinan' },
                            ]}
                        />
                    </div>

                    <div className="divide-y divide-slate-100">
                        {filteredHistory.map((item) => (
                            <Link
                                key={item.id}
                                href={item.href}
                                className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-slate-50/80 transition-colors group"
                            >
                                <div className="min-w-0 space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <Badge tone={HISTORY_TONES[item.type] || 'slate'}>{item.type}</Badge>
                                        <p className="font-semibold text-xs text-slate-900 group-hover:text-emerald-700 truncate">
                                            {item.title}
                                        </p>
                                    </div>
                                    <p className="text-[11px] text-slate-600">{item.actor}</p>
                                    <p className="text-[10px] text-slate-400">{item.meta}</p>
                                </div>
                                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 mt-0.5">
                                    {item.time}
                                </span>
                            </Link>
                        ))}
                    </div>

                    <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Menampilkan {filteredHistory.length} log terbaru</span>
                        <Button href="/presensi" variant="ghost" size="xs" rightIcon={ArrowRight}>
                            Buka Monitoring Presensi
                        </Button>
                    </div>
                </div>

                {/* Right Column: Recent Students + Ecosystem Sync (5 cols) */}
                <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-sm bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shrink-0">
                                    <Users className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        {studentSingular} &amp; Kartu RFID Terbaru
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Klik nama siswa untuk membuka profil 360°
                                    </p>
                                </div>
                            </div>
                            <Button href="/civitas/siswa" variant="secondary" size="xs" rightIcon={ArrowRight}>
                                Direktori
                            </Button>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {recentStudents.map((item) => (
                                <Link
                                    key={item.nis}
                                    href={`/civitas/siswa/${item.id || 'sis-001'}`}
                                    className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors group"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src={item.photo || '/images/default-avatar.svg'}
                                            alt={item.name}
                                            onError={(e) => {
                                                e.currentTarget.src = '/images/default-avatar.svg';
                                            }}
                                            className="w-8 h-8 rounded-full object-cover bg-slate-100 border border-emerald-200 shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-slate-800 group-hover:text-emerald-700 truncate">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-slate-400 truncate">
                                                {item.rombel || item.nis} &bull; <span className="font-mono text-slate-500">{item.rfid}</span>
                                            </p>
                                        </div>
                                    </div>
                                    <Badge tone={item.status === 'Aktif' ? 'emerald' : 'amber'} dot>
                                        {item.status}
                                    </Badge>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-sm bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
                                    <ArrowLeftRight className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        Integrasi Gerbang &amp; Akademik Terpadu
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Sinkronisasi real-time mesin gate &amp; jurnal mapel
                                    </p>
                                </div>
                            </div>
                            <Badge tone="emerald" dot>Online</Badge>
                        </div>

                        <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-200/70">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Jadwal Check-In
                                </span>
                                <span className="font-bold text-slate-800 font-mono mt-0.5 block">06:30 – 07:30</span>
                            </div>
                            <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-200/70">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Terminal Gate
                                </span>
                                <span className="font-bold text-emerald-700 mt-0.5 block">4 Gate Aktif</span>
                            </div>
                            <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-200/70">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Notifikasi Wali
                                </span>
                                <span className="font-bold text-slate-800 mt-0.5 block">WA &amp; App Aktif</span>
                            </div>
                            <Link
                                href="/presensi/mapel"
                                className="p-3 bg-emerald-50/70 hover:bg-emerald-100/70 rounded-sm border border-emerald-200 flex items-center justify-between text-emerald-800 font-semibold transition-colors"
                            >
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 block">
                                        Akses Cepat
                                    </span>
                                    <span>Jurnal Mapel</span>
                                </div>
                                <BookOpen className="w-4 h-4 shrink-0" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
