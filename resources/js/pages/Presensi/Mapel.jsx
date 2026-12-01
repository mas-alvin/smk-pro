import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, BarChart3, BookOpen, CheckCircle2, Clock, Radio, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Select } from '../../components/ui';

const SUBJECT_ROWS = [
    { no: 1, code: 'MKB-RPL-01', name: 'Pemrograman Web & Mobile', major: 'RPL', category: 'Kejuruan RPL • 6 JP', className: 'XII RPL 1', campus: 'Putra', teacher: 'Ahmad Fauzi, S.Kom', teacherTap: 'Tap 06:38 WIB', rtm: 16, realized: 12, pct: 75, students: 32 },
    { no: 2, code: 'MKB-RPL-02', name: 'Basis Data & SQL', major: 'RPL', category: 'Kejuruan RPL • 4 JP', className: 'XI RPL 1', campus: 'Putra', teacher: 'Siti Aminah, M.Kom', teacherTap: 'Tap 06:44 WIB', rtm: 16, realized: 11, pct: 68.8, students: 30 },
    { no: 3, code: 'MKB-TKJ-01', name: 'Administrasi Sistem Jaringan', major: 'TKJ', category: 'Kejuruan TKJ • 6 JP', className: 'XI TKJ 2', campus: 'Putra', teacher: 'Budi Santoso, S.T', teacherTap: 'Tap 06:41 WIB', rtm: 16, realized: 12, pct: 75, students: 28 },
    { no: 4, code: 'MKB-TB-01', name: 'Pembuatan Busana Industri', major: 'TB', category: 'Tata Busana Putri • 6 JP', className: 'XI TB 1', campus: 'Putri', teacher: 'Nur Lailatul, S.Pd', teacherTap: 'Tap 06:40 WIB', rtm: 16, realized: 11, pct: 68.8, students: 25 },
    { no: 5, code: 'UMUM-01', name: 'Matematika Terapan', major: 'Umum', category: 'Muatan Nasional • 4 JP', className: 'X TKJ 1', campus: 'Putra', teacher: 'Agus Priyono, M.Si', teacherTap: 'Tap 06:50 WIB', rtm: 16, realized: 12, pct: 75, students: 30 },
];

export default function PresensiMapel() {
    const [campusFilter, setCampusFilter] = useState('all');
    const [majorFilter, setMajorFilter] = useState('all');

    const filteredData = useMemo(
        () =>
            SUBJECT_ROWS.filter((s) => {
                if (campusFilter !== 'all' && s.campus !== campusFilter) return false;
                if (majorFilter !== 'all' && s.major !== majorFilter) return false;
                return true;
            }),
        [campusFilter, majorFilter],
    );

    const columns = useMemo(
        () => [
            {
                header: 'Mata Pelajaran',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-200">
                                {row.original.code}
                            </span>
                            <Link
                                href={`/presensi/mapel/${row.original.code}`}
                                className="font-bold text-slate-900 hover:text-emerald-700 transition-colors"
                            >
                                {row.original.name}
                            </Link>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.category}</p>
                    </div>
                ),
            },
            {
                header: 'Kelas / Rombel',
                accessorKey: 'className',
                cell: ({ row }) => (
                    <div>
                        <Badge tone="emerald" className="rounded-sm">{row.original.className}</Badge>
                        <p className="text-[10px] text-slate-400 mt-1">Kampus {row.original.campus}</p>
                    </div>
                ),
            },
            {
                header: 'Guru & Status Tap',
                accessorKey: 'teacher',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-800">{row.original.teacher}</p>
                        <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 mt-0.5">
                            <Radio className="w-3 h-3" />
                            <span>{row.original.teacherTap}</span>
                        </p>
                    </div>
                ),
            },
            {
                header: 'Realisasi Tatap Muka',
                accessorKey: 'pct',
                cell: ({ row }) => (
                    <div className="min-w-[140px]">
                        <div className="flex justify-between text-[11px] font-semibold mb-1">
                            <span className="text-slate-600">{row.original.realized} / {row.original.rtm} TM</span>
                            <span className="text-emerald-700">{row.original.pct}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-sm overflow-hidden border border-slate-200/60">
                            <div
                                className={`h-full transition-all ${row.original.pct >= 75 ? 'bg-emerald-600' : 'bg-amber-500'}`}
                                style={{ width: `${row.original.pct}%` }}
                            />
                        </div>
                    </div>
                ),
            },
            {
                header: 'Peserta',
                accessorKey: 'students',
                cell: ({ getValue }) => <Badge tone="blue">{getValue()} Siswa</Badge>,
            },
            {
                id: 'open',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <Button
                            href={`/presensi/mapel/${row.original.code}`}
                            variant="soft-emerald"
                            size="xs"
                            rightIcon={ArrowRight}
                        >
                            Matriks P1–P16
                        </Button>
                        <Button
                            href={`/presensi/mapel/${row.original.code}/pertemuan/${row.original.realized}`}
                            variant="secondary"
                            size="xs"
                        >
                            Jurnal Ke-{row.original.realized}
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Absensi & Jurnal Mapel"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Monitoring Presensi', href: '/presensi' },
                { label: 'Absensi & Jurnal Mapel' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={BookOpen}
                title="Absensi & Jurnal Mata Pelajaran"
                description="Alur presensi mapel 3 langkah: pilih mata pelajaran, buka matriks 16 rencana tatap muka (P1–P16), lalu sinkronkan data tap gerbang siswa."
            />

            {/* 3-Step Workflow Banner */}
            <div className="bg-white rounded-sm border border-slate-200/90 p-3.5 shadow-2xs grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-emerald-50/70 border border-emerald-200/70">
                    <span className="w-6 h-6 rounded-sm bg-[#044735] text-white font-bold flex items-center justify-center shrink-0">1</span>
                    <div>
                        <p className="font-bold text-slate-900">Pilih Mata Pelajaran</p>
                        <p className="text-[11px] text-slate-600">Pantau progress RTM &amp; status tap guru pengampu</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-slate-50 border border-slate-200/70">
                    <span className="w-6 h-6 rounded-sm bg-slate-700 text-white font-bold flex items-center justify-center shrink-0">2</span>
                    <div>
                        <p className="font-bold text-slate-900">Buka Matriks Pertemuan (P1–P16)</p>
                        <p className="text-[11px] text-slate-600">Lihat rekap hadir per pertemuan &amp; histori sesi</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-slate-50 border border-slate-200/70">
                    <span className="w-6 h-6 rounded-sm bg-slate-700 text-white font-bold flex items-center justify-center shrink-0">3</span>
                    <div>
                        <p className="font-bold text-slate-900">Tarik Tap Gerbang &amp; Isi Jurnal</p>
                        <p className="text-[11px] text-slate-600">Otomatis validasi hadir, terlambat, izin, &amp; alpa</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="MATA PELAJARAN AKTIF" value={18} unit="Mapel" subtitle="Semester Ganjil 2026/2027" color="blue" icon={BookOpen} />
                <StatCard title="RATA-RATA REALISASI TM" value="71.8%" subtitle="Target 16 Tatap Muka / Semester" color="emerald" icon={BarChart3} />
                <StatCard title="GURU SUDAH TAP GERBANG" value={26} unit="Guru" subtitle="Siap mengisi jurnal mapel hari ini" color="purple" icon={CheckCircle2} />
                <StatCard title="TINGKAT KEHADIRAN SISWA" value="95.4%" subtitle="Tersinkron tap gerbang & otomatis" color="orange" icon={Users} />
            </div>

            <DataTable
                title="Daftar Mata Pelajaran & Realisasi Pertemuan"
                subtitle="Klik Matriks P1–P16 atau langsung masuk ke Jurnal Pertemuan terakhir."
                countLabel="Mapel"
                searchPlaceholder="Cari kode, mapel, guru, kelas..."
                data={filteredData}
                columns={columns}
                exportFilename="absensi-jurnal-mapel.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Kampus:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kampus' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Jurusan:"
                            size="sm"
                            value={majorFilter}
                            onChange={(e) => setMajorFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Jurusan' },
                                { value: 'RPL', label: 'RPL' },
                                { value: 'TKJ', label: 'TKJ' },
                                { value: 'TB', label: 'Tata Busana' },
                                { value: 'Umum', label: 'Muatan Nasional' },
                            ]}
                        />
                    </>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setMajorFilter('all');
                }}
            />
        </AppLayout>
    );
}
