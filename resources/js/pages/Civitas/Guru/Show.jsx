import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, Camera, Edit3, Mail, MapPin, ShieldCheck, User } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Input, Select, Tabs } from '../../../components/ui';
import { updateTeacher } from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

export default function CivitasGuruShow({ teacherId = 'gur-001' }) {
    const dispatch = useDispatch();
    const { teachers, teacherAttendanceSample: attendanceLogs } = useSelector((state) => state.civitas);
    const teacher = useMemo(
        () => teachers.find((t) => t.id === teacherId) || teachers[0] || {},
        [teachers, teacherId],
    );
    const { runLocked } = useActionLock();

    const teachingSchedule = useMemo(
        () => [
            { day: 'Senin', time: '07:30 - 09:45 WIB', subject: teacher.subject, rombel: 'XII RPL 1', campus: teacher.homebase, room: 'Lab Komputer 1' },
            { day: 'Selasa', time: '10:15 - 12:30 WIB', subject: teacher.subject, rombel: 'XI RPL 1', campus: teacher.cross_campus ? 'SMK Putri' : teacher.homebase, room: 'Lab RPL Terpadu' },
            { day: 'Kamis', time: '07:30 - 09:00 WIB', subject: 'Bimbingan Proyek Industri', rombel: 'XII RPL 1', campus: teacher.homebase, room: 'Studio Multimedia' },
        ],
        [teacher],
    );

    const [activeTab, setActiveTab] = useState('biodata');
    const [photoPreview, setPhotoPreview] = useState(teacher.photo || null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editForm, setEditForm] = useState({
        name: teacher.name || '',
        niy: teacher.niy || '',
        nip: teacher.nip || '',
        homebase: teacher.homebase || 'Unit SMK Putra',
        type: teacher.type || '',
        subject: teacher.subject || '',
        role: teacher.role || '',
        phone: teacher.phone || '',
        education: teacher.education || '',
        address: teacher.address || '',
        sso_account: teacher.sso_account || '',
    });
    const fileInputRef = useRef(null);

    useEffect(() => {
        setPhotoPreview(teacher.photo || null);
    }, [teacher.id, teacher.photo]);

    const teacherData = teacher;

    const initials = useMemo(() => {
        const clean = String(teacherData.name || 'Guru').replace(/[.,]/g, '').trim().split(/\s+/);
        return clean
            .slice(0, 2)
            .map((p) => p.charAt(0).toUpperCase())
            .join('');
    }, [teacherData.name]);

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
                dispatch(updateTeacher({ id: teacherData.id, changes: { photo: reader.result } }));
                toast.success(`Foto profil ${teacherData.name} diperbarui.`);
            }
        };
        reader.readAsDataURL(file);
    };

    const scheduleColumns = useMemo(
        () => [
            { header: 'Hari', accessorKey: 'day', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Jam KBM', accessorKey: 'time', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-700">{getValue()}</span> },
            { header: 'Mata Pelajaran', accessorKey: 'subject', cell: ({ getValue }) => <span className="font-semibold text-emerald-700">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'rombel', cell: ({ getValue }) => <Badge tone="slate">{getValue()}</Badge> },
            { header: 'Unit SMK & Ruang', accessorKey: 'room', cell: ({ row }) => <span>{row.original.campus} &bull; {row.original.room}</span> },
        ],
        [],
    );

    const attendanceColumns = useMemo(
        () => [
            { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Tap Masuk', accessorKey: 'tap_in', cell: ({ getValue }) => <span className="font-mono text-emerald-700 font-bold">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tap_out', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
            { header: 'Terminal Gate', accessorKey: 'terminal' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone="emerald" dot>{getValue()}</Badge> },
        ],
        [],
    );

    return (
        <AppLayout
            title={teacherData.name || 'Detail Guru'}
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Data Guru', href: '/civitas/guru' },
                { label: teacherData.name || 'Profil Guru' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/guru"
                backTooltip="Kembali ke Direktori Guru"
                title={teacherData.name || 'Profil Guru'}
                description={`Profil 360° Pendidik • NIY ${teacherData.niy || '-'} • ${teacherData.subject} • ${teacherData.homebase}`}
            />

            {/* Two-Column Split: Left Portrait Card | Right Folder Tabs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <aside className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                    <div className="p-5 flex flex-col items-center text-center border-b border-slate-100">
                        <div className="relative group w-32 h-36 rounded-sm border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shadow-2xs">
                            {photoPreview ? (
                                <img src={photoPreview} alt={teacherData.name} className="w-full h-full object-cover" />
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
                            <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                        </div>

                        <h2 className="mt-4 text-base font-bold text-slate-900 leading-snug">{teacherData.name}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{teacherData.role}</p>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                            <Badge tone="emerald" dot>{teacherData.status || 'Aktif Mengajar'}</Badge>
                            <Badge tone={teacherData.cross_campus ? 'purple' : 'blue'}>
                                {teacherData.homebase}
                            </Badge>
                        </div>
                    </div>

                    <div className="p-5 space-y-2.5 text-xs">
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">NIY</span>
                            <span className="font-mono font-semibold text-slate-900">{teacherData.niy || '-'}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">NIP / NUPTK</span>
                            <span className="font-mono font-semibold text-slate-800">{teacherData.nip || '-'}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">Mapel Utama</span>
                            <span className="font-semibold text-emerald-700 text-right">{teacherData.subject}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">Beban KBM</span>
                            <span className="font-semibold text-slate-800">{teacherData.weekly_hours ?? 24} JP / Minggu</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                            <span className="text-slate-500">No. WhatsApp</span>
                            <span className="font-mono text-slate-800">{teacherData.phone}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-1">
                            <span className="text-slate-500">Akun SSO</span>
                            <span className="font-mono text-slate-700 truncate max-w-[180px]" title={teacherData.sso_account}>
                                {teacherData.sso_account}
                            </span>
                        </div>

                        <div className="pt-3 border-t border-slate-100">
                            <Button
                                variant="primary"
                                size="sm"
                                leftIcon={Edit3}
                                onClick={() => setShowEditModal(true)}
                                className="w-full justify-center"
                            >
                                Edit Profil Guru
                            </Button>
                        </div>
                    </div>
                </aside>

                <div className="lg:col-span-8">
                    <Tabs
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { id: 'biodata', label: 'Biodata & Kepegawaian' },
                            { id: 'schedule', label: 'Jadwal Mengajar & Mapel', badge: teachingSchedule.length },
                            { id: 'attendance', label: 'Riwayat Tap Gerbang', badge: attendanceLogs.length },
                            { id: 'access', label: 'Penugasan & Akun SSO' },
                        ]}
                    >
                        {activeTab === 'biodata' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                        <User className="w-4 h-4 text-emerald-700" />
                                        <h3 className="font-bold text-slate-900 text-sm">Identitas Pribadi Pendidik</h3>
                                    </div>
                                    <div className="divide-y divide-slate-100">
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{teacherData.name}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{teacherData.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tgl Lahir</span><span className="font-semibold text-slate-800 text-right">{teacherData.birth_place}, {teacherData.birth_date}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pendidikan</span><span className="font-semibold text-slate-800 text-right">{teacherData.education}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Alamat</span><span className="text-slate-800 text-right">{teacherData.address}</span></div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                        <Briefcase className="w-4 h-4 text-emerald-700" />
                                        <h3 className="font-bold text-slate-900 text-sm">Status Kepegawaian</h3>
                                    </div>
                                    <div className="divide-y divide-slate-100">
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NIY / NIP</span><span className="font-mono font-semibold text-slate-800">{teacherData.niy} / {teacherData.nip}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Status Pegawai</span><span className="font-semibold text-slate-900 text-right">{teacherData.employment_status}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Rumpun Guru</span><span className="font-semibold text-slate-800 text-right">{teacherData.type}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tahun Bergabung</span><span className="font-semibold text-slate-800">{teacherData.join_year}</span></div>
                                        <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Amanah Jabatan</span><span className="font-semibold text-emerald-700 text-right">{teacherData.role}</span></div>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {activeTab === 'schedule' ? (
                            <DataTable
                                title="Jadwal Mengajar & Mata Pelajaran Diampu"
                                subtitle="Alokasi jam tatap muka di Unit SMK Putra dan Unit SMK Putri."
                                countLabel="Sesi"
                                data={teachingSchedule}
                                columns={scheduleColumns}
                            />
                        ) : null}

                        {activeTab === 'attendance' ? (
                            <DataTable
                                title="Log Kehadiran & Tap Gerbang RFID Guru"
                                subtitle="Rekaman check-in gerbang dan penugasan lintas unit SMK."
                                countLabel="Log"
                                data={attendanceLogs}
                                columns={attendanceColumns}
                            />
                        ) : null}

                        {activeTab === 'access' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                <div className="space-y-2">
                                    <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-emerald-700" /> Penugasan Unit &amp; Lokasi
                                    </h3>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Homebase Utama</span><span className="font-semibold text-slate-800">{teacherData.homebase}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Izin Lintas Unit Pa/Pi</span><Badge tone={teacherData.cross_campus ? 'purple' : 'slate'}>{teacherData.cross_campus ? 'Diizinkan Putra/Putri' : 'Homebase Tunggal'}</Badge></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Mapel Utama</span><span className="font-semibold text-slate-800">{teacherData.subject}</span></div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                        <ShieldCheck className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; SSO Portal
                                    </h3>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID Guru</span><span className="font-mono font-bold text-emerald-700">{teacherData.rfid_uid || 'G1:4A:90:12'}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Akun SSO Email</span><span className="font-mono text-slate-800 inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {teacherData.sso_account}</span></div>
                                    <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Hak Akses Jurnal KBM</span><Badge tone="emerald" dot>Aktif Penuh</Badge></div>
                                </div>
                            </div>
                        ) : null}
                    </Tabs>
                </div>
            </div>

            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Profil — ${teacherData.name}`} maxWidth="max-w-2xl">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        runLocked(() => {
                            const safeChanges = {
                                ...editForm,
                                name: sanitizeText(editForm.name, 120) || teacherData.name,
                                address: sanitizeText(editForm.address, 255),
                            };
                            dispatch(updateTeacher({ id: teacherData.id, changes: safeChanges }));
                            toast.success(`Profil guru ${safeChanges.name} berhasil diperbarui.`);
                            setShowEditModal(false);
                        });
                    }}
                    className="space-y-3.5"
                >
                    <Input label="Nama Lengkap & Gelar" required value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input label="NIY" required value={editForm.niy} onChange={(e) => setEditForm((p) => ({ ...p, niy: e.target.value }))} />
                        <Input label="NIP" value={editForm.nip} onChange={(e) => setEditForm((p) => ({ ...p, nip: e.target.value }))} />
                        <Select
                            label="Homebase"
                            value={editForm.homebase}
                            onChange={(e) => setEditForm((p) => ({ ...p, homebase: e.target.value }))}
                            options={[
                                { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="Mata Pelajaran Utama" value={editForm.subject} onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))} />
                        <Input label="Amanah / Tugas Tambahan" value={editForm.role} onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="No. WhatsApp" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} />
                        <Input label="Pendidikan Terakhir" value={editForm.education} onChange={(e) => setEditForm((p) => ({ ...p, education: e.target.value }))} />
                    </div>
                    <Input label="Alamat Domisili" value={editForm.address} onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
