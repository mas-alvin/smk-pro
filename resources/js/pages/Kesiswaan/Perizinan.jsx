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
import { updatePermissionStatus } from '../../store/slices/kesiswaanSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

const STUDENT_OPTIONS = [
    { value: 'Randi Pangalila Putra', label: 'Randi Pangalila Putra', description: 'XII RPL 1 • Putra' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'XI TKJ 2 • Putri' },
    { value: 'Muhammad Zaky Al-Faruq', label: 'Muhammad Zaky Al-Faruq', description: 'XII RPL 1 • Putra' },
    { value: 'Aisyah Putri Azzahra', label: 'Aisyah Putri Azzahra', description: 'X TB 1 • Putri' },
    { value: 'Faris Dimas Hidayatullah', label: 'Faris Dimas Hidayatullah', description: 'XI TKJ 1 • Putra' },
];

export default function KesiswaanPerizinan() {
    const dispatch = useDispatch();
    const { stats, permissions: reduxPermissions } = useSelector((state) => state.kesiswaan);
    const { runLocked } = useActionLock();
    const [permissions, setPermissions] = useState(reduxPermissions);
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedItem, setSelectedItem] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);

    const [form, setForm] = useState({
        student_name: 'Randi Pangalila Putra',
        class: 'XII RPL 1',
        type_label: 'Izin Sakit',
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

    const handleCreatePermission = (e) => {
        e.preventDefault();
        if (!form.student_name.trim() || !form.reason.trim()) {
            toast.error('Nama siswa dan alasan izin wajib diisi.');
            return;
        }
        const campus = form.class.includes('TB') || form.student_name.includes('Salsa') || form.student_name.includes('Aisyah') ? 'Putri' : 'Putra';
        const newEntry = {
            id: `IZN-${Date.now().toString().slice(-4)}`,
            student_name: form.student_name.trim(),
            class: form.class,
            campus,
            type_label: form.type_label,
            start_date: form.start_date,
            end_date: form.end_date,
            reason: form.reason.trim(),
            attendance_impact: form.free_gate ? 'Bebas Alpa RFID & Sinkron Mapel' : 'Wajib Lapor Wali Kelas',
            status: 'SUBMITTED',
        };
        setPermissions((prev) => [newEntry, ...prev]);
        toast.success(`Pengajuan izin untuk ${form.student_name} berhasil ditambahkan.`);
        setShowAddModal(false);
        setForm((p) => ({ ...p, reason: '' }));
    };

    const handleDecision = (status) => {
        if (!selectedItem) return;
        runLocked(() => {
            setPermissions((prev) =>
                prev.map((item) => (item.id === selectedItem.id ? { ...item, status } : item)),
            );
            dispatch(updatePermissionStatus({ id: selectedItem.id, status }));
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
                            {row.original.class} &bull; {row.original.campus}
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
            title={terms.permit_menu || 'E-Perizinan'}
            breadcrumb={[{ label: terms.permit_menu || 'E-Perizinan' }]}
        >
            <PageHeader
                variant="list"
                icon={FileText}
                title="E-Perizinan & Tugas Luar"
                description="Pengajuan sakit, izin keluarga, tugas luar, serta dispensasi tap gerbang yang otomatis tersinkron ke absensi mapel."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENGAJUAN" value={permissions.length || stats.total_requests || 28} unit="Izin" subtitle="Semester berjalan" color="blue" icon={FileText} />
                <StatCard title="DISETUJUI" value={approvedCount || stats.approved || 21} unit="Izin" subtitle="Bebas Alpa RFID & Mapel" color="emerald" icon={CheckCircle2} />
                <StatCard title="MENUNGGU APPROVAL" value={pendingCount || stats.pending || 5} unit="Pengajuan" subtitle="Perlu verifikasi wali/kesiswaan" color="orange" icon={Clock} />
                <StatCard title="TUGAS LUAR AKTIF" value={stats.duty_outside ?? 8} unit="Siswa" subtitle="Lomba & Piket Lapangan" color="purple" icon={Briefcase} />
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

            {/* Modal Tambah Perizinan Baru */}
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
                        options={STUDENT_OPTIONS}
                        value={form.student_name}
                        onChange={(val) => setForm((p) => ({ ...p, student_name: val }))}
                        placeholder="Cari nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kelas / Rombel"
                            value={form.class}
                            onChange={(e) => setForm((p) => ({ ...p, class: e.target.value }))}
                            options={[
                                { value: 'X RPL 1', label: 'X RPL 1' },
                                { value: 'XI RPL 1', label: 'XI RPL 1' },
                                { value: 'XII RPL 1', label: 'XII RPL 1' },
                                { value: 'XI TKJ 2', label: 'XI TKJ 2' },
                                { value: 'X TB 1', label: 'X TB 1' },
                            ]}
                        />
                        <Select
                            label="Jenis Perizinan"
                            value={form.type_label}
                            onChange={(e) => setForm((p) => ({ ...p, type_label: e.target.value }))}
                            options={[
                                { value: 'Izin Sakit', label: 'Izin Sakit (Surat Dokter/Wali)' },
                                { value: 'Izin Keluarga', label: 'Izin Kepentingan Keluarga' },
                                { value: 'Tugas Luar / Lomba', label: 'Tugas Luar / Delegasi Lomba' },
                                { value: 'Dispensasi Sekolah', label: 'Dispensasi Kegiatan Sekolah' },
                            ]}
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

            {/* Modal Detail & Persetujuan Izin */}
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
