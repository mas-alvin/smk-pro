import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, CheckCircle2, Clock, FolderPlus, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import {
    addPointRecord,
    addViolationCategory,
    removePointRecord,
    removeViolationCategory,
    toggleViolationStatus,
} from '../../store/slices/academicSlice';

const STUDENT_LIST = [
    { value: 'Ahmad Raziqin', label: 'Ahmad Raziqin', description: 'X RPL 1 • Putra' },
    { value: 'Faris Dimas Hidayatullah', label: 'Faris Dimas Hidayatullah', description: 'XI TKJ 1 • Putra' },
    { value: 'Bagus Setiawan', label: 'Bagus Setiawan', description: 'XII TKJ 2 • Putra' },
    { value: 'Muhammad Ilham', label: 'Muhammad Ilham', description: 'X TKJ 1 • Putra' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'XI TKJ 2 • Putri' },
];

const SEVERITY_TONE = {
    Ringan: 'amber',
    Sedang: 'purple',
    Berat: 'rose',
};

export default function KesiswaanPelanggaran() {
    const dispatch = useDispatch();
    const records = useSelector((state) => state.academic.pointRecords);
    const categories = useSelector((state) => state.academic.violationCategories);

    const violationRecords = useMemo(
        () => records.filter((r) => r.kind === 'PELANGGARAN'),
        [records],
    );

    const [activeTab, setActiveTab] = useState('records'); // records | categories | summary
    const [statusFilter, setStatusFilter] = useState('all');
    const [showRecordModal, setShowRecordModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const [form, setForm] = useState({
        student_name: 'Ahmad Raziqin',
        class_name: 'X RPL 1',
        category_id: categories[0]?.id || '',
        points: categories[0]?.default_points || 10,
        title: '',
        sanction: categories[0]?.default_sanction || '',
        handler: 'Guru BK & Kesiswaan',
    });

    const [catForm, setCatForm] = useState({
        name: '',
        severity: 'Ringan',
        default_points: 10,
        default_sanction: '',
    });

    const filteredRecords = useMemo(
        () => violationRecords.filter((r) => statusFilter === 'all' || r.status === statusFilter),
        [violationRecords, statusFilter],
    );

    const studentSummaries = useMemo(() => {
        const grouped = new Map();
        violationRecords.forEach((r) => {
            if (!grouped.has(r.student_name)) {
                grouped.set(r.student_name, {
                    student_name: r.student_name,
                    class_name: r.class_name,
                    campus: r.campus,
                    cases: 0,
                    total_points: 0,
                });
            }
            const item = grouped.get(r.student_name);
            item.cases += 1;
            item.total_points += Number(r.points) || 0;
        });
        return Array.from(grouped.values()).sort((a, b) => b.total_points - a.total_points);
    }, [violationRecords]);

    const handleCategoryChange = (catId) => {
        const selected = categories.find((c) => c.id === catId);
        setForm((prev) => ({
            ...prev,
            category_id: catId,
            points: selected ? selected.default_points : prev.points,
            sanction: selected ? selected.default_sanction : prev.sanction,
        }));
    };

    const handleCreateRecord = (e) => {
        e.preventDefault();
        if (!form.student_name.trim() || !form.title.trim()) {
            toast.error('Nama siswa dan kronologi pelanggaran wajib diisi.');
            return;
        }
        const selectedCat = categories.find((c) => c.id === form.category_id);
        dispatch(
            addPointRecord({
                id: `VIO-${Date.now()}`,
                student_name: form.student_name.trim(),
                class_name: form.class_name,
                campus: form.class_name.includes('TB') || form.student_name.includes('Salsa') ? 'Putri' : 'Putra',
                kind: 'PELANGGARAN',
                category_name: selectedCat?.name || 'Pelanggaran Tata Tertib',
                title: form.title.trim(),
                points: Number(form.points) || 10,
                handler: form.handler.trim() || 'Guru BK & Kesiswaan',
                sanction: form.sanction.trim() || 'Pembinaan wali kelas',
                status: 'Dalam Pembinaan',
                date: 'Hari ini',
            }),
        );
        toast.warning(`Pelanggaran (-${form.points} poin) untuk ${form.student_name} berhasil dicatat.`);
        setShowRecordModal(false);
        setForm((p) => ({ ...p, title: '' }));
    };

    const handleCreateCategory = (e) => {
        e.preventDefault();
        if (!catForm.name.trim()) {
            toast.error('Nama kategori pelanggaran wajib diisi.');
            return;
        }
        dispatch(
            addViolationCategory({
                id: `VIO-CAT-${Date.now()}`,
                name: catForm.name.trim(),
                severity: catForm.severity,
                default_points: Number(catForm.default_points) || 10,
                default_sanction: catForm.default_sanction.trim() || 'Pembinaan Guru BK',
            }),
        );
        toast.success(`Kategori pelanggaran "${catForm.name}" (-${catForm.default_points} Poin) ditambahkan.`);
        setShowCategoryModal(false);
        setCatForm({ name: '', severity: 'Ringan', default_points: 10, default_sanction: '' });
    };

    const recordColumns = useMemo(
        () => [
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.class_name} &bull; {row.original.date}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kategori Pelanggaran',
                accessorKey: 'category_name',
                cell: ({ getValue }) => <Badge tone="amber">{getValue() || 'Tata Tertib'}</Badge>,
            },
            {
                header: 'Kronologi & Sanksi',
                accessorKey: 'title',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-slate-800">{row.original.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Pembinaan: {row.original.sanction}</p>
                    </div>
                ),
            },
            {
                header: 'Pengurangan Poin',
                accessorKey: 'points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                header: 'Status Pembinaan',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => {
                            dispatch(toggleViolationStatus(row.original.id));
                            toast.info(`Status pembinaan ${row.original.student_name} diperbarui.`);
                        }}
                        className="cursor-pointer"
                        title="Klik untuk ubah status pembinaan"
                    >
                        <Badge tone={row.original.status === 'Selesai Dibina' ? 'emerald' : 'rose'} dot>
                            {row.original.status}
                        </Badge>
                    </button>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="xs"
                        leftIcon={Trash2}
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => {
                            dispatch(removePointRecord(row.original.id));
                            toast.info(`Kasus pelanggaran "${row.original.title}" dihapus.`);
                        }}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [dispatch],
    );

    const categoryColumns = useMemo(
        () => [
            {
                header: 'Kategori Pelanggaran',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Sanksi default: {row.original.default_sanction}</p>
                    </div>
                ),
            },
            {
                header: 'Tingkat',
                accessorKey: 'severity',
                cell: ({ getValue }) => <Badge tone={SEVERITY_TONE[getValue()] || 'slate'}>{getValue()}</Badge>,
            },
            {
                header: 'Bobot Poin (-)',
                accessorKey: 'default_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="xs"
                        leftIcon={Trash2}
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => {
                            dispatch(removeViolationCategory(row.original.id));
                            toast.info(`Kategori "${row.original.name}" dihapus.`);
                        }}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [dispatch],
    );

    const summaryColumns = useMemo(
        () => [
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'class_name' },
            { header: 'Jumlah Kasus', accessorKey: 'cases', cell: ({ getValue }) => <span className="font-semibold">{getValue()} Kasus</span> },
            {
                header: 'Total Poin Pelanggaran',
                accessorKey: 'total_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                header: 'Status Peringatan BK',
                accessorKey: 'total_points',
                id: 'warning_status',
                cell: ({ getValue }) =>
                    getValue() >= 50 ? (
                        <Badge tone="rose" dot>Panggilan Orang Tua</Badge>
                    ) : (
                        <Badge tone="amber" dot>Pantauan Wali &amp; BK</Badge>
                    ),
            },
        ],
        [],
    );

    const activeCases = violationRecords.filter((r) => r.status !== 'Selesai Dibina').length;
    const resolvedCases = violationRecords.filter((r) => r.status === 'Selesai Dibina').length;

    return (
        <AppLayout
            title="Manajemen Pelanggaran"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Kesiswaan & Disiplin' },
                { label: 'Manajemen Pelanggaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={ShieldAlert}
                title="Manajemen Pelanggaran & Pembinaan Disiplin"
                description="Pencatatan pelanggaran tata tertib berbasis poin (-), pengelolaan kategori pelanggaran, sanksi pembinaan BK, serta ambang panggilan wali."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KASUS PELANGGARAN" value={violationRecords.length} unit="Kasus" subtitle="Semester Gasal 2026/2027" color="rose" icon={ShieldAlert} />
                <StatCard title="DALAM PEMBINAAN" value={activeCases} unit="Siswa" subtitle="Pendampingan Guru BK" color="orange" icon={Clock} />
                <StatCard title="PEMBINAAN SELESAI" value={resolvedCases} unit="Siswa" subtitle="Sanksi telah dituntaskan" color="emerald" icon={CheckCircle2} />
                <StatCard title="KATEGORI PELANGGARAN" value={categories.length} unit="Kategori" subtitle="Ambang batas panggilan: -50" color="purple" icon={AlertTriangle} />
            </div>

            {/* Sub-Navigation Tabs + Create Actions */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {[
                        { id: 'records', label: 'Log Pelanggaran Siswa' },
                        { id: 'categories', label: 'Kategori & Bobot Pelanggaran' },
                        { id: 'summary', label: 'Akumulasi Poin Pelanggaran' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer transition-colors ${
                                activeTab === tab.id
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" leftIcon={FolderPlus} onClick={() => setShowCategoryModal(true)}>
                        + Tambah Kategori Pelanggaran
                    </Button>
                    <Button variant="danger" size="sm" leftIcon={Plus} onClick={() => setShowRecordModal(true)}>
                        + Catat Pelanggaran Siswa
                    </Button>
                </div>
            </div>

            {activeTab === 'records' ? (
                <DataTable
                    title="Log Kasus Pelanggaran & Pembinaan Siswa (- Poin)"
                    subtitle="Klik badge status pembinaan untuk memperbarui progres tindak lanjut BK."
                    countLabel="Kasus"
                    searchPlaceholder="Cari nama siswa, kategori, pembinaan..."
                    data={filteredRecords}
                    columns={recordColumns}
                    exportFilename="manajemen-pelanggaran-siswa.csv"
                    filters={(
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'Dalam Pembinaan', label: 'Dalam Pembinaan' },
                                { value: 'Selesai Dibina', label: 'Selesai Dibina' },
                            ]}
                        />
                    )}
                    onResetFilters={() => setStatusFilter('all')}
                />
            ) : null}

            {activeTab === 'categories' ? (
                <DataTable
                    title="Katalog Kategori & Bobot Poin Pelanggaran"
                    subtitle="Kelola jenis pelanggaran, tingkat kedisiplinan, pengurangan poin (-), dan sanksi standar."
                    countLabel="Kategori"
                    searchPlaceholder="Cari kategori pelanggaran..."
                    data={categories}
                    columns={categoryColumns}
                    exportFilename="kategori-pelanggaran.csv"
                    actions={(
                        <Button variant="danger" size="sm" leftIcon={Plus} onClick={() => setShowCategoryModal(true)}>
                            + Tambah Kategori
                        </Button>
                    )}
                />
            ) : null}

            {activeTab === 'summary' ? (
                <DataTable
                    title="Akumulasi Poin Pelanggaran per Siswa"
                    subtitle="Siswa yang mencapai -50 poin otomatis masuk status Panggilan Orang Tua oleh Guru BK."
                    countLabel="Siswa"
                    searchPlaceholder="Cari nama siswa..."
                    data={studentSummaries}
                    columns={summaryColumns}
                    exportFilename="akumulasi-pelanggaran-siswa.csv"
                />
            ) : null}

            {/* Modal Catat Pelanggaran */}
            <Modal
                open={showRecordModal}
                onClose={() => setShowRecordModal(false)}
                title="Catat Pelanggaran Siswa (- Poin)"
                subtitle="Pilih siswa dan kategori pelanggaran; poin pengurangan & sanksi otomatis terisi."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleCreateRecord} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={STUDENT_LIST}
                        value={form.student_name}
                        onChange={(val) => setForm((p) => ({ ...p, student_name: val }))}
                        placeholder="Cari nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kelas / Rombel"
                            value={form.class_name}
                            onChange={(e) => setForm((p) => ({ ...p, class_name: e.target.value }))}
                            options={[
                                { value: 'X RPL 1', label: 'X RPL 1' },
                                { value: 'XI TKJ 1', label: 'XI TKJ 1' },
                                { value: 'XII TKJ 2', label: 'XII TKJ 2' },
                                { value: 'XI TB 1', label: 'XI TB 1' },
                            ]}
                        />
                        <Input
                            label="Pengurangan Poin (-)"
                            type="number"
                            min={1}
                            max={100}
                            required
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Select
                        label="Kategori Pelanggaran"
                        value={form.category_id}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                        options={categories.map((c) => ({
                            value: c.id,
                            label: `${c.name} (-${c.default_points} Poin)`,
                        }))}
                    />
                    <Input
                        label="Kronologi / Keterangan Pelanggaran"
                        required
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Terlambat tap gerbang tanpa surat izin resmi"
                    />
                    <Textarea
                        label="Tindak Lanjut / Sanksi Pembinaan"
                        value={form.sanction}
                        onChange={(e) => setForm((p) => ({ ...p, sanction: e.target.value }))}
                        placeholder="Tuliskan sanksi pembinaan oleh wali kelas / Guru BK..."
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowRecordModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="danger" size="sm">
                            Simpan Pelanggaran
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal Tambah Kategori Pelanggaran */}
            <Modal
                open={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                title="Tambah Kategori Pelanggaran Baru"
                subtitle="Tambahkan jenis pelanggaran baru beserta tingkat dan bobot pengurangan poinnya."
            >
                <form onSubmit={handleCreateCategory} className="space-y-3.5">
                    <Input
                        label="Nama Kategori Pelanggaran"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Tidak Memakai Atribut Lengkap Praktik"
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Select
                            label="Tingkat Pelanggaran"
                            value={catForm.severity}
                            onChange={(e) => setCatForm((p) => ({ ...p, severity: e.target.value }))}
                            options={[
                                { value: 'Ringan', label: 'Ringan' },
                                { value: 'Sedang', label: 'Sedang' },
                                { value: 'Berat', label: 'Berat' },
                            ]}
                        />
                        <Input
                            label="Bobot Poin Default (-)"
                            type="number"
                            min={5}
                            max={100}
                            required
                            value={catForm.default_points}
                            onChange={(e) => setCatForm((p) => ({ ...p, default_points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Sanksi / Pembinaan Standar"
                        value={catForm.default_sanction}
                        onChange={(e) => setCatForm((p) => ({ ...p, default_sanction: e.target.value }))}
                        placeholder="Contoh: Teguran tertulis & lapor ke wali kelas"
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowCategoryModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="danger" size="sm">
                            Simpan Kategori
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
