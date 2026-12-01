import React, { useMemo, useState } from 'react';
import { BookOpen, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function AkademikMapel({ stats = {}, subjects = [] }) {
    const [typeFilter, setTypeFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const filteredData = useMemo(
        () => subjects.filter((s) => typeFilter === 'all' || s.type === typeFilter),
        [subjects, typeFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode Mapel', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Mata Pelajaran', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Kelompok Kurikulum', accessorKey: 'type' },
            { header: 'Jam / Minggu', accessorKey: 'hours', cell: ({ getValue }) => `${getValue()} JP` },
            { header: 'Guru Pengampu', accessorKey: 'lead_teacher' },
        ],
        [],
    );

    return (
        <AppLayout title="Mata Pelajaran" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Mata Pelajaran' }]}>
            <PageHeader variant="list" title="Mata Pelajaran" description="Daftar mata pelajaran kejuruan produktif & muatan nasional beserta guru pengampu utama." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL MATA PELAJARAN" value={stats.total_subjects ?? 34} unit="Mapel" subtitle="Kurikulum SMK Merdeka" color="emerald" icon={BookOpen} />
                <StatCard title="GURU PENGAMPU" value={stats.active_teachers ?? 28} unit="Guru" subtitle="Koordinator Mapel Aktif" color="blue" icon={Users} />
            </div>

            <DataTable
                title="Daftar Mata Pelajaran & Guru Pengampu"
                subtitle="Terhubung dengan penjadwalan KBM dan Absensi Mapel."
                searchPlaceholder="Cari kode, nama mapel, guru..."
                data={filteredData}
                columns={columns}
                exportFilename="mata-pelajaran-smk.csv"
                filters={(
                    <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Kelompok</option>
                        <option value="Kejuruan Produktif">Kejuruan Produktif</option>
                        <option value="Muatan Nasional">Muatan Nasional</option>
                        <option value="Kejuruan">Kejuruan</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => setShowModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Tambah Mapel
                    </button>
                )}
                onResetFilters={() => setTypeFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Mata Pelajaran">
                <div className="space-y-3">
                    <input type="text" placeholder="Contoh: Pemrograman Layanan Cloud" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowModal(false); toast.success('Mata pelajaran baru berhasil disimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Mapel</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
