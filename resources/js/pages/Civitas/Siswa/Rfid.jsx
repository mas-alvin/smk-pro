import React, { useMemo, useState } from 'react';
import { IdCard, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';

export default function CivitasSiswaRfid({ stats = {}, cards = [] }) {
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedCard, setSelectedCard] = useState(null);

    const filteredCards = useMemo(
        () => cards.filter((c) => statusFilter === 'all' || c.status === statusFilter),
        [cards, statusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'UID Kartu', accessorKey: 'uid', cell: ({ getValue }) => <span className="font-mono font-bold text-slate-800">{getValue()}</span> },
            { header: 'Pemilik', accessorKey: 'owner', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.owner}</div><div className="text-[11px] text-slate-400">{row.original.role}</div></div> },
            { header: 'Kampus', accessorKey: 'campus' },
            { header: 'Tap Terakhir', accessorKey: 'last_tap', cell: ({ row }) => <div><div>{row.original.last_tap}</div><div className="text-[11px] text-slate-400">{row.original.terminal}</div></div> },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getValue() === 'Aktif' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : getValue() === 'Terblokir' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                        {getValue()}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <button type="button" onClick={() => setSelectedCard(row.original)} className="text-emerald-700 hover:text-emerald-900 font-semibold text-xs cursor-pointer">
                        Kelola →
                    </button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Kartu RFID" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Kartu RFID' }]}>
            <PageHeader variant="list" title="Kartu RFID Siswa" description="Manajemen registrasi kartu pintar RFID, penautan pemilik, dan pemblokiran kartu hilang." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <StatCard title="KARTU RFID TERDAFTAR" value={stats.rfid_terdaftar ?? 538} unit="Kartu" subtitle="Mifare 13.56 MHz" color="emerald" icon={IdCard} />
                <StatCard title="CAKUPAN SISWA" value={stats.rfid_coverage ?? '99.2%'} subtitle="Terhubung ke gerbang sekolah" color="blue" icon={ShieldCheck} />
                <StatCard title="KARTU DIBLOKIR / HILANG" value={1} unit="Kartu" subtitle="Ditolak otomatis di reader" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Daftar Kartu Smart Card RFID"
                subtitle="Sinkron langsung dengan terminal gate gerbang sekolah."
                searchPlaceholder="Cari UID, pemilik, terminal..."
                data={filteredCards}
                columns={columns}
                exportFilename="kartu-rfid-siswa.csv"
                filters={(
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Status</option>
                        <option value="Aktif">Aktif</option>
                        <option value="Belum Ditautkan">Belum Ditautkan</option>
                        <option value="Terblokir">Terblokir</option>
                    </select>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <Modal open={Boolean(selectedCard)} onClose={() => setSelectedCard(null)} title={`Kelola Kartu ${selectedCard?.uid || ''}`} subtitle={selectedCard?.owner}>
                <div className="space-y-3">
                    <p className="text-slate-600">Pilih tindakan untuk kartu <strong>{selectedCard?.uid}</strong>:</p>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => { setSelectedCard(null); toast.warning(`Kartu ${selectedCard?.uid} diblokir.`); }} className="px-3 py-1.5 bg-rose-600 text-white rounded-sm font-semibold cursor-pointer">Blokir Kartu</button>
                        <button type="button" onClick={() => { setSelectedCard(null); toast.success(`Kartu ${selectedCard?.uid} diaktifkan.`); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Aktifkan</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
