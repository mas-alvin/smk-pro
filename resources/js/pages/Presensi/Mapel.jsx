import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { BarChart3, BookOpen, CheckCircle2, Plus, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';

const SUBJECT_ROWS = [
    { no: 1, code: 'MKB-RPL-01', name: 'Pemrograman Web & Mobile', category: 'Kejuruan RPL • 6 JP', className: 'XII RPL 1', campus: 'Putra', teacher: 'Ahmad Fauzi, S.Kom', rtm: 16, realized: 12, pct: 75, students: 32 },
    { no: 2, code: 'MKB-RPL-02', name: 'Basis Data & SQL', category: 'Kejuruan RPL • 4 JP', className: 'XI RPL 1', campus: 'Putra', teacher: 'Siti Aminah, M.Kom', rtm: 16, realized: 11, pct: 68.8, students: 30 },
    { no: 3, code: 'MKB-TKJ-01', name: 'Administrasi Sistem Jaringan', category: 'Kejuruan TKJ • 6 JP', className: 'XI TKJ 2', campus: 'Putra', teacher: 'Budi Santoso, S.T', rtm: 16, realized: 12, pct: 75, students: 28 },
    { no: 4, code: 'MKB-TB-01', name: 'Pembuatan Busana Industri', category: 'Tata Busana Putri • 6 JP', className: 'XI TB 1', campus: 'Putri', teacher: 'Nur Lailatul, S.Pd', rtm: 16, realized: 11, pct: 68.8, students: 25 },
    { no: 5, code: 'UMUM-01', name: 'Matematika Terapan', category: 'Muatan Nasional • 4 JP', className: 'X TKJ 1', campus: 'Putra', teacher: 'Agus Priyono, M.Si', rtm: 16, realized: 12, pct: 75, students: 30 },
];

export default function PresensiMapel() {
    const [campusFilter, setCampusFilter] = useState('all');

    const filteredData = useMemo(
        () => SUBJECT_ROWS.filter((s) => campusFilter === 'all' || s.campus === campusFilter),
        [campusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'No', accessorKey: 'no', cell: ({ getValue }) => <span className="font-mono text-slate-400">{getValue()}</span> },
            {
                header: 'Mata Pelajaran',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <Link href={`/presensi/mapel/${row.original.code}`} className="font-bold text-blue-600 hover:text-blue-800 hover:underline">
                            {row.original.code} &mdash; {row.original.name}
                        </Link>
                        <p className="text-[11px] text-slate-400">{row.original.category}</p>
                    </div>
                ),
            },
            { header: 'Kelas', accessorKey: 'className', cell: ({ getValue }) => <span className="font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Guru Pengampu', accessorKey: 'teacher' },
            { header: 'RTM', accessorKey: 'rtm', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-mono font-bold text-[11px]">{getValue()}</span> },
            {
                header: 'Realisasi',
                accessorKey: 'pct',
                cell: ({ row }) => (
                    <div className="min-w-[130px]">
                        <div className="flex justify-between text-[11px] font-semibold mb-1">
                            <span>{row.original.realized} TM</span>
                            <span className="text-emerald-700">{row.original.pct}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full" style={{ width: `${row.original.pct}%` }} />
                        </div>
                    </div>
                ),
            },
            { header: 'Peserta', accessorKey: 'students', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[11px]">{getValue()}</span> },
            {
                id: 'open',
                header: 'Buka',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Link href={`/presensi/mapel/${row.original.code}`} className="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 hover:bg-blue-700 text-white">
                        <Plus className="w-4 h-4" />
                    </Link>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Absensi & Jurnal Mapel" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Absensi & Jurnal Mapel' }]}>
            <PageHeader variant="list" title="Absensi & Jurnal Mata Pelajaran" description="Pilih mata pelajaran untuk membuka matriks 16 rencana tatap muka, lalu klik pertemuan untuk menarik data tap gerbang siswa." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="MATA PELAJARAN AKTIF" value={18} unit="Mapel" subtitle="Semester Ganjil 2026/2027" color="blue" icon={BookOpen} />
                <StatCard title="RATA-RATA REALISASI TM" value="71.8%" subtitle="Target 16 Tatap Muka / Semester" color="emerald" icon={BarChart3} />
                <StatCard title="GURU SUDAH TAP GERBANG" value={26} unit="Guru" subtitle="Siap mengisi jurnal mapel hari ini" color="purple" icon={CheckCircle2} />
                <StatCard title="TINGKAT KEHADIRAN SISWA" value="95.4%" subtitle="Tersinkron tap gerbang & otomatis" color="orange" icon={Users} />
            </div>

            <DataTable
                title="Daftar Mata Pelajaran & Realisasi Pertemuan"
                subtitle="Klik nama mata pelajaran untuk melihat matriks pertemuan P1–P16."
                searchPlaceholder="Cari mapel, guru, kelas..."
                data={filteredData}
                columns={columns}
                exportFilename="absensi-jurnal-mapel.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />
        </AppLayout>
    );
}
