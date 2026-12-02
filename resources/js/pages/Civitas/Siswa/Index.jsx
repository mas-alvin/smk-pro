import React, { useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { Camera, Edit3, Eye, IdCard, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Tabs } from '../../../components/ui';
import { addStudent, removeStudent, updateStudent } from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeCode, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

const ROMBEL_OPTIONS = [
    { value: 'X RPL 1', label: 'X RPL 1', description: 'Rekayasa Perangkat Lunak' },
    { value: 'XI RPL 1', label: 'XI RPL 1', description: 'Rekayasa Perangkat Lunak' },
    { value: 'XII RPL 1', label: 'XII RPL 1', description: 'Rekayasa Perangkat Lunak' },
    { value: 'X TKJ 1', label: 'X TKJ 1', description: 'Teknik Komputer & Jaringan' },
    { value: 'XI TKJ 2', label: 'XI TKJ 2', description: 'Teknik Komputer & Jaringan' },
    { value: 'XI TB 1', label: 'XI TB 1', description: 'Tata Busana' },
];

const MAJOR_MAP = {
    RPL: 'Rekayasa Perangkat Lunak (RPL)',
    TKJ: 'Teknik Komputer & Jaringan (TKJ)',
    TB: 'Tata Busana (TB)',
    DKV: 'Desain Komunikasi Visual (DKV)',
    AKL: 'Akuntansi & Keuangan Lembaga (AKL)',
};

function inferMajor(rombel = '') {
    const found = Object.keys(MAJOR_MAP).find((key) => String(rombel).toUpperCase().includes(key));
    return found ? MAJOR_MAP[found] : 'Rekayasa Perangkat Lunak (RPL)';
}

function createEmptyStudentForm() {
    return {
        name: '',
        nis: '',
        nisn: '',
        gender: 'L',
        campus: 'Putra',
        birth_place: '',
        birth_date: '',
        religion: 'Islam',
        phone: '',
        address: '',
        guardian_name: '',
        guardian_relation: 'Ayah Kandung',
        guardian_job: '',
        guardian_phone: '',
        rombel: 'X RPL 1',
        major: 'Rekayasa Perangkat Lunak (RPL)',
        entry_year: '2026 / 2027',
        homeroom_teacher: 'Ahmad Fauzi, S.Kom., M.T.',
        rfid_uid: '',
        sso_account: '',
        status: 'Aktif',
        photo: null,
    };
}

export default function CivitasSiswaIndex() {
    const dispatch = useDispatch();
    const { institution } = usePage().props;
    const { stats, students: studentList } = useSelector((state) => state.civitas);
    const { runLocked } = useActionLock();
    const terms = institution?.terms || {};
    const labelStudent = terms.student || 'Siswa';

    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formTab, setFormTab] = useState('personal');
    const [formData, setFormData] = useState(createEmptyStudentForm);
    const fileInputRef = useRef(null);

    const filteredStudents = useMemo(
        () =>
            studentList.filter((s) => {
                if (campusFilter !== 'all' && s.campus !== campusFilter) return false;
                if (statusFilter !== 'all' && s.status !== statusFilter) return false;
                return true;
            }),
        [studentList, campusFilter, statusFilter],
    );

    const openCreateModal = () => {
        setEditingId(null);
        setFormTab('personal');
        setFormData(createEmptyStudentForm());
        setShowModal(true);
    };

    const openEditModal = (student) => {
        setEditingId(student.id);
        setFormTab('personal');
        setFormData({
            ...createEmptyStudentForm(),
            ...student,
            major: student.major || inferMajor(student.rombel),
        });
        setShowModal(true);
    };

    const handleDeleteStudent = (student) => {
        runLocked(() => {
            dispatch(removeStudent(student.id));
            toast.warning(`Data ${labelStudent.toLowerCase()} "${student.name}" dihapus dari daftar aktif.`);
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
            const cleanNis = sanitizeCode(formData.nis, 24);
            if (!cleanName || !cleanNis) {
                setFormTab('personal');
                toast.error('Nama lengkap dan NIS wajib diisi.');
                return;
            }

            const autoSso =
                sanitizeText(formData.sso_account, 120) ||
                `${cleanName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '.')
                    .replace(/^\.+|\.+$/g, '')}@almujtama.sch.id`;

            const sanitizedPayload = {
                ...formData,
                name: cleanName,
                nis: cleanNis,
                nisn: sanitizeCode(formData.nisn, 24),
                rfid_uid: sanitizeCode(formData.rfid_uid, 24),
                address: sanitizeText(formData.address, 255),
                guardian_name: sanitizeText(formData.guardian_name, 120),
                sso_account: autoSso,
            };

            if (editingId) {
                dispatch(
                    updateStudent({
                        id: editingId,
                        changes: {
                            ...sanitizedPayload,
                            rfid_uid: sanitizedPayload.rfid_uid || 'BELUM-TAUT',
                        },
                    }),
                );
                toast.success(`Data ${labelStudent.toLowerCase()} "${cleanName}" berhasil diperbarui.`);
            } else {
                const newRecord = {
                    ...sanitizedPayload,
                    id: `sis-${Date.now()}`,
                    nisn: sanitizedPayload.nisn || `009${Math.floor(1000000 + Math.random() * 8999999)}`,
                    rfid_uid: sanitizedPayload.rfid_uid || 'BELUM-TAUT',
                };
                dispatch(addStudent(newRecord));
                toast.success(`${labelStudent} baru "${cleanName}" beserta biodata lengkap berhasil ditambahkan.`);
            }

            setShowModal(false);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: `Identitas ${labelStudent}`,
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {row.original.photo ? (
                                <img src={row.original.photo} alt={row.original.name} className="w-full h-full object-cover" />
                            ) : (
                                row.original.name?.charAt(0) || 'S'
                            )}
                        </div>
                        <div>
                            <Link href={`/civitas/siswa/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                {row.original.name}
                            </Link>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                <span className="font-mono">NISN: {row.original.nisn || '-'}</span>
                                <span className="text-slate-300">&bull;</span>
                                <span className="font-mono text-slate-400">NIS: {row.original.nis}</span>
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Rombongan Belajar (Rombel)',
                accessorKey: 'rombel',
                cell: ({ getValue }) => (
                    <div>
                        <Badge tone="emerald" className="rounded-sm">
                            {getValue()}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-1">{inferMajor(getValue())}</p>
                    </div>
                ),
            },
            {
                header: 'Putra / Putri',
                accessorKey: 'campus',
                cell: ({ getValue }) => (
                    <div>
                        <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>
                            {getValue()}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-1">Unit SMK {getValue()}</p>
                    </div>
                ),
            },
            {
                header: 'Kartu RFID',
                accessorKey: 'rfid_uid',
                cell: ({ getValue }) => (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700">
                        <span className={`w-1.5 h-1.5 rounded-full ${getValue() && getValue() !== 'BELUM-TAUT' ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                        {getValue() || 'BELUM-TAUT'}
                    </span>
                ),
            },
            {
                header: 'Status Siswa',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Aktif' ? 'emerald' : 'amber'} dot>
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
                            href={`/civitas/siswa/${row.original.id}`}
                            title="Lihat Profil Lengkap"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                            type="button"
                            title="Edit Data"
                            onClick={() => openEditModal(row.original)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            title="Hapus Data Siswa"
                            onClick={() => handleDeleteStudent(row.original)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [labelStudent],
    );

    return (
        <AppLayout
            title={terms.student_directory || 'Data Siswa'}
            breadcrumb={[
                { label: `Manajemen ${labelStudent}`, href: '/civitas/siswa' },
                { label: `Data ${labelStudent}` },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Users}
                title={terms.student_directory || 'Direktori Siswa'}
                description={`Data induk ${labelStudent.toLowerCase()}, penempatan rombel, pembagian unit SMK putra/putri, dan pemetaan kartu RFID.`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title={`TOTAL ${labelStudent.toUpperCase()}`} value={stats.total_siswa ?? studentList.length} unit={labelStudent} subtitle="Putra & Putri Aktif" color="blue" icon={Users} />
                <StatCard title={`${labelStudent.toUpperCase()} PUTRA`} value={stats.siswa_putra ?? 312} unit={labelStudent} subtitle="Komplek Unit SMK Putra" color="emerald" icon={UserCheck} />
                <StatCard title={`${labelStudent.toUpperCase()} PUTRI`} value={stats.siswa_putri ?? 230} unit={labelStudent} subtitle="Komplek Unit SMK Putri" color="orange" icon={UserCheck} />
                <StatCard title="KARTU RFID AKTIF" value={stats.rfid_terdaftar ?? 538} unit="Kartu" subtitle={`Cakupan ${stats.rfid_coverage ?? '99.2%'}`} color="purple" icon={IdCard} />
            </div>

            <DataTable
                title={`Buku Induk ${labelStudent} Terpadu`}
                subtitle="Klik baris nama atau ikon mata untuk membuka halaman profil 360° siswa."
                countLabel={labelStudent}
                searchPlaceholder="Cari nama siswa, NISN, NIS, kelas, atau RFID..."
                data={filteredStudents}
                columns={columns}
                exportFilename="direktori-siswa.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'Aktif', label: 'Aktif' },
                                { value: 'Non-Aktif', label: 'Non-Aktif' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah {labelStudent}
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setStatusFilter('all');
                }}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? `Edit Data ${labelStudent} Lengkap` : `Tambah Data ${labelStudent} Baru`}
                maxWidth="max-w-3xl"
            >
                <form onSubmit={handleSubmitForm} className="space-y-4">
                    <Tabs
                        activeTab={formTab}
                        onChange={setFormTab}
                        bodyClassName="p-4"
                        tabs={[
                            { id: 'personal', label: 'Identitas Pribadi' },
                            { id: 'guardian', label: 'Orang Tua / Wali' },
                            { id: 'academic', label: 'Akademik, RFID & SSO' },
                        ]}
                    >
                        {formTab === 'personal' ? (
                            <div className="space-y-3.5">
                                <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
                                    <div className="w-16 h-16 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                        {formData.photo ? (
                                            <img src={formData.photo} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-lg font-bold text-slate-400">{formData.name?.charAt(0) || 'S'}</span>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Foto Profil Siswa</p>
                                        <p className="text-[11px] text-slate-500 mt-0.5">Ditampilkan pada kartu profil &amp; identifikasi tap gerbang.</p>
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
                                    label={`Nama Lengkap ${labelStudent}`}
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                                    placeholder="Contoh: Aditya Bagus Saputra"
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="NIS"
                                        required
                                        value={formData.nis}
                                        onChange={(e) => setFormData((p) => ({ ...p, nis: e.target.value }))}
                                        placeholder="2026001"
                                    />
                                    <Input
                                        label="NISN"
                                        required
                                        value={formData.nisn}
                                        onChange={(e) => setFormData((p) => ({ ...p, nisn: e.target.value }))}
                                        placeholder="0091234567"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <Select
                                        label="Jenis Kelamin"
                                        value={formData.gender}
                                        onChange={(e) => {
                                            const gender = e.target.value;
                                            setFormData((p) => ({
                                                ...p,
                                                gender,
                                                campus: gender === 'P' ? 'Putri' : 'Putra',
                                            }));
                                        }}
                                        options={[
                                            { value: 'L', label: 'Laki-laki' },
                                            { value: 'P', label: 'Perempuan' },
                                        ]}
                                    />
                                    <Select
                                        label="Unit SMK"
                                        value={formData.campus}
                                        onChange={(e) => setFormData((p) => ({ ...p, campus: e.target.value }))}
                                        options={[
                                            { value: 'Putra', label: 'Putra' },
                                            { value: 'Putri', label: 'Putri' },
                                        ]}
                                    />
                                    <Input
                                        label="Agama"
                                        value={formData.religion}
                                        onChange={(e) => setFormData((p) => ({ ...p, religion: e.target.value }))}
                                        placeholder="Islam"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <Input
                                        label="Tempat Lahir"
                                        value={formData.birth_place}
                                        onChange={(e) => setFormData((p) => ({ ...p, birth_place: e.target.value }))}
                                        placeholder="Pamekasan, Jawa Timur"
                                    />
                                    <Input
                                        label="Tanggal Lahir"
                                        value={formData.birth_date}
                                        onChange={(e) => setFormData((p) => ({ ...p, birth_date: e.target.value }))}
                                        placeholder="14 Agustus 2009"
                                    />
                                    <Input
                                        label="No. HP / WA Siswa"
                                        value={formData.phone}
                                        onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                                        placeholder="0852-3344-5566"
                                    />
                                </div>

                                <Input
                                    label="Alamat Lengkap"
                                    value={formData.address}
                                    onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                                    placeholder="Jl. Raya Pegantenan Km. 6, Kec. Pegantenan, Kab. Pamekasan"
                                />
                            </div>
                        ) : null}

                        {formTab === 'guardian' ? (
                            <div className="space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="Nama Orang Tua / Wali Utama"
                                        value={formData.guardian_name}
                                        onChange={(e) => setFormData((p) => ({ ...p, guardian_name: e.target.value }))}
                                        placeholder="H. Abdul Karim"
                                    />
                                    <Select
                                        label="Hubungan Keluarga"
                                        value={formData.guardian_relation}
                                        onChange={(e) => setFormData((p) => ({ ...p, guardian_relation: e.target.value }))}
                                        options={[
                                            { value: 'Ayah Kandung', label: 'Ayah Kandung' },
                                            { value: 'Ibu Kandung', label: 'Ibu Kandung' },
                                            { value: 'Wali / Saudara', label: 'Wali / Saudara' },
                                        ]}
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="Pekerjaan Wali"
                                        value={formData.guardian_job}
                                        onChange={(e) => setFormData((p) => ({ ...p, guardian_job: e.target.value }))}
                                        placeholder="Wiraswasta"
                                    />
                                    <Input
                                        label="WhatsApp Notifikasi Wali"
                                        value={formData.guardian_phone}
                                        onChange={(e) => setFormData((p) => ({ ...p, guardian_phone: e.target.value }))}
                                        placeholder="0812-3456-7890"
                                        hint="Digunakan untuk notifikasi tap masuk/pulang & izin otomatis."
                                    />
                                </div>
                            </div>
                        ) : null}

                        {formTab === 'academic' ? (
                            <div className="space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Combobox
                                        label="Rombongan Belajar (Rombel)"
                                        value={formData.rombel}
                                        onChange={(val) =>
                                            setFormData((p) => ({
                                                ...p,
                                                rombel: val,
                                                major: inferMajor(val),
                                            }))
                                        }
                                        options={ROMBEL_OPTIONS}
                                    />
                                    <Input
                                        label="Kompetensi Keahlian (Jurusan)"
                                        value={formData.major}
                                        onChange={(e) => setFormData((p) => ({ ...p, major: e.target.value }))}
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <Input
                                        label="Tahun Masuk"
                                        value={formData.entry_year}
                                        onChange={(e) => setFormData((p) => ({ ...p, entry_year: e.target.value }))}
                                        placeholder="2026 / 2027"
                                    />
                                    <Input
                                        label="Wali Kelas"
                                        value={formData.homeroom_teacher}
                                        onChange={(e) => setFormData((p) => ({ ...p, homeroom_teacher: e.target.value }))}
                                    />
                                    <Select
                                        label="Status Siswa"
                                        value={formData.status}
                                        onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                                        options={[
                                            { value: 'Aktif', label: 'Aktif' },
                                            { value: 'Non-Aktif', label: 'Non-Aktif' },
                                        ]}
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input
                                        label="UID Kartu RFID"
                                        value={formData.rfid_uid}
                                        onChange={(e) => setFormData((p) => ({ ...p, rfid_uid: e.target.value.toUpperCase() }))}
                                        placeholder="E2:80:68:5A (opsional)"
                                        hint="Kosongkan bila kartu RFID belum ditautkan."
                                    />
                                    <Input
                                        label="Akun SSO Portal"
                                        value={formData.sso_account}
                                        onChange={(e) => setFormData((p) => ({ ...p, sso_account: e.target.value }))}
                                        placeholder="Otomatis dari nama siswa"
                                    />
                                </div>
                            </div>
                        ) : null}
                    </Tabs>

                    <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
                        <span className="text-[11px] text-slate-500">
                            Seluruh isian disinkronkan dengan halaman Detail 360° Siswa.
                        </span>
                        <div className="flex items-center gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm">
                                {editingId ? 'Simpan Perubahan' : `Simpan Data ${labelStudent}`}
                            </Button>
                        </div>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
