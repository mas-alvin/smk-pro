import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, FileCheck2, FileText, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Input, Select, Switch, Textarea } from '../../components/ui';
import {
    addPermissionType,
    removePermissionType,
    togglePermissionTypeStatus,
} from '../../store/slices/kesiswaanSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

const IMPACT_OPTIONS = [
    { value: 'Tidak Alpa (SICK)', label: 'Tidak Alpa (SICK)' },
    { value: 'Izin Resmi (EXCUSED)', label: 'Izin Resmi (EXCUSED)' },
    { value: 'Dikecualikan (OFFICIAL_DUTY)', label: 'Dikecualikan (OFFICIAL_DUTY)' },
    { value: 'Dispensasi Kelas (EXCUSED)', label: 'Dispensasi Kelas (EXCUSED)' },
];

export default function KesiswaanPerizinanJenis() {
    const dispatch = useDispatch();
    const { permissionTypes = [] } = useSelector((state) => state.kesiswaan || {});
    const { runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        code: '',
        name: '',
        attendance_impact: 'Izin Resmi (EXCUSED)',
        approver_role: 'Wali Kelas & Guru BK',
        description: '',
        requires_attachment: true,
        free_gate: true,
    });

    const filteredTypes = useMemo(
        () =>
            permissionTypes.filter((item) => {
                if (statusFilter === 'active') return item.active;
                if (statusFilter === 'inactive') return !item.active;
                return true;
            }),
        [permissionTypes, statusFilter],
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanCode = sanitizeText(form.code, { maxLength: 24 }).toUpperCase().replace(/\s+/g, '_');
            const cleanName = sanitizeText(form.name, { maxLength: 100 });
            if (!cleanCode || !cleanName) {
                toast.error('Kode dan nama jenis perizinan wajib diisi.');
                return;
            }
            dispatch(
                addPermissionType({
                    id: `TYP-${Date.now().toString().slice(-4)}`,
                    code: cleanCode,
                    name: cleanName,
                    attendance_impact: form.attendance_impact,
                    approver_role: sanitizeText(form.approver_role, { maxLength: 80 }) || 'Wali Kelas & Guru BK',
                    description: sanitizeText(form.description, { maxLength: 220 }) || 'Jenis izin resmi siswa SMK.',
                    requires_attachment: form.requires_attachment,
                    free_gate: form.free_gate,
                    active: true,
                }),
            );
            toast.success(`Jenis perizinan "${cleanName}" berhasil ditambahkan.`);
            setShowModal(false);
            setForm({
                code: '',
                name: '',
                attendance_impact: 'Izin Resmi (EXCUSED)',
                approver_role: 'Wali Kelas & Guru BK',
                description: '',
                requires_attachment: true,
                free_gate: true,
            });
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode & Jenis Perizinan',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-slate-100 border border-slate-200 text-slate-700">
                                {row.original.code}
                            </span>
                            <span className="font-semibold text-slate-900">{row.original.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.description}</p>
                    </div>
                ),
            },
            {
                header: 'Dampak Kehadiran & Gerbang',
                accessorKey: 'attendance_impact',
                cell: ({ row }) => (
                    <div className="space-y-1">
                        <Badge tone="blue" className="rounded-sm">{row.original.attendance_impact}</Badge>
                        <p className="text-[10px] text-slate-500">
                            {row.original.free_gate ? 'Otomatis Bebas Tap Gerbang' : 'Wajib Lapor Gerbang Manual'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Verifikator & Syarat Surat',
                accessorKey: 'approver_role',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-semibold text-slate-800">{row.original.approver_role}</p>
                        <p className="text-[11px] text-slate-500">
                            {row.original.requires_attachment ? 'Wajib lampiran surat/bukti' : 'Tanpa lampiran wajib'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'active',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <Switch
                            checked={row.original.active}
                            onChange={() => {
                                dispatch(togglePermissionTypeStatus(row.original.id));
                                toast.info(`Status "${row.original.name}" diperbarui.`);
                            }}
                        />
                        <span className={`text-[11px] font-semibold ${row.original.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {row.original.active ? 'Aktif' : 'Nonaktif'}
                        </span>
                    </div>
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
                            dispatch(removePermissionType(row.original.id));
                            toast.info(`Jenis perizinan "${row.original.name}" dihapus.`);
                        }}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [dispatch],
    );

    const activeCount = permissionTypes.filter((t) => t.active).length;
    const freeGateCount = permissionTypes.filter((t) => t.free_gate).length;
    const attachmentCount = permissionTypes.filter((t) => t.requires_attachment).length;

    return (
        <AppLayout
            title="Jenis Perizinan"
            breadcrumb={[{ label: 'Manajemen Perizinan', href: '/kesiswaan/perizinan' }, { label: 'Jenis Perizinan' }]}
        >
            <PageHeader
                variant="list"
                icon={FileCheck2}
                title="Master Jenis Perizinan"
                description="Konfigurasi kategori izin siswa, kewajiban surat bukti, pejabat verifikator, serta dampaknya terhadap status absensi gerbang dan mapel."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL JENIS IZIN" value={permissionTypes.length} unit="Kategori" subtitle="Master Perizinan Aktif" color="blue" icon={FileText} />
                <StatCard title="KATEGORI AKTIF" value={activeCount} unit="Jenis" subtitle="Tersedia di form pengajuan" color="emerald" icon={CheckCircle2} />
                <StatCard title="SINKRON BEBAS GERBANG" value={freeGateCount} unit="Jenis" subtitle="Bebas alpa tap RFID otomatis" color="purple" icon={ShieldCheck} />
                <StatCard title="WAJIB LAMPIRAN SURAT" value={attachmentCount} unit="Jenis" subtitle="Verifikasi dokumen pendukung" color="orange" icon={FileCheck2} />
            </div>

            <DataTable
                title="Daftar Jenis & Aturan Perizinan"
                subtitle="Jenis izin aktif langsung tampil di formulir pengajuan halaman Perizinan."
                searchPlaceholder="Cari kode, nama jenis, verifikator..."
                data={filteredTypes}
                columns={columns}
                exportFilename="master-jenis-perizinan.csv"
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'active', label: 'Aktif Saja' },
                            { value: 'inactive', label: 'Nonaktif' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Jenis Perizinan
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Tambah Jenis Perizinan Baru"
                subtitle="Aturan akan langsung tersedia pada dropdown Pengajuan Perizinan."
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Kode Jenis Izin"
                            required
                            value={form.code}
                            onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                            placeholder="Contoh: PKL_INDUSTRI"
                        />
                        <Input
                            label="Nama Jenis Perizinan"
                            required
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            placeholder="Contoh: Izin Kunjungan Industri"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Dampak Presensi"
                            value={form.attendance_impact}
                            onChange={(e) => setForm((p) => ({ ...p, attendance_impact: e.target.value }))}
                            options={IMPACT_OPTIONS}
                        />
                        <Input
                            label="Pejabat Verifikator"
                            value={form.approver_role}
                            onChange={(e) => setForm((p) => ({ ...p, approver_role: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Deskripsi & Ketentuan"
                        rows={2}
                        value={form.description}
                        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Penjelasan syarat dan cakupan izin..."
                    />
                    <div className="space-y-2 p-3 rounded-sm bg-slate-50 border border-slate-200">
                        <Checkbox
                            label="Wajib melampirkan surat keterangan / dokumen pendukung"
                            checked={form.requires_attachment}
                            onChange={(e) => setForm((p) => ({ ...p, requires_attachment: e.target.checked }))}
                        />
                        <Checkbox
                            label="Otomatis Bebas Tap Gerbang & Sinkron Absensi Mapel"
                            checked={form.free_gate}
                            onChange={(e) => setForm((p) => ({ ...p, free_gate: e.target.checked }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Jenis Perizinan
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
