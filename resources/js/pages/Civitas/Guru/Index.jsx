import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, BookOpen, Camera, Edit3, Eye, GitBranch, Plus, Printer, ShieldCheck, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import DeleteConfirmModal from '../../../components/common/DeleteConfirmModal';
import CardPrintModal from '../../../components/common/CardPrintModal';
import { Badge, Button, Input, Select, Tabs } from '../../../components/ui';
import {
    patchTeacherAfterMutation,
    setTeacherDetailCache,
    setTeacherPageCache,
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

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function createEmptyTeacherForm() {
    return {
        full_name: '',
        identity_number: '',
        gender: 'L',
        unit_placement: 'Putra',
        teacher_category: 'Guru Produktif Kejuruan',
        main_subject: '',
        role_title: '',
        phone: '',
        education: 'S1 Pendidikan / Keahlian',
        employment_status: 'Guru Tetap Yayasan (GTY)',
        join_year: '2026',
        birth_place: 'Pamekasan, Jawa Timur',
        birth_date: '',
        address: '',
        rfid_uid: '',
        sso_account: '',
        status: 'ACTIVE',
        cross_campus: false,
        photo: null,
    };
}

export default function CivitasGuruIndex() {
    const dispatch = useDispatch();
    const { institution } = usePage().props;
    const cache = useSelector((state) => state.civitas.teacherCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;

    const { isLocked, runLocked } = useActionLock();
    const terms = institution?.terms || {};
    const teacherTerm = terms.teacher || 'Guru & Staf';

    const [unitFilter, setUnitFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [printTeacher, setPrintTeacher] = useState(null);
    const [isEditLoading, setIsEditLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formTab, setFormTab] = useState('personal');
    const [formData, setFormData] = useState(createEmptyTeacherForm);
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

    const cacheKey = `${unitFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            unit: unitFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/civitas/guru/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar guru.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setTeacherPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat direktori guru.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [unitFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openCreateModal = () => {
        setEditingId(null);
        setFormTab('personal');
        setFormData(createEmptyTeacherForm());
        setIsEditLoading(false);
        setShowModal(true);
    };

    const openEditModal = async (teacher) => {
        const key = String(teacher.id);
        setEditingId(teacher.id);
        setFormTab('personal');
        setShowModal(true);

        const basePayload = {
            ...createEmptyTeacherForm(),
            full_name: teacher.full_name || '',
            identity_number: teacher.identity_number || '',
            gender: teacher.gender || 'L',
            unit_placement: teacher.unit_placement || 'Putra',
            teacher_category: teacher.teacher_category || 'Guru Produktif Kejuruan',
            main_subject: teacher.main_subject || '',
            role_title: teacher.role_title || '',
            phone: teacher.phone || '',
            sso_account: teacher.sso_account || '',
            status: teacher.status || 'ACTIVE',
            cross_campus: Boolean(teacher.cross_campus),
            photo: teacher.photo || null,
        };

        if (Object.hasOwn(detailsCache, key)) {
            setFormData({ ...basePayload, ...detailsCache[key] });
            setIsEditLoading(false);
            return;
        }

        setFormData(basePayload);
        const seq = ++editSeqRef.current;
        setIsEditLoading(true);

        try {
            const res = await fetch(`/civitas/guru/${teacher.id}/detail`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat biodata kepegawaian guru.');
            const json = await res.json();
            if (seq !== editSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setTeacherDetailCache({ key, detail }));
            setFormData({
                ...basePayload,
                education: detail.education || 'S1 Pendidikan / Keahlian',
                employment_status: detail.employment_status || 'Guru Tetap Yayasan (GTY)',
                join_year: detail.join_year || '2026',
                birth_place: detail.birth_place || '',
                birth_date: detail.birth_date || '',
                address: detail.address || '',
                photo: detail.photo || null,
                rfid_uid: detail.rfid_uid === 'BELUM-TAUT' ? '' : detail.rfid_uid || '',
            });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail guru.');
        } finally {
            if (seq === editSeqRef.current) {
                setIsEditLoading(false);
            }
        }
    };

    const handleDeleteTeacher = (teacher) => {
        setDeleteTarget(teacher);
    };

    const confirmDeleteTeacher = () => {
        if (!deleteTarget) return;
        const teacher = deleteTarget;
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/guru/${teacher.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menghapus data guru.');
                }

                dispatch(patchTeacherAfterMutation({ summary: json.summary, deletedId: teacher.id }));
                toast.warning(json.message);
                setDeleteTarget(null);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus data guru.');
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
            const cleanNip = sanitizeCode(formData.identity_number, 50);
            const cleanSubject = sanitizeText(formData.main_subject, 140);
            if (!cleanName || !cleanNip || !cleanSubject) {
                setFormTab(!cleanName || !cleanNip ? 'personal' : 'academic');
                toast.error('Nama lengkap, NIP, dan mata pelajaran utama wajib diisi.');
                return;
            }

            const payload = {
                full_name: cleanName,
                identity_number: cleanNip,
                gender: formData.gender,
                unit_placement: formData.unit_placement,
                status: formData.status,
                teacher_category: formData.teacher_category,
                main_subject: cleanSubject,
                role_title: sanitizeText(formData.role_title, 140) || null,
                phone: sanitizeText(formData.phone, 30) || null,
                education: sanitizeText(formData.education, 120) || null,
                employment_status: formData.employment_status || null,
                join_year: sanitizeText(formData.join_year, 20) || null,
                birth_place: sanitizeText(formData.birth_place, 120) || null,
                birth_date: sanitizeText(formData.birth_date, 60) || null,
                address: sanitizeText(formData.address, 255) || null,
                sso_account: sanitizeText(formData.sso_account, 160) || null,
                rfid_uid: sanitizeCode(formData.rfid_uid, 40) || null,
                cross_campus: formData.unit_placement === 'Lintas Unit Pa/Pi' ? true : Boolean(formData.cross_campus),
                photo: formData.photo || null,
            };

            try {
                const url = editingId ? `/civitas/guru/${editingId}` : '/civitas/guru';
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
                    throw new Error(firstErr || json.message || 'Gagal menyimpan data guru.');
                }

                dispatch(
                    patchTeacherAfterMutation({
                        summary: json.summary,
                        detail: json.detail ? { ...json.data, ...json.detail } : null,
                    }),
                );
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan data guru.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Guru & NIP',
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
                            className="w-8 h-8 rounded-full object-cover bg-slate-100 border border-emerald-200/70 shrink-0"
                        />
                        <div>
                            <Link href={`/civitas/guru/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                {row.original.full_name}
                            </Link>
                            <p className="text-[11px] font-mono text-slate-400">
                                NIP: {row.original.identity_number || '-'}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Penempatan',
                accessorKey: 'unit_placement',
                cell: ({ row }) => (
                    <div className="space-y-1">
                        <Badge tone={row.original.cross_campus ? 'purple' : 'blue'}>
                            {row.original.unit_placement === 'Putra'
                                ? 'Unit SMK Putra'
                                : row.original.unit_placement === 'Putri'
                                    ? 'Unit SMK Putri'
                                    : row.original.unit_placement}
                        </Badge>
                        {row.original.cross_campus ? (
                            <p className="text-[10px] text-purple-600 font-semibold">Lintas Unit Pa/Pi</p>
                        ) : null}
                    </div>
                ),
            },
            {
                header: 'Mapel Utama & Amanah',
                accessorKey: 'main_subject',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-800">{row.original.main_subject || '-'}</p>
                        <p className="text-[11px] text-slate-400">{row.original.role_title || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Akun SSO & Kontak',
                accessorKey: 'sso_account',
                cell: ({ row }) => (
                    <div>
                        <p className="font-mono text-xs text-slate-700">{row.original.sso_account || '-'}</p>
                        <p className="text-[11px] text-slate-400">{row.original.phone || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'ACTIVE' ? 'emerald' : 'amber'} dot>
                        {getValue() === 'ACTIVE' ? 'Aktif Mengajar' : 'Non-Aktif'}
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
                        <button
                            type="button"
                            title="Cetak Kartu Guru"
                            onClick={() => setPrintTeacher(row.original)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                        >
                            <Printer className="w-3.5 h-3.5" />
                        </button>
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
        [detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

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
                    <StatCard title="TOTAL GURU & ASATIDZ" value={summary?.total_guru ?? 0} unit="Pendidik" subtitle="Produktif, Adaptif & Asatidz" color="blue" icon={Users} />
                    <StatCard title="PENUGASAN LINTAS UNIT" value={summary?.guru_lintas_unit ?? 0} unit="Guru" subtitle="Mengajar di Putra & Putri" color="purple" icon={GitBranch} />
                    <StatCard title="GURU KEJURUAN PRODUKTIF" value={summary?.guru_produktif ?? 0} unit="Pendidik" subtitle="Pengampu Kompetensi PPLG/TBS" color="emerald" icon={Award} />
                    <StatCard title="WALI KELAS & KONSELOR BK" value={summary?.wali_bk_count ?? 0} unit="Pembina" subtitle="Pembinaan Akademik & Karakter" color="orange" icon={ShieldCheck} />
                </div>
            )}

            <DataTable
                title="Daftar Pendidik & Asatidz Terverifikasi"
                subtitle="Klik nama guru atau ikon mata untuk membuka profil kepegawaian dan jadwal mengajar."
                countLabel="Guru"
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
                searchPlaceholder="Cari nama guru, mapel, atau NIP..."
                preferenceKey="civitas_guru_daftar"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="direktori-guru.csv"
                filters={(
                    <Select
                        inlinePrefix="Penempatan:"
                        size="sm"
                        value={unitFilter}
                        onChange={(e) => {
                            setUnitFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Penempatan' },
                            { value: 'Putra', label: 'Unit SMK Putra' },
                            { value: 'Putri', label: 'Unit SMK Putri' },
                            { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah Guru
                    </Button>
                )}
                onResetFilters={() => {
                    setUnitFilter('all');
                    setSearchInput('');
                    setPage(1);
                }}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Edit Data Guru & Pendidik' : 'Tambah Data Guru Baru'}
                maxWidth="max-w-3xl"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-4">
                        <div className="h-9 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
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
                                        value={formData.full_name}
                                        onChange={(e) => setFormData((p) => ({ ...p, full_name: e.target.value }))}
                                        placeholder="Contoh: Ahmad Fauzi, S.Kom., M.T."
                                    />
                                    <Input
                                        label="NIP / NUPTK"
                                        required
                                        value={formData.identity_number}
                                        onChange={(e) => setFormData((p) => ({ ...p, identity_number: e.target.value }))}
                                        placeholder="199402102022031001"
                                    />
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
                                            value={formData.teacher_category}
                                            onChange={(e) => setFormData((p) => ({ ...p, teacher_category: e.target.value }))}
                                            options={[
                                                { value: 'Guru Produktif Kejuruan', label: 'Guru Produktif Kejuruan' },
                                                { value: 'Guru Normatif / Adaptif', label: 'Guru Normatif / Adaptif' },
                                                { value: 'Guru Muatan Khusus / Agama', label: 'Guru Muatan Khusus / Agama' },
                                                { value: 'Guru BK / Konselor', label: 'Guru BK / Konselor' },
                                            ]}
                                        />
                                        <Select
                                            label="Penempatan Unit"
                                            value={formData.unit_placement}
                                            onChange={(e) => setFormData((p) => ({ ...p, unit_placement: e.target.value }))}
                                            options={[
                                                { value: 'Putra', label: 'Unit SMK Putra' },
                                                { value: 'Putri', label: 'Unit SMK Putri' },
                                                { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                                            ]}
                                        />
                                    </div>
                                    <Input
                                        label="Mata Pelajaran Utama"
                                        required
                                        value={formData.main_subject}
                                        onChange={(e) => setFormData((p) => ({ ...p, main_subject: e.target.value }))}
                                        placeholder="Pemrograman Web & Perangkat Bergerak"
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Input
                                            label="Amanah / Tugas Tambahan"
                                            value={formData.role_title}
                                            onChange={(e) => setFormData((p) => ({ ...p, role_title: e.target.value }))}
                                            placeholder="Wali Kelas XII PPLG 1"
                                        />
                                        <Select
                                            label="Status Aktif"
                                            value={formData.status}
                                            onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                                            options={[
                                                { value: 'ACTIVE', label: 'Aktif Mengajar' },
                                                { value: 'INACTIVE', label: 'Non-Aktif' },
                                            ]}
                                        />
                                    </div>
                                </div>
                            ) : null}

                            {formTab === 'access' ? (
                                <div className="space-y-3.5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Input
                                            label="No. WhatsApp"
                                            value={formData.phone}
                                            onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                                            placeholder="0812-3456-7890"
                                        />
                                        <Input
                                            label="UID Kartu RFID Guru"
                                            value={formData.rfid_uid}
                                            onChange={(e) => setFormData((p) => ({ ...p, rfid_uid: e.target.value }))}
                                            placeholder="GR-001-A1"
                                        />
                                    </div>
                                    <Input
                                        label="Akun SSO Email"
                                        value={formData.sso_account}
                                        onChange={(e) => setFormData((p) => ({ ...p, sso_account: e.target.value }))}
                                        placeholder="otomatis@almujtama.sch.id"
                                    />
                                    <Input
                                        label="Alamat Domisili"
                                        value={formData.address}
                                        onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                                        placeholder="Komplek Pendidik Pesantren Al-Mujtama"
                                    />
                                </div>
                            ) : null}
                        </Tabs>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Data Guru'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <CardPrintModal
                open={Boolean(printTeacher)}
                onClose={() => setPrintTeacher(null)}
                person={printTeacher}
                targetType="TEACHER"
            />

            <DeleteConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDeleteTeacher}
                title="Hapus Data Guru"
                itemLabel={deleteTarget?.full_name || 'data guru'}
                loading={isLocked}
            />
        </AppLayout>
    );
}
