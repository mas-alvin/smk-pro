import React from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, BookOpen, CalendarCheck, CheckCircle2, Clock, Radio, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import { Badge, Button } from '../../components/ui';

const STUDENT_MATRIX = [
    { nis: '2024001', name: 'Randi Pangalila Putra', p12: '✓', h: 12, i: 0, s: 0, a: 0, pct: '100%' },
    { nis: '2024003', name: 'Muhammad Zaky Al-Faruq', p12: 'I', h: 11, i: 1, s: 0, a: 0, pct: '100%' },
    { nis: '20260102', name: 'Muhammad Ilham', p12: 'T', h: 12, i: 0, s: 0, a: 0, pct: '100%' },
    { nis: '20260105', name: 'Bagus Setiawan', p12: 'A', h: 11, i: 0, s: 0, a: 1, pct: '91.7%' },
];

const HISTORY = [
    { num: 12, date: '01 Des 2026', topic: 'REST API & Token Authentication', status: 'Aktif Hari Ini' },
    { num: 11, date: '24 Nov 2026', topic: 'Eloquent Resource & Relasi Model', status: 'Tersimpan' },
    { num: 10, date: '17 Nov 2026', topic: 'Validasi Form Request & Middleware', status: 'Tersimpan' },
    { num: 9, date: '10 Nov 2026', topic: 'Autentikasi Session & RBAC Role', status: 'Tersimpan' },
    { num: 8, date: '03 Nov 2026', topic: 'Evaluasi Tengah Semester (UTS)', status: 'UTS' },
    { num: 1, date: '11 Sep 2026', topic: 'Pengenalan Arsitektur MVC & Routing', status: 'Tersimpan' },
];

function StatusMarkPill({ mark }) {
    if (mark === '✓') {
        return <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">✓</span>;
    }
    if (mark === 'T') {
        return <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-amber-50 text-amber-800 font-bold border border-amber-200">T</span>;
    }
    if (mark === 'I') {
        return <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-blue-50 text-blue-700 font-bold border border-blue-200">I</span>;
    }
    if (mark === 'S') {
        return <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-sky-50 text-sky-700 font-bold border border-sky-200">S</span>;
    }
    if (mark === 'A') {
        return <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-rose-50 text-rose-700 font-bold border border-rose-200">A</span>;
    }
    return <span className="text-slate-300">-</span>;
}

export default function PresensiMapelShow({ code = 'MKB-RPL-01' }) {
    return (
        <AppLayout
            title={`Matriks Pertemuan — ${code}`}
            breadcrumb={[
                { label: 'Presensi Harian & Mapel', href: '/presensi/mapel' },
                { label: 'Absensi & Jurnal Mapel', href: '/presensi/mapel' },
                { label: code },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/presensi/mapel"
                backTooltip="Kembali ke daftar mata pelajaran"
                title={`${code} — Matriks Pertemuan Tatap Muka`}
                description="Matriks kehadiran 16 rencana tatap muka. Klik kolom pertemuan (P1, P2, dst.) atau histori tanggal untuk melihat & memvalidasi absensi siswa dari tap gerbang."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="REALISASI PERTEMUAN" value="12 / 16" unit="Sesi (75%)" subtitle="Target semester 16 tatap muka" color="emerald" icon={CalendarCheck} />
                <StatCard title="RATA-RATA KEHADIRAN" value="95.8%" subtitle="Tersinkron tap gerbang RFID" color="blue" icon={Users} />
                <StatCard title="STATUS TAP GURU" value="06:38 WIB" subtitle="Ahmad Fauzi, S.Kom • Gate Putra" color="purple" icon={Radio} />
                <StatCard title="PERTEMUAN AKTIF" value="Ke-12" unit="Hari Ini" subtitle="Klik tile di bawah untuk validasi" color="orange" icon={Clock} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Course Metadata + Quick Jump Matrix Pills (8 cols) */}
                <div className="lg:col-span-8 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="font-bold text-slate-900 text-sm md:text-base">Absensi Kelas: XII RPL 1 (Lab Komputer RPL 1)</h2>
                                <Badge tone="emerald" dot>Unit SMK Putra</Badge>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">Rekayasa Perangkat Lunak &bull; Pengampu: Ahmad Fauzi, S.Kom</p>
                        </div>
                        <Button
                            href={`/presensi/mapel/${code}/pertemuan/12`}
                            variant="primary"
                            size="sm"
                            rightIcon={ArrowRight}
                        >
                            Buka Pertemuan ke-12
                        </Button>
                    </div>

                    {/* Visual P1-P16 Stepper Navigator */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-700">Navigasi Cepat Pertemuan (P1 – P16)</span>
                            <span className="text-[11px] text-slate-500">Klik nomor pertemuan untuk membuka jurnal &amp; absensi</span>
                        </div>
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                            {Array.from({ length: 16 }, (_, i) => i + 1).map((p) => {
                                const isActive = p === 12;
                                const isExam = p === 8 || p === 16;
                                const isDone = p < 12;
                                return (
                                    <Link
                                        key={p}
                                        href={`/presensi/mapel/${code}/pertemuan/${p}`}
                                        className={`p-2 rounded-sm border text-center transition-all ${
                                            isActive
                                                ? 'bg-[#044735] border-[#044735] text-white shadow-xs ring-2 ring-emerald-500/25'
                                                : isExam
                                                  ? 'bg-purple-50 border-purple-200 text-purple-800 hover:bg-purple-100'
                                                  : isDone
                                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                                        }`}
                                    >
                                        <p className="text-xs font-bold">{p === 8 ? 'UTS' : p === 16 ? 'UAS' : `P${p}`}</p>
                                        <p className={`text-[9px] mt-0.5 ${isActive ? 'text-lime-300 font-semibold' : ''}`}>
                                            {isActive ? 'Aktif' : isExam ? 'Ujian' : isDone ? 'Selesai' : 'Rencana'}
                                        </p>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* History Sidebar (4 cols) */}
                <div className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 flex flex-col">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                        <h3 className="font-bold text-slate-800 text-xs">Histori Jurnal Pertemuan</h3>
                        <Badge tone="emerald">12 Sesi</Badge>
                    </div>
                    <div className="mt-2.5 max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {HISTORY.map((item) => (
                            <Link
                                key={item.num}
                                href={`/presensi/mapel/${code}/pertemuan/${item.num}`}
                                className="py-2.5 px-2 -mx-2 rounded-sm flex items-center justify-between gap-2 hover:bg-emerald-50/70 transition-colors"
                            >
                                <div className="min-w-0">
                                    <p className="font-semibold text-slate-800 truncate">
                                        Ke-{item.num} &bull; {item.date}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">{item.topic}</p>
                                </div>
                                <span className="text-[10px] font-semibold text-emerald-700 shrink-0">Buka →</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            {/* Full 16-Meeting Matrix Table */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h3 className="font-bold text-slate-800 text-sm md:text-base">Matriks Kehadiran Siswa (16 Rencana Tatap Muka)</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Klik kolom P1 s.d. P16 pada header untuk membuka detail pertemuan &amp; menarik tap gerbang.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1"><StatusMarkPill mark="✓" /> Hadir</span>
                        <span className="inline-flex items-center gap-1"><StatusMarkPill mark="T" /> Telat</span>
                        <span className="inline-flex items-center gap-1"><StatusMarkPill mark="I" /> Izin</span>
                        <span className="inline-flex items-center gap-1"><StatusMarkPill mark="A" /> Alpa</span>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] text-slate-600">
                        <thead className="bg-[#044735] text-white uppercase font-semibold text-[10px]">
                            <tr>
                                <th className="px-3 py-2.5">NIS</th>
                                <th className="px-3 py-2.5 min-w-[170px]">Nama Siswa</th>
                                {Array.from({ length: 16 }, (_, i) => i + 1).map((p) => (
                                    <th
                                        key={p}
                                        className={`px-1.5 py-2.5 text-center border-l border-white/10 ${
                                            p === 12 ? 'bg-lime-400/25 text-lime-200' : p === 8 || p === 16 ? 'bg-purple-900/50' : ''
                                        }`}
                                    >
                                        <Link href={`/presensi/mapel/${code}/pertemuan/${p}`} className="block hover:underline">
                                            {p === 8 ? 'UTS' : p === 16 ? 'UAS' : `P${p}`}
                                        </Link>
                                    </th>
                                ))}
                                <th className="px-2 py-2.5 text-center bg-emerald-800">H</th>
                                <th className="px-2 py-2.5 text-center bg-amber-700">I</th>
                                <th className="px-2 py-2.5 text-center bg-sky-800">S</th>
                                <th className="px-2 py-2.5 text-center bg-rose-800">A</th>
                                <th className="px-3 py-2.5 text-center">%</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {STUDENT_MATRIX.map((stu) => (
                                <tr key={stu.nis} className="hover:bg-slate-50/70 transition-colors">
                                    <td className="px-3 py-2.5 font-mono text-slate-500">{stu.nis}</td>
                                    <td className="px-3 py-2.5 font-semibold text-slate-900">{stu.name}</td>
                                    {Array.from({ length: 16 }, (_, i) => i + 1).map((p) => (
                                        <td key={p} className={`px-1 py-2 text-center ${p === 12 ? 'bg-emerald-50/40' : ''}`}>
                                            <StatusMarkPill mark={p === 12 ? stu.p12 : p < 12 ? '✓' : '-'} />
                                        </td>
                                    ))}
                                    <td className="px-2 py-2.5 text-center font-bold text-emerald-700">{stu.h}</td>
                                    <td className="px-2 py-2.5 text-center font-bold text-blue-700">{stu.i}</td>
                                    <td className="px-2 py-2.5 text-center">{stu.s}</td>
                                    <td className="px-2 py-2.5 text-center font-bold text-rose-600">{stu.a}</td>
                                    <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{stu.pct}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
