import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, CheckCircle2, Plus, Star, Trash2, Trophy } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../components/ui';
import { addPointRecord, removePointRecord } from '../../store/slices/academicSlice';

const STUDENT_LIST = [
    { value: 'Randi Pangalila Putra', label: 'Randi Pangalila Putra', description: 'XII RPL 1 • Putra' },
    { value: 'Muhammad Zaky Al-Faruq', label: 'Muhammad Zaky Al-Faruq', description: 'XII RPL 1 • Putra' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'XI TKJ 2 • Putri' },
    { value: 'Siti Nurhaliza', label: 'Siti Nurhaliza', description: 'XI TB 1 • Putri' },
    { value: 'Aisyah Putri Azzahra', label: 'Aisyah Putri Azzahra', description: 'X TB 1 • Putri' },
    { value: 'Faris Dimas Hidayatullah', label: 'Faris Dimas Hidayatullah', description: 'XI TKJ 1 • Putra' },
];

export default function KesiswaanPrestasi() {
    const dispatch = useDispatch();
    const records = useSelector((state) => state.academic.pointRecords);
    const categories = useSelector((state) => state.academic.achievementCategories);

    const achievementRecords = useMemo(
        () => records.filter((r) => r.kind === 'PRESTASI'),
        [records],
    );

    const [campusFilter, setCampusFilter] = useState('all');
    const [showRecordModal, setShowRecordModal] = useState(false);

    const [form, setForm] = useState({
        student_name: 'Randi Pangalila Putra',
        class_name: 'XII RPL 1',
        category_id: categories[0]?.id || '',
        points: categories[0]?.default_points || 50,
        title: '',
        handler: 'Waka Kesiswaan',
    });

    const filteredRecords = useMemo(
        () => achievementRecords.filter((r) => campusFilter === 'all' || r.campus === campusFilter),
        [achievementRecords, campusFilter],
    );

    const totalPoints = useMemo(
        () => achievementRecords.reduce((acc, r) => acc + (Number(r.points) || 0), 0),
        [achievementRecords],
    );

    const uniqueStudents = useMemo(
        () => new Set(achievementRecords.map((r) => r.student_name)).size,
        [achievementRecords],
    );

    const handleCategorySelect = (catId) => {
        const selected = categories.find((c) => c.id === catId);
        setForm((prev) => ({
            ...prev,
            category_id: catId,
            points: selected ? selected.default_points : prev.points,
        }));
    };

    const handleCreateRecord = (e) => {
        e.preventDefault();
        if (!form.student_name.trim() || !form.title.trim()) {
            toast.error('Nama siswa dan judul prestasi wajib diisi.');
            return;
        }
        const selectedCat = categories.find((c) => c.id === form.category_id);
        dispatch(
            addPointRecord({
                id: `PNT-${Date.now()}`,
                student_name: form.student_name.trim(),
                class_name: form.class_name,
                campus:
                    form.class_name.includes('TB') ||
                    form.student_name.includes('Siti') ||
                    form.student_name.includes('Salsa') ||
                    form.student_name.includes('Aisyah')
                        ? 'Putri'
                        : 'Putra',
                kind: 'PRESTASI',
                category_name: selectedCat?.name || 'Prestasi Umum',
                title: form.title.trim(),
                points: Number(form.points) || 25,
                handler: form.handler.trim() || 'Waka Kesiswaan',
                sanction: '-',
                status: 'Terverifikasi',
                date: 'Hari ini',
            }),
        );
        toast.success(`Prestasi (+${form.points} poin) untuk ${form.student_name} berhasil dicatat.`);
        setShowRecordModal(false);
        setForm((p) => ({ ...p, title: '' }));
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
                            {row.original.class_name} &bull; Kampus {row.original.campus}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kategori Prestasi',
                accessorKey: 'category_name',
                cell: ({ getValue }) => <Badge tone="blue">{getValue() || 'Prestasi Umum'}</Badge>,
            },
            {
                header: 'Deskripsi Prestasi',
                accessorKey: 'title',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue()}</span>,
            },
            {
                header: 'Poin (+)',
                accessorKey: 'points',
                cell: ({ getValue }) => (
                    <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>
                ),
            },
            { header: 'Pembina / Pencatat', accessorKey: 'handler' },
            { header: 'Tanggal', accessorKey: 'date' },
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
                            toast.info(`Catatan prestasi "${row.original.title}" dihapus.`);
                        }}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [dispatch],
    );

    return (
        <AppLayout
            title="Riwayat Prestasi"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Manajemen Prestasi', href: '/kesiswaan/prestasi' },
                { label: 'Riwayat Prestasi' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Trophy}
                title="Riwayat Prestasi & Poin Apresiasi Siswa"
                description="Pencatatan prestasi akademik maupun non-akademik siswa; kategori & peringkat dapat diakses langsung melalui submenu Manajemen Prestasi."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL CATATAN PRESTASI" value={achievementRecords.length} unit="Prestasi" subtitle="Tercatat & terverifikasi" color="emerald" icon={Trophy} />
                <StatCard title="AKUMULASI POIN (+)" value={`+${totalPoints}`} unit="Poin" subtitle="Kredit apresiasi siswa" color="blue" icon={Star} />
                <StatCard title="KATEGORI PRESTASI" value={categories.length} unit="Kategori" subtitle="Dikelola via submenu Kategori" color="purple" icon={Award} />
                <StatCard title="SISWA BERPRESTASI" value={uniqueStudents} unit="Siswa" subtitle="Masuk daftar kandidat teladan" color="orange" icon={CheckCircle2} />
            </div>

            <DataTable
                title="Log Catatan Prestasi Siswa (+ Poin)"
                subtitle="Riwayat penghargaan akademik, lomba kejuruan, hafalan, dan kedisiplinan siswa."
                countLabel="Prestasi"
                searchPlaceholder="Cari nama siswa, prestasi, kategori..."
                data={filteredRecords}
                columns={recordColumns}
                exportFilename="manajemen-prestasi-siswa.csv"
                filters={(
                    <Select
                        inlinePrefix="Kampus:"
                        size="sm"
                        value={campusFilter}
                        onChange={(e) => setCampusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Kampus' },
                            { value: 'Putra', label: 'Kampus Putra' },
                            { value: 'Putri', label: 'Kampus Putri' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowRecordModal(true)}>
                        + Catat Prestasi Siswa
                    </Button>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal
                open={showRecordModal}
                onClose={() => setShowRecordModal(false)}
                title="Catat Prestasi Siswa (+ Poin)"
                subtitle="Pilih siswa dan kategori prestasi; bobot poin otomatis terisi dan masih bisa disesuaikan."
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
                                { value: 'XI RPL 1', label: 'XI RPL 1' },
                                { value: 'XII RPL 1', label: 'XII RPL 1' },
                                { value: 'XI TKJ 2', label: 'XI TKJ 2' },
                                { value: 'XI TB 1', label: 'XI TB 1' },
                            ]}
                        />
                        <Input
                            label="Poin Prestasi (+)"
                            type="number"
                            min={1}
                            max={200}
                            required
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Select
                        label="Kategori Prestasi"
                        value={form.category_id}
                        onChange={(e) => handleCategorySelect(e.target.value)}
                        options={categories.map((c) => ({
                            value: c.id,
                            label: `${c.name} (+${c.default_points} Poin)`,
                        }))}
                    />
                    <Input
                        label="Judul / Deskripsi Prestasi"
                        required
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Juara 2 Lomba Desain Poster Tingkat Provinsi"
                    />
                    <Input
                        label="Pembina / Penanggung Jawab"
                        value={form.handler}
                        onChange={(e) => setForm((p) => ({ ...p, handler: e.target.value }))}
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowRecordModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Prestasi
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
