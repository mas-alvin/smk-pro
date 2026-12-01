import React, { useMemo, useState } from 'react';
import { MapPin, UserCheck } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';

export default function CivitasGuruIndex({ stats = {}, teachers = [] }) {
    const [campusFilter, setCampusFilter] = useState('all');

    const filteredTeachers = useMemo(
        () => teachers.filter((t) => campusFilter === 'all' || String(t.homebase || t.campus || '').includes(campusFilter)),
        [teachers, campusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Nama & NIP', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400 font-mono">{row.original.nip}</div></div> },
            { header: 'Bidang / Jabatan', accessorKey: 'role' },
            { header: 'Homebase Kampus', accessorKey: 'homebase' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Direktori Guru" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Direktori Guru' }]}>
            <PageHeader variant="list" title="Direktori Guru" description="Data induk pendidik, homebase kampus, serta penugasan lintas kampus." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL GURU AKTIF" value={stats.total_guru ?? 48} unit="Guru" subtitle="Kejuruan & Muatan Umum" color="blue" icon={UserCheck} />
                <StatCard title="GURU LINTAS KAMPUS" value={stats.guru_lintas_kampus ?? 6} unit="Guru" subtitle="Mengajar Putra & Putri" color="emerald" icon={MapPin} />
            </div>

            <DataTable
                title="Daftar Guru & Tenaga Pendidik"
                subtitle="Terintegrasi dengan jadwal KBM dan presensi gerbang."
                searchPlaceholder="Cari nama guru, NIP..."
                data={filteredTeachers}
                columns={columns}
                exportFilename="direktori-guru.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Homebase</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />
        </AppLayout>
    );
}
