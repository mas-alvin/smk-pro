import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Building2, Home, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function KesiswaanAsrama() {
    const { dormStats: stats, dormitories } = useSelector((state) => state.kesiswaan);
    const [campusFilter, setCampusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const filteredData = useMemo(
        () => dormitories.filter((d) => campusFilter === 'all' || d.campus === campusFilter),
        [dormitories, campusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold">{getValue()}</span> },
            { header: 'Kamar & Gedung', accessorKey: 'room_name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.room_name}</div><div className="text-[11px] text-slate-400">{row.original.building}</div></div> },
            { header: 'Kampus', accessorKey: 'campus' },
            { header: 'Penghuni', accessorKey: 'occupied', cell: ({ row }) => `${row.original.occupied} / ${row.original.capacity}` },
            { header: 'Pembina', accessorKey: 'supervisor' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Asrama & Anak Kos" breadcrumb={[{ label: 'Asrama' }]}>
            <PageHeader variant="list" title="Asrama & Anak Kos" description="Pengelolaan kapasitas kamar asrama, kos mitra, pembina hunian, dan absen malam." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KAMAR / UNIT" value={stats.total_dorms ?? 10} unit="Kamar" subtitle="Putra & Putri" color="blue" icon={Home} />
                <StatCard title="KAPASITAS TOTAL" value={stats.total_capacity ?? 480} unit="Bed" subtitle="Tersedia untuk penghuni" color="emerald" icon={Building2} />
                <StatCard title="SISWA TINGGAL DI ASRAMA" value={stats.mukim_students ?? 432} unit="Siswa" subtitle="Terpantau tap jam malam" color="purple" icon={Users} />
                <StatCard title="TINGKAT HUNIAN" value={stats.occupancy_rate ?? '90%'} subtitle="Kapasitas aktif" color="orange" icon={Home} />
            </div>

            <DataTable
                title="Daftar Kamar Asrama & Pos Anak Kos"
                subtitle="Penugasan pembina kamar dan monitoring tap malam."
                searchPlaceholder="Cari kamar, gedung, pembina..."
                data={filteredData}
                columns={columns}
                exportFilename="data-asrama-smk.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => setShowModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Tambah Kamar / Kos
                    </button>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Kamar Asrama / Kos Mitra">
                <div className="space-y-3">
                    <input type="text" placeholder="Contoh: Kamar 03 - Ali Bin Abi Thalib" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowModal(false); toast.success('Data kamar asrama ditambahkan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
