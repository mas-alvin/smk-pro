import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { CheckCircle2, Clock, FileText, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function KesiswaanTakzir() {
    const { takzirStats: stats, takzirViolations: violations } = useSelector((state) => state.kesiswaan);
    const [catFilter, setCatFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const filteredData = useMemo(
        () => violations.filter((v) => catFilter === 'all' || v.category === catFilter),
        [violations, catFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode Kasus', accessorKey: 'id', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Siswa & Kelas', accessorKey: 'student_name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.student_name}</div><div className="text-[11px] text-slate-400">{row.original.class} &bull; {row.original.campus}</div></div> },
            { header: 'Bentuk Pelanggaran', accessorKey: 'violation', cell: ({ row }) => <div><div>{row.original.violation}</div><div className="text-[10px] text-slate-400">{row.original.date}</div></div> },
            { header: 'Kategori & Poin', accessorKey: 'points', cell: ({ row }) => <div><span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">{row.original.category}</span><span className="ml-1 font-bold text-rose-600">+{row.original.points} Poin</span></div> },
            { header: 'Takzir / Pembinaan', accessorKey: 'sanction' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getValue() === 'Selesai Dibina' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Log Pelanggaran Siswa" breadcrumb={[{ label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' }, { label: 'Log Pelanggaran Siswa' }]}>
            <PageHeader variant="list" title="Pelanggaran & Disiplin" description="Pencatatan pelanggaran tata tertib dan tindak lanjut pembinaan oleh guru BK serta kesiswaan." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PELANGGARAN" value={stats.total_violations ?? 38} unit="Kasus" subtitle="Semester Gasal" color="blue" icon={FileText} />
                <StatCard title="DALAM PEMBINAAN" value={stats.active_cases ?? 7} unit="Siswa" subtitle="Sanksi & Takzir Berjalan" color="orange" icon={Clock} />
                <StatCard title="TAKZIR SELESAI" value={stats.resolved_cases ?? 31} unit="Siswa" subtitle="Telah Dituntaskan" color="emerald" icon={CheckCircle2} />
                <StatCard title="POIN MAKSIMUM" value={stats.highest_points ?? 25} unit="Poin" subtitle="Ambang Batas Panggilan: 50" color="purple" icon={Zap} />
            </div>

            <DataTable
                title="Buku Pelanggaran & Catatan Kedisiplinan"
                subtitle="Perekaman poin pelanggaran siswa terintegrasi data kehadiran dan bimbingan konseling."
                searchPlaceholder="Cari nama siswa, kasus, sanksi..."
                data={filteredData}
                columns={columns}
                exportFilename="catatan-disiplin-siswa.csv"
                filters={(
                    <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kategori</option>
                        <option value="Ringan">Pelanggaran Ringan</option>
                        <option value="Sedang">Pelanggaran Sedang</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => setShowModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Catat Pelanggaran
                    </button>
                )}
                onResetFilters={() => setCatFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Catat Pelanggaran & Pembinaan">
                <div className="space-y-3">
                    <input type="text" placeholder="Ketik nama siswa atau NIS..." className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowModal(false); toast.success('Catatan pelanggaran berhasil disimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Catatan</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
