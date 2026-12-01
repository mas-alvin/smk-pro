import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { FolderPlus, ShieldAlert, Tag, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { addViolationCategory, removeViolationCategory } from '../../store/slices/academicSlice';

const SEVERITY_TONE = {
    Ringan: 'amber',
    Sedang: 'purple',
    Berat: 'rose',
};

export default function KesiswaanPelanggaranKategori() {
    const dispatch = useDispatch();
    const categories = useSelector((state) => state.academic.violationCategories);

    const [severityFilter, setSeverityFilter] = useState('all');
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [catForm, setCatForm] = useState({
        name: '',
        severity: 'Ringan',
        default_points: 10,
        default_sanction: '',
    });

    const filteredCategories = useMemo(
        () => categories.filter((c) => severityFilter === 'all' || c.severity === severityFilter),
        [categories, severityFilter],
    );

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

    const columns = useMemo(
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

    const heavyCount = categories.filter((c) => c.severity === 'Berat').length;

    return (
        <AppLayout
            title="Kategori & Bobot Pelanggaran"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Kategori & Bobot Pelanggaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Tag}
                title="Kategori & Bobot Poin Pelanggaran"
                description="Master kategori pelanggaran tata tertib, bobot pengurangan poin, serta rekomendasi sanksi pembinaan standar."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="TOTAL KATEGORI" value={categories.length} unit="Kategori" subtitle="Ringan, Sedang & Berat" color="blue" icon={Tag} />
                <StatCard title="PELANGGARAN BERAT" value={heavyCount} unit="Kategori" subtitle="Memerlukan SP / Pemanggilan Wali" color="orange" icon={ShieldAlert} />
                <StatCard title="BOBOT TERTINGGI" value={`-${Math.max(...categories.map((c) => Number(c.default_points) || 0), 0)}`} unit="Poin" subtitle="Pengurangan poin per pelanggaran" color="purple" icon={FolderPlus} />
            </div>

            <DataTable
                title="Master Kategori & Bobot Pelanggaran"
                subtitle="Standar bobot poin pengurang otomatis saat pencatatan kasus pelanggaran siswa."
                countLabel="Kategori"
                searchPlaceholder="Cari nama kategori pelanggaran atau sanksi..."
                data={filteredCategories}
                columns={columns}
                exportFilename="kategori-pelanggaran.csv"
                filters={(
                    <Select
                        inlinePrefix="Tingkat:"
                        size="sm"
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Tingkat' },
                            { value: 'Ringan', label: 'Ringan' },
                            { value: 'Sedang', label: 'Sedang' },
                            { value: 'Berat', label: 'Berat' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={FolderPlus} onClick={() => setShowCategoryModal(true)}>
                        Tambah Kategori Pelanggaran
                    </Button>
                )}
                onResetFilters={() => setSeverityFilter('all')}
            />

            <Modal open={showCategoryModal} onClose={() => setShowCategoryModal(false)} title="Tambah Kategori Pelanggaran Baru">
                <form onSubmit={handleCreateCategory} className="space-y-3.5">
                    <Input
                        label="Nama Kategori Pelanggaran"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Membawa Barang Terlarang"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            min="1"
                            max="100"
                            required
                            value={catForm.default_points}
                            onChange={(e) => setCatForm((p) => ({ ...p, default_points: e.target.value }))}
                        />
                    </div>
                    <Input
                        label="Sanksi / Pembinaan Default"
                        value={catForm.default_sanction}
                        onChange={(e) => setCatForm((p) => ({ ...p, default_sanction: e.target.value }))}
                        placeholder="Pemanggilan orang tua & pembinaan wali"
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowCategoryModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Kategori
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
