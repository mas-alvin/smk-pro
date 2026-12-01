import React, { useMemo, useState } from 'react';
import { Layers, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function AkademikRombel({ stats = {}, classes = [] }) {
    const [campusFilter, setCampusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const filteredData = useMemo(
        () => classes.filter((item) => campusFilter === 'all' || item.campus === campusFilter),
        [classes, campusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Nama Rombel', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Kampus', accessorKey: 'campus' },
            { header: 'Wali Kelas', accessorKey: 'homeroom' },
            { header: 'Siswa', accessorKey: 'students_count', cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">{getValue()} Siswa</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Kelas & Rombel" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Kelas & Rombel' }]}>
            <PageHeader variant="list" title="Kelas & Rombel" description="Manajemen rombongan belajar aktif, penempatan wali kelas, dan kapasitas siswa per kampus." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL ROMBEL" value={stats.total_classes ?? 18} unit="Rombel" subtitle="Putra & Putri" color="blue" icon={Layers} />
                <StatCard title="GURU WALI KELAS" value={18} unit="Wali" subtitle="Aktif membina kelas" color="emerald" icon={Users} />
            </div>

            <DataTable
                title="Daftar Rombongan Belajar (Rombel)"
                subtitle="Distribusi rombel per jurusan RPL, TKJ, dan Tata Busana."
                searchPlaceholder="Cari kode, nama kelas, wali..."
                data={filteredData}
                columns={columns}
                exportFilename="daftar-rombel-smk.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => setShowModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Tambah Rombel
                    </button>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Rombel Baru">
                <div className="space-y-3">
                    <input type="text" placeholder="Contoh: XII RPL 2" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowModal(false); toast.success('Rombel baru berhasil ditambahkan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Rombel</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
