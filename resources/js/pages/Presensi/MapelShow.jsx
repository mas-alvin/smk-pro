import React from 'react';
import { Link } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';

const STUDENT_MATRIX = [
    { nis: '2024001', name: 'Randi Pangalila Putra', p12: '✓', h: 12, i: 0, s: 0, a: 0, pct: '100%' },
    { nis: '2024003', name: 'Muhammad Zaky Al-Faruq', p12: 'I', h: 11, i: 1, s: 0, a: 0, pct: '100%' },
    { nis: '20260102', name: 'Muhammad Ilham', p12: 'T', h: 12, i: 0, s: 0, a: 0, pct: '100%' },
    { nis: '20260105', name: 'Bagus Setiawan', p12: 'A', h: 11, i: 0, s: 0, a: 1, pct: '91.7%' },
];

const HISTORY = [
    { num: 12, date: '01 Des 2026' },
    { num: 11, date: '24 Nov 2026' },
    { num: 10, date: '17 Nov 2026' },
    { num: 9, date: '10 Nov 2026' },
    { num: 8, date: '03 Nov 2026 (UTS)' },
    { num: 1, date: '11 Sep 2026' },
];

export default function PresensiMapelShow({ code = 'MKB-RPL-01' }) {
    return (
        <AppLayout
            title={`Matriks Pertemuan — ${code}`}
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                            <h2 className="font-bold text-slate-900 text-sm md:text-base">Absensi Kelas: XII RPL 1 (Lab Komputer RPL 1)</h2>
                            <p className="text-xs text-slate-500 mt-0.5">Rekayasa Perangkat Lunak &bull; Kampus Putra</p>
                        </div>
                        <Link href={`/presensi/mapel/${code}/pertemuan/12`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs">
                            Buka Pertemuan ke-12 →
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="space-y-2">
                            <div className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-500">Guru Pengampu</span><span className="font-semibold text-slate-800">Ahmad Fauzi, S.Kom</span></div>
                            <div className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-500">Status Tap Guru</span><span className="font-semibold text-emerald-700">Sudah Tap Gerbang (06:38 WIB)</span></div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-500">Peserta Rombel</span><span className="font-semibold text-slate-800">32 Siswa</span></div>
                            <div className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-500">Realisasi</span><span className="font-semibold text-emerald-700">12 / 16 Pertemuan (75%)</span></div>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 flex flex-col">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                        <h3 className="font-bold text-slate-800 text-xs">Histori Tanggal Pertemuan</h3>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">12 Sesi</span>
                    </div>
                    <div className="mt-2.5 max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {HISTORY.map((item) => (
                            <Link key={item.num} href={`/presensi/mapel/${code}/pertemuan/${item.num}`} className="py-2 px-2 -mx-2 rounded flex items-center justify-between gap-2 hover:bg-emerald-50/70">
                                <span className="font-semibold text-slate-700">ke-{item.num} &bull; {item.date}</span>
                                <span className="text-[10px] font-semibold text-emerald-700">Buka →</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100">
                    <h3 className="font-bold text-slate-800 text-sm md:text-base">Matriks Kehadiran Siswa (16 Rencana Tatap Muka)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Klik kolom P1 s.d. P16 untuk membuka detail pertemuan &amp; menarik tap gerbang.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] text-slate-600">
                        <thead className="bg-blue-600 text-white uppercase font-semibold text-[10px]">
                            <tr>
                                <th className="px-3 py-2.5">NIS</th>
                                <th className="px-3 py-2.5 min-w-[160px]">Nama Siswa</th>
                                {Array.from({ length: 16 }, (_, i) => i + 1).map((p) => (
                                    <th key={p} className={`px-1.5 py-2.5 text-center ${p === 8 || p === 16 ? 'bg-indigo-700' : p <= 12 ? 'bg-emerald-600' : 'bg-slate-500'}`}>
                                        <Link href={`/presensi/mapel/${code}/pertemuan/${p}`} className="block hover:underline">
                                            {p === 8 ? 'UTS' : p === 16 ? 'UAS' : `P${p}`}
                                        </Link>
                                    </th>
                                ))}
                                <th className="px-2 py-2.5 text-center bg-emerald-700">H</th>
                                <th className="px-2 py-2.5 text-center bg-amber-600">I</th>
                                <th className="px-2 py-2.5 text-center bg-sky-600">S</th>
                                <th className="px-2 py-2.5 text-center bg-rose-600">A</th>
                                <th className="px-3 py-2.5 text-center">%</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {STUDENT_MATRIX.map((stu) => (
                                <tr key={stu.nis} className="hover:bg-slate-50/70">
                                    <td className="px-3 py-2.5 font-mono">{stu.nis}</td>
                                    <td className="px-3 py-2.5 font-semibold text-slate-900">{stu.name}</td>
                                    {Array.from({ length: 16 }, (_, i) => i + 1).map((p) => (
                                        <td key={p} className="px-1.5 py-2.5 text-center font-bold">
                                            {p === 12 ? stu.p12 : p < 12 ? '✓' : '-'}
                                        </td>
                                    ))}
                                    <td className="px-2 py-2.5 text-center font-bold text-emerald-700">{stu.h}</td>
                                    <td className="px-2 py-2.5 text-center font-bold text-indigo-700">{stu.i}</td>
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
