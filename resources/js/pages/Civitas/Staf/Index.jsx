import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Edit3, Eye, IdCard, Plus, Trash2, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Badge from '../../../components/ui/Badge';
import { addStaff, removeStaff, updateStaff } from '../../../store/slices/civitasSlice';
import { sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

const INITIAL_STAFF_FORM = {
    name: '',
    position: '',
    unit: 'Tata Usaha & Administrasi',
    role: 'Staf Administrasi',
    campus: 'Kantor Pusat SMK',
    phone: '',
    rfid: '',
    status: 'Aktif',
};

export default function CivitasStafIndex() {
    const dispatch = useDispatch();
    const { stats, staffMembers } = useSelector((state) => state.civitas);
    const { runLocked } = useActionLock();

    const [showModal, setShowModal] = useState(false);
    const [detailItem, setDetailItem] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(INITIAL_STAFF_FORM);

    const openCreateModal = () => {
        setEditingId(null);
        setForm({
            ...INITIAL_STAFF_FORM,
            rfid: `ST-${String(staffMembers.length + 1).padStart(3, '0')}-X${Math.floor(1 + Math.random() * 8)}`,
        });
        setShowModal(true);
    };

    const openEditModal = (staff) => {
        setEditingId(staff.id);
        setForm({
            name: staff.name || '',
            position: staff.position || '',
            unit: staff.unit || 'Administrasi Pusat',
            role: staff.role || '',
            campus: staff.campus || 'Kantor Pusat SMK',
            phone: staff.phone || '',
            rfid: staff.rfid || '',
            status: staff.status || 'Aktif',
        });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeName = sanitizeText(form.name, { maxLength: 120 });
            const safePosition = sanitizeText(form.position, { maxLength: 120 });
            if (!safeName || !safePosition) {
                toast.error('Nama lengkap dan jabatan staf wajib diisi.');
                return;
            }

            const payload = {
                name: safeName,
                position: safePosition,
                unit: sanitizeText(form.unit, { maxLength: 100 }),
                role: sanitizeText(form.role, { maxLength: 100 }) || 'Staf Operasional',
                campus: sanitizeText(form.campus, { maxLength: 80 }),
                phone: sanitizeText(form.phone, { maxLength: 30 }) || '-',
                rfid: sanitizeCode(form.rfid, { maxLength: 30 }) || `ST-${Date.now().toString().slice(-4)}`,
                status: form.status,
            };

            if (editingId) {
                dispatch(updateStaff({ id: editingId, changes: payload }));
                toast.success(`Data staf "${safeName}" berhasil diperbarui.`);
            } else {
                dispatch(addStaff({ id: `stf-${Date.now()}`, ...payload }));
                toast.success(`Staf baru "${safeName}" berhasil ditambahkan.`);
            }
            setShowModal(false);
        });
    };

    const handleDelete = (staff) => {
        runLocked(async () => {
            dispatch(removeStaff(staff.id));
            toast.warning(`Data staf "${staff.name}" dihapus dari direktori.`);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama & Jabatan',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.position}</div>
                    </div>
                ),
            },
            { header: 'Unit Kerja', accessorKey: 'unit' },
            { header: 'Role SSO', accessorKey: 'role' },
            { header: 'Penempatan Unit', accessorKey: 'campus' },
            {
                header: 'RFID',
                accessorKey: 'rfid',
                cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue()}</span>,
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Nonaktif' ? 'rose' : 'emerald'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Aksi',
                id: 'actions',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center justify-end gap-1">
                        <button
                            type="button"
                            onClick={() => setDetailItem(row.original)}
                            title="Lihat Detail Staf"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => openEditModal(row.original)}
                            title="Edit Staf"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            title="Hapus Staf"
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

    const activeCards = useMemo(() => staffMembers.filter((s) => Boolean(s.rfid)).length, [staffMembers]);

    return (
        <AppLayout title="Pengurus & Staf" breadcrumb={[{ label: 'Pengurus & Staf' }]}>
            <PageHeader
                variant="list"
                title="Direktori Staf & Pengurus"
                description="Tenaga kependidikan non-mengajar: Tata Usaha, IT Data Center, operator presensi/Dapodik, perpustakaan, sarpras lab, serta keamanan gerbang."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard
                    title="TOTAL STAF AKTIF"
                    value={stats.total_staf ?? staffMembers.length}
                    unit="Staf"
                    subtitle="TU, IT, Operator, Perpus, Lab & Keamanan"
                    color="blue"
                    icon={Users}
                />
                <StatCard
                    title="KARTU AKSES STAF"
                    value={activeCards || staffMembers.length}
                    unit="Kartu"
                    subtitle="Terdaftar pada sistem gerbang RFID"
                    color="emerald"
                    icon={IdCard}
                />
            </div>

            <DataTable
                title="Daftar Staf & Tenaga Kependidikan"
                subtitle="Kelola data kepegawaian, hak akses SSO operasional, dan kartu presensi gerbang staf."
                searchPlaceholder="Cari nama, jabatan, unit kerja, role..."
                data={staffMembers}
                columns={columns}
                exportFilename="direktori-staf.csv"
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah Staf
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Edit Data Staf & Pengurus' : 'Tambah Staf / Pengurus Baru'}
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Input
                        label="Nama Lengkap & Gelar"
                        required
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Agus Priyono, S.Kom."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Jabatan"
                            required
                            value={form.position}
                            onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))}
                            placeholder="Operator Dapodik & Presensi"
                        />
                        <Input
                            label="Unit Kerja"
                            required
                            value={form.unit}
                            onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                            placeholder="Tata Usaha / Pusat Data"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Role SSO Aplikasi"
                            value={form.role}
                            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                            placeholder="Operator Data & RFID"
                        />
                        <Select
                            label="Penempatan Unit"
                            value={form.campus}
                            onChange={(e) => setForm((p) => ({ ...p, campus: e.target.value }))}
                            options={[
                                { value: 'Kantor Pusat SMK', label: 'Kantor Pusat SMK' },
                                { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                { value: 'Unit SMK Putra & Putri', label: 'Unit SMK Putra & Putri' },
                                { value: 'Server Room Pusat', label: 'Server Room Pusat' },
                                { value: 'Pos Gerbang Utama Putra', label: 'Pos Gerbang Utama Putra' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input
                            label="No. WhatsApp / HP"
                            value={form.phone}
                            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                            placeholder="0812-xxxx-xxxx"
                        />
                        <Input
                            label="Kode Kartu RFID"
                            value={form.rfid}
                            onChange={(e) => setForm((p) => ({ ...p, rfid: e.target.value.toUpperCase() }))}
                            placeholder="ST-007-G7"
                        />
                        <Select
                            label="Status"
                            value={form.status}
                            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                            options={[
                                { value: 'Aktif', label: 'Aktif' },
                                { value: 'Bertugas', label: 'Bertugas' },
                                { value: 'Nonaktif', label: 'Nonaktif' },
                            ]}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            {editingId ? 'Simpan Perubahan' : 'Tambah Staf'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(detailItem)}
                onClose={() => setDetailItem(null)}
                title={detailItem?.name || 'Detail Staf'}
                subtitle={detailItem?.position}
            >
                {detailItem ? (
                    <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Unit Kerja</span><span className="font-semibold text-slate-900">{detailItem.unit}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Role SSO</span><span className="font-semibold text-emerald-700">{detailItem.role}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Penempatan</span><span className="font-medium text-slate-800">{detailItem.campus}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">No. HP / WA</span><span className="font-mono text-slate-800">{detailItem.phone}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kode Kartu RFID</span><span className="font-mono font-bold text-slate-900">{detailItem.rfid}</span></div>
                        <div className="flex justify-between py-1.5"><span className="text-slate-500">Status</span><Badge tone={detailItem.status === 'Nonaktif' ? 'rose' : 'emerald'} dot>{detailItem.status}</Badge></div>
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailItem(null)}>Tutup</Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    const picked = detailItem;
                                    setDetailItem(null);
                                    openEditModal(picked);
                                }}
                            >
                                Edit Data Staf
                            </Button>
                        </div>
                    </div>
                ) : null}
            </Modal>
        </AppLayout>
    );
}
