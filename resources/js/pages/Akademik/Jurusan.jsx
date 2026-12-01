import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, Cpu, Edit3, Layers, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { addMajor, removeMajor, updateMajor } from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

function createEmptyMajor() {
    return {
        code: '',
        name: '',
        field: 'Teknologi Informasi & Komunikasi',
        head: '',
        accreditation: 'A',
        rombels: 2,
        students: 60,
        quota: 72,
        status: 'Aktif',
    };
}

export default function AkademikJurusan() {
    const dispatch = useDispatch();
    const majors = useSelector((state) => state.academic.majors);
    const { isLocked, runLocked } = useActionLock();

    const [fieldFilter, setFieldFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(createEmptyMajor);

    const filteredMajors = useMemo(
        () => majors.filter((m) => fieldFilter === 'all' || m.field === fieldFilter),
        [majors, fieldFilter],
    );

    const totals = useMemo(() => {
        const totalRombels = majors.reduce((s, m) => s + (Number(m.rombels) || 0), 0);
        const totalStudents = majors.reduce((s, m) => s + (Number(m.students) || 0), 0);
        const totalQuota = majors.reduce((s, m) => s + (Number(m.quota) || 0), 0);
        return { totalRombels, totalStudents, totalQuota };
    }, [majors]);

    const openCreate = () => {
        setEditingId(null);
        setForm(createEmptyMajor());
        setShowModal(true);
    };

    const openEdit = (major) => {
        setEditingId(major.id);
        setForm({ ...createEmptyMajor(), ...major });
        setShowModal(true);
    };

    const handleDelete = (major) => {
        runLocked(() => {
            dispatch(removeMajor(major.id));
            toast.warning(`Jurusan "${major.name}" dihapus dari katalog keahlian.`);
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanCode = sanitizeCode(form.code, 16);
            const cleanName = sanitizeText(form.name, 120);
            if (!cleanCode || !cleanName) {
                toast.error('Kode dan nama kompetensi keahlian wajib diisi.');
                return;
            }
            const payload = {
                code: cleanCode,
                name: cleanName,
                field: sanitizeText(form.field, 100),
                head: sanitizeText(form.head, 120) || 'Ahmad Fauzi, S.Kom., M.T.',
                accreditation: sanitizeText(form.accreditation, 20) || 'A',
                rombels: clampNumber(form.rombels, 1, 50, 2),
                students: clampNumber(form.students, 0, 2000, 60),
                quota: clampNumber(form.quota, 1, 500, 72),
                status: form.status === 'Non-Aktif' ? 'Non-Aktif' : 'Aktif',
            };

            if (editingId) {
                dispatch(updateMajor({ id: editingId, changes: payload }));
                toast.success(`Kompetensi keahlian "${cleanName}" diperbarui.`);
            } else {
                dispatch(addMajor({ id: `JUR-${Date.now()}`, ...payload }));
                toast.success(`Jurusan baru "${cleanName}" (${cleanCode}) berhasil ditambahkan.`);
            }
            setShowModal(false);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode & Kompetensi Keahlian',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <span className="px-2 py-1 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-bold">
                            {row.original.code}
                        </span>
                        <div>
                            <p className="font-semibold text-slate-900">{row.original.name}</p>
                            <p className="text-[11px] text-slate-500">{row.original.field}</p>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Ketua Program Keahlian',
                accessorKey: 'head',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue()}</span>,
            },
            {
                header: 'Akreditasi',
                accessorKey: 'accreditation',
                cell: ({ getValue }) => <Badge tone="purple">{getValue()}</Badge>,
            },
            {
                header: 'Rombel & Siswa',
                accessorKey: 'students',
                cell: ({ row }) => (
                    <div>
                        <span className="font-bold text-slate-900">{row.original.students} Siswa</span>
                        <p className="text-[11px] text-slate-500">{row.original.rombels} Rombel &bull; Kuota SPMB {row.original.quota}</p>
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Aktif' ? 'emerald' : 'amber'} dot>{getValue()}</Badge>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => openEdit(row.original)}
                            title="Edit Jurusan"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            title="Hapus Jurusan"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [],
    );

    const fields = useMemo(() => [...new Set(majors.map((m) => m.field))], [majors]);

    return (
        <AppLayout
            title="Jurusan & Kompetensi"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Jurusan & Kompetensi' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Cpu}
                title="Manajemen Jurusan & Kompetensi Keahlian"
                description="Master program keahlian SMK Merdeka, penetapan ketua program keahlian (Kaprog), kuota SPMB, dan status akreditasi."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL JURUSAN" value={majors.length} unit="Program" subtitle="Kompetensi Keahlian SMK" color="blue" icon={Cpu} />
                <StatCard title="TOTAL ROMBEL" value={totals.totalRombels} unit="Rombel" subtitle="Tersebar Kelas X, XI & XII" color="emerald" icon={Layers} />
                <StatCard title="POPULASI KEJURUAN" value={totals.totalStudents} unit="Siswa" subtitle="Peserta didik aktif kejuruan" color="purple" icon={Users} />
                <StatCard title="DAYA TAMPUNG BARU" value={totals.totalQuota} unit="Kursi" subtitle="Kuota kelas X tahun ajaran baru" color="orange" icon={Award} />
            </div>

            <DataTable
                title="Katalog Kompetensi Keahlian SMK"
                subtitle="Kelola profil jurusan yang terintegrasi dengan rombel, jadwal KBM, dan PKL industri."
                countLabel="Jurusan"
                searchPlaceholder="Cari kode, nama jurusan, atau Kaprog..."
                data={filteredMajors}
                columns={columns}
                exportFilename="jurusan-kompetensi-smk.csv"
                filters={(
                    <Select
                        inlinePrefix="Bidang:"
                        size="sm"
                        value={fieldFilter}
                        onChange={(e) => setFieldFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Bidang Keahlian' },
                            ...fields.map((f) => ({ value: f, label: f })),
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
                        Tambah Jurusan
                    </Button>
                )}
                onResetFilters={() => setFieldFilter('all')}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Edit Kompetensi Keahlian' : 'Tambah Jurusan Baru'}
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input
                            label="Kode Jurusan"
                            required
                            value={form.code}
                            onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                            placeholder="RPL"
                        />
                        <Input
                            label="Nama Kompetensi Keahlian"
                            required
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            placeholder="Rekayasa Perangkat Lunak"
                            containerClassName="sm:col-span-2"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Bidang Keahlian"
                            value={form.field}
                            onChange={(e) => setForm((p) => ({ ...p, field: e.target.value }))}
                        />
                        <Input
                            label="Ketua Program (Kaprog)"
                            value={form.head}
                            onChange={(e) => setForm((p) => ({ ...p, head: e.target.value }))}
                            placeholder="Ahmad Fauzi, S.Kom., M.T."
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <Input
                            label="Akreditasi"
                            value={form.accreditation}
                            onChange={(e) => setForm((p) => ({ ...p, accreditation: e.target.value }))}
                        />
                        <Input
                            label="Rombel"
                            type="number"
                            min="1"
                            max="50"
                            value={form.rombels}
                            onChange={(e) => setForm((p) => ({ ...p, rombels: e.target.value }))}
                        />
                        <Input
                            label="Kuota SPMB"
                            type="number"
                            min="1"
                            max="500"
                            value={form.quota}
                            onChange={(e) => setForm((p) => ({ ...p, quota: e.target.value }))}
                        />
                        <Select
                            label="Status"
                            value={form.status}
                            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                            options={[
                                { value: 'Aktif', label: 'Aktif' },
                                { value: 'Non-Aktif', label: 'Non-Aktif' },
                            ]}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" disabled={isLocked}>
                            {editingId ? 'Simpan Perubahan' : 'Simpan Jurusan'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
