import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { GraduationCap, UserMinus, UserPlus } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';

export default function CivitasSiswaMutasi() {
    const { stats, mutations, alumniHighlights } = useSelector((state) => state.civitas);
    const columns = useMemo(
        () => [
            { header: 'Nama Siswa', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Jenis Mutasi', accessorKey: 'type' },
            { header: 'Tanggal', accessorKey: 'date' },
            { header: 'Asal / Tujuan', accessorKey: 'from_to', cell: ({ row }) => <div><div>{row.original.from_to}</div><div className="text-[11px] text-slate-400">{row.original.target_class}</div></div> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout
            title="Mutasi & Alumni"
            breadcrumb={[
                { label: 'Manajemen Siswa', href: '/civitas/siswa' },
                { label: 'Mutasi & Alumni' },
            ]}
        >
            <PageHeader variant="list" title="Mutasi & Alumni" description="Catatan perpindahan siswa masuk/keluar serta rekap kelulusan tracer study alumni." />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="MUTASI MASUK" value={stats.mutasi_masuk ?? 14} unit="Siswa" subtitle="Tahun ajaran aktif" color="emerald" icon={UserPlus} />
                <StatCard title="MUTASI KELUAR" value={stats.mutasi_keluar ?? 3} unit="Siswa" subtitle="Terbit surat pindah" color="orange" icon={UserMinus} />
                <StatCard title="ALUMNI LULUS" value={stats.alumni_lulus ?? 168} unit="Alumni" subtitle="Angkatan terakhir" color="purple" icon={GraduationCap} />
            </div>

            <DataTable title="Riwayat Mutasi Siswa" subtitle="Verifikasi administrasi mutasi masuk & keluar." searchPlaceholder="Cari nama, jenis mutasi..." data={mutations} columns={columns} exportFilename="mutasi-siswa.csv" />

            {alumniHighlights.map((al) => (
                <div key={al.generation} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                    <h3 className="font-bold text-slate-800 text-sm">{al.generation} ({al.total_graduated} Lulusan)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600">
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Bekerja:</strong> {al.kerja}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Kuliah:</strong> {al.kuliah}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Wirausaha:</strong> {al.wirausaha}</div>
                    </div>
                </div>
            ))}
        </AppLayout>
    );
}
