import React, { useEffect, useRef, useState } from 'react';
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
    patchStaffAfterMutation,
    setStaffDetailCache,
} from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeCode, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function CivitasStafShow({ staffId = '1' }) {
    const dispatch = useDispatch();
    const { staffCache = {} } = useSelector((state) => state.civitas);

    const detailsCache = staffCache.details || {};
    const pagesCache = staffCache.pages || {};
    const cachedBaseRow = Object.values(pagesCache)
        .flatMap((entry) => entry?.items || [])
        .find((s) => String(s.id) === String(staffId)) || null;
    const cachedDetail = detailsCache[String(staffId)] || null;
    const hasCompleteDetail = Boolean(cachedDetail && cachedDetail.full_name && Array.isArray(cachedDetail.attendance_history));

    const [staffData, setStaffData] = useState(() => ({
        ...(cachedBaseRow || {}),
        ...(cachedDetail || {}),
    }));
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
            const merged = { ...(cachedBaseRow || {}), ...(cachedDetail || {}) };
            setStaffData(merged);
            setPhotoPreview(merged.photo || null);
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++seqRef.current;
        setIsLoading(true);

        fetch(`/civitas/staf/${encodeURIComponent(staffId)}/detail?include_base=1`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat profil staf.');
                return res.json();
            })
            .then((json) => {
                if (seq !== seqRef.current) return;
                const detail = json.data || {};
                dispatch(setStaffDetailCache({ key: staffId, detail }));
                setStaffData(detail);
                setPhotoPreview(detail.photo || null);
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat profil staf.');
            })
            .finally(() => {
                if (seq === seqRef.current) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [staffId, hasCompleteDetail, cachedBaseRow, cachedDetail, dispatch]);

    useEffect(() => {
        setEditForm({
            full_name: staffData.full_name || '',
            identity_number: staffData.identity_number || '',
            gender: staffData.gender || 'L',
            birth_place: staffData.birth_place || '',
            birth_date: staffData.birth_date || '',
            education: staffData.education || '',
            phone: staffData.phone === '-' ? '' : staffData.phone || '',
            address: staffData.address || '',
            work_unit: staffData.work_unit || 'Tata Usaha & Administrasi',
            position_title: staffData.position_title || '',
            campus_location: staffData.campus_location || 'Kantor Pusat SMK',
            duty_status: staffData.duty_status || 'Aktif',
            employment_status: staffData.employment_status || 'Pegawai Tetap Yayasan',
            join_year: staffData.join_year || '',
            sso_role: staffData.sso_role || 'Staf Administrasi',
            sso_account: staffData.sso_account || '',
            rfid_uid: staffData.rfid_uid === 'BELUM-TAUT' || staffData.rfid_uid === '-' ? '' : staffData.rfid_uid || '',
            notes: staffData.notes || '',
        });
    }, [staffData]);

    const saveStaffUpdate = (overrideFields = {}, customMessage = null) => {
        if (!staffData.id) return;
        runLocked(async () => {
            const merged = { ...editForm, ...overrideFields };
            const payload = {
                full_name: sanitizeText(merged.full_name, 160) || staffData.full_name,
                identity_number: sanitizeText(merged.identity_number, 50) || staffData.identity_number || null,
                gender: merged.gender || staffData.gender || 'L',
                birth_place: sanitizeText(merged.birth_place, 120) || null,
                birth_date: sanitizeText(merged.birth_date, 60) || null,
                education: sanitizeText(merged.education, 120) || null,
                phone: sanitizeText(merged.phone, 30) || null,
                address: sanitizeText(merged.address, 255) || null,
                work_unit: merged.work_unit || staffData.work_unit || 'Tata Usaha & Administrasi',
                position_title: sanitizeText(merged.position_title, 140) || staffData.position_title || '-',
                campus_location: merged.campus_location || staffData.campus_location || 'Kantor Pusat SMK',
                duty_status: merged.duty_status || staffData.duty_status || 'Aktif',
                employment_status: sanitizeText(merged.employment_status, 80) || null,
                join_year: sanitizeText(merged.join_year, 20) || null,
                sso_role: sanitizeText(merged.sso_role, 120) || null,
                sso_account: sanitizeText(merged.sso_account, 160) || null,
                rfid_uid: sanitizeCode(merged.rfid_uid, 50) || null,
                notes: sanitizeText(merged.notes, 1000) || null,
                photo: overrideFields.photo ?? photoPreview ?? null,
            };

            try {
                const res = await fetch(`/civitas/staf/${staffData.id}`, {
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
                    throw new Error(firstErr || json.message || 'Gagal memperbarui biodata staf.');
                }

                const combined = {
                    ...staffData,
                    ...json.data,
                    ...json.detail,
                };
                dispatch(patchStaffAfterMutation({ summary: json.summary, detail: combined }));
                dispatch(setStaffDetailCache({ key: staffId, detail: combined }));
                setStaffData(combined);
                toast.success(customMessage || json.message);
                setShowEditModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan biodata staf.');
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
            if (isSafeImageDataUrl(reader.result) && staffData.id) {
                setCropImageSrc(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleConfirmCroppedPhoto = (croppedDataUrl) => {
        if (!isSafeImageDataUrl(croppedDataUrl) || !staffData.id) return;
        setCropImageSrc(null);
        setPhotoPreview(croppedDataUrl);
        saveStaffUpdate({ photo: croppedDataUrl }, `Foto profil ${staffData.full_name} diperbarui.`);
    };

    const attendanceHistory = staffData.attendance_history || [];

    const attendanceColumns = [
        { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800">{getValue()}</span> },
        { header: 'Tap Masuk', accessorKey: 'tap_in', cell: ({ getValue }) => <span className="font-mono text-emerald-700 font-bold">{getValue()}</span> },
        { header: 'Tap Pulang', accessorKey: 'tap_out', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
        { header: 'Terminal Gate', accessorKey: 'terminal' },
        { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone="emerald" dot>{getValue()}</Badge> },
    ];

    return (
        <AppLayout
            title={staffData.full_name || 'Detail Staf & Pengurus'}
            breadcrumb={[
                { label: 'Pengurus & Staf', href: '/civitas/staf' },
                { label: staffData.full_name || 'Profil Staf' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/staf"
                backTooltip="Kembali ke Direktori Pengurus & Staf"
                title={staffData.full_name || 'Memuat Profil Staf...'}
                description={`Tendik & Staf • ${staffData.position_title || '-'} • ${staffData.work_unit || '-'}`}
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
                                    alt={staffData.full_name}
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
                            <h2 className="mt-3 text-base font-bold text-slate-900">{staffData.full_name}</h2>
                            <p className="text-xs text-slate-500 mt-0.5">{staffData.position_title || '-'}</p>
                            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                                <Badge tone="blue">{staffData.work_unit || '-'}</Badge>
                                <Badge tone={staffData.duty_status === 'Nonaktif' ? 'rose' : 'emerald'} dot>
                                    {staffData.duty_status || 'Aktif'}
                                </Badge>
                            </div>
                        </div>

                        <div className="p-4 space-y-2.5 text-xs">
                            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                                <span className="text-slate-500">NIP / NIY Staf</span>
                                <span className="font-mono font-semibold text-slate-800">{staffData.identity_number || '-'}</span>
                            </div>
                            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                                <span className="text-slate-500">UID Kartu RFID</span>
                                <span className="font-mono font-semibold text-emerald-700">{staffData.rfid_uid || 'BELUM-TAUT'}</span>
                            </div>
                            <div className="flex justify-between gap-2 py-1">
                                <span className="text-slate-500">Akun SSO</span>
                                <span className="font-mono text-slate-700 truncate max-w-[180px]">{staffData.sso_account || '-'}</span>
                            </div>

                            <div className="pt-3 grid grid-cols-1 gap-2 border-t border-slate-100">
                                <Button
                                    variant="primary"
                                    size="sm"
                                    leftIcon={Edit3}
                                    onClick={() => setShowEditModal(true)}
                                    className="w-full justify-center"
                                >
                                    Edit Biodata Staf
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    leftIcon={Printer}
                                    onClick={() => setShowPrintModal(true)}
                                    className="w-full justify-center"
                                >
                                    Cetak Kartu Staf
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
                                { id: 'attendance', label: 'Riwayat Tap Gerbang', badge: attendanceHistory.length },
                                { id: 'access', label: 'Penugasan & Akun SSO' },
                            ]}
                        >
                            {activeTab === 'biodata' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                            <User className="w-4 h-4 text-emerald-700" />
                                            <h3 className="font-bold text-slate-900 text-sm">Identitas Pribadi Staf</h3>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{staffData.full_name}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{staffData.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tgl Lahir</span><span className="font-semibold text-slate-800 text-right">{staffData.birth_place || '-'}, {staffData.birth_date || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pendidikan</span><span className="font-semibold text-slate-800 text-right">{staffData.education || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">No. WhatsApp</span><span className="font-mono text-slate-800 text-right">{staffData.phone || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Alamat</span><span className="text-slate-800 text-right">{staffData.address || '-'}</span></div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                            <Briefcase className="w-4 h-4 text-emerald-700" />
                                            <h3 className="font-bold text-slate-900 text-sm">Status Kepegawaian</h3>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NIP / NIY</span><span className="font-mono font-semibold text-slate-800">{staffData.identity_number || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jabatan</span><span className="font-semibold text-slate-900 text-right">{staffData.position_title || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Unit Kerja</span><span className="font-semibold text-slate-800 text-right">{staffData.work_unit || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Status Pegawai</span><span className="font-semibold text-slate-800 text-right">{staffData.employment_status || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tahun Bergabung</span><span className="font-semibold text-slate-800">{staffData.join_year || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Catatan</span><span className="text-slate-700 text-right">{staffData.notes || '-'}</span></div>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {activeTab === 'attendance' ? (
                                <DataTable
                                    title="Riwayat Tap Gerbang RFID Staf & Pengurus"
                                    subtitle="Rekaman check-in dan check-out gerbang sekolah."
                                    countLabel="Catatan"
                                    data={attendanceHistory}
                                    columns={attendanceColumns}
                                    exportFilename={`presensi-staf-${staffData.identity_number || 'staf'}.csv`}
                                />
                            ) : null}

                            {activeTab === 'access' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                    <div className="space-y-2">
                                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-emerald-700" /> Penempatan Tugas &amp; Lokasi
                                        </h3>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Lokasi Kerja</span><span className="font-semibold text-slate-800">{staffData.campus_location || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Unit Penempatan</span><span className="font-semibold text-slate-800">{staffData.unit_placement || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Status Tugas</span><Badge tone={staffData.duty_status === 'Nonaktif' ? 'rose' : 'emerald'} dot>{staffData.duty_status || 'Aktif'}</Badge></div>
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                            <ShieldCheck className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; SSO Portal
                                        </h3>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID</span><span className="font-mono font-bold text-emerald-700">{staffData.rfid_uid || 'BELUM-TAUT'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Role SSO</span><span className="font-semibold text-slate-800">{staffData.sso_role || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Akun SSO Email</span><span className="font-mono text-slate-800 inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {staffData.sso_account || '-'}</span></div>
                                    </div>
                                </div>
                            ) : null}
                        </Tabs>
                    </div>
                </div>
            )}

            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Biodata Staf — ${staffData.full_name || ''}`} maxWidth="max-w-3xl">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveStaffUpdate();
                    }}
                    className="space-y-4"
                >
                    <div className="max-h-[70vh] overflow-y-auto pr-1 space-y-4">
                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Identitas Pribadi Staf &amp; Pengurus
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Nama Lengkap & Gelar"
                                    required
                                    value={editForm.full_name || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))}
                                />
                                <Input
                                    label="NIP / NIY Staf"
                                    value={editForm.identity_number || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, identity_number: e.target.value }))}
                                    placeholder="NIY-SMK-..."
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
                                    placeholder="YYYY-MM-DD"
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Jabatan Struktural / Tugas"
                                    required
                                    value={editForm.position_title || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, position_title: e.target.value }))}
                                />
                                <Select
                                    label="Unit Kerja"
                                    value={editForm.work_unit || 'Tata Usaha & Administrasi'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, work_unit: e.target.value }))}
                                    options={[
                                        { value: 'Tata Usaha & Administrasi', label: 'Tata Usaha & Administrasi' },
                                        { value: 'IT & Data Center', label: 'IT & Data Center' },
                                        { value: 'Keamanan & Gerbang', label: 'Keamanan & Gerbang' },
                                        { value: 'Perpustakaan & Lab', label: 'Perpustakaan & Lab' },
                                        { value: 'Sarana & Prasarana', label: 'Sarana & Prasarana' },
                                    ]}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Select
                                    label="Lokasi Penempatan"
                                    value={editForm.campus_location || 'Kantor Pusat SMK'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, campus_location: e.target.value }))}
                                    options={[
                                        { value: 'Kantor Pusat SMK', label: 'Kantor Pusat SMK' },
                                        { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                        { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                        { value: 'Unit Putra & Putri', label: 'Unit Putra & Putri' },
                                    ]}
                                />
                                <Select
                                    label="Status Tugas"
                                    value={editForm.duty_status || 'Aktif'}
                                    onChange={(e) => setEditForm((p) => ({ ...p, duty_status: e.target.value }))}
                                    options={[
                                        { value: 'Aktif', label: 'Aktif' },
                                        { value: 'Bertugas', label: 'Bertugas' },
                                        { value: 'Nonaktif', label: 'Nonaktif' },
                                    ]}
                                />
                                <Input
                                    label="Tahun Bergabung"
                                    value={editForm.join_year || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, join_year: e.target.value }))}
                                    placeholder="2024"
                                />
                            </div>
                            <Select
                                label="Status Pegawai"
                                value={editForm.employment_status || 'Pegawai Tetap Yayasan'}
                                onChange={(e) => setEditForm((p) => ({ ...p, employment_status: e.target.value }))}
                                options={[
                                    { value: 'Pegawai Tetap Yayasan', label: 'Pegawai Tetap Yayasan' },
                                    { value: 'Pegawai Tidak Tetap', label: 'Pegawai Tidak Tetap' },
                                    { value: 'Tenaga Kontrak / Pengurus', label: 'Tenaga Kontrak / Pengurus' },
                                ]}
                            />
                        </div>

                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Kredensial RFID, SSO &amp; Catatan
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Input
                                    label="Role SSO"
                                    value={editForm.sso_role || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, sso_role: e.target.value }))}
                                />
                                <Input
                                    label="Akun SSO Email"
                                    value={editForm.sso_account || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, sso_account: e.target.value }))}
                                    placeholder="staf@almujtama.sch.id"
                                />
                                <Input
                                    label="UID Kartu RFID"
                                    value={editForm.rfid_uid || ''}
                                    onChange={(e) => setEditForm((p) => ({ ...p, rfid_uid: e.target.value }))}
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
                person={{ ...staffData, photo: photoPreview }}
                targetType="TEACHER"
            />

            <ImageCropModal
                open={Boolean(cropImageSrc)}
                imageSrc={cropImageSrc}
                onClose={() => setCropImageSrc(null)}
                onConfirm={handleConfirmCroppedPhoto}
                title={`Crop Foto Staf — ${staffData.full_name || ''}`}
                defaultAspect="3:4"
            />
        </AppLayout>
    );
}
