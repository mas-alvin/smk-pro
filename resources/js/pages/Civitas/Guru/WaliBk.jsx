import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { ShieldCheck, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';

export default function CivitasGuruWaliBk() {
    const waliClasses = useSelector((state) => state.civitas.waliClasses);
    const columns = useMemo(
        () => [
            { header: 'Kelas', accessorKey: 'class', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Kampus', accessorKey: 'campus' },
            { header: 'Wali Kelas', accessorKey: 'wali' },
            { header: 'Konselor BK', accessorKey: 'bk' },
            { header: 'Siswa', accessorKey: 'students', cell: ({ getValue }) => `${getValue()} Siswa` },
        ],
        [],
    );

    return (
        <AppLayout
            title="Wali Kelas & BK"
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Wali Kelas & BK' },
            ]}
        >
            <PageHeader variant="list" title="Wali Kelas & Konselor BK" description="Pemetaan wali kelas serta guru BK per rombel yang menerima notifikasi kedisiplinan dan absensi." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="TOTAL WALI KELAS" value={waliClasses.length} unit="Wali" subtitle="Tersebar di Kampus Putra & Putri" color="emerald" icon={Users} />
                <StatCard title="KONSELOR BK" value={2} unit="Konselor" subtitle="Pendampingan pembinaan siswa" color="purple" icon={ShieldCheck} />
            </div>

            <DataTable title="Pemetaan Wali Kelas & Guru BK" subtitle="Mendukung multi-role guru sebagai Wali Kelas sekaligus Konselor BK." searchPlaceholder="Cari kelas, wali kelas, BK..." data={waliClasses} columns={columns} exportFilename="wali-kelas-bk.csv" />
        </AppLayout>
    );
}
