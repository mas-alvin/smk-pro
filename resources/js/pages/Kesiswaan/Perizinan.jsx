import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, CheckCircle2, Clock, Eye, FileText, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Combobox, Input, Select, Textarea } from '../../components/ui';
import { addPermission, updatePermissionStatus } from '../../store/slices/kesiswaanSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

export default function KesiswaanPerizinan() {
    const dispatch = useDispatch();
    const { permissions, permissionTypes = [] } = useSelector((state) => state.kesiswaan);
    const { students = [] } = useSelector((state) => state.civitas || {});
    const { classes = [] } = useSelector((state) => state.academic || {});
    const { runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedItem, setSelectedItem] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);

    const activeTypeOptions = useMemo(() => {
        const active = permissionTypes.filter((t) => t.active);
        if (active.length > 0) {
            return active.map((t) => ({ value: t.name, label: t.name }));
        }
        return [
            { value: 'Izin Sakit (Surat Dokter / UKS)', label: 'Izin Sakit (Surat Dokter / UKS)' },
            { value: 'Izin Kepentingan Keluarga', label: 'Izin Kepentingan Keluarga' },
            { value: 'Tugas Luar / Lomba & Piket', label: 'Tugas Luar / Lomba & Piket' },
            { value: 'Dispensasi Jam KBM / Praktik', label: 'Dispensasi Jam KBM / Praktik' },
        ];
    }, [permissionTypes]);

    const studentOptions = useMemo(
        () =>
            students.map((s) => ({
                value: s.name,
                label: s.name,
                description: `${s.rombel} • Unit SMK ${s.campus}`,
            })),
        [students],
    );

    const rombelOptions = useMemo(() => {
        const list = classes.length > 0
            ? classes.map((c) => c.name)
            : ['X PPLG 1', 'XI PPLG 1', 'XII PPLG 1', 'XI PPLG 2', 'X TBS 1'];
        return Array.from(new Set(list)).map((name) => ({ value: name, label: name }));
    }, [classes]);

    const [form, setForm] = useState({
        student_name: students[0]?.name || 'Randi Pangalila Putra',
        class: students[0]?.rombel || 'XII PPLG 1',
        type_label: activeTypeOptions[0]?.value || 'Izin Sakit (Surat Dokter / UKS)',
        start_date: '02 Des 2026',
        end_date: '03 Des 2026',
        reason: '',
        free_gate: true,
    });

    const filteredData = useMemo(
        () => permissions.filter((p) => statusFilter === 'all' || p.status === statusFilter),
        [permissions, statusFilter],
    );

    const approvedCount = permissions.filter((p) => p.status === 'APPROVED').length;
    const pendingCount = permissions.filter((p) => p.status === 'SUBMITTED').length;
    const dutyCount = permissions.filter((p) => p.type === 'TUGAS_LUAR' || p.type === 'LOMBA/KEGIATAN').length;

    const handleCreatePermission = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanName = sanitizeText(form.student_name, { maxLength: 120 });
            const cleanReason = sanitizeText(form.reason, { maxLength: 280 });
            if (!cleanName || !cleanReason) {
                toast.error('Nama siswa dan alasan izin wajib diisi.');
                return;
            }
            const matchedStudent = students.find((s) => s.name === cleanName);
            const campus = matchedStudent?.campus || (form.class.includes('TB') || cleanName.includes('Salsa') || cleanName.includes('Aisyah') ? 'Putri' : 'Putra');
            const newEntry = {
                id: `PRZ-${Date.now().toString().slice(-4)}`,
                student_name: cleanName,
                class: matchedStudent?.rombel || form.class,
                campus,
                type: form.type_label.includes('Tugas Luar') ? 'TUGAS_LUAR' : form.type_label.includes('Sakit') ? 'SAKIT' : 'IZIN',
                type_label: form.type_label,
                start_date: sanitizeText(form.start_date, { maxLength: 40 }),
                end_date: sanitizeText(form.end_date, { maxLength: 40 }),
                reason: cleanReason,
                attendance_impact: form.free_gate ? 'Bebas Alpa RFID & Sinkron Mapel' : 'Wajib Lapor Wali Kelas',
                status: 'SUBMITTED',
            };
            dispatch(addPermission(newEntry));
            toast.success(`Pengajuan izin untuk ${cleanName} berhasil ditambahkan.`);
            setShowAddModal(false);
            setForm((p) => ({ ...p, reason: '' }));
        });
    };

    const handleDecision = (status) => {
        if (!selectedItem) return;
        runLocked(() => {
            dispatch(
                updatePermissionStatus({
                    id: selectedItem.id,
                    status,
                    impact: status === 'APPROVED' ? 'Bebas Alpa RFID & Sinkron Mapel' : 'Ditolak (Alpa jika tidak hadir)',
                }),
            );
            if (status === 'APPROVED') {
                toast.success(`Izin ${selectedItem.student_name} disetujui dan disinkronkan ke RFID.`);
            } else {
                toast.error(`Pengajuan izin ${selectedItem.student_name} ditolak.`);
            }
            setSelectedItem(null);
        });
    };

    const columns = useMemo(
        () => [
            { header: 'Kode Izin', accessorKey: 'id', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.class} &bull; Unit SMK {row.original.campus}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Jenis & Waktu',
                accessorKey: 'type_label',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-800">{row.original.type_label}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.start_date} &ndash; {row.original.end_date}
                        </div>
                    </div>
                ),
            },
            { header: 'Dampak Presensi', accessorKey: 'attendance_impact', cell: ({ getValue }) => <span className="text-[11px] font-medium text-emerald-700">{getValue()}</span> },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'APPROVED' ? 'emerald' : getValue() === 'REJECTED' ? 'rose' : 'amber'} dot>
                        {getValue() === 'APPROVED' ? 'Disetujui' : getValue() === 'REJECTED' ? 'Ditolak' : 'Menunggu'}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => setSelectedItem(row.original)}>
                        Detail
                    </Button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Perizinan"
            breadcrumb={[{ label: 'Manajemen Perizinan', href: '/kesiswaan/perizinan' }, { label: 'Perizinan' }]}
        >
            <PageHeader
                variant="list"
                icon={FileText}
                title="Manajemen Perizinan Siswa"
                description="Pengajuan sakit, izin keluarga, tugas luar, serta dispensasi tap gerbang yang otomatis tersinkron ke absensi mapel."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENGAJUAN" value={permissions.length} unit="Izin" subtitle="Semester berjalan" color="blue" icon={FileText} />
                <StatCard title="DISETUJUI" value={approvedCount} unit="Izin" subtitle="Bebas Alpa RFID & Mapel" color="emerald" icon={CheckCircle2} />
                <StatCard title="MENUNGGU APPROVAL" value={pendingCount} unit="Pengajuan" subtitle="Perlu verifikasi wali/kesiswaan" color="orange" icon={Clock} />
                <StatCard title="TUGAS LUAR AKTIF" value={dutyCount} unit="Siswa" subtitle="Lomba & Piket Lapangan" color="purple" icon={Briefcase} />
            </div>

            <DataTable
                title="Daftar Pengajuan Izin & Tugas Luar"
                subtitle="Tambahkan pengajuan izin baru atau verifikasi izin yang masuk agar tersinkron ke gerbang RFID."
                countLabel="Pengajuan"
                searchPlaceholder="Cari nama siswa, kode izin, alasan..."
                data={filteredData}
                columns={columns}
                exportFilename="perizinan-siswa.csv"
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'APPROVED', label: 'Disetujui' },
                            { value: 'SUBMITTED', label: 'Menunggu' },
                            { value: 'REJECTED', label: 'Ditolak' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowAddModal(true)}>
                        + Tambah Perizinan
                    </Button>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <Modal
                open={showAddModal}
                onClose={() => setShowAddModal(false)}
                title="Tambah Pengajuan Perizinan Siswa"
                subtitle="Catat izin sakit, urusan keluarga, atau tugas luar agar otomatis terbaca pada absensi mapel & gate."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleCreatePermission} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={studentOptions}
                        value={form.student_name}
                        onChange={(val) => {
                            const found = students.find((s) => s.name === val);
                            setForm((p) => ({
                                ...p,
                                student_name: val,
                                class: found?.rombel || p.class,
                            }));
                        }}
                        placeholder="Cari nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kelas / Rombel"
                            value={form.class}
                            onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}
                            options={rombelOptions}
                        />
                        <Select
                            label="Jenis Perizinan"
                            value={form.type_label}
                            onChange={(e) => {
                                const selectedType = permissionTypes.find((t) => t.name === e.target.value);
                                setForm((p) => ({
                                    ...p,
                                    type_label: e.target.value,
                                    free_gate: selectedType ? selectedType.free_gate : p.free_gate,
                                }));
                            }}
                            options={activeTypeOptions}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="Tanggal Mulai" value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} />
                        <Input label="Tanggal Selesai" value={form.end_date} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} />
                    </div>
                    <Textarea
                        label="Alasan / Keterangan Izin"
                        required
                        value={form.reason}
                        onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                        placeholder="Contoh: Sakit demam dengan surat keterangan istirahat 2 hari..."
                    />
                    <div className="p-2.5 rounded-sm bg-slate-50 border border-slate-200">
                        <Checkbox
                            label="Bebas Alpa Tap Gerbang & Sinkron Otomatis ke Absensi Mapel"
                            checked={form.free_gate}
                            onChange={(e) => setForm((p) => ({ ...p, free_gate: e.target.checked }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowAddModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Pengajuan Izin
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(selectedItem)}
                onClose={() => setSelectedItem(null)}
                title="Detail & Persetujuan Izin"
                subtitle={selectedItem ? `${selectedItem.student_name} (${selectedItem.class})` : ''}
            >
                <div className="space-y-3.5">
                    <div className="p-3 rounded-sm bg-slate-50 border border-slate-200 space-y-1 text-xs">
                        <p className="font-semibold text-slate-800">{selectedItem?.type_label}</p>
                        <p className="text-slate-600">{selectedItem?.reason}</p>
                        <p className="text-[11px] font-mono text-slate-400">
                            {selectedItem?.start_date} &ndash; {selectedItem?.end_date}
                        </p>
                    </div>
                    <Checkbox
                        label="Sinkronkan ke Bebas Tap Gerbang & Absensi Mapel selama masa izin"
                        defaultChecked
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="danger" size="sm" onClick={() => handleDecision('REJECTED')}>
                            Tolak
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => handleDecision('APPROVED')}>
                            Setujui Izin
                        </Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
