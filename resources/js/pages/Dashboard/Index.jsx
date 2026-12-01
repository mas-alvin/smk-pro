import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowLeftRight, Home, KeyRound, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ProgramBarChart from '../../components/charts/ProgramBarChart';
import CompositionDonutChart from '../../components/charts/CompositionDonutChart';

export default function DashboardIndex({ metrics = {}, recentStudents = [] }) {
    const { institution } = usePage().props;
    const terms = institution?.terms || {};
    const studentSingular = terms.student || 'Siswa';

    return (
        <AppLayout
            title="Dashboard"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Dashboard' },
            ]}
        >
            <PageHeader
                variant="hub"
                icon={TrendingUp}
                title="Dashboard"
                description={`Ringkasan data ${studentSingular.toLowerCase()}, kependidikan, kehadiran gerbang, dan aktivitas harian lembaga.`}
            />

            {/* 4 Metric Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title={`TOTAL ${studentSingular.toUpperCase()} AKTIF`}
                    value={metrics.total_students ?? 108}
                    unit={studentSingular}
                    subtitle={`${metrics.boarders_count ?? 86} ${terms.dorm_boarder || 'Tinggal di Asrama'} • ${metrics.day_students_count ?? 22} ${terms.dorm_day || 'Reguler'}`}
                    color="blue"
                    icon={Users}
                />
                <StatCard
                    title="KEHADIRAN HARI INI"
                    value={metrics.attendance_rate ?? '96.8%'}
                    subtitle="Tap RFID Gerbang Putra & Putri"
                    color="emerald"
                    icon={ShieldCheck}
                />
                <StatCard
                    title={`KAMAR ${String(terms.dorm_section || 'ASRAMA').toUpperCase()}`}
                    value={metrics.dorm_rooms ?? 10}
                    unit="Kamar"
                    subtitle="Kapasitas Kampus Putra & Putri"
                    color="purple"
                    icon={Home}
                />
                <StatCard
                    title={String(terms.permit_menu || 'E-PERIZINAN').toUpperCase()}
                    value={metrics.active_permits ?? 2}
                    unit="Pengajuan"
                    subtitle="Terhubung ke Gerbang Gate"
                    color="orange"
                    icon={KeyRound}
                />
            </div>

            {/* TanStack Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8">
                    <ProgramBarChart />
                </div>
                <div className="lg:col-span-4">
                    <CompositionDonutChart />
                </div>
            </div>

            {/* Bottom Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Students */}
                <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div>
                            <h3 className="font-bold text-slate-800 text-sm">
                                Pendaftaran &amp; Aktivasi {studentSingular} Terbaru
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Data {studentSingular.toLowerCase()} terdaftar yang telah memiliki kartu RFID aktif
                            </p>
                        </div>
                        <Link
                            href="/civitas/siswa"
                            className="text-emerald-600 hover:text-emerald-700 font-semibold text-xs inline-flex items-center gap-1 transition-colors"
                        >
                            <span>Semua {studentSingular}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>

                    <div className="divide-y divide-slate-100 mt-2">
                        {recentStudents.map((item) => (
                            <div
                                key={item.nis}
                                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 rounded-sm px-2 -mx-2 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                                        {item.initial}
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">{item.name}</p>
                                        <p className="text-[11px] text-slate-400">
                                            {item.nis} &bull; RFID: <span className="font-mono text-slate-500">{item.rfid}</span>
                                        </p>
                                    </div>
                                </div>

                                <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 border rounded ${
                                        item.status === 'MUKIM'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                >
                                    {item.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* M2M Gate Status */}
                <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
                    <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
                        <div className="w-8 h-8 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                            <ArrowLeftRight className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 text-sm">
                                Integrasi Gerbang &amp; Akademik Terpadu
                            </h3>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Data perizinan, jadwal presensi, dan tap gerbang langsung tersinkronisasi dengan{' '}
                                <span className="font-semibold text-slate-700">Absensi Mapel</span> dan{' '}
                                <span className="font-semibold text-slate-700">Notifikasi Wali</span>.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
                        <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-100 flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Mode Sistem:</span>
                            <span className="font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                Hybrid Monolith
                            </span>
                        </div>
                        <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-100 flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Jadwal Check-In:</span>
                            <span className="font-bold text-slate-800">06:30 – 07:30 WIB</span>
                        </div>
                        <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-100 flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Terminal Gate:</span>
                            <span className="text-slate-700 font-semibold">4 Terminal Online</span>
                        </div>
                        <div className="p-3 bg-slate-50/70 rounded-sm border border-slate-100 flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Notifikasi Wali:</span>
                            <span className="font-mono text-[11px] text-emerald-600 font-semibold">WA &amp; App Aktif</span>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
