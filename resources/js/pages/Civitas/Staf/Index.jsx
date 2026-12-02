import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { IdCard, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';

export default function CivitasStafIndex() {
    const { stats, staffMembers } = useSelector((state) => state.civitas);
    const columns = useMemo(
        () => [
            { header: 'Nama & Jabatan', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400">{row.original.position}</div></div> },
            { header: 'Unit Kerja', accessorKey: 'unit' },
            { header: 'Role SSO', accessorKey: 'role' },
            { header: 'Penempatan Unit', accessorKey: 'campus' },
            { header: 'RFID', accessorKey: 'rfid', cell: ({ getValue }) => <span className="font-mono">{getValue()}</span> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Pengurus & Staf" breadcrumb={[{ label: 'Pengurus & Staf' }]}>
            <PageHeader variant="list" title="Direktori Staf & Pengurus" description="Tenaga kependidikan non-mengajar: Tata Usaha, IT Data Center, operator presensi/Dapodik, perpustakaan, sarpras lab, serta keamanan gerbang." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="TOTAL STAF AKTIF" value={stats.total_staf ?? 28} unit="Staf" subtitle="TU, IT, Operator, Perpus, Lab & Keamanan" color="blue" icon={Users} />
                <StatCard title="KARTU AKSES STAF" value={28} unit="Kartu" subtitle="Terdaftar pada sistem gerbang" color="emerald" icon={IdCard} />
            </div>

            <DataTable title="Daftar Staf & Tenaga Kependidikan" subtitle="Penugasan akses operasional lintas unit SMK Putra dan SMK Putri." searchPlaceholder="Cari nama, unit, role..." data={staffMembers} columns={columns} exportFilename="direktori-staf.csv" />
        </AppLayout>
    );
}
