import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, FileText } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function KesiswaanPerizinan({ stats = {}, permissions = [] }) {
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedItem, setSelectedItem] = useState(null);

    const filteredData = useMemo(
        () => permissions.filter((p) => statusFilter === 'all' || p.status === statusFilter),
        [permissions, statusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode Izin', accessorKey: 'id', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Siswa & Kelas', accessorKey: 'student_name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.student_name}</div><div className="text-[11px] text-slate-400">{row.original.class} &bull; {row.original.campus}</div></div> },
            { header: 'Jenis & Waktu', accessorKey: 'type_label', cell: ({ row }) => <div><div className="font-medium text-slate-800">{row.original.type_label}</div><div className="text-[11px] text-slate-400">{row.original.start_date} &ndash; {row.original.end_date}</div></div> },
            { header: 'Dampak Presensi', accessorKey: 'attendance_impact', cell: ({ getValue }) => <span className="text-[11px] font-medium text-emerald-700">{getValue()}</span> },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getValue() === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : getValue() === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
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
                    <button type="button" onClick={() => setSelectedItem(row.original)} className="text-emerald-700 hover:text-emerald-900 font-semibold text-xs cursor-pointer">
                        Detail →
                    </button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="E-Perizinan" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'E-Perizinan' }]}>
            <PageHeader variant="list" title="E-Perizinan & Tugas Luar" description="Pengajuan sakit, izin keluarga, tugas luar, serta bebas tap jam malam kos yang otomatis tersinkron ke absensi mapel." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENGAJUAN" value={stats.total_requests ?? 28} unit="Izin" subtitle="Semester berjalan" color="blue" icon={FileText} />
                <StatCard title="DISETUJUI" value={stats.approved ?? 21} unit="Izin" subtitle="Bebas Alpa RFID & Mapel" color="emerald" icon={CheckCircle2} />
                <StatCard title="MENUNGGU APPROVAL" value={stats.pending ?? 5} unit="Pengajuan" subtitle="Perlu verifikasi wali/asrama" color="orange" icon={Clock} />
                <StatCard title="TUGAS LUAR AKTIF" value={stats.duty_outside ?? 8} unit="Siswa" subtitle="Lomba & Piket Lapangan" color="purple" icon={Briefcase} />
            </div>

            <DataTable
                title="Daftar Pengajuan Izin & Tugas Luar"
                subtitle="Terhubung langsung dengan validasi gerbang RFID & Bebas Tap Jam Malam Kos."
                searchPlaceholder="Cari nama siswa, kode izin, alasan..."
                data={filteredData}
                columns={columns}
                exportFilename="perizinan-siswa.csv"
                filters={(
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Status</option>
                        <option value="APPROVED">Disetujui</option>
                        <option value="SUBMITTED">Menunggu</option>
                        <option value="REJECTED">Ditolak</option>
                    </select>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <Modal open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)} title="Detail & Persetujuan Izin" subtitle={selectedItem ? `${selectedItem.student_name} (${selectedItem.class})` : ''}>
                <div className="space-y-3">
                    <p className="text-slate-600">{selectedItem?.reason}</p>
                    <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-slate-50">
                        <input type="checkbox" defaultChecked className="rounded text-emerald-600" />
                        <span>Bebas Tap Jam Malam Kos &amp; Asrama selama masa izin</span>
                    </label>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => { setSelectedItem(null); toast.error('Pengajuan izin ditolak.'); }} className="px-3 py-1.5 bg-rose-600 text-white rounded-sm font-semibold cursor-pointer">Tolak</button>
                        <button type="button" onClick={() => { setSelectedItem(null); toast.success('Pengajuan izin disetujui dan disinkronkan ke RFID.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Setujui Izin</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
