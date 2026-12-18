import React, { useEffect, useMemo, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import {
    AlertTriangle,
    ArrowLeftRight,
    ArrowRight,
    BookOpen,
    Calendar,
    History,
    KeyRound,
    ShieldCheck,
    Users,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import AttendanceTrendChart from '../../components/charts/AttendanceTrendChart';
import CompositionDonutChart from '../../components/charts/CompositionDonutChart';
import { Badge, Button, Select } from '../../components/ui';
import { setDashboardLiveCache } from '../../store/slices/attendanceSlice';

const PERIOD_OPTIONS = [
    { key: '1m', label: '1 Bulan' },
    { key: '6m', label: '6 Bulan' },
    { key: '1y', label: '1 Tahun' },
];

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
        rombelObservations: fallbackRombels,
        programDistribution: fallbackPrograms,
        attendanceBreakdown: fallbackBreakdown,
        recentActivities: fallbackActivities,
        recentStudents: fallbackStudents,
    } = useSelector((state) => state.attendance);

    const [period, setPeriod] = useState('1m');
    const [isLoading, setIsLoading] = useState(false);
    const [bottomTab, setBottomTab] = useState('attention'); // attention | history
    const [historyFilter, setHistoryFilter] = useState('all');

    const periodEntry = dashboardLiveCache?.byPeriod?.[period] || null;

    useEffect(() => {
        if (periodEntry?.loaded) return;
        let cancelled = false;
        setIsLoading(true);

        fetch(`/admin/dashboard/summary?period=${encodeURIComponent(period)}`, {
            headers: { Accept: 'application/json' },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (!cancelled && json) {
                    dispatch(setDashboardLiveCache({ ...json, period }));
                }
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [period, periodEntry?.loaded, dispatch]);

    const metrics = periodEntry?.metrics || fallbackMetrics;
    const periodLabel = periodEntry?.period_label || (PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? '1 Bulan Terakhir');
    const trendSeries = periodEntry?.trendSeries || [];
    const rombelObservations = periodEntry?.loaded ? (periodEntry.rombelObservations || []) : fallbackRombels;
    const programDistribution = periodEntry?.loaded ? (periodEntry.programDistribution || []) : fallbackPrograms;
    const attendanceBreakdown = periodEntry?.loaded ? (periodEntry.attendanceBreakdown || []) : fallbackBreakdown;
    const attentionStudents = periodEntry?.attentionStudents || [];
    const recentActivities = periodEntry?.loaded ? (periodEntry.recentActivities || []) : fallbackActivities;
    const recentStudents = periodEntry?.loaded ? (periodEntry.recentStudents || []) : fallbackStudents;

    const terms = institution?.terms || {};
    const studentSingular = terms.student || 'Siswa';

    const filteredHistory = useMemo(
        () => recentActivities.filter((h) => historyFilter === 'all' || h.type === historyFilter),
        [recentActivities, historyFilter],
    );

    const lateAndAbsentTotal = Number(metrics.late_count ?? 0) + Number(metrics.absent_count ?? 0);

    return (
        <AppLayout title="Dashboard" breadcrumb={[{ label: 'Dashboard' }]}>
            <PageHeader
                variant="hub"
                title="Dashboard Monitoring Siswa"
                description={`Pantauan kehadiran, kedisiplinan, perizinan, dan aktivitas gerbang ${studentSingular.toLowerCase()} untuk periode ${periodLabel.toLowerCase()}.`}
                actions={(
                    <div className="inline-flex items-center gap-1 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-2xs">
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            <Calendar className="w-3.5 h-3.5" />
                            Periode:
                        </span>
                        {PERIOD_OPTIONS.map((opt) => {
                            const active = period === opt.key;
                            return (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setPeriod(opt.key)}
                                    className={`px-3 py-1 rounded-sm text-xs transition-all cursor-pointer ${
                                        active
                                            ? 'bg-emerald-700 text-white font-semibold shadow-2xs'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                )}
            />

            {/* Baris 1: 4 Kartu Ringkasan Eksekutif Khusus Siswa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title={`TOTAL ${studentSingular.toUpperCase()} AKTIF`}
                    value={metrics.total_students ?? 0}
                    unit={studentSingular}
                    subtitle={`${metrics.boarders_count ?? 0} Putra • ${metrics.day_students_count ?? 0} Putri • ${(metrics.total_teachers ?? 0) + (metrics.total_staff ?? 0)} GTK`}
                    color="blue"
                    icon={Users}
                />
                <StatCard
                    title={`KEHADIRAN (${period.toUpperCase()})`}
                    value={metrics.attendance_rate ?? '0.0%'}
                    subtitle={`${metrics.gate_taps_today ?? 0} Tap RFID pada ${periodLabel}`}
                    color="emerald"
                    icon={ShieldCheck}
                />
                <StatCard
                    title={`TERLAMBAT & ALPA (${period.toUpperCase()})`}
                    value={lateAndAbsentTotal}
                    unit="Kasus"
                    subtitle={`${metrics.late_count ?? 0} Terlambat • ${metrics.absent_count ?? 0} Alpa`}
                    color="orange"
                    icon={AlertTriangle}
                />
                <StatCard
                    title="IZIN & POIN SISWA"
                    value={metrics.active_permits ?? 0}
                    unit="Menunggu"
                    subtitle={`+${metrics.achievement_points_period ?? 0} Prestasi • -${metrics.violation_points_period ?? 0} Pelanggaran`}
                    color="purple"
                    icon={KeyRound}
                />
            </div>

            {/* Baris 2: Grafik Tren Periodik (8 col) + Donut Status/Jurusan (4 col) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-8">
                    <AttendanceTrendChart
                        period={period}
                        periodLabel={periodLabel}
                        trendSeries={trendSeries}
                        rombelObservations={rombelObservations}
                        loading={isLoading}
                    />
                </div>
                <div className="lg:col-span-4">
                    <CompositionDonutChart
                        attendanceBreakdown={attendanceBreakdown}
                        teacherAttendanceBreakdown={periodEntry?.teacherAttendanceBreakdown || []}
                        programs={programDistribution}
                        periodLabel={periodLabel}
                    />
                </div>
            </div>

            {/* Baris 3: Pantauan BK & Log Aktivitas (7 col) + Status Operasional & Siswa Terbaru (5 col) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-sm">
                            <button
                                type="button"
                                onClick={() => setBottomTab('attention')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs transition-colors cursor-pointer ${
                                    bottomTab === 'attention'
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 font-medium'
                                }`}
                            >
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                <span>Perlu Perhatian BK ({attentionStudents.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setBottomTab('history')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs transition-colors cursor-pointer ${
                                    bottomTab === 'history'
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 font-medium'
                                }`}
                            >
                                <History className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Log Aktivitas Terbaru</span>
                            </button>
                        </div>

                        {bottomTab === 'history' ? (
                            <Select
                                inlinePrefix="Filter:"
                                size="sm"
                                value={historyFilter}
                                onChange={(e) => setHistoryFilter(e.target.value)}
                                options={[
                                    { value: 'all', label: 'Semua Aktivitas' },
                                    { value: 'PRESENSI', label: 'Presensi Gate' },
                                    { value: 'PERIZINAN', label: 'Perizinan' },
                                    { value: 'PRESTASI', label: 'Prestasi' },
                                    { value: 'PELANGGARAN', label: 'Pelanggaran' },
                                ]}
                            />
                        ) : (
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                Periode: {periodLabel}
                            </span>
                        )}
                    </div>

                    {bottomTab === 'attention' ? (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {attentionStudents.length === 0 ? (
                                <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                                    Tidak ada siswa dengan catatan alpa, keterlambatan, atau pelanggaran pada periode {periodLabel}.
                                </div>
                            ) : (
                                attentionStudents.map((st) => (
                                    <Link
                                        key={st.id}
                                        href={`/civitas/siswa/${st.id}`}
                                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors group"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 truncate">
                                                {st.name}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                {st.rombel} &bull; NISN <span className="font-mono">{st.nis}</span>
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {st.absent_count > 0 ? (
                                                <Badge tone="rose">{st.absent_count} Alpa</Badge>
                                            ) : null}
                                            {st.late_count > 0 ? (
                                                <Badge tone="amber">{st.late_count} Telat</Badge>
                                            ) : null}
                                            {st.violation_points > 0 ? (
                                                <Badge tone="slate">-{st.violation_points} Poin</Badge>
                                            ) : null}
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredHistory.length === 0 ? (
                                <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                                    Belum ada aktivitas tercatat untuk filter ini.
                                </div>
                            ) : (
                                filteredHistory.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors group"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Badge tone={HISTORY_TONES[item.type] || 'slate'}>{item.type}</Badge>
                                                <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 truncate">
                                                    {item.title}
                                                </p>
                                            </div>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300">{item.actor}</p>
                                            <p className="text-[10px] text-slate-400">{item.meta}</p>
                                        </div>
                                        <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 mt-0.5">
                                            {item.time}
                                        </span>
                                    </Link>
                                ))
                            )}
                        </div>
                    )}

                    <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                            {bottomTab === 'attention'
                                ? 'Tindak lanjuti siswa berisiko bersama Wali Kelas & BK'
                                : `Menampilkan ${filteredHistory.length} aktivitas terbaru`}
                        </span>
                        <Button
                            href={bottomTab === 'attention' ? '/presensi/rekap' : '/presensi'}
                            variant="ghost"
                            size="xs"
                            rightIcon={ArrowRight}
                        >
                            {bottomTab === 'attention' ? 'Buka Rekap BK' : 'Monitoring Presensi'}
                        </Button>
                    </div>
                </div>

                {/* Kolom Kanan: Status Gerbang & KBM Nyata + Siswa Terbaru */}
                <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-sm bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <ArrowLeftRight className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                        Status Gerbang &amp; KBM Nyata
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Sinkron langsung dengan aturan presensi &amp; jurnal guru
                                    </p>
                                </div>
                            </div>
                            <Badge tone="emerald" dot>Aktif</Badge>
                        </div>

                        <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 bg-slate-50/70 dark:bg-slate-800/60 rounded-sm border border-slate-200/70 dark:border-slate-700">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Jam Masuk Siswa
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-100 font-mono mt-0.5 block">
                                    {metrics.check_in_window || '06:30 – 07:15'}
                                </span>
                            </div>
                            <div className="p-3 bg-slate-50/70 dark:bg-slate-800/60 rounded-sm border border-slate-200/70 dark:border-slate-700">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Terminal Gate Aktif
                                </span>
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 block">
                                    {metrics.active_gates ?? 0} Gate Aktif
                                </span>
                            </div>
                            <div className="p-3 bg-slate-50/70 dark:bg-slate-800/60 rounded-sm border border-slate-200/70 dark:border-slate-700">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                                    Jurnal KBM ({period.toUpperCase()})
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-100 mt-0.5 block">
                                    {metrics.journal_meetings_period ?? 0} Pertemuan
                                </span>
                            </div>
                            <Link
                                href="/presensi/mapel"
                                className="p-3 bg-emerald-50/70 dark:bg-emerald-950/60 hover:bg-emerald-100/70 rounded-sm border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-semibold transition-colors"
                            >
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                                        Akses Cepat
                                    </span>
                                    <span>Jurnal Mapel</span>
                                </div>
                                <BookOpen className="w-4 h-4 shrink-0" />
                            </Link>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-sm bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                    <Users className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                        {studentSingular} &amp; Kartu RFID Terbaru
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Klik nama siswa untuk membuka profil &amp; edit biodata
                                    </p>
                                </div>
                            </div>
                            <Button href="/civitas/siswa" variant="secondary" size="xs" rightIcon={ArrowRight}>
                                Direktori
                            </Button>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {recentStudents.map((item) => (
                                <Link
                                    key={`${item.id}-${item.nis}`}
                                    href={`/civitas/siswa/${item.id || 'sis-001'}`}
                                    className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors group"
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
                                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 group-hover:text-emerald-700 truncate">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-slate-400 truncate">
                                                {item.rombel || item.nis} &bull; <span className="font-mono text-slate-500 dark:text-slate-400">{item.rfid}</span>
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
                </div>
            </div>
        </AppLayout>
    );
}
