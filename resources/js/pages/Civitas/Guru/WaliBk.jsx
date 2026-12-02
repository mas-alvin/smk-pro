import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Edit3, Info, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Badge from '../../../components/ui/Badge';
import { removeWaliPlotting, saveWaliPlotting } from '../../../store/slices/civitasSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

export default function CivitasGuruWaliBk() {
    const dispatch = useDispatch();
    const { waliClasses, teachers } = useSelector((state) => state.civitas);
    const { classes = [], academicYears = [] } = useSelector((state) => state.academic || {});
    const { runLocked } = useActionLock();

    const periodOptions = useMemo(() => {
        const fromAcademic = academicYears.map((y) => ({
            value: `${y.year} (${y.semester})`,
            label: `${y.year} (${y.semester})${y.status === 'Aktif' ? ' — Aktif' : ''}`,
        }));
        if (fromAcademic.length > 0) return fromAcademic;
        return [
            { value: '2026/2027 (Ganjil)', label: '2026/2027 (Ganjil) — Aktif' },
            { value: '2026/2027 (Genap)', label: '2026/2027 (Genap)' },
            { value: '2025/2026 (Genap)', label: '2025/2026 (Genap)' },
        ];
    }, [academicYears]);

    const defaultPeriod = periodOptions[0]?.value || '2026/2027 (Ganjil)';

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        id: '',
        class: '',
        campus: 'SMK Putra',
        wali: '',
        bk: 'Ilham Wahyudi, S.Psi.',
        sk_number: '',
        period: defaultPeriod,
        students: 30,
    });

    const teacherOptions = useMemo(
        () => teachers.map((t) => ({ value: t.name, label: `${t.name} (${t.homebase})` })),
        [teachers],
    );

    const rombelOptions = useMemo(() => {
        const names = [
            ...classes.map((c) => c.name || c.class_name),
            ...waliClasses.map((w) => w.class),
            'X DKV 1',
            'XI DKV 1',
            'XII DKV 1',
            'XII AKL 1',
        ];
        return Array.from(new Set(names.filter(Boolean))).map((name) => ({ value: name, label: name }));
    }, [classes, waliClasses]);

    const openCreateModal = () => {
        setEditingId(null);
        setForm({
            id: '',
            class: rombelOptions[0]?.value || 'X RPL 1',
            campus: 'SMK Putra',
            wali: teachers[0]?.name || '',
            bk: 'Ilham Wahyudi, S.Psi.',
            sk_number: `SK/WK/2026/${String(waliClasses.length + 1).padStart(3, '0')}`,
            period: defaultPeriod,
            students: 30,
        });
        setShowModal(true);
    };

    const openEditModal = (row) => {
        setEditingId(row.id || row.class);
        setForm({
            id: row.id || '',
            class: row.class,
            campus: row.campus || row.unit || 'SMK Putra',
            wali: row.wali,
            bk: row.bk || 'Fatimah Azzahra, S.Psi.',
            sk_number: row.sk_number || 'SK/WK/2026/001',
            period: row.period || defaultPeriod,
            students: row.students ?? 30,
        });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeClass = sanitizeText(form.class, { maxLength: 60 });
            const safeWali = sanitizeText(form.wali, { maxLength: 120 });
            const safeBk = sanitizeText(form.bk, { maxLength: 120 });
            const safeSk = sanitizeCode(form.sk_number, { maxLength: 60 });

            if (!safeClass || !safeWali) {
                toast.error('Rombel dan nama Wali Kelas wajib dipilih.');
                return;
            }

            dispatch(
                saveWaliPlotting({
                    id: editingId || `wali-${Date.now()}`,
                    class: safeClass,
                    unit: form.campus,
                    campus: form.campus,
                    wali: safeWali,
                    bk: safeBk || 'Belum Ditentukan',
                    sk_number: safeSk || 'SK/WK/2026/BARU',
                    period: sanitizeText(form.period, { maxLength: 40 }) || defaultPeriod,
                    students: clampNumber(form.students, { min: 1, max: 60, fallback: 30 }),
                }),
            );

            toast.success(
                editingId
                    ? `Plotting wali kelas rombel "${safeClass}" diperbarui ke ${safeWali}.`
                    : `Plotting wali kelas rombel "${safeClass}" berhasil disimpan.`,
            );
            setShowModal(false);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            dispatch(removeWaliPlotting(row.id || row.class));
            toast.warning(`Plotting wali kelas "${row.class}" dihapus.`);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Rombel / Kelas',
                accessorKey: 'class',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.class}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.original.sk_number || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'campus',
                cell: ({ getValue }) => (
                    <Badge tone={String(getValue()).includes('Putri') ? 'purple' : 'blue'}>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Wali Kelas Aktif',
                accessorKey: 'wali',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue()}</span>,
            },
            { header: 'Konselor BK (Pembinaan)', accessorKey: 'bk' },
            {
                header: 'Periode',
                accessorKey: 'period',
                cell: ({ getValue }) => <span className="text-[11px] text-slate-500">{getValue() || defaultPeriod}</span>,
            },
            { header: 'Siswa', accessorKey: 'students', cell: ({ getValue }) => `${getValue()} Siswa` },
            {
                header: 'Aksi',
                id: 'actions',
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => openEditModal(row.original)}
                            title="Ubah Plotting Wali Kelas"
                            className="p-1.5 rounded-sm border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-700 cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            title="Hapus Plotting"
                            className="p-1.5 rounded-sm border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [defaultPeriod],
    );

    const uniqueCounselors = useMemo(() => new Set(waliClasses.map((w) => w.bk)).size, [waliClasses]);

    return (
        <AppLayout
            title="Wali Kelas & BK"
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Wali Kelas & BK' },
            ]}
        >
            <PageHeader
                variant="list"
                title="Plotting Wali Kelas & Konselor BK"
                description="Penetapan wali kelas serta guru BK pendamping per rombel sebagai dasar scope akses kelas, eskalasi poin disiplin, dan konseling karir."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="TOTAL WALI KELAS" value={waliClasses.length} unit="Rombel" subtitle="Terplot pada Unit SMK Putra & Putri" color="emerald" icon={Users} />
                <StatCard title="KONSELOR BK AKTIF" value={uniqueCounselors || 2} unit="Konselor" subtitle="Eskalasi SP, Alpha berulang & karir" color="purple" icon={ShieldCheck} />
            </div>

            <DataTable
                title="Pemetaan Plotting Wali Kelas & Guru BK"
                subtitle="Wali Kelas mengelola presensi & izin tingkat awal kelasnya; Konselor BK menerima eskalasi jika poin pelanggaran/alpa melewati ambang batas."
                searchPlaceholder="Cari kelas, wali kelas, BK, no SK..."
                data={waliClasses}
                columns={columns}
                exportFilename="plotting-wali-kelas-bk.csv"
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Plotting Wali Kelas
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? `Ubah Plotting Wali Kelas — ${form.class}` : 'Plotting Wali Kelas & BK Baru'}
                subtitle="Menetapkan penanggung jawab rombel untuk periode tahun ajaran terpilih."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Rombel / Kelas"
                            required
                            value={form.class}
                            onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}
                            options={rombelOptions}
                        />
                        <Select
                            label="Unit SMK"
                            required
                            value={form.campus}
                            onChange={(e) => setForm((p) => ({ ...p, campus: e.target.value }))}
                            options={[
                                { value: 'SMK Putra', label: 'Unit SMK Putra' },
                                { value: 'SMK Putri', label: 'Unit SMK Putri' },
                            ]}
                        />
                    </div>

                    <Select
                        label="Guru Wali Kelas"
                        required
                        value={form.wali}
                        onChange={(e) => setForm((p) => ({ ...p, wali: e.target.value }))}
                        options={[
                            ...teacherOptions,
                            ...(form.wali && !teacherOptions.some((t) => t.value === form.wali)
                                ? [{ value: form.wali, label: form.wali }]
                                : []),
                        ]}
                    />

                    <div className="space-y-1.5">
                        <Select
                            label="Konselor BK Pendamping"
                            required
                            value={form.bk}
                            onChange={(e) => setForm((p) => ({ ...p, bk: e.target.value }))}
                            options={[
                                { value: 'Ust. Ilham Wahyudi, S.Psi.', label: 'Ust. Ilham Wahyudi, S.Psi. (BK Putra)' },
                                { value: 'Ustazah Fatimah Azzahra, S.Psi.', label: 'Ustazah Fatimah Azzahra, S.Psi. (BK Putri)' },
                                { value: 'Ilham Wahyudi, S.Psi.', label: 'Ilham Wahyudi, S.Psi. (BK Putra)' },
                                { value: 'Fatimah Azzahra, S.Psi.', label: 'Fatimah Azzahra, S.Psi. (BK Putri)' },
                                ...teachers
                                    .filter((t) => t.type.includes('BK') && !String(t.name).includes('Fatimah Azzahra'))
                                    .map((t) => ({ value: t.name, label: t.name })),
                            ]}
                        />
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>Berfungsi menangani eskalasi pelanggaran berat/SP, siswa sering alpa, &amp; bimbingan karir rombel ini.</span>
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Select
                            label="Periode Akademik"
                            required
                            value={form.period}
                            onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))}
                            options={[
                                ...periodOptions,
                                ...(form.period && !periodOptions.some((o) => o.value === form.period)
                                    ? [{ value: form.period, label: form.period }]
                                    : []),
                            ]}
                        />
                        <Input
                            label="No. SK Penetapan"
                            value={form.sk_number}
                            onChange={(e) => setForm((p) => ({ ...p, sk_number: e.target.value }))}
                            placeholder="SK/WK/2026/010"
                        />
                        <Input
                            label="Jumlah Siswa"
                            type="number"
                            min={1}
                            max={60}
                            value={form.students}
                            onChange={(e) => setForm((p) => ({ ...p, students: e.target.value }))}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Plotting
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
