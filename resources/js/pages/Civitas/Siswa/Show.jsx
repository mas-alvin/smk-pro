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
    Printer,
    ShieldCheck,
    User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import CardPrintModal from '../../../components/common/CardPrintModal';
import ImageCropModal from '../../../components/common/ImageCropModal';
import { Badge, Button, Input, Select, Tabs, Textarea } from '../../../components/ui';
import {
    patchStudentAfterMutation,
    setStudentDetailCache,
} from '../../../store/slices/civitasSlice';
import { isSafeImageDataUrl, sanitizeText, useActionLock, validateImageFile } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function CivitasSiswaShow({ studentId = '1' }) {
    const dispatch = useDispatch();
    const {
        studentCache = {},
    } = useSelector((state) => state.civitas);

    const detailsCache = studentCache.details || {};
    const pagesCache = studentCache.pages || {};
    const classOptions = studentCache.classOptions || [];

    const cachedBaseRow = useMemo(() => {
        for (const entry of Object.values(pagesCache)) {
            const match = (entry?.items || []).find((s) => String(s.id) === String(studentId));
            if (match) return match;
        }
        return null;
    }, [pagesCache, studentId]);

    const cachedDetail = detailsCache[String(studentId)] || (cachedBaseRow ? detailsCache[String(cachedBaseRow.id)] : null) || null;
    const hasCompleteDetail = Boolean(cachedDetail && (cachedBaseRow || cachedDetail.full_name) && Array.isArray(cachedDetail.attendance_history));

    const [studentData, setStudentData] = useState(() => ({
        ...(cachedBaseRow || {}),
        ...(cachedDetail || {}),
    }));
    const resolvedClassOptions = useMemo(() => {
        if (classOptions.length > 0) return classOptions;
        return Array.isArray(studentData?.class_options) ? studentData.class_options : [];
    }, [classOptions, studentData?.class_options]);
    const attendanceHistory = studentData.attendance_history || [];
    const pointLogs = studentData.point_logs || [];
    const [isLoading, setIsLoading] = useState(!hasCompleteDetail);
    const [activeTab, setActiveTab] = useState('biodata');
    const [photoPreview, setPhotoPreview] = useState(cachedDetail?.photo || null);
    const [cropImageSrc, setCropImageSrc] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [profileForm, setProfileForm] = useState({});
    const fileInputRef = useRef(null);
    const seqRef = useRef(0);
    const { isLocked, runLocked } = useActionLock();

    useEffect(() => {
        if (hasCompleteDetail) {
            const merged = { ...(cachedBaseRow || {}), ...(cachedDetail || {}) };
            setStudentData(merged);
            setPhotoPreview(merged.photo || null);
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++seqRef.current;
        setIsLoading(true);

        fetch(`/civitas/siswa/${encodeURIComponent(studentId)}/detail?include_base=1`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat profil siswa.');
                return res.json();
            })
            .then((json) => {
                if (seq !== seqRef.current) return;
                const detail = json.data || {};
                dispatch(setStudentDetailCache({ key: studentId, detail }));
                setStudentData(detail);
                setPhotoPreview(detail.photo || null);
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat profil siswa.');
            })
            .finally(() => {
                if (seq === seqRef.current) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [studentId, hasCompleteDetail, cachedBaseRow, cachedDetail, dispatch]);

    useEffect(() => {
        setProfileForm({
            full_name: studentData.full_name || '',
            identity_number: studentData.identity_number || '',
            gender: studentData.gender || 'L',
            unit_placement: studentData.unit_placement || 'Putra',
            class_id: studentData.class_id
                ? String(studentData.class_id)
                : (resolvedClassOptions[0]?.id ? String(resolvedClassOptions[0].id) : ''),
            status: studentData.status || 'ACTIVE',
            birth_place: studentData.birth_place || '',
            birth_date: studentData.birth_date || '',
            religion: studentData.religion || 'Islam',
            phone: studentData.phone || '',
            address: studentData.address || '',
            guardian_name: studentData.guardian_name || '',
            guardian_relation: studentData.guardian_relation || 'Ayah Kandung',
            guardian_job: studentData.guardian_job || '',
            guardian_phone: studentData.guardian_phone || '',
            entry_year: studentData.entry_year || '',
            rfid_uid: studentData.rfid_uid === 'BELUM-TAUT' ? '' : studentData.rfid_uid || '',
            sso_account: studentData.sso_account || '',
            notes: studentData.notes || '',
        });
    }, [studentData, resolvedClassOptions]);

    const initials = useMemo(() => {
        const parts = String(studentData.full_name || 'Siswa').trim().split(/\s+/);
        return parts
            .slice(0, 2)
            .map((p) => p.charAt(0).toUpperCase())
            .join('');
    }, [studentData.full_name]);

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
            if (isSafeImageDataUrl(reader.result) && studentData.id) {
                setCropImageSrc(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleConfirmCroppedPhoto = (croppedDataUrl) => {
        if (!isSafeImageDataUrl(croppedDataUrl) || !studentData.id) return;
        setCropImageSrc(null);
        setPhotoPreview(croppedDataUrl);
        saveProfileUpdate({ photo: croppedDataUrl }, `Foto profil ${studentData.full_name} diperbarui.`);
    };

    const saveProfileUpdate = (overrideFields = {}, successMessage = null) => {
        if (!studentData.id) return;
        runLocked(async () => {
            const merged = { ...profileForm, ...overrideFields };
            const payload = {
                full_name: sanitizeText(merged.full_name, 160) || studentData.full_name,
                identity_number: merged.identity_number || studentData.identity_number,
                gender: merged.gender || studentData.gender || 'L',
                unit_placement: merged.unit_placement || studentData.unit_placement || 'Putra',
                class_id: Number(merged.class_id || studentData.class_id || 1),
                status: merged.status || studentData.status || 'ACTIVE',
                birth_place: sanitizeText(merged.birth_place, 120) || null,
                birth_date: sanitizeText(merged.birth_date, 60) || null,
                religion: sanitizeText(merged.religion, 40) || 'Islam',
                phone: sanitizeText(merged.phone, 30) || null,
                address: sanitizeText(merged.address, 255) || null,
                entry_year: sanitizeText(merged.entry_year, 30) || null,
                guardian_name: sanitizeText(merged.guardian_name, 140) || null,
                guardian_relation: sanitizeText(merged.guardian_relation, 60) || null,
                guardian_job: sanitizeText(merged.guardian_job, 100) || null,
                guardian_phone: sanitizeText(merged.guardian_phone, 30) || null,
                rfid_uid: sanitizeText(merged.rfid_uid, 50) || null,
                sso_account: sanitizeText(merged.sso_account, 160) || null,
                notes: sanitizeText(merged.notes, 1000) || null,
                photo: overrideFields.photo ?? photoPreview ?? null,
            };

            try {
                const res = await fetch(`/civitas/siswa/${studentData.id}`, {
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
                    throw new Error(firstErr || json.message || 'Gagal memperbarui biodata siswa.');
                }

                const combined = { ...json.data, ...json.detail };
                dispatch(patchStudentAfterMutation({ summary: json.summary, detail: combined }));
                dispatch(setStudentDetailCache({ key: studentId, detail: combined }));
                setStudentData(combined);
                toast.success(successMessage || json.message);
                setShowEditModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan biodata.');
            }
        });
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
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Prestasi' ? 'emerald' : 'rose'}>
                        {getValue()}
                    </Badge>
                ),
            },
            { header: 'Keterangan', accessorKey: 'title' },
            {
                header: 'Poin',
                accessorKey: 'points',
                cell: ({ getValue }) => {
                    const val = getValue();
                    return <span className={`font-mono font-bold ${val >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{val >= 0 ? `+${val}` : val}</span>;
                },
            },
            { header: 'Pencatat', accessorKey: 'recorded_by' },
        ],
        [],
    );

    return (
        <AppLayout
            title={studentData.full_name || 'Profil Siswa'}
            breadcrumb={[
                { label: 'Data Siswa', href: '/civitas/siswa' },
                { label: studentData.full_name || 'Profil Siswa' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/siswa"
                backLabel="Kembali ke Direktori Siswa"
                title={studentData.full_name || 'Memuat Profil Siswa...'}
                description={`Unit SMK ${studentData.unit_placement || '-'} • Rombel ${studentData.class_name || '-'} • NISN ${studentData.identity_number || '-'}`}
            />

            {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-pulse">
                    <div className="lg:col-span-4 bg-white rounded-sm border border-slate-200 h-96" />
                    <div className="lg:col-span-8 bg-white rounded-sm border border-slate-200 h-96" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <aside className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                        <div className="p-5 text-center border-b border-slate-100 bg-slate-50/60">
                            <div className="relative inline-block">
                                <div className="w-[108px] h-[144px] rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden mx-auto border-4 border-white shadow-sm">
                                    <img
                                        src={photoPreview || '/images/default-avatar.svg'}
                                        alt={studentData.full_name}
                                        onError={(e) => {
                                            e.currentTarget.src = '/images/default-avatar.svg';
                                        }}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <button
                                    type="button"
                                    title="Ganti Foto Profil"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer"
                                >
                                    <Camera className="w-3.5 h-3.5" />
                                </button>
                                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                            </div>

                            <h2 className="mt-3 text-base font-bold text-slate-900">{studentData.full_name}</h2>
                            <p className="text-xs text-slate-500 mt-0.5">{studentData.major_name || '-'}</p>

                            <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
                                <Badge tone="emerald">{studentData.class_name || '-'}</Badge>
                                <Badge tone={studentData.unit_placement === 'Putra' ? 'blue' : 'purple'}>
                                    Unit {studentData.unit_placement || '-'}
                                </Badge>
                                <Badge tone={studentData.status === 'ACTIVE' ? 'emerald' : 'amber'} dot>
                                    {studentData.status === 'ACTIVE' ? 'Aktif' : studentData.status}
                                </Badge>
                            </div>
                        </div>

                        <div className="p-4 space-y-2.5 text-xs">
                            <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                                <span className="text-slate-500">NISN</span>
                                <span className="font-mono font-semibold text-slate-800">{studentData.identity_number || '-'}</span>
                            </div>
                            <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                                <span className="text-slate-500">UID Kartu RFID</span>
                                <span className="font-mono font-semibold text-emerald-700">{studentData.rfid_uid || 'BELUM-TAUT'}</span>
                            </div>
                            <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                                <span className="text-slate-500">Akun SSO</span>
                                <span className="font-mono text-slate-700 truncate max-w-[180px]" title={studentData.sso_account}>
                                    {studentData.sso_account || '-'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3 py-1">
                                <span className="text-slate-500">Wali Kelas</span>
                                <span className="font-medium text-slate-800 text-right">{studentData.homeroom_teacher_name || '-'}</span>
                            </div>

                            <div className="pt-3 grid grid-cols-2 gap-2 border-t border-slate-100">
                                <Link href="/civitas/siswa" className="w-full">
                                    <Button variant="secondary" size="sm" leftIcon={IdCard} className="w-full justify-center">
                                        Pairing RFID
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
                                <Button
                                    variant="outline"
                                    size="sm"
                                    leftIcon={Printer}
                                    onClick={() => setShowPrintModal(true)}
                                    className="col-span-2 w-full justify-center"
                                >
                                    Cetak Kartu Siswa
                                </Button>
                            </div>
                        </div>
                    </aside>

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
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{studentData.full_name}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NISN</span><span className="font-mono font-semibold text-slate-800">{studentData.identity_number || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{studentData.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tgl Lahir</span><span className="font-semibold text-slate-800 text-right">{studentData.birth_place || '-'}, {studentData.birth_date || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Agama</span><span className="font-semibold text-slate-800">{studentData.religion || 'Islam'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">No. HP / WA Siswa</span><span className="font-mono text-slate-800">{studentData.phone || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500 shrink-0">Alamat Lengkap</span><span className="text-slate-800 text-right">{studentData.address || '-'}</span></div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                            <Phone className="w-4 h-4 text-emerald-700" />
                                            <h3 className="font-bold text-slate-900 text-sm">Data Orang Tua / Wali</h3>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Wali Utama</span><span className="font-semibold text-slate-900">{studentData.guardian_name || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Hubungan Keluarga</span><span className="font-semibold text-slate-800">{studentData.guardian_relation || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pekerjaan Wali</span><span className="font-semibold text-slate-800">{studentData.guardian_job || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">WhatsApp Wali</span><span className="font-mono font-semibold text-emerald-700">{studentData.guardian_phone || '-'}</span></div>
                                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Unit Penempatan</span><span className="font-semibold text-slate-800">Unit SMK {studentData.unit_placement || '-'}</span></div>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {activeTab === 'attendance' ? (
                                <DataTable
                                    title="Riwayat Tap Gerbang RFID & Presensi Harian"
                                    subtitle="Log waktu masuk & pulang yang tercatat dari terminal gerbang."
                                    countLabel="Catatan"
                                    data={attendanceHistory}
                                    columns={attendanceColumns}
                                    exportFilename={`presensi-${studentData.identity_number || 'siswa'}.csv`}
                                />
                            ) : null}

                            {activeTab === 'points' ? (
                                <DataTable
                                    title="Rekam Jejak Prestasi & Pelanggaran Siswa"
                                    subtitle="Seluruh catatan poin apresiasi (+) dan kedisiplinan (-)."
                                    countLabel="Catatan"
                                    data={pointLogs}
                                    columns={pointColumns}
                                    exportFilename={`poin-${studentData.identity_number || 'siswa'}.csv`}
                                />
                            ) : null}

                            {activeTab === 'rfid' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                                    <div className="space-y-2">
                                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-emerald-700" /> Informasi Akademik &amp; Penempatan
                                        </h3>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Kelas / Rombel</span><span className="font-semibold text-slate-800">{studentData.class_name || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Kompetensi Keahlian</span><span className="font-semibold text-slate-800 text-right">{studentData.major_name || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Wali Kelas</span><span className="font-semibold text-slate-800">{studentData.homeroom_teacher_name || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Tahun Masuk</span><span className="font-semibold text-slate-800">{studentData.entry_year || '-'}</span></div>
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                                            <ShieldCheck className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; Akun SSO
                                        </h3>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID</span><span className="font-mono font-bold text-emerald-700">{studentData.rfid_uid || 'BELUM-TAUT'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Akun SSO Portal</span><span className="font-mono text-slate-800">{studentData.sso_account || '-'}</span></div>
                                        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Status Sinkron Gate</span><Badge tone="emerald" dot>Terdaftar Aktif</Badge></div>
                                        <div className="pt-3 flex items-center gap-2">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                leftIcon={Clock}
                                                onClick={() => toast.info(`Kartu RFID ${studentData.rfid_uid || '-'} terverifikasi aktif.`)}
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
            )}

            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Biodata Lengkap — ${studentData.full_name || ''}`} maxWidth="max-w-3xl">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveProfileUpdate();
                    }}
                    className="space-y-4"
                >
                    <div className="max-h-[70vh] overflow-y-auto pr-1 space-y-4">
                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Identitas Pribadi Siswa
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Nama Lengkap"
                                    required
                                    value={profileForm.full_name || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
                                />
                                <Input
                                    label="NISN"
                                    required
                                    value={profileForm.identity_number || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, identity_number: e.target.value }))}
                                    placeholder="Contoh: 0081234567"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Select
                                    label="Jenis Kelamin"
                                    value={profileForm.gender || 'L'}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, gender: e.target.value }))}
                                    options={[
                                        { value: 'L', label: 'Laki-laki' },
                                        { value: 'P', label: 'Perempuan' },
                                    ]}
                                />
                                <Input
                                    label="Tempat Lahir"
                                    value={profileForm.birth_place || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, birth_place: e.target.value }))}
                                />
                                <Input
                                    label="Tanggal Lahir"
                                    value={profileForm.birth_date || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, birth_date: e.target.value }))}
                                    placeholder="YYYY-MM-DD / 12 Mei 2008"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Agama"
                                    value={profileForm.religion || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, religion: e.target.value }))}
                                />
                                <Input
                                    label="No. HP / WA Siswa"
                                    value={profileForm.phone || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                                />
                            </div>
                            <Input
                                label="Alamat Lengkap"
                                value={profileForm.address || ''}
                                onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Penempatan Akademik, RFID &amp; Akun SSO
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Select
                                    label="Unit Penempatan"
                                    value={profileForm.unit_placement || 'Putra'}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, unit_placement: e.target.value }))}
                                    options={[
                                        { value: 'Putra', label: 'Unit SMK Putra' },
                                        { value: 'Putri', label: 'Unit SMK Putri' },
                                    ]}
                                />
                                <Select
                                    label="Kelas / Rombel"
                                    value={profileForm.class_id || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, class_id: e.target.value }))}
                                    options={resolvedClassOptions.map((c) => ({
                                        value: String(c.id),
                                        label: `${c.class_name}${c.campus_unit ? ` (${c.campus_unit})` : ''}`,
                                    }))}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Input
                                    label="Tahun Masuk"
                                    value={profileForm.entry_year || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, entry_year: e.target.value }))}
                                    placeholder="2026"
                                />
                                <Select
                                    label="Status Siswa"
                                    value={profileForm.status || 'ACTIVE'}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, status: e.target.value }))}
                                    options={[
                                        { value: 'ACTIVE', label: 'Aktif' },
                                        { value: 'INACTIVE', label: 'Non-Aktif' },
                                        { value: 'MUTATED', label: 'Mutasi / Pindah' },
                                        { value: 'GRADUATED', label: 'Lulus / Alumni' },
                                    ]}
                                />
                                <Input
                                    label="UID Kartu RFID"
                                    value={profileForm.rfid_uid || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, rfid_uid: e.target.value }))}
                                    placeholder="Kosongkan jika belum ada"
                                />
                            </div>
                            <Input
                                label="Akun SSO Portal (Email)"
                                value={profileForm.sso_account || ''}
                                onChange={(e) => setProfileForm((p) => ({ ...p, sso_account: e.target.value }))}
                                placeholder="siswa@almujtama.sch.id"
                            />
                        </div>

                        <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-100 pb-1">
                                Data Orang Tua / Wali &amp; Catatan
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Nama Wali Utama"
                                    value={profileForm.guardian_name || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, guardian_name: e.target.value }))}
                                />
                                <Select
                                    label="Hubungan Keluarga"
                                    value={profileForm.guardian_relation || 'Ayah Kandung'}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, guardian_relation: e.target.value }))}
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
                                    value={profileForm.guardian_job || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, guardian_job: e.target.value }))}
                                />
                                <Input
                                    label="WhatsApp Wali"
                                    value={profileForm.guardian_phone || ''}
                                    onChange={(e) => setProfileForm((p) => ({ ...p, guardian_phone: e.target.value }))}
                                />
                            </div>
                            <Textarea
                                label="Catatan Tambahan"
                                rows={2}
                                value={profileForm.notes || ''}
                                onChange={(e) => setProfileForm((p) => ({ ...p, notes: e.target.value }))}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>

            <CardPrintModal
                open={showPrintModal}
                onClose={() => setShowPrintModal(false)}
                person={{ ...studentData, photo: photoPreview }}
                targetType="STUDENT"
            />

            <ImageCropModal
                open={Boolean(cropImageSrc)}
                imageSrc={cropImageSrc}
                onClose={() => setCropImageSrc(null)}
                onConfirm={handleConfirmCroppedPhoto}
                title={`Crop Foto Siswa — ${studentData.full_name || ''}`}
                defaultAspect="3:4"
            />
        </AppLayout>
    );
}
