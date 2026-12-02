import React, { useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, BookOpen, Camera, Edit3, Eye, GitBranch, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Input, Select, Tabs } from '../../../components/ui';
import { addTeacher, removeTeacher, updateTeacher } from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeCode, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

function createEmptyTeacherForm() {
    return {
        name: '',
        nip: '',
        niy: '',
        gender: 'L',
        homebase: 'SMK Putra',
        type: 'Guru Produktif Kejuruan',
        subject: '',
        role: '',
        phone: '',
        education: 'S1 Pendidikan / Keahlian',
        employment_status: 'Guru Tetap Yayasan (GTY)',
        join_year: '2026',
        birth_place: 'Pamekasan, Jawa Timur',
        birth_date: '',
        address: '',
        rfid_uid: '',
        sso_account: '',
        status: 'Aktif Mengajar',
        cross_campus: false,
        photo: null,
    };
}

export default function CivitasGuruIndex() {
    const dispatch = useDispatch();
    const { institution } = usePage().props;
    const { stats, teachers: teacherList } = useSelector((state) => state.civitas);
    const { runLocked } = useActionLock();
    const terms = institution?.terms || {};
    const teacherTerm = terms.teacher || 'Guru & Staf';

    const [homebaseFilter, setHomebaseFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formTab, setFormTab] = useState('personal');
    const [formData, setFormData] = useState(createEmptyTeacherForm);
    const fileInputRef = useRef(null);

    const filteredTeachers = useMemo(
        () => teacherList.filter((t) => homebaseFilter === 'all' || t.homebase === homebaseFilter),
        [teacherList, homebaseFilter],
    );

    const openCreateModal = () => {
        setEditingId(null);
        setFormTab('personal');
        setFormData(createEmptyTeacherForm());
        setShowModal(true);
    };

    const openEditModal = (teacher) => {
        setEditingId(teacher.id);
        setFormTab('personal');
        setFormData({
            ...createEmptyTeacherForm(),
            ...teacher,
        });
        setShowModal(true);
    };

    const handleDeleteTeacher = (teacher) => {
        runLocked(() => {
            dispatch(removeTeacher(teacher.id));
            toast.warning(`Data ${teacher.name} dihapus dari direktori guru.`);
        });
    };

    const handlePhotoUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const validation = validateImageFile(file);
        if (!validation.valid) {
            toast.error(validation.error);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (isSafeImageDataUrl(reader.result)) {
                setFormData((prev) => ({ ...prev, photo: reader.result }));
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSubmitForm = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanName = sanitizeText(formData.name, 120);
            const cleanNiy = sanitizeCode(formData.niy, 32);
            if (!cleanName || !cleanNiy) {
                setFormTab('personal');
                toast.error('Nama lengkap dan NIY guru wajib diisi.');
                return;
            }

            const autoSso =
                sanitizeText(formData.sso_account, 120) ||
                `${cleanName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '.')
                    .replace(/^\.+|\.+$/g, '')}@almujtama.sch.id`;

            const safePayload = {
                ...formData,
                name: cleanName,
                niy: cleanNiy,
                nip: sanitizeCode(formData.nip, 32),
                subject: sanitizeText(formData.subject, 120),
                role: sanitizeText(formData.role, 120),
                address: sanitizeText(formData.address, 255),
                sso_account: autoSso,
            };

            if (editingId) {
                dispatch(updateTeacher({ id: editingId, changes: safePayload }));
                toast.success(`Data guru "${cleanName}" berhasil diperbarui.`);
            } else {
                const newRecord = {
                    ...safePayload,
                    id: `gur-${Date.now()}`,
                };
                dispatch(addTeacher(newRecord));
                toast.success(`Data guru "${cleanName}" berhasil ditambahkan.`);
            }

            setShowModal(false);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Guru & NIY/NIP',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200/70 text-[#044735] text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {row.original.photo ? (
                                <img src={row.original.photo} alt={row.original.name} className="w-full h-full object-cover" />
                            ) : (
                                row.original.name?.charAt(0) || 'G'
                            )}
                        </div>
                        <div>
                            <Link href={`/civitas/guru/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                {row.original.name}
                            </Link>
                            <p className="text-[11px] font-mono text-slate-400">
                                NIY: {row.original.niy} &bull; {row.original.nip}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Homebase',
                accessorKey: 'homebase',
                cell: ({ row }) => (
                    <div className="space-y-1">
                        <Badge tone={row.original.cross_campus ? 'purple' : 'blue'}>
                            {row.original.homebase}
                        </Badge>
                        {row.original.cross_campus ? (
                            <p className="text-[10px] text-purple-600 font-semibold">Lintas Unit Pa/Pi</p>
                        ) : null}
                    </div>
                ),
            },
            {
                header: 'Mapel Utama & Amanah',
                accessorKey: 'subject',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-800">{row.original.subject}</p>
                        <p className="text-[11px] text-slate-400">{row.original.role}</p>
                    </div>
                ),
            },
            {
                header: 'Akun SSO & Kontak',
                accessorKey: 'sso_account',
                cell: ({ row }) => (
                    <div>
                        <p className="font-mono text-xs text-slate-700">{row.original.sso_account}</p>
                        <p className="text-[11px] text-slate-400">{row.original.phone}</p>
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={String(getValue()).includes('Aktif') ? 'emerald' : 'amber'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center justify-end gap-1">
                        <Link
                            href={`/civitas/guru/${row.original.id}`}
                            title="Detail Guru"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                            type="button"
                            title="Edit Data Guru"
                            onClick={() => openEditModal(row.original)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            title="Hapus Data Guru"
                            onClick={() => handleDeleteTeacher(row.original)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [],
    );

    const vocationalCount = useMemo(
        () => teacherList.filter((t) => String(t.type).toLowerCase().includes('produktif')).length,
        [teacherList],
    );

    const waliCount = useMemo(
        () =>
            teacherList.filter((t) => {
                const role = String(t.role).toLowerCase();
                return role.includes('wali') || role.includes('konselor') || role.includes('pembina');
            }).length,
        [teacherList],
    );

    return (
        <AppLayout
            title={teacherTerm}
            breadcrumb={[
                { label: `Manajemen ${terms.teacher_label || 'Guru'}`, href: '/civitas/guru' },
                { label: `Data ${terms.teacher_label || 'Guru'}` },
            ]}
        >
            <PageHeader
                variant="list"
                icon={BookOpen}
                title={`Direktori ${teacherTerm}`}
                description="Master data pendidik, pengampu mata pelajaran produktif/normatif, serta penugasan jadwal lintas unit SMK Putra dan Putri."
            />

            {/* 4 Complete StatCards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL GURU & ASATIDZ" value={stats.total_guru ?? teacherList.length} unit="Pendidik" subtitle="Produktif, Adaptif & Asatidz" color="blue" icon={Users} />
                <StatCard title="PENUGASAN LINTAS UNIT" value={stats.guru_lintas_unit ?? 6} unit="Guru" subtitle="Mengajar di Putra & Putri" color="purple" icon={GitBranch} />
                <StatCard title="GURU KEJURUAN PRODUKTIF" value={vocationalCount} unit="Sampel Inti" subtitle="Pengampu Kompetensi RPL/TKJ/TB" color="emerald" icon={Award} />
                <StatCard title="WALI KELAS & KONSELOR BK" value={waliCount} unit="Pembina" subtitle="Pembinaan Akademik & Karakter" color="orange" icon={ShieldCheck} />
            </div>

            <DataTable
                title="Daftar Pendidik & Asatidz Terverifikasi"
                subtitle="Klik nama guru atau ikon mata untuk membuka profil kepegawaian dan jadwal mengajar."
                countLabel="Guru"
                searchPlaceholder="Cari nama guru, mapel, NIY, atau NIP..."
                data={filteredTeachers}
                columns={columns}
                exportFilename="direktori-guru.csv"
                filters={(
                    <Select
                        inlinePrefix="Homebase:"
                        size="sm"
                        value={homebaseFilter}
                        onChange={(e) => setHomebaseFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Homebase' },
                            { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                            { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                            { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah Guru
                    </Button>
                )}
                onResetFilters={() => setHomebaseFilter('all')}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Edit Data Guru & Pendidik' : 'Tambah Data Guru Baru'}
                maxWidth="max-w-3xl"
            >
                <form onSubmit={handleSubmitForm} className="space-y-4">
                    <Tabs
                        activeTab={formTab}
                        onChange={setFormTab}
                        bodyClassName="p-4"
                        tabs={[
                            { id: 'personal', label: 'Identitas & Kepegawaian' },
                            { id: 'academic', label: 'Mapel, Amanah & Unit' },
                            { id: 'access', label: 'Kontak, RFID & Akun SSO' },
                        ]}
                    >
                        {formTab === 'personal' ? (
                            <div className="space-y-3.5">
                                <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
                                    <div className="w-16 h-16 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                        {formData.photo ? (
                                            <img src={formData.photo} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-lg font-bold text-slate-400">{formData.name?.charAt(0) || 'G'}</span>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Foto Profil Pendidik</p>
                                        <p className="text-[11px] text-slate-500 mt-0.5">Digunakan pada profil direktori dan identifikasi staf.</p>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-sm hover:bg-slate-50 cursor-pointer"
                                        >
                                            <Camera className="w-3.5 h-3.5 text-slate-600" />
                                            <span>Pilih Foto</span>
                                        </button>
                                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                                    </div>
                                </div>

                                <Input
                                    label="Nama Lengkap & Gelar"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                                    placeholder="Contoh: Ahmad Fauzi, S.Kom., M.T."
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="NIY Yayasan"
                                        required
                                        value={formData.niy}
                                        onChange={(e) => setFormData((p) => ({ ...p, niy: e.target.value }))}
                                        placeholder="AM-2026-145"
                                    />
                                    <Input
                                        label="NIP / NUPTK"
                                        value={formData.nip}
                                        onChange={(e) => setFormData((p) => ({ ...p, nip: e.target.value }))}
                                        placeholder="199402102022031001"
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <Select
                                        label="Jenis Kelamin"
                                        value={formData.gender}
                                        onChange={(e) => setFormData((p) => ({ ...p, gender: e.target.value }))}
                                        options={[
                                            { value: 'L', label: 'Laki-laki' },
                                            { value: 'P', label: 'Perempuan' },
                                        ]}
                                    />
                                    <Input
                                        label="Pendidikan Terakhir"
                                        value={formData.education}
                                        onChange={(e) => setFormData((p) => ({ ...p, education: e.target.value }))}
                                    />
                                    <Select
                                        label="Status Kepegawaian"
                                        value={formData.employment_status}
                                        onChange={(e) => setFormData((p) => ({ ...p, employment_status: e.target.value }))}
                                        options={[
                                            { value: 'Guru Tetap Yayasan (GTY)', label: 'Guru Tetap Yayasan (GTY)' },
                                            { value: 'Guru Tidak Tetap (GTT)', label: 'Guru Tidak Tetap (GTT)' },
                                            { value: 'ASN DPK Kemenag', label: 'ASN DPK' },
                                        ]}
                                    />
                                </div>
                            </div>
                        ) : null}

                        {formTab === 'academic' ? (
                            <div className="space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Select
                                        label="Rumpun / Kategori Guru"
                                        value={formData.type}
                                        onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                                        options={[
                                            { value: 'Guru Produktif Kejuruan', label: 'Guru Produktif Kejuruan' },
                                            { value: 'Guru Normatif / Adaptif', label: 'Guru Normatif / Adaptif' },
                                            { value: 'Guru Muatan Khusus / Agama', label: 'Guru Muatan Khusus / Agama' },
                                            { value: 'Konselor BP / BK', label: 'Konselor BP / BK' },
                                        ]}
                                    />
                                    <Select
                                        label="Homebase Unit SMK"
                                        value={formData.homebase}
                                        onChange={(e) => setFormData((p) => ({ ...p, homebase: e.target.value }))}
                                        options={[
                                            { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                            { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                            { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                                        ]}
                                    />
                                </div>
                                <Input
                                    label="Mata Pelajaran Utama"
                                    value={formData.subject}
                                    onChange={(e) => setFormData((p) => ({ ...p, subject: e.target.value }))}
                                    placeholder="Pemrograman Web & Perangkat Bergerak"
                                />
                                <Input
                                    label="Amanah / Tugas Tambahan"
                                    value={formData.role}
                                    onChange={(e) => setFormData((p) => ({ ...p, role: e.target.value }))}
                                    placeholder="Wali Kelas XII RPL 1 & Kaprog RPL"
                                />
                                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200/80 rounded-sm">
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Izin Mengajar Lintas Unit SMK (Pa/Pi)</p>
                                        <p className="text-[11px] text-slate-500">Aktifkan bila terjadwal tap RFID di kedua unit SMK Putra & Putri.</p>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(formData.cross_campus)}
                                        onChange={(e) => setFormData((p) => ({ ...p, cross_campus: e.target.checked }))}
                                        className="accent-emerald-700 w-4 h-4 cursor-pointer"
                                    />
                                </div>
                            </div>
                        ) : null}

                        {formTab === 'access' ? (
                            <div className="space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="No. Telepon / WhatsApp"
                                        value={formData.phone}
                                        onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                                        placeholder="0812-3456-7890"
                                    />
                                    <Input
                                        label="UID Kartu RFID Guru"
                                        value={formData.rfid_uid}
                                        onChange={(e) => setFormData((p) => ({ ...p, rfid_uid: e.target.value.toUpperCase() }))}
                                        placeholder="G1:4A:90:12"
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="Akun SSO Portal"
                                        value={formData.sso_account}
                                        onChange={(e) => setFormData((p) => ({ ...p, sso_account: e.target.value }))}
                                        placeholder="Otomatis dari nama guru"
                                    />
                                    <Select
                                        label="Status Mengajar"
                                        value={formData.status}
                                        onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                                        options={[
                                            { value: 'Aktif Mengajar', label: 'Aktif Mengajar' },
                                            { value: 'Cuti / Tugas Belajar', label: 'Cuti / Tugas Belajar' },
                                            { value: 'Non-Aktif', label: 'Non-Aktif' },
                                        ]}
                                    />
                                </div>
                                <Input
                                    label="Alamat Domisili"
                                    value={formData.address}
                                    onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                                    placeholder="Kec. Pegantenan, Kab. Pamekasan"
                                />
                            </div>
                        ) : null}
                    </Tabs>

                    <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            {editingId ? 'Simpan Perubahan' : 'Simpan Data Guru'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
