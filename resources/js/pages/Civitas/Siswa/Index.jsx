import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { Camera, Edit3, Eye, IdCard, Plus, Radio, RefreshCw, Trash2, UserCheck, UserPlus, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import DeleteConfirmModal from '../../../components/common/DeleteConfirmModal';
import { Badge, Button, Combobox, Input, Select, Tabs } from '../../../components/ui';
import {
    patchStudentAfterMutation,
    resetStudentCache,
    setStudentDetailCache,
    setStudentPageCache,
} from '../../../store/slices/civitasSlice';
import {
    clampNumber,
    isSafeImageDataUrl,
    resolveCachedAvatarPhoto,
    sanitizeCode,
    sanitizeText,
    useActionLock,
    validateImageFile,
} from '../../../utils/security';

import AdmissionModal, { postJson, syncSummaryText } from './AdmissionModal';
import { usePermission } from '../../../hooks/usePermission';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function createEmptyStudentForm(defaultClassId = '') {
    return {
        full_name: '',
        identity_number: '',
        gender: 'L',
        unit_placement: 'Putra',
        class_id: defaultClassId,
        status: 'ACTIVE',
        rfid_uid: '',
        birth_place: '',
        birth_date: '',
        religion: 'Islam',
        phone: '',
        address: '',
        guardian_name: '',
        guardian_relation: 'Ayah Kandung',
        guardian_job: '',
        guardian_phone: '',
        entry_year: '2026 / 2027',
        sso_account: '',
        photo: null,
    };
}

const STATUS_LABELS = {
    ACTIVE: 'Aktif',
    INACTIVE: 'Non-Aktif',
    MUTATED: 'Mutasi Keluar',
    GRADUATED: 'Lulus / Alumni',
};

export default function CivitasSiswaIndex() {
    const dispatch = useDispatch();
    const { institution } = usePage().props;
    const cache = useSelector((state) => state.civitas.studentCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const classOptions = cache.classOptions || [];

    const { isLocked, runLocked } = useActionLock();
    const { can } = usePermission();
    const [showAdmission, setShowAdmission] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const terms = institution?.terms || {};
    const labelStudent = terms.student || 'Siswa';

    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [pairingStudent, setPairingStudent] = useState(null);
    const [pairingUid, setPairingUid] = useState('');
    const pairingInputRef = useRef(null);
    const [isEditLoading, setIsEditLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formTab, setFormTab] = useState('personal');
    const [formData, setFormData] = useState(() => createEmptyStudentForm());
    const fileInputRef = useRef(null);

    const listSeqRef = useRef(0);
    const editSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `${campusFilter}|${statusFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
    const currentPageEntry = pagesCache[cacheKey] || null;
    const rows = currentPageEntry?.items || [];
    const meta = currentPageEntry?.meta || {
        current_page: page,
        per_page: perPage,
        total: 0,
        last_page: 1,
        from: null,
        to: null,
    };

    useEffect(() => {
        if (currentPageEntry) {
            setIsTableLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++listSeqRef.current;
        setIsTableLoading(true);

        const params = new URLSearchParams({
            campus: campusFilter,
            status: statusFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) {
            params.set('search', debouncedSearch);
        }

        fetch(`/civitas/siswa/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar siswa.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setStudentPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        classOptions: json.class_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat buku induk siswa.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [campusFilter, statusFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            const { sync } = await postJson('/civitas/siswa/sync');
            dispatch(resetStudentCache());
            const notify = sync.issues.length ? toast.warning : toast.success;
            notify(syncSummaryText(sync));
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSyncing(false);
        }
    };

    const openCreateModal = () => {
        const defaultClass = classOptions[0]?.id ? String(classOptions[0].id) : '';
        setEditingId(null);
        setFormTab('personal');
        setFormData(createEmptyStudentForm(defaultClass));
        setIsEditLoading(false);
        setShowModal(true);
    };

    const openEditModal = async (student) => {
        const key = String(student.id);
        setEditingId(student.id);
        setFormTab('personal');
        setShowModal(true);

        const basePayload = {
            ...createEmptyStudentForm(classOptions[0]?.id ? String(classOptions[0].id) : ''),
            full_name: student.full_name || '',
            identity_number: student.identity_number || '',
            gender: student.gender || 'L',
            unit_placement: student.unit_placement || 'Putra',
            class_id: student.class_id ? String(student.class_id) : '',
            status: student.status || 'ACTIVE',
            rfid_uid: student.rfid_uid === 'BELUM-TAUT' ? '' : student.rfid_uid || '',
            photo: student.photo || null,
        };

        if (Object.hasOwn(detailsCache, key)) {
            setFormData({ ...basePayload, ...detailsCache[key], class_id: basePayload.class_id });
            setIsEditLoading(false);
            return;
        }

        setFormData(basePayload);
        const seq = ++editSeqRef.current;
        setIsEditLoading(true);

        try {
            const res = await fetch(`/civitas/siswa/${student.id}/detail`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat biodata lengkap siswa.');
            const json = await res.json();
            if (seq !== editSeqRef.current) return;

            const detail = json.data || {};
            dispatch(setStudentDetailCache({ key, detail }));
            setFormData({
                ...basePayload,
                birth_place: detail.birth_place || '',
                birth_date: detail.birth_date || '',
                religion: detail.religion || 'Islam',
                phone: detail.phone || '',
                address: detail.address || '',
                entry_year: detail.entry_year || '2026 / 2027',
                guardian_name: detail.guardian_name || '',
                guardian_relation: detail.guardian_relation || 'Ayah Kandung',
                guardian_job: detail.guardian_job || '',
                guardian_phone: detail.guardian_phone || '',
                sso_account: detail.sso_account || '',
                photo: detail.photo || null,
            });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail biodata siswa.');
        } finally {
            if (seq === editSeqRef.current) {
                setIsEditLoading(false);
            }
        }
    };

    const handleDeleteStudent = (student) => {
        setDeleteTarget(student);
    };

    const confirmDeleteStudent = () => {
        if (!deleteTarget) return;
        const student = deleteTarget;
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/siswa/${student.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menghapus data siswa.');
                }

                dispatch(patchStudentAfterMutation({ summary: json.summary, deletedId: student.id }));
                toast.warning(json.message);
                setDeleteTarget(null);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus data siswa.');
            }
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
        runLocked(async () => {
            const cleanName = sanitizeText(formData.full_name, 160);
            const cleanNisn = sanitizeCode(formData.identity_number, 32);
            if (!cleanName || !cleanNisn || !formData.class_id) {
                setFormTab(!cleanName || !cleanNisn ? 'personal' : 'academic');
                toast.error('Nama lengkap, NISN, dan Rombel wajib diisi.');
                return;
            }

            const payload = {
                full_name: cleanName,
                identity_number: cleanNisn,
                gender: formData.gender,
                unit_placement: formData.unit_placement,
                class_id: Number(formData.class_id),
                status: formData.status,
                rfid_uid: sanitizeCode(formData.rfid_uid, 40) || null,
                birth_place: sanitizeText(formData.birth_place, 120) || null,
                birth_date: sanitizeText(formData.birth_date, 60) || null,
                religion: sanitizeText(formData.religion, 40) || 'Islam',
                phone: sanitizeText(formData.phone, 30) || null,
                address: sanitizeText(formData.address, 255) || null,
                entry_year: sanitizeText(formData.entry_year, 30) || '2026 / 2027',
                guardian_name: sanitizeText(formData.guardian_name, 140) || null,
                guardian_relation: sanitizeText(formData.guardian_relation, 60) || 'Ayah Kandung',
                guardian_job: sanitizeText(formData.guardian_job, 100) || null,
                guardian_phone: sanitizeText(formData.guardian_phone, 30) || null,
                sso_account: sanitizeText(formData.sso_account, 160) || null,
                photo: formData.photo || null,
            };

            try {
                const url = editingId ? `/civitas/siswa/${editingId}` : '/civitas/siswa';
                const method = editingId ? 'PUT' : 'POST';

                const res = await fetch(url, {
                    method,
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
                    throw new Error(firstErr || json.message || 'Gagal menyimpan data siswa.');
                }

                dispatch(
                    patchStudentAfterMutation({
                        summary: json.summary,
                        detail: json.detail ? { ...json.data, ...json.detail } : null,
                    }),
                );
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan data siswa.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: `Identitas ${labelStudent}`,
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <img
                            src={resolveCachedAvatarPhoto(row.original, detailsCache)}
                            alt={row.original.full_name}
                            onError={(e) => {
                                if (!e.currentTarget.src.endsWith('/images/default-avatar.svg')) {
                                    e.currentTarget.src = '/images/default-avatar.svg';
                                }
                            }}
                            className="w-8 h-8 rounded-full object-cover bg-slate-100 border border-slate-200 shrink-0"
                        />
                        <div>
                            <Link href={`/civitas/siswa/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                {row.original.full_name}
                            </Link>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                <span className="font-mono">NISN: {row.original.identity_number || '-'}</span>
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Rombongan Belajar (Rombel)',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <Badge tone="emerald" className="rounded-sm">
                            {row.original.class_name || 'Belum Ditempatkan'}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-1">{row.original.major_name || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Putra / Putri',
                accessorKey: 'unit_placement',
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
                cell: ({ getValue }) => {
                    const val = getValue();
                    const tone = val === 'ACTIVE' ? 'emerald' : val === 'GRADUATED' ? 'blue' : 'amber';
                    return (
                        <Badge tone={tone} dot>
                            {STATUS_LABELS[val] || val}
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center justify-end gap-1">
                        <button
                            type="button"
                            title="Pairing / Scan Kartu RFID"
                            onClick={() => {
                                setPairingStudent(row.original);
                                setPairingUid(row.original.rfid_uid === 'BELUM-TAUT' ? '' : (row.original.rfid_uid || ''));
                                setTimeout(() => pairingInputRef.current?.focus(), 80);
                            }}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                        >
                            <Radio className="w-3.5 h-3.5" />
                        </button>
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
        [labelStudent, detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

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

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-28 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-36 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title={`TOTAL ${labelStudent.toUpperCase()}`} value={summary?.total_siswa ?? 0} unit={labelStudent} subtitle="Putra & Putri Aktif" color="blue" icon={Users} />
                    <StatCard title={`${labelStudent.toUpperCase()} PUTRA`} value={summary?.siswa_putra ?? 0} unit={labelStudent} subtitle="Komplek Unit SMK Putra" color="emerald" icon={UserCheck} />
                    <StatCard title={`${labelStudent.toUpperCase()} PUTRI`} value={summary?.siswa_putri ?? 0} unit={labelStudent} subtitle="Komplek Unit SMK Putri" color="orange" icon={UserCheck} />
                    <StatCard title="KARTU RFID AKTIF" value={summary?.rfid_terdaftar ?? 0} unit="Kartu" subtitle={`Cakupan ${summary?.rfid_coverage ?? '0%'}`} color="purple" icon={IdCard} />
                </div>
            )}

            <DataTable
                title={`Buku Induk ${labelStudent} Terpadu`}
                subtitle="Klik baris nama atau ikon mata untuk membuka halaman profil lengkap siswa."
                countLabel={labelStudent}
                loading={isTableLoading && !currentPageEntry}
                skeletonRows={perPage}
                serverSide
                serverMeta={meta}
                pageSize={perPage}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                    setPerPage(clampNumber(nextSize, 10, 200, 10));
                    setPage(1);
                }}
                searchValue={searchInput}
                onSearchChange={setSearchInput}
                searchPlaceholder="Cari nama siswa, NISN, kelas, atau RFID..."
                preferenceKey="civitas_siswa_daftar"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="direktori-siswa.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => {
                                setCampusFilter(e.target.value);
                                setPage(1);
                            }}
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
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'ACTIVE', label: 'Aktif' },
                                { value: 'INACTIVE', label: 'Non-Aktif' },
                                { value: 'MUTATED', label: 'Mutasi Keluar' },
                                { value: 'GRADUATED', label: 'Lulus / Alumni' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <>
                        {can('civitas.siswa.create') && (
                            <>
                                <Button variant="secondary" size="sm" leftIcon={RefreshCw} loading={isSyncing} onClick={handleSync}>
                                    Sinkronkan Data
                                </Button>
                                <Button variant="outline" size="sm" leftIcon={UserPlus} onClick={() => setShowAdmission(true)}>
                                    Penerimaan {labelStudent}
                                </Button>
                            </>
                        )}
                        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                            Tambah {labelStudent}
                        </Button>
                    </>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setStatusFilter('all');
                    setSearchInput('');
                    setPage(1);
                }}
            />

            {showAdmission && (
                <AdmissionModal
                    labelStudent={labelStudent}
                    onClose={() => setShowAdmission(false)}
                    onChanged={() => dispatch(resetStudentCache())}
                />
            )}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? `Edit Data ${labelStudent} Lengkap` : `Tambah Data ${labelStudent} Baru`}
                maxWidth="max-w-3xl"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-4">
                        <div className="h-9 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                        <div className="h-10 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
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
                                            <img
                                                src={formData.photo || '/images/default-avatar.svg'}
                                                alt="Preview"
                                                onError={(e) => {
                                                    e.currentTarget.src = '/images/default-avatar.svg';
                                                }}
                                                className="w-full h-full object-cover"
                                            />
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
                                        value={formData.full_name}
                                        onChange={(e) => setFormData((p) => ({ ...p, full_name: e.target.value }))}
                                        placeholder="Contoh: Aditya Bagus Saputra"
                                    />

                                    <Input
                                        label="NISN"
                                        required
                                        value={formData.identity_number}
                                        onChange={(e) => setFormData((p) => ({ ...p, identity_number: e.target.value }))}
                                        placeholder="0091234567"
                                    />

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <Select
                                            label="Jenis Kelamin"
                                            value={formData.gender}
                                            onChange={(e) => {
                                                const gender = e.target.value;
                                                setFormData((p) => ({
                                                    ...p,
                                                    gender,
                                                    unit_placement: gender === 'P' ? 'Putri' : 'Putra',
                                                }));
                                            }}
                                            options={[
                                                { value: 'L', label: 'Laki-laki' },
                                                { value: 'P', label: 'Perempuan' },
                                            ]}
                                        />
                                        <Select
                                            label="Unit SMK"
                                            value={formData.unit_placement}
                                            onChange={(e) => setFormData((p) => ({ ...p, unit_placement: e.target.value }))}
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
                                            label="Penempatan Rombel"
                                            value={formData.class_id}
                                            onChange={(val) => setFormData((p) => ({ ...p, class_id: val }))}
                                            options={classOptions.map((c) => ({
                                                value: String(c.id),
                                                label: c.class_name,
                                                description: `${c.major_name || '-'} (${c.campus_unit})`,
                                            }))}
                                        />
                                        <Select
                                            label="Status Siswa"
                                            value={formData.status}
                                            onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                                            options={[
                                                { value: 'ACTIVE', label: 'Aktif' },
                                                { value: 'INACTIVE', label: 'Non-Aktif' },
                                                { value: 'MUTATED', label: 'Mutasi Keluar' },
                                                { value: 'GRADUATED', label: 'Lulus / Alumni' },
                                            ]}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Input
                                            label="Tahun Masuk"
                                            value={formData.entry_year}
                                            onChange={(e) => setFormData((p) => ({ ...p, entry_year: e.target.value }))}
                                            placeholder="2026 / 2027"
                                        />
                                        <Input
                                            label="UID Kartu RFID"
                                            value={formData.rfid_uid}
                                            onChange={(e) => setFormData((p) => ({ ...p, rfid_uid: e.target.value }))}
                                            placeholder="E2:80:68:5A"
                                        />
                                    </div>
                                    <Input
                                        label="Akun Portal SSO"
                                        value={formData.sso_account}
                                        onChange={(e) => setFormData((p) => ({ ...p, sso_account: e.target.value }))}
                                        placeholder="otomatis@almujtama.sch.id"
                                    />
                                </div>
                            ) : null}
                        </Tabs>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : `Simpan Data ${labelStudent}`}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(pairingStudent)}
                onClose={() => setPairingStudent(null)}
                title={`Pairing Kartu RFID — ${pairingStudent?.full_name || ''}`}
                subtitle="Tempelkan kartu RFID pada USB reader (otomatis scan & Enter) atau ketik UID kartu secara manual."
                maxWidth="max-w-md"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!pairingStudent) return;
                        runLocked(async () => {
                            try {
                                const res = await fetch(`/civitas/siswa/${pairingStudent.id}/rfid`, {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        Accept: 'application/json',
                                        'X-CSRF-TOKEN': getCsrfToken(),
                                    },
                                    body: JSON.stringify({
                                        rfid_uid: sanitizeCode(pairingUid, 40) || null,
                                    }),
                                });
                                const json = await res.json();
                                if (!res.ok) {
                                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                                    throw new Error(firstErr || json.message || 'Gagal melakukan pairing RFID.');
                                }
                                dispatch(patchStudentAfterMutation({ summary: json.summary, detail: json.detail }));
                                toast.success(json.message || 'Pairing RFID berhasil disimpan.');
                                setPairingStudent(null);
                            } catch (err) {
                                toast.error(err.message || 'Gagal menyimpan pairing RFID.');
                            }
                        });
                    }}
                    className="space-y-4"
                >
                    <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-800">{pairingStudent?.full_name}</div>
                        <div className="text-slate-500">
                            NISN: <span className="font-mono">{pairingStudent?.identity_number || '-'}</span> • Kelas: {pairingStudent?.class_name || '-'}
                        </div>
                        <div className="text-slate-500">
                            UID Saat Ini: <span className="font-mono font-semibold text-slate-700">{pairingStudent?.rfid_uid || 'BELUM-TAUT'}</span>
                        </div>
                    </div>

                    <Input
                        ref={pairingInputRef}
                        label="UID Kartu RFID (Scan atau Ketik)"
                        placeholder="Tempelkan kartu pada RFID reader..."
                        value={pairingUid}
                        onChange={(e) => setPairingUid(e.target.value)}
                    />

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                        {pairingStudent?.rfid_uid && pairingStudent.rfid_uid !== 'BELUM-TAUT' ? (
                            <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                onClick={() => setPairingUid('')}
                            >
                                Kosongkan / Lepas
                            </Button>
                        ) : <span />}
                        <div className="flex items-center gap-2">
                            <Button type="button" variant="secondary" size="sm" onClick={() => setPairingStudent(null)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" leftIcon={Radio} loading={isLocked}>
                                Simpan Pairing RFID
                            </Button>
                        </div>
                    </div>
                </form>
            </Modal>

            <DeleteConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDeleteStudent}
                title="Hapus Data Siswa"
                itemLabel={deleteTarget ? `${deleteTarget.full_name} (NISN ${deleteTarget.identity_number || '-'})` : 'data siswa'}
                loading={isLocked}
            />
        </AppLayout>
    );
}