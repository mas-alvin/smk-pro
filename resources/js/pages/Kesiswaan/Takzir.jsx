import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, FileText, Plus, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import { addTakzirRecord, toggleTakzirStatus } from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

export default function KesiswaanTakzir() {
    const dispatch = useDispatch();
    const { takzirStats: stats, takzirViolations: violations } = useSelector((state) => state.kesiswaan);
    const { students = [] } = useSelector((state) => state.civitas || {});
    const { runLocked } = useActionLock();

    const [catFilter, setCatFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const studentOptions = useMemo(
        () =>
            students.map((s) => ({
                value: s.name,
                label: s.name,
                description: `${s.rombel} • Unit SMK ${s.campus}`,
            })),
        [students],
    );

    const [form, setForm] = useState({
        student_name: students[0]?.name || 'Randi Pangalila Putra',
        category: 'Ringan',
        points: 10,
        violation: '',
        sanction: 'Teguran lisan & pembinaan wali kelas',
        counselor: 'Guru BK & Kesiswaan',
    });

    const filteredData = useMemo(
        () => violations.filter((v) => catFilter === 'all' || v.category === catFilter),
        [violations, catFilter],
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(() => {
            const safeName = sanitizeText(form.student_name, { maxLength: 120 });
            const safeViolation = sanitizeText(form.violation, { maxLength: 240 });
            if (!safeName || !safeViolation) {
                toast.error('Nama siswa dan detail pelanggaran wajib diisi.');
                return;
            }
            const matched = students.find((s) => s.name === safeName);
            dispatch(
                addTakzirRecord({
                    id: `TKZ-${Date.now().toString().slice(-4)}`,
                    student_name: safeName,
                    class: matched?.rombel || 'X RPL 1',
                    campus: matched?.campus || 'Putra',
                    category: form.category,
                    points: clampNumber(form.points, { min: 1, max: 100, fallback: 10 }),
                    violation: safeViolation,
                    date: 'Hari Ini',
                    counselor: sanitizeText(form.counselor, { maxLength: 100 }) || 'Guru BK & Kesiswaan',
                    sanction: sanitizeText(form.sanction, { maxLength: 200 }) || 'Pembinaan kedisiplinan',
                    status: 'Dalam Pembinaan',
                }),
            );
            toast.warning(`Pelanggaran disiplin untuk ${safeName} dicatat ke log pembinaan.`);
            setShowModal(false);
            setForm((p) => ({ ...p, violation: '' }));
        });
    };

    const columns = useMemo(
        () => [
            { header: 'Kode Kasus', accessorKey: 'id', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.class} &bull; Unit SMK {row.original.campus}</div>
                    </div>
                ),
            },
            {
                header: 'Bentuk Pelanggaran',
                accessorKey: 'violation',
                cell: ({ row }) => (
                    <div>
                        <div>{row.original.violation}</div>
                        <div className="text-[10px] text-slate-400">{row.original.date}</div>
                    </div>
                ),
            },
            {
                header: 'Kategori & Poin',
                accessorKey: 'points',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <Badge tone="amber">{row.original.category}</Badge>
                        <span className="font-bold text-rose-600">+{row.original.points} Poin</span>
                    </div>
                ),
            },
            { header: 'Takzir / Pembinaan', accessorKey: 'sanction' },
            {
                header: 'Status (Klik Ubah)',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => {
                            dispatch(toggleTakzirStatus(row.original.id));
                            toast.info(`Status pembinaan ${row.original.student_name} diperbarui.`);
                        }}
                        className="cursor-pointer"
                    >
                        <Badge tone={row.original.status === 'Selesai Dibina' ? 'emerald' : 'rose'} dot>
                            {row.original.status}
                        </Badge>
                    </button>
                ),
            },
        ],
        [dispatch],
    );

    return (
        <AppLayout title="Log Pembinaan Takzir" breadcrumb={[{ label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' }, { label: 'Log Pembinaan Takzir' }]}>
            <PageHeader variant="list" title="Pelanggaran & Disiplin" description="Pencatatan pelanggaran tata tertib dan tindak lanjut pembinaan oleh wali kelas, guru BK, serta kesiswaan." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PELANGGARAN" value={stats.total_violations ?? violations.length} unit="Kasus" subtitle="Semester Gasal" color="blue" icon={FileText} />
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
                    <Select
                        inlinePrefix="Kategori:"
                        size="sm"
                        value={catFilter}
                        onChange={(e) => setCatFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Kategori' },
                            { value: 'Ringan', label: 'Pelanggaran Ringan' },
                            { value: 'Sedang', label: 'Pelanggaran Sedang' },
                            { value: 'Berat', label: 'Pelanggaran Berat' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Catat Pelanggaran
                    </Button>
                )}
                onResetFilters={() => setCatFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Catat Pelanggaran & Pembinaan" maxWidth="max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={studentOptions}
                        value={form.student_name}
                        onChange={(val) => setForm((p) => ({ ...p, student_name: val }))}
                        placeholder="Cari nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Tingkat Kategori"
                            value={form.category}
                            onChange={(e) => {
                                const cat = e.target.value;
                                setForm((p) => ({
                                    ...p,
                                    category: cat,
                                    points: cat === 'Berat' ? 35 : cat === 'Sedang' ? 20 : 10,
                                }));
                            }}
                            options={[
                                { value: 'Ringan', label: 'Ringan' },
                                { value: 'Sedang', label: 'Sedang' },
                                { value: 'Berat', label: 'Berat' },
                            ]}
                        />
                        <Input
                            label="Bobot Poin"
                            type="number"
                            min={1}
                            max={100}
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Kronologi / Bentuk Pelanggaran"
                        required
                        value={form.violation}
                        onChange={(e) => setForm((p) => ({ ...p, violation: e.target.value }))}
                        placeholder="Contoh: Terlambat apel pagi tanpa keterangan atau membawa gawai saat praktik..."
                    />
                    <Input
                        label="Tindakan Pembinaan / Sanksi"
                        value={form.sanction}
                        onChange={(e) => setForm((p) => ({ ...p, sanction: e.target.value }))}
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Catatan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
