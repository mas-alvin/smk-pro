import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, ShieldAlert, Trophy, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { addPointRecord } from '../../store/slices/academicSlice';

export default function KesiswaanPrestasi() {
    const dispatch = useDispatch();
    const records = useSelector((state) => state.academic.pointRecords);

    const [viewMode, setViewMode] = useState('riwayat');
    const [kindFilter, setKindFilter] = useState('all');
    const [showPrestasiModal, setShowPrestasiModal] = useState(false);
    const [showPelanggaranModal, setShowPelanggaranModal] = useState(false);

    const [posForm, setPosForm] = useState({ student_name: '', class_name: 'XII RPL 1', points: 30, title: '', handler: 'Waka Kesiswaan' });
    const [negForm, setNegForm] = useState({ student_name: '', class_name: 'XII TKJ 2', points: 15, title: '', handler: 'Guru BK & Takzir' });

    const filteredRecords = useMemo(
        () => records.filter((r) => kindFilter === 'all' || r.kind === kindFilter),
        [records, kindFilter],
    );

    const studentSummaries = useMemo(() => {
        const grouped = new Map();
        records.forEach((r) => {
            if (!grouped.has(r.student_name)) {
                grouped.set(r.student_name, { student_name: r.student_name, class_name: r.class_name, positive: 0, negative: 0 });
            }
            const entry = grouped.get(r.student_name);
            if (r.kind === 'PRESTASI') entry.positive += Number(r.points) || 0;
            else entry.negative += Number(r.points) || 0;
        });
        return Array.from(grouped.values()).map((row) => ({
            ...row,
            net: row.positive - row.negative,
        }));
    }, [records]);

    const columns = useMemo(
        () => [
            { header: 'Siswa & Kelas', accessorKey: 'student_name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.student_name}</div><div className="text-[11px] text-slate-400">{row.original.class_name} &bull; {row.original.campus}</div></div> },
            {
                header: 'Jenis',
                accessorKey: 'kind',
                cell: ({ getValue }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getValue() === 'PRESTASI' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {getValue()}
                    </span>
                ),
            },
            { header: 'Deskripsi Kejadian', accessorKey: 'title', cell: ({ getValue }) => <span className="text-slate-800 font-medium">{getValue()}</span> },
            {
                header: 'Bobot Poin',
                accessorKey: 'points',
                cell: ({ row }) => (
                    <span className={`font-mono font-bold ${row.original.kind === 'PRESTASI' ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {row.original.kind === 'PRESTASI' ? '+' : '-'}{row.original.points} Poin
                    </span>
                ),
            },
            { header: 'Pembina / Pencatat', accessorKey: 'handler' },
            { header: 'Tanggal', accessorKey: 'date' },
        ],
        [],
    );

    const summaryColumns = useMemo(
        () => [
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Kelas', accessorKey: 'class_name' },
            { header: 'Prestasi (+)', accessorKey: 'positive', cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">+{getValue()}</span> },
            { header: 'Pelanggaran (-)', accessorKey: 'negative', cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()}</span> },
            { header: 'Skor Bersih', accessorKey: 'net', cell: ({ getValue }) => <span className={`font-mono font-bold ${getValue() >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{getValue() >= 0 ? `+${getValue()}` : getValue()} Poin</span> },
        ],
        [],
    );

    const handleSubmitPos = (e) => {
        e.preventDefault();
        dispatch(
            addPointRecord({
                id: `PNT-${Date.now()}`,
                student_name: posForm.student_name.trim(),
                class_name: posForm.class_name,
                campus: posForm.class_name.includes('TB') ? 'Putri' : 'Putra',
                kind: 'PRESTASI',
                title: posForm.title.trim(),
                points: Number(posForm.points) || 25,
                handler: posForm.handler,
                date: 'Hari ini',
            }),
        );
        toast.success(`Prestasi (+${posForm.points} poin) untuk ${posForm.student_name} tercatat.`);
        setShowPrestasiModal(false);
        setPosForm((p) => ({ ...p, student_name: '', title: '' }));
    };

    const handleSubmitNeg = (e) => {
        e.preventDefault();
        dispatch(
            addPointRecord({
                id: `PNT-${Date.now()}`,
                student_name: negForm.student_name.trim(),
                class_name: negForm.class_name,
                campus: negForm.class_name.includes('TB') ? 'Putri' : 'Putra',
                kind: 'PELANGGARAN',
                title: negForm.title.trim(),
                points: Number(negForm.points) || 15,
                handler: negForm.handler,
                date: 'Hari ini',
            }),
        );
        toast.warning(`Pelanggaran (-${negForm.points} poin) untuk ${negForm.student_name} tercatat.`);
        setShowPelanggaranModal(false);
        setNegForm((p) => ({ ...p, student_name: '', title: '' }));
    };

    const posCount = records.filter((r) => r.kind === 'PRESTASI').length;
    const negCount = records.filter((r) => r.kind === 'PELANGGARAN').length;

    return (
        <AppLayout title="Prestasi & Pelanggaran" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Prestasi & Pelanggaran' }]}>
            <PageHeader variant="list" title="Prestasi & Pelanggaran Siswa" description="Pencatatan poin prestasi (+) dan poin pelanggaran (-) terintegrasi catatan kehadiran, pembinaan BK, serta rekap poin siswa." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="CATATAN PRESTASI (+ POIN)" value={posCount} unit="Prestasi" subtitle="Apresiasi akademik & non-akademik" color="emerald" icon={Trophy} />
                <StatCard title="CATATAN PELANGGARAN (- POIN)" value={negCount} unit="Kasus" subtitle="Kedisiplinan & tata tertib" color="orange" icon={ShieldAlert} />
                <StatCard title="POIN PRESTASI TERTINGGI" value="+95" unit="Poin" subtitle="Muhammad Zaky (XII RPL 1)" color="blue" icon={CheckCircle2} />
                <StatCard title="AMBANG PANGGILAN WALI" value="-50" unit="Poin" subtitle="Otomatis notifikasi Guru BK" color="purple" icon={Zap} />
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { id: 'riwayat', label: 'Riwayat Prestasi & Pelanggaran' },
                        { id: 'rekap', label: 'Rekap Poin per Siswa' },
                        { id: 'katalog', label: 'Katalog Bobot Poin' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setViewMode(tab.id)}
                            className={`px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer transition-colors ${viewMode === tab.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setShowPrestasiModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold shadow-2xs cursor-pointer">
                        + Catat Prestasi (+ Poin)
                    </button>
                    <button type="button" onClick={() => setShowPelanggaranModal(true)} className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-sm text-xs font-semibold shadow-2xs cursor-pointer">
                        + Catat Pelanggaran (- Poin)
                    </button>
                </div>
            </div>

            {viewMode === 'riwayat' ? (
                <DataTable
                    title="Log Poin Prestasi & Pelanggaran Siswa"
                    subtitle="Prestasi menambah kredit poin (+), sedangkan pelanggaran mengurangi poin kedisiplinan (-)."
                    searchPlaceholder="Cari nama siswa, poin, kasus..."
                    data={filteredRecords}
                    columns={columns}
                    exportFilename="prestasi-pelanggaran-poin.csv"
                    filters={(
                        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Jenis</option>
                            <option value="PRESTASI">Prestasi (+)</option>
                            <option value="PELANGGARAN">Pelanggaran (-)</option>
                        </select>
                    )}
                    onResetFilters={() => setKindFilter('all')}
                />
            ) : null}

            {viewMode === 'rekap' ? (
                <DataTable title="Rekap Akumulasi Poin per Siswa" subtitle="Skor akhir poin siswa untuk evaluasi BK, beasiswa, dan rapor sikap." searchPlaceholder="Cari nama siswa..." data={studentSummaries} columns={summaryColumns} exportFilename="rekap-poin-siswa.csv" />
            ) : null}

            {viewMode === 'katalog' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-sm border border-emerald-200/90 shadow-2xs p-5 space-y-3">
                        <h3 className="font-bold text-emerald-800 text-sm">Katalog Poin Prestasi (+ Poin)</h3>
                        <div className="divide-y divide-slate-100 text-xs">
                            <div className="py-2.5 flex justify-between"><span>Juara Lomba LKS / Nasional / Provinsi</span><span className="font-mono font-bold text-emerald-700">+50 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Tasmi&apos; / Sertifikasi Tahfidz Minimal 3 Juz</span><span className="font-mono font-bold text-emerald-700">+40 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Kehadiran Penuh 100% Tanpa Alpa (1 Semester)</span><span className="font-mono font-bold text-emerald-700">+30 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Juara Lomba Tingkat Kabupaten / Sekolah</span><span className="font-mono font-bold text-emerald-700">+25 Poin</span></div>
                        </div>
                    </div>
                    <div className="bg-white rounded-sm border border-rose-200/90 shadow-2xs p-5 space-y-3">
                        <h3 className="font-bold text-rose-800 text-sm">Katalog Poin Pelanggaran (- Poin)</h3>
                        <div className="divide-y divide-slate-100 text-xs">
                            <div className="py-2.5 flex justify-between"><span>Terlambat Masuk Gerbang (&gt; Batas 07:00)</span><span className="font-mono font-bold text-rose-600">-10 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Alpa / Membolos Mata Pelajaran</span><span className="font-mono font-bold text-rose-600">-15 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Melanggar Jam Malam Asrama / Anak Kos</span><span className="font-mono font-bold text-rose-600">-25 Poin</span></div>
                            <div className="py-2.5 flex justify-between"><span>Pelanggaran Berat Tata Tertib Sekolah</span><span className="font-mono font-bold text-rose-600">-50 Poin</span></div>
                        </div>
                    </div>
                </div>
            ) : null}

            <Modal open={showPrestasiModal} onClose={() => setShowPrestasiModal(false)} title="Catat Prestasi Siswa (+ Poin)">
                <form onSubmit={handleSubmitPos} className="space-y-3">
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Nama Siswa</label>
                        <input type="text" required value={posForm.student_name} onChange={(e) => setPosForm((p) => ({ ...p, student_name: e.target.value }))} placeholder="Contoh: Randi Pangalila Putra" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Kelas</label>
                            <select value={posForm.class_name} onChange={(e) => setPosForm((p) => ({ ...p, class_name: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2">
                                <option>XII RPL 1</option><option>XI TKJ 1</option><option>XI TB 1</option><option>X RPL 1</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Poin Prestasi (+)</label>
                            <input type="number" min={5} max={100} value={posForm.points} onChange={(e) => setPosForm((p) => ({ ...p, points: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2 font-mono font-bold text-emerald-700" />
                        </div>
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Judul / Bukti Prestasi</label>
                        <input type="text" required value={posForm.title} onChange={(e) => setPosForm((p) => ({ ...p, title: e.target.value }))} placeholder="Contoh: Juara 2 Lomba Desain Poster SMK" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                        <button type="button" onClick={() => setShowPrestasiModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="submit" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Prestasi</button>
                    </div>
                </form>
            </Modal>

            <Modal open={showPelanggaranModal} onClose={() => setShowPelanggaranModal(false)} title="Catat Pelanggaran Siswa (- Poin)">
                <form onSubmit={handleSubmitNeg} className="space-y-3">
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Nama Siswa</label>
                        <input type="text" required value={negForm.student_name} onChange={(e) => setNegForm((p) => ({ ...p, student_name: e.target.value }))} placeholder="Contoh: Bagus Setiawan" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Kelas</label>
                            <select value={negForm.class_name} onChange={(e) => setNegForm((p) => ({ ...p, class_name: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2">
                                <option>XII TKJ 2</option><option>XI TKJ 1</option><option>X RPL 1</option><option>XI TB 1</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Pengurangan Poin (-)</label>
                            <input type="number" min={5} max={100} value={negForm.points} onChange={(e) => setNegForm((p) => ({ ...p, points: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2 font-mono font-bold text-rose-600" />
                        </div>
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Jenis Pelanggaran</label>
                        <input type="text" required value={negForm.title} onChange={(e) => setNegForm((p) => ({ ...p, title: e.target.value }))} placeholder="Contoh: Tidak ikut KBM tanpa keterangan" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                        <button type="button" onClick={() => setShowPelanggaranModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="submit" className="px-3.5 py-1.5 bg-rose-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Pelanggaran</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
