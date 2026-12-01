import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, Plus, Star, Trash2, Trophy } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { addAchievementCategory, removeAchievementCategory } from '../../store/slices/academicSlice';

export default function KesiswaanPrestasiKategori() {
    const dispatch = useDispatch();
    const categories = useSelector((state) => state.academic.achievementCategories);

    const [levelFilter, setLevelFilter] = useState('all');
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [catForm, setCatForm] = useState({
        name: '',
        level: 'Sekolah',
        default_points: 25,
        description: '',
    });

    const filteredCategories = useMemo(
        () => categories.filter((c) => levelFilter === 'all' || c.level === levelFilter),
        [categories, levelFilter],
    );

    const handleCreateCategory = (e) => {
        e.preventDefault();
        if (!catForm.name.trim()) {
            toast.error('Nama kategori prestasi wajib diisi.');
            return;
        }
        dispatch(
            addAchievementCategory({
                id: `ACH-CAT-${Date.now()}`,
                name: catForm.name.trim(),
                level: catForm.level,
                default_points: Number(catForm.default_points) || 20,
                description: catForm.description.trim() || 'Kategori penghargaan resmi sekolah.',
            }),
        );
        toast.success(`Kategori prestasi "${catForm.name}" (+${catForm.default_points} Poin) ditambahkan.`);
        setShowCategoryModal(false);
        setCatForm({ name: '', level: 'Sekolah', default_points: 25, description: '' });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Kategori Prestasi',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.description}</p>
                    </div>
                ),
            },
            {
                header: 'Tingkat / Cakupan',
                accessorKey: 'level',
                cell: ({ getValue }) => <Badge tone="purple">{getValue()}</Badge>,
            },
            {
                header: 'Bobot Poin Default',
                accessorKey: 'default_points',
                cell: ({ getValue }) => (
                    <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>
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
                            dispatch(removeAchievementCategory(row.original.id));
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

    const maxWeight = categories.reduce((m, c) => Math.max(m, Number(c.default_points) || 0), 0);

    return (
        <AppLayout
            title="Kategori Prestasi"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Manajemen Prestasi', href: '/kesiswaan/prestasi' },
                { label: 'Kategori Prestasi' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Award}
                title="Kategori & Bobot Poin Prestasi"
                description="Kelola daftar kategori penghargaan dan bobot poin (+Poin) bawaan yang digunakan saat mencatat prestasi siswa."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="TOTAL KATEGORI AKTIF" value={categories.length} unit="Kategori" subtitle="Tersedia pada form catat prestasi" color="purple" icon={Award} />
                <StatCard title="BOBOT TERTINGGI" value={`+${maxWeight}`} unit="Poin" subtitle="Capaian tingkat provinsi/nasional" color="emerald" icon={Trophy} />
                <StatCard title="SKEMA PENILAIAN" value="Kredit (+)" subtitle="Terintegrasi rapor sikap & beasiswa" color="blue" icon={Star} />
            </div>

            <DataTable
                title="Katalog Kategori & Bobot Poin Prestasi"
                subtitle="Tambahkan atau sesuaikan kategori prestasi resmi sekolah."
                countLabel="Kategori"
                searchPlaceholder="Cari kategori prestasi..."
                data={filteredCategories}
                columns={columns}
                exportFilename="kategori-prestasi.csv"
                filters={(
                    <Select
                        inlinePrefix="Tingkat:"
                        size="sm"
                        value={levelFilter}
                        onChange={(e) => setLevelFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Tingkat' },
                            { value: 'Sekolah', label: 'Sekolah' },
                            { value: 'Lembaga', label: 'Lembaga' },
                            { value: 'Kabupaten', label: 'Kabupaten' },
                            { value: 'Provinsi / Nasional', label: 'Provinsi / Nasional' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowCategoryModal(true)}>
                        + Tambah Kategori Prestasi
                    </Button>
                )}
                onResetFilters={() => setLevelFilter('all')}
            />

            <Modal
                open={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                title="Tambah Kategori Prestasi Baru"
                subtitle="Kategori baru langsung tersedia pada halaman Catat Prestasi Siswa."
            >
                <form onSubmit={handleCreateCategory} className="space-y-3.5">
                    <Input
                        label="Nama Kategori Prestasi"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Juara Hackathon / Inovasi Produk SMK"
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Select
                            label="Tingkat / Cakupan"
                            value={catForm.level}
                            onChange={(e) => setCatForm((p) => ({ ...p, level: e.target.value }))}
                            options={[
                                { value: 'Sekolah', label: 'Sekolah' },
                                { value: 'Lembaga', label: 'Lembaga' },
                                { value: 'Kabupaten', label: 'Kabupaten' },
                                { value: 'Provinsi / Nasional', label: 'Provinsi / Nasional' },
                            ]}
                        />
                        <Input
                            label="Bobot Poin Default (+)"
                            type="number"
                            min={5}
                            max={200}
                            required
                            value={catForm.default_points}
                            onChange={(e) => setCatForm((p) => ({ ...p, default_points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Keterangan / Kriteria"
                        value={catForm.description}
                        onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Jelaskan kriteria perolehan kategori ini..."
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
