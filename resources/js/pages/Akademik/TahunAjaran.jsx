import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Calendar, CalendarCheck, CheckCircle2, Layers, Plus, Sparkles } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { activateAcademicYear, addAcademicYear } from '../../store/slices/academicSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

const STATUS_TONE = {
    Aktif: 'emerald',
    Terjadwal: 'blue',
    Arsip: 'slate',
};

export default function AkademikTahunAjaran() {
    const dispatch = useDispatch();
    const { academicYears, academicStats } = useSelector((state) => state.academic);
    const { isLocked, runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        year: '2027/2028',
        semester: 'Ganjil',
        start_date: '12 Jul 2027',
        end_date: '18 Des 2027',
        classes_count: 18,
        students_count: 550,
    });

    const activeYear = useMemo(
        () => academicYears.find((y) => y.status === 'Aktif') || academicYears[0],
        [academicYears],
    );

    const filteredYears = useMemo(
        () => academicYears.filter((y) => statusFilter === 'all' || y.status === statusFilter),
        [academicYears, statusFilter],
    );

    const handleActivate = (record) => {
        runLocked(() => {
            dispatch(activateAcademicYear(record.id));
            toast.success(`Tahun Ajaran ${record.year} (${record.semester}) diaktifkan secara atomik.`);
        });
    };

    const handleCreate = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanYear = sanitizeText(form.year, 24);
            if (!cleanYear) {
                toast.error('Nama tahun ajaran wajib diisi.');
                return;
            }
            dispatch(
                addAcademicYear({
                    id: `TA-${Date.now()}`,
                    year: cleanYear,
                    semester: form.semester === 'Genap' ? 'Genap' : 'Ganjil',
                    start_date: sanitizeText(form.start_date, 40) || '12 Jul 2027',
                    end_date: sanitizeText(form.end_date, 40) || '18 Des 2027',
                    classes_count: clampNumber(form.classes_count, 1, 100, 18),
                    students_count: clampNumber(form.students_count, 1, 5000, 540),
                    status: 'Terjadwal',
                }),
            );
            toast.success(`Periode ${cleanYear} (${form.semester}) ditambahkan.`);
            setShowModal(false);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Tahun Ajaran',
                accessorKey: 'year',
                cell: ({ row }) => (
                    <div>
                        <span className="font-bold text-slate-900">{row.original.year}</span>
                        <p className="text-[11px] text-slate-400 font-mono">{row.original.id}</p>
                    </div>
                ),
            },
            {
                header: 'Semester',
                accessorKey: 'semester',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Ganjil' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            {
                header: 'Rentang Periode Efektif',
                accessorKey: 'start_date',
                cell: ({ row }) => (
                    <span className="font-mono text-xs text-slate-700">
                        {row.original.start_date} &ndash; {row.original.end_date}
                    </span>
                ),
            },
            {
                header: 'Cakupan Rombel & Siswa',
                accessorKey: 'classes_count',
                cell: ({ row }) => (
                    <span className="text-xs font-medium text-slate-700">
                        {row.original.classes_count} Rombel &bull; {row.original.students_count} Siswa
                    </span>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={STATUS_TONE[getValue()] || 'slate'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) =>
                    row.original.status === 'Aktif' ? (
                        <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Sedang Berjalan
                        </span>
                    ) : (
                        <Button
                            variant="secondary"
                            size="xs"
                            disabled={isLocked}
                            onClick={() => handleActivate(row.original)}
                        >
                            Aktifkan Periode
                        </Button>
                    ),
            },
        ],
        [isLocked],
    );

    return (
        <AppLayout
            title="Tahun Ajaran"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Tahun Ajaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Calendar}
                title="Manajemen Tahun Ajaran & Semester"
                description="Penetapan tahun ajaran aktif, pergantian semester ganjil/genap, dan arsip periode akademik sekolah."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TAHUN AJARAN AKTIF" value={activeYear?.year || '2026/2027'} subtitle={`Periode ${activeYear?.semester || 'Ganjil'}`} color="emerald" icon={CalendarCheck} />
                <StatCard title="SEMESTER BERJALAN" value={activeYear?.semester || 'Ganjil'} subtitle={`${activeYear?.start_date || '-'} – ${activeYear?.end_date || '-'}`} color="blue" icon={Sparkles} />
                <StatCard title="TOTAL PERIODE TERDATA" value={academicYears.length} unit="Periode" subtitle="Aktif, Terjadwal & Arsip" color="purple" icon={Calendar} />
                <StatCard title="ROMBEL TERSINKRON" value={academicStats.total_classes ?? 18} unit="Rombel" subtitle="Terhubung jadwal & kalender" color="orange" icon={Layers} />
            </div>

            <DataTable
                title="Daftar Periode Tahun Ajaran & Semester"
                subtitle="Hanya satu periode yang berstatus Aktif pada satu waktu (transisi atomik)."
                countLabel="Periode"
                searchPlaceholder="Cari tahun ajaran atau semester..."
                data={filteredYears}
                columns={columns}
                exportFilename="tahun-ajaran-smk.csv"
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'Aktif', label: 'Aktif' },
                            { value: 'Terjadwal', label: 'Terjadwal' },
                            { value: 'Arsip', label: 'Arsip' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Tahun Ajaran
                    </Button>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Tahun Ajaran / Semester Baru">
                <form onSubmit={handleCreate} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Tahun Ajaran"
                            required
                            value={form.year}
                            onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                            placeholder="2027/2028"
                        />
                        <Select
                            label="Semester"
                            value={form.semester}
                            onChange={(e) => setForm((p) => ({ ...p, semester: e.target.value }))}
                            options={[
                                { value: 'Ganjil', label: 'Ganjil' },
                                { value: 'Genap', label: 'Genap' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Tanggal Mulai Efektif"
                            value={form.start_date}
                            onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                        />
                        <Input
                            label="Tanggal Akhir Semester"
                            value={form.end_date}
                            onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Estimasi Jumlah Rombel"
                            type="number"
                            min="1"
                            max="100"
                            value={form.classes_count}
                            onChange={(e) => setForm((p) => ({ ...p, classes_count: e.target.value }))}
                        />
                        <Input
                            label="Estimasi Populasi Siswa"
                            type="number"
                            min="1"
                            max="5000"
                            value={form.students_count}
                            onChange={(e) => setForm((p) => ({ ...p, students_count: e.target.value }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" disabled={isLocked}>Simpan Tahun Ajaran</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
