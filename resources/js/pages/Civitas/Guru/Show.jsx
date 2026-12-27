import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, Camera, Edit3, Mail, MapPin, Printer, ShieldCheck, User } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import CardPrintModal from '../../../components/common/CardPrintModal';
import ImageCropModal from '../../../components/common/ImageCropModal';
import { Badge, Button, Input, Select, Tabs, Textarea } from '../../../components/ui';
import {
    patchTeacherAfterMutation,
    setTeacherDetailCache,
} from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function CivitasGuruShow({ teacherId = '1' }) {
    const dispatch = useDispatch();
    const {
        teacherCache = {},
        teacherAttendanceSample: attendanceLogs,
    } = useSelector((state) => state.civitas);

    const detailsCache = teacherCache.details || {};
    const cachedDetail = detailsCache[String(teacherId)] || null;
    const hasCompleteDetail = Boolean(cachedDetail && cachedDetail.full_name && Array.isArray(cachedDetail.teaching_schedules));

    const [teacherData, setTeacherData] = useState(() => cachedDetail || {});
    const [isLoading, setIsLoading] = useState(!hasCompleteDetail);
    const [activeTab, setActiveTab] = useState('biodata');
    const [photoPreview, setPhotoPreview] = useState(cachedDetail?.photo || null);
    const [cropImageSrc, setCropImageSrc] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [editForm, setEditForm] = useState({});
    const fileInputRef = useRef(null);
    const seqRef = useRef(0);
    const { isLocked, runLocked } = useActionLock();

    useEffect(() => {
        if (hasCompleteDetail) {
            setTeacherData(cachedDetail);
            setPhotoPreview(cachedDetail.photo || null);
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++seqRef.current;
        setIsLoading(true);

        fetch(`/civitas/guru/${encodeURIComponent(teacherId)}/detail?include_base=1`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat profil guru.');
                return res.json();
            })
            .then((json) => {
                if (seq !== seqRef.current) return;
                const detail = json.data || {};
                dispatch(setTeacherDetailCache({ key: teacherId, detail }));
                setTeacherData(detail);
                setPhotoPreview(detail.photo || null);
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat profil pendidik.');
            })
            .finally(() => {
                if (seq === seqRef.current) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [teacherId, hasCompleteDetail, cachedDetail, dispatch]);

    useEffect(() => {
        setEditForm({
            full_name: teacherData.full_name || '',
            identity_number: teacherData.identity_number || '',
            gender: teacherData.gender || 'L',
            birth_place: teacherData.birth_place || '',
            birth_date: teacherData.birth_date || '',
            unit_placement: teacherData.unit_placement || 'Putra',
            status: teacherData.status || 'ACTIVE',
            employment_status: teacherData.employment_status || 'Guru Tetap Yayasan (GTY)',
            teacher_category: teacherData.teacher_category || 'Guru Produktif Kejuruan',
            join_year: teacherData.join_year || '',
            main_subject: teacherData.main_subject || '',
            role_title: teacherData.role_title || '',
            phone: teacherData.phone || '',
            education: teacherData.education || '',
            address: teacherData.address || '',
            sso_account: teacherData.sso_account || '',
            rfid_uid: teacherData.rfid_uid === 'BELUM-TAUT' ? '' : teacherData.rfid_uid || '',
            notes: teacherData.notes || '',
        });
    }, [teacherData]);

    const initials = useMemo(() => {
        const clean = String(teacherData.full_name || 'Guru').replace(/[.,]/g, '').trim().split(/\s+/);
        return clean
            .slice(0, 2)
            .map((p) => p.charAt(0).toUpperCase())
            .join('');
    }, [teacherData.full_name]);

    const saveTeacherUpdate = (overrideFields = {}, customMessage = null) => {
        if (!teacherData.id) return;
        runLocked(async () => {
            const merged = { ...editForm, ...overrideFields };
            const payload = {
                full_name: sanitizeText(merged.full_name, 160) || teacherData.full_name,
                identity_number: merged.identity_number || teacherData.identity_number,
                gender: merged.gender || teacherData.gender || 'L',
                birth_place: sanitizeText(merged.birth_place, 120) || null,
                birth_date: sanitizeText(merged.birth_date, 60) || null,
                unit_placement: merged.unit_placement || teacherData.unit_placement || 'Putra',
                status: merged.status || teacherData.status || 'ACTIVE',
                employment_status: sanitizeText(merged.employment_status, 80) || null,
                teacher_category: merged.teacher_category || teacherData.teacher_category || 'Guru Produktif Kejuruan',
                join_year: sanitizeText(merged.join_year, 20) || null,
                main_subject: sanitizeText(merged.main_subject, 140) || teacherData.main_subject || '-',
                role_title: sanitizeText(merged.role_title, 140) || null,
                phone: sanitizeText(merged.phone, 30) || null,
                education: sanitizeText(merged.education, 120) || null,
                address: sanitizeText(merged.address, 255) || null,
                sso_account: sanitizeText(merged.sso_account, 160) || null,
                rfid_uid: sanitizeText(merged.rfid_uid, 50) || null,
                notes: sanitizeText(merged.notes, 1000) || null,
                cross_campus: merged.unit_placement === 'Lintas Unit Pa/Pi' ? true : Boolean(teacherData.cross_campus),
                photo: overrideFields.photo ?? photoPreview ?? null,
            };

            try {
                const res = await fetch(`/civitas/guru/${teacherData.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify(payload),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal memperbarui profil guru.');
                }

                const combined = {
                    ...teacherData,
                    ...json.data,
                    ...json.detail,
                };
                dispatch(patchTeacherAfterMutation({ summary: json.summary, detail: combined }));
                dispatch(setTeacherDetailCache({ key: teacherId, detail: combined }));
                setTeacherData(combined);
                toast.success(customMessage || json.message);
                setShowEditModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan profil guru.');
            }
        });
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const validation = validateImageFile(file);
        if (!validation.valid) {
            toast.error(validation.error);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (isSafeImageDataUrl(reader.result) && teacherData.id) {
                setCropImageSrc(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleConfirmCroppedPhoto = (croppedDataUrl) => {
        if (!isSafeImageDataUrl(croppedDataUrl) || !teacherData.id) return;
        setCropImageSrc(null);
        setPhotoPreview(croppedDataUrl);
        saveTeacherUpdate({ photo: croppedDataUrl }, `Foto profil ${teacherData.full_name} diperbarui.`);
    };

    const teachingSchedule = teacherData.teaching_schedules || [];

    const scheduleColumns = useMemo(
        () => [
            { header: 'Hari', accessorKey: 'day', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Jam KBM', accessorKey: 'slot', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-700">{getValue()}</span> },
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
            title={teacherData.full_name || 'Detail Guru'}
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Data Guru', href: '/civitas/guru' },
                { label: teacherData.full_name || 'Profil Guru' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/guru"
                backTooltip="Kembali ke Direktori Guru"
                title={teacherData.full_name || 'Memuat Profil Guru...'}
                description={`Profil Pendidik • ${teacherData.main_subject || '-'} • ${teacherData.unit_placement || '-'}`}
            />

            {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-pulse">
                    <div className="lg:col-span-4 bg-white rounded-sm border border-slate-200 h-96" />
                    <div className="lg:col-span-8 bg-white rounded-sm border border-slate-200 h-96" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <aside className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                        <div className="p-5 flex flex-col items-center text-center border-b border-slate-100">
                            <div className="relative group w-[108px] h-[144px] rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shadow-2xs">
                                <img
                                    src={photoPreview || '/images/default-avatar.svg'}
                                    alt={teacherData.full_name}
                                    onError={(e) => {
                                        e.currentTarget.src = '/images/default-avatar.svg';
                                    }}
                                    className="w-full h-full object-cover"
                                />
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
                            <h2 className="mt-3 text-base font-bold text-slate-900">{teacherData.full_name}</h2>
                            <p className="text-xs text-slate-500 mt-0.5">{teacherData.role_title || teacherData.main_subject}</p>
                            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                                <Badge tone={teacherData.cross_campus ? 'purple' : 'blue'}>{teacherData.unit_placement}</Badge>
                                <Badge tone={teacherData.status === 'ACTIVE' ? 'emerald' : 'amber'} dot>
                                    {teacherData.status === 'ACTIVE' ? 'Aktif Mengajar' : 'Non-Aktif'}
                                </Badge>
                            </div>
                        </div>

                        <div className="p-4 space-y-2.5 text-xs">
                            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                                <span className="text-slate-500">NIP / NUPTK</span>
                                <span className="font-mono font-semibold text-slate-800">{teacherData.identity_number || '-'}</span>
                            </div>
                            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                                <span className="text-slate-500">UID Kartu RFID</span>
                                <span className="font-mono font-semibold text-emerald-700">{teacherData.rfid_uid || 'BELUM-TAUT'}</span>
                            </div>
                            <div className="flex justify-between gap-2 py-1">
                                <span className="text-slate-500">Akun SSO</span>
                                <span className="font-mono text-slate-700 truncate max-w-[180px]">{teacherData.sso_account || '-'}</span>
                            </div>

                            <div className="pt-3 grid grid-cols-1 gap-2 border-t border-slate-100">
                                <Button
                                    variant="primary"
                                    size="sm"
                                    leftIcon={Edit3}
                                    onClick={() => setShowEditModal(true)}
                                    className="w-full justify-center"
                                >
                                    Edit Profil Guru
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    leftIcon={Printer}
                                    onClick={() => setShowPrintModal(true)}
                                    className="w-full justify-center"
                                >
                                    Cetak Kartu Guru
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
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{teacherData.full_name}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{teacherData.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tgl Lahir</span><span className="font-semibold text-slate-800 text-right">{teacherData.birth_place || '-'}, {teacherData.birth_date || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pendidikan</span><span className="font-semibold text-slate-800 text-right">{teacherData.education || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Alamat</span><span className="text-slate-800 text-right">{teacherData.address || '-'}</span></div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                            <Briefcase className="w-4 h-4 text-emerald-700" />
                                            <h3 className="font-bold text-slate-900 text-sm">Status Kepegawaian</h3>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NIP / NUPTK</span><span className="font-mono font-semibold text-slate-800">{teacherData.identity_number || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Status Pegawai</span><span className="font-semibold text-slate-900 text-right">{teacherData.employment_status || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Rumpun Guru</span><span className="font-semibold text-slate-800 text-right">{teacherData.teacher_category || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tahun Bergabung</span><span className="font-semibold text-slate-800">{teacherData.join_year || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Amanah Jabatan</span><span className="font-semibold text-emerald-700 text-right">{teacherData.role_title || '-'}</span></div>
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
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Penempatan Unit</span><span className="font-semibold text-slate-800">{teacherData.unit_placement}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Izin Lintas Unit Pa/Pi</span><Badge tone={teacherData.cross_campus ? 'purple' : 'slate'}>{teacherData.cross_campus ? 'Diizinkan Putra/Putri' : 'Satu Unit Saja'}</Badge></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Mapel Utama</span><span className="font-semibold text-slate-800">{teacherData.main_subject}</span></div>
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                            <ShieldCheck className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; SSO Portal
                                        </h3>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID Guru</span><span className="font-mono font-bold text-emerald-700">{teacherData.rfid_uid || 'BELUM-TAUT'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Akun SSO Email</span><span className="font-mono text-slate-800 inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {teacherData.sso_account || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Hak Akses Jurnal KBM</span><Badge tone="emerald" dot>Aktif Penuh</Badge></div>
                                    </div>
                                </div>
                            ) : null}
                        </Tabs>
                    </div>
                </div>
            )}

            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Profil — ${teacherData.full_name || ''}`} maxWidth="max-w-3xl">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveTeacherUpdate();
                    }}
                    className="space-y-4"
                >
                    <div className="max-h-[70vh] overflow-y-auto pr-1 space-y-4">
                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Identitas Pribadi Pendidik
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Nama Lengkap & Gelar"
                                    required
                                    value={editForm.full_name || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))}
                                />
                                <Input
                                    label="NIP / NUPTK"
                                    required
                                    value={editForm.identity_number || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, identity_number: e.target.value }))}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Select
                                    label="Jenis Kelamin"
                                    value={editForm.gender || 'L'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))}
                                    options={[
                                        { value: 'L', label: 'Laki-laki' },
                                        { value: 'P', label: 'Perempuan' },
                                    ]}
                                />
                                <Input
                                    label="Tempat Lahir"
                                    value={editForm.birth_place || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, birth_place: e.target.value }))}
                                />
                                <Input
                                    label="Tanggal Lahir"
                                    value={editForm.birth_date || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, birth_date: e.target.value }))}
                                    placeholder="YYYY-MM-DD / 15 Mei 1990"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Pendidikan Terakhir"
                                    value={editForm.education || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, education: e.target.value }))}
                                />
                                <Input
                                    label="No. WhatsApp"
                                    value={editForm.phone || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                                />
                            </div>
                            <Input
                                label="Alamat Domisili"
                                value={editForm.address || ''}
                                onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Kepegawaian &amp; Penugasan
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Select
                                    label="Penempatan Unit"
                                    value={editForm.unit_placement || 'Putra'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, unit_placement: e.target.value }))}
                                    options={[
                                        { value: 'Putra', label: 'Unit SMK Putra' },
                                        { value: 'Putri', label: 'Unit SMK Putri' },
                                        { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                                    ]}
                                />
                                <Select
                                    label="Status Keaktifan"
                                    value={editForm.status || 'ACTIVE'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                                    options={[
                                        { value: 'ACTIVE', label: 'Aktif Mengajar' },
                                        { value: 'INACTIVE', label: 'Non-Aktif' },
                                    ]}
                                />
                                <Input
                                    label="Tahun Bergabung"
                                    value={editForm.join_year || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, join_year: e.target.value }))}
                                    placeholder="2024"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Select
                                    label="Status Pegawai"
                                    value={editForm.employment_status || 'Guru Tetap Yayasan (GTY)'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, employment_status: e.target.value }))}
                                    options={[
                                        { value: 'Guru Tetap Yayasan (GTY)', label: 'Guru Tetap Yayasan (GTY)' },
                                        { value: 'Guru Tidak Tetap (GTT)', label: 'Guru Tidak Tetap (GTT)' },
                                        { value: 'PNS / DPK', label: 'PNS / DPK' },
                                        { value: 'Tenaga Kependidikan', label: 'Tenaga Kependidikan' },
                                    ]}
                                />
                                <Select
                                    label="Rumpun / Kategori Guru"
                                    value={editForm.teacher_category || 'Guru Produktif Kejuruan'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, teacher_category: e.target.value }))}
                                    options={[
                                        { value: 'Guru Produktif Kejuruan', label: 'Guru Produktif Kejuruan' },
                                        { value: 'Guru Umum & Normatif', label: 'Guru Umum & Normatif' },
                                        { value: 'Guru Agama & Adab', label: 'Guru Agama & Adab' },
                                        { value: 'Guru BK / Konselor', label: 'Guru BK / Konselor' },
                                        { value: 'Manajemen / Kepala', label: 'Manajemen / Kepala' },
                                    ]}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Mata Pelajaran Utama"
                                    required
                                    value={editForm.main_subject || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, main_subject: e.target.value }))}
                                />
                                <Input
                                    label="Amanah / Tugas Tambahan"
                                    value={editForm.role_title || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, role_title: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Kredensial RFID, Akun SSO &amp; Catatan
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Akun SSO Email"
                                    value={editForm.sso_account || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, sso_account: e.target.value }))}
                                    placeholder="guru@almujtama.sch.id"
                                />
                                <Input
                                    label="UID Kartu RFID"
                                    value={editForm.rfid_uid || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, rfid_uid: e.target.value }))}
                                    placeholder="Kosongkan jika belum ada"
                                />
                            </div>
                            <Textarea
                                label="Catatan Tambahan"
                                rows={2}
                                value={editForm.notes || ''}
                                onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                            />
                        </div>
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>

            <CardPrintModal
                open={showPrintModal}
                onClose={() => setShowPrintModal(false)}
                person={{ ...teacherData, photo: photoPreview }}
                targetType="TEACHER"
            />

            <ImageCropModal
                open={Boolean(cropImageSrc)}
                imageSrc={cropImageSrc}
                onClose={() => setCropImageSrc(null)}
                onConfirm={handleConfirmCroppedPhoto}
                title={`Crop Foto Guru — ${teacherData.full_name || ''}`}
                defaultAspect="3:4"
            />
        </AppLayout>
    );
}
