import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Camera,
    Clock,
    Edit3,
    IdCard,
    MapPin,
    Phone,
    ShieldCheck,
    User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Input, Select, Tabs } from '../../../components/ui';
import { updateStudent } from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

export default function CivitasSiswaShow({ studentId = 'sis-001' }) {
    const dispatch = useDispatch();
    const {
        students,
        studentAttendanceSample: attendanceHistory,
        studentPointSample: pointLogs,
    } = useSelector((state) => state.civitas);
    const student = useMemo(
        () => students.find((s) => s.id === studentId) || students[0] || {},
        [students, studentId],
    );
    const { runLocked } = useActionLock();

    const [activeTab, setActiveTab] = useState('biodata');
    const [photoPreview, setPhotoPreview] = useState(student.photo || null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [profileForm, setProfileForm] = useState({
        name: student.name || '',
        nis: student.nis || '',
        nisn: student.nisn || '',
        gender: student.gender || 'L',
        campus: student.campus || 'Putra',
        birth_place: student.birth_place || '',
        birth_date: student.birth_date || '',
        religion: student.religion || 'Islam',
        phone: student.phone || '',
        address: student.address || '',
        guardian_name: student.guardian_name || '',
        guardian_relation: student.guardian_relation || 'Ayah Kandung',
        guardian_job: student.guardian_job || '',
        guardian_phone: student.guardian_phone || '',
        rombel: student.rombel || '',
        major: student.major || '',
        homeroom_teacher: student.homeroom_teacher || '',
        entry_year: student.entry_year || '',
        rfid_uid: student.rfid_uid || '',
        sso_account: student.sso_account || '',
    });
    const fileInputRef = useRef(null);

    useEffect(() => {
        setPhotoPreview(student.photo || null);
    }, [student.id, student.photo]);

    const studentData = student;

    const initials = useMemo(() => {
        const parts = String(studentData.name || 'Siswa').trim().split(/\s+/);
        return parts
            .slice(0, 2)
            .map((p) => p.charAt(0).toUpperCase())
            .join('');
    }, [studentData.name]);

    const handlePhotoChange = (e) => {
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
                setPhotoPreview(reader.result);
                dispatch(updateStudent({ id: studentData.id, changes: { photo: reader.result } }));
                toast.success(`Foto profil ${studentData.name} diperbarui.`);
            }
        };
        reader.readAsDataURL(file);
    };

    const attendanceColumns = useMemo(
        () => [
            { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Tap Masuk', accessorKey: 'tap_in', cell: ({ getValue }) => <span className="font-mono text-emerald-700 font-bold">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tap_out', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
            { header: 'Terminal Gate', accessorKey: 'terminal' },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={String(getValue()).includes('Terlambat') ? 'amber' : 'emerald'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
        ],
        [],
    );

    const pointColumns = useMemo(
        () => [
            { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
            {
                header: 'Jenis',
                accessorKey: 'type',
                cell: ({ getValue }) => <Badge tone={getValue() === 'PRESTASI' ? 'emerald' : 'rose'}>{getValue()}</Badge>,
            },
            { header: 'Kategori', accessorKey: 'category', cell: ({ getValue }) => <span className="font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Keterangan', accessorKey: 'description' },
            {
                header: 'Poin',
                accessorKey: 'points',
                cell: ({ row }) => (
                    <span className={`font-mono font-bold ${row.original.type === 'PRESTASI' ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {row.original.points}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title={studentData.name || 'Detail Siswa'}
            breadcrumb={[
                { label: 'Manajemen Siswa', href: '/civitas/siswa' },
                { label: 'Data Siswa', href: '/civitas/siswa' },
                { label: studentData.name || 'Profil' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/siswa"
                backTooltip="Kembali ke Direktori Siswa"
                title={studentData.name || 'Profil Siswa'}
                description={`Profil 360° Siswa • NISN ${studentData.nisn || '-'} • ${studentData.rombel} • Unit SMK ${studentData.campus}`}
            />

            {/* Two-Column Split: Left Portrait Identity Card | Right Folder Tabs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Sidebar Card: Foto Profil & Ringkasan Identitas */}
                <aside className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                    <div className="p-5 flex flex-col items-center text-center border-b border-slate-100">
                        <div className="relative group w-32 h-36 rounded-sm border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shadow-2xs">
                            {photoPreview ? (
                                <img src={photoPreview} alt={studentData.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-emerald-50/70 text-[#044735] flex flex-col items-center justify-center font-bold text-3xl">
                                    {initials}
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                title="Unggah / Ganti Foto Profil"
                                className="absolute inset-0 bg-slate-950/55 text-white opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-opacity cursor-pointer"
                            >
                                <Camera className="w-4 h-4" />
                                <span>Ganti Foto</span>
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                className="hidden"
                            />
                        </div>

                        <h2 className="mt-4 text-base font-bold text-slate-900 leading-snug">{studentData.name}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{studentData.major || 'Rekayasa Perangkat Lunak (RPL)'}</p>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                            <Badge tone="emerald" dot>{studentData.status || 'Aktif'}</Badge>
                            <Badge tone={studentData.campus === 'Putra' ? 'blue' : 'purple'}>
                                Unit SMK {studentData.campus}
                            </Badge>
                        </div>
                    </div>

                    <div className="p-5 space-y-2.5 text-xs">
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">NISN</span>
                            <span className="font-mono font-semibold text-slate-900">{studentData.nisn || '-'}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">NIS</span>
                            <span className="font-mono font-semibold text-slate-800">{studentData.nis}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">Rombel Aktif</span>
                            <span className="font-semibold text-emerald-700">{studentData.rombel}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">Kartu RFID</span>
                            <span className="font-mono font-semibold text-slate-800">{studentData.rfid_uid}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">Akun SSO</span>
                            <span className="font-mono text-slate-700 truncate max-w-[180px]" title={studentData.sso_account}>
                                {studentData.sso_account}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3 py-1">
                            <span className="text-slate-500">Wali Kelas</span>
                            <span className="font-medium text-slate-800 text-right">{studentData.homeroom_teacher}</span>
                        </div>

                        <div className="pt-3 grid grid-cols-2 gap-2 border-t border-slate-100">
                            <Link href="/civitas/siswa/rfid" className="w-full">
                                <Button variant="secondary" size="sm" leftIcon={IdCard} className="w-full justify-center">
                                    Kelola RFID
                                </Button>
                            </Link>
                            <Button
                                variant="primary"
                                size="sm"
                                leftIcon={Edit3}
                                onClick={() => setShowEditModal(true)}
                                className="w-full justify-center"
                            >
                                Edit Biodata
                            </Button>
                        </div>
                    </div>
                </aside>

                {/* Right Main Content: Reusable Folder Tabs */}
                <div className="lg:col-span-8">
                    <Tabs
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { id: 'biodata', label: 'Biodata & Keluarga' },
                            { id: 'attendance', label: 'Riwayat Tap & Presensi', badge: attendanceHistory.length },
                            { id: 'points', label: 'Prestasi & Pelanggaran', badge: pointLogs.length },
                            { id: 'rfid', label: 'Akademik, RFID & SSO' },
                        ]}
                    >
                        {activeTab === 'biodata' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                        <User className="w-4 h-4 text-emerald-700" />
                                        <h3 className="font-bold text-slate-900 text-sm">Identitas Pribadi Siswa</h3>
                                    </div>
                                    <div className="divide-y divide-slate-100">
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{studentData.name}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NIS / NISN</span><span className="font-mono font-semibold text-slate-800">{studentData.nis} / {studentData.nisn}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{studentData.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tgl Lahir</span><span className="font-semibold text-slate-800 text-right">{studentData.birth_place}, {studentData.birth_date}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Agama</span><span className="font-semibold text-slate-800">{studentData.religion || 'Islam'}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">No. HP / WA Siswa</span><span className="font-mono text-slate-800">{studentData.phone}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500 shrink-0">Alamat Lengkap</span><span className="text-slate-800 text-right">{studentData.address}</span></div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                        <Phone className="w-4 h-4 text-emerald-700" />
                                        <h3 className="font-bold text-slate-900 text-sm">Data Orang Tua / Wali</h3>
                                    </div>
                                    <div className="divide-y divide-slate-100">
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Wali Utama</span><span className="font-semibold text-slate-900">{studentData.guardian_name}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Hubungan Keluarga</span><span className="font-semibold text-slate-800">{studentData.guardian_relation}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pekerjaan Wali</span><span className="font-semibold text-slate-800">{studentData.guardian_job}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">WhatsApp Wali</span><span className="font-mono font-semibold text-emerald-700">{studentData.guardian_phone}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Unit Penempatan</span><span className="font-semibold text-slate-800">Unit SMK {studentData.campus}</span></div>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {activeTab === 'attendance' ? (
                            <DataTable
                                title="Riwayat Tap Gerbang RFID & Presensi Harian"
                                subtitle="Log waktu masuk & pulang yang tercatat langsung dari terminal RFID."
                                countLabel="Catatan"
                                data={attendanceHistory}
                                columns={attendanceColumns}
                                exportFilename={`presensi-${studentData.nis}.csv`}
                            />
                        ) : null}

                        {activeTab === 'points' ? (
                            <DataTable
                                title="Rekam Jejak Prestasi & Pelanggaran Siswa"
                                subtitle="Seluruh catatan poin apresiasi (+) dan kedisiplinan (-) yang mempengaruhi pembinaan."
                                countLabel="Catatan"
                                data={pointLogs}
                                columns={pointColumns}
                                exportFilename={`poin-${studentData.nis}.csv`}
                            />
                        ) : null}

                        {activeTab === 'rfid' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                <div className="space-y-2">
                                    <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-emerald-700" /> Informasi Akademik &amp; Penempatan
                                    </h3>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Kelas / Rombel</span><span className="font-semibold text-slate-800">{studentData.rombel}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Kompetensi Keahlian</span><span className="font-semibold text-slate-800 text-right">{studentData.major}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Wali Kelas</span><span className="font-semibold text-slate-800">{studentData.homeroom_teacher}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Tahun Masuk</span><span className="font-semibold text-slate-800">{studentData.entry_year}</span></div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                        <ShieldCheck className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; Akun SSO
                                    </h3>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID</span><span className="font-mono font-bold text-emerald-700">{studentData.rfid_uid}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Akun SSO Portal</span><span className="font-mono text-slate-800">{studentData.sso_account}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Status Sinkron Gate</span><Badge tone="emerald" dot>Terdaftar Aktif</Badge></div>
                                    <div className="pt-3 flex items-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            leftIcon={Clock}
                                            onClick={() => toast.info(`Kartu RFID ${studentData.rfid_uid} terverifikasi aktif.`)}
                                        >
                                            Uji Status Kartu RFID
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </Tabs>
                </div>
            </div>

            {/* Edit Biodata Lengkap Modal */}
            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Biodata Lengkap — ${studentData.name}`} maxWidth="max-w-2xl">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        runLocked(() => {
                            const safeChanges = {
                                ...profileForm,
                                name: sanitizeText(profileForm.name, 120) || studentData.name,
                                address: sanitizeText(profileForm.address, 255),
                                guardian_name: sanitizeText(profileForm.guardian_name, 120),
                            };
                            dispatch(updateStudent({ id: studentData.id, changes: safeChanges }));
                            toast.success(`Biodata ${safeChanges.name} berhasil diperbarui.`);
                            setShowEditModal(false);
                        });
                    }}
                    className="space-y-3.5"
                >
                    <Input label="Nama Lengkap" required value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input label="NIS" required value={profileForm.nis} onChange={(e) => setProfileForm((p) => ({ ...p, nis: e.target.value }))} />
                        <Input label="NISN" required value={profileForm.nisn} onChange={(e) => setProfileForm((p) => ({ ...p, nisn: e.target.value }))} />
                        <Select
                            label="Unit SMK"
                            value={profileForm.campus}
                            onChange={(e) => setProfileForm((p) => ({ ...p, campus: e.target.value }))}
                            options={[
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input label="Tempat Lahir" value={profileForm.birth_place} onChange={(e) => setProfileForm((p) => ({ ...p, birth_place: e.target.value }))} />
                        <Input label="Tanggal Lahir" value={profileForm.birth_date} onChange={(e) => setProfileForm((p) => ({ ...p, birth_date: e.target.value }))} />
                        <Input label="No. HP Siswa" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input label="Nama Wali" value={profileForm.guardian_name} onChange={(e) => setProfileForm((p) => ({ ...p, guardian_name: e.target.value }))} />
                        <Input label="Pekerjaan Wali" value={profileForm.guardian_job} onChange={(e) => setProfileForm((p) => ({ ...p, guardian_job: e.target.value }))} />
                        <Input label="WhatsApp Wali" value={profileForm.guardian_phone} onChange={(e) => setProfileForm((p) => ({ ...p, guardian_phone: e.target.value }))} />
                    </div>
                    <Input label="Alamat Rumah" value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="UID Kartu RFID" value={profileForm.rfid_uid} onChange={(e) => setProfileForm((p) => ({ ...p, rfid_uid: e.target.value.toUpperCase() }))} />
                        <Input label="Akun SSO Portal" value={profileForm.sso_account} onChange={(e) => setProfileForm((p) => ({ ...p, sso_account: e.target.value }))} />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
