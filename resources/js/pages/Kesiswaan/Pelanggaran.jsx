import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, CheckCircle2, Clock, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import {
    addPointRecord,
    removePointRecord,
    toggleViolationStatus,
} from '../../store/slices/academicSlice';

const STUDENT_LIST = [
    { value: 'Ahmad Raziqin', label: 'Ahmad Raziqin', description: 'X RPL 1 • Putra' },
    { value: 'Faris Dimas Hidayatullah', label: 'Faris Dimas Hidayatullah', description: 'XI TKJ 1 • Putra' },
    { value: 'Bagus Setiawan', label: 'Bagus Setiawan', description: 'XII TKJ 2 • Putra' },
    { value: 'Muhammad Ilham', label: 'Muhammad Ilham', description: 'X TKJ 1 • Putra' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'XI TKJ 2 • Putri' },
];

export default function KesiswaanPelanggaran() {
    const dispatch = useDispatch();
    const records = useSelector((state) => state.academic.pointRecords);
    const categories = useSelector((state) => state.academic.violationCategories);

    const violationRecords = useMemo(
        () => records.filter((r) => r.kind === 'PELANGGARAN'),
        [records],
    );

    const [statusFilter, setStatusFilter] = useState('all');
    const [showRecordModal, setShowRecordModal] = useState(false);
    const [form, setForm] = useState({
        student_name: 'Ahmad Raziqin',
        class_name: 'X RPL 1',
        category_id: categories[0]?.id || '',
        points: categories[0]?.default_points || 10,
        title: '',
        sanction: categories[0]?.default_sanction || '',
        handler: 'Guru BK & Kesiswaan',
    });

    const filteredRecords = useMemo(
        () => violationRecords.filter((r) => statusFilter === 'all' || r.status === statusFilter),
        [violationRecords, statusFilter],
    );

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

    const activeCasesCount = violationRecords.filter((v) => v.status !== 'Selesai Dibina').length;
    const resolvedCasesCount = violationRecords.filter((v) => v.status === 'Selesai Dibina').length;
    const totalMinusPoints = violationRecords.reduce((sum, r) => sum + (Number(r.points) || 0), 0);

    return (
        <AppLayout
            title="Log Pelanggaran Siswa"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Log Pelanggaran Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={ShieldAlert}
                title="Log Pelanggaran Siswa"
                description="Catatan pelanggaran tata tertib, status pembinaan BK/Kesiswaan, serta pemantauan sanksi siswa."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KASUS TERCATAT" value={violationRecords.length} unit="Kasus" subtitle="Semester Ganjil 2026/2027" color="orange" icon={AlertTriangle} />
                <StatCard title="DALAM PEMBINAAN" value={activeCasesCount} unit="Aktif" subtitle="Pemantauan Guru BK & Wali" color="purple" icon={Clock} />
                <StatCard title="SELESAI DIBINA" value={resolvedCasesCount} unit="Selesai" subtitle="Sanksi / Takzir Tuntas" color="emerald" icon={CheckCircle2} />
                <StatCard title="TOTAL PENGURANGAN POIN" value={`-${totalMinusPoints}`} unit="Poin" subtitle="Akumulasi Seluruh Siswa" color="blue" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Log Pelanggaran & Status Pembinaan"
                subtitle="Klik status pembinaan untuk menandai penanganan kasus sudah selesai."
                countLabel="Kasus"
                searchPlaceholder="Cari nama siswa, kategori, atau kronologi..."
                data={filteredRecords}
                columns={recordColumns}
                exportFilename="log-pelanggaran-siswa.csv"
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
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowRecordModal(true)}>
                        Catat Pelanggaran Siswa
                    </Button>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <Modal open={showRecordModal} onClose={() => setShowRecordModal(false)} title="Catat Pelanggaran & Pengurangan Poin" maxWidth="max-w-lg">
                <form onSubmit={handleCreateRecord} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Combobox
                            label="Pilih Siswa"
                            value={form.student_name}
                            onChange={(val) => setForm((p) => ({ ...p, student_name: val }))}
                            options={STUDENT_LIST}
                        />
                        <Select
                            label="Rombel"
                            value={form.class_name}
                            onChange={(e) => setForm((p) => ({ ...p, class_name: e.target.value }))}
                            options={[
                                { value: 'X RPL 1', label: 'X RPL 1' },
                                { value: 'XI TKJ 1', label: 'XI TKJ 1' },
                                { value: 'XI TKJ 2', label: 'XI TKJ 2' },
                                { value: 'XII TKJ 2', label: 'XII TKJ 2' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            label="Pengurangan Poin (-)"
                            type="number"
                            min="1"
                            max="100"
                            required
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Kronologi Pelanggaran"
                        required
                        rows={2}
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Tuliskan kejadian dan waktu pelanggaran..."
                    />
                    <Input
                        label="Tindakan Pembinaan / Sanksi"
                        value={form.sanction}
                        onChange={(e) => setForm((p) => ({ ...p, sanction: e.target.value }))}
                        placeholder="Pembinaan Guru BK / pemanggilan wali"
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowRecordModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Catatan Pelanggaran
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
