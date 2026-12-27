import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, Edit3, Layers, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchClassAfterCreate,
    patchClassAfterDelete,
    patchClassAfterUpdate,
    setClassDetailCache,
    setClassPageCache,
} from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

const STATUS_META = {
    ACTIVE: { label: 'Aktif', tone: 'emerald' },
    INACTIVE: { label: 'Non-Aktif', tone: 'amber' },
    ARCHIVED: { label: 'Arsip', tone: 'slate' },
};

function createEmptyClass(academicYearOptions = [], majorOptions = []) {
    const defaultYear = academicYearOptions.find((y) => y.is_active) || academicYearOptions[0];
    const defaultMajor = majorOptions[0];

    return {
        academic_year_id: defaultYear ? String(defaultYear.id) : '',
        major_id: defaultMajor ? String(defaultMajor.id) : '',
        class_code: '',
        class_name: '',
        grade_level: 'X',
        campus_unit: 'Putra',
        homeroom_teacher_name: '',
        capacity: 36,
        students_count: 30,
        status: 'ACTIVE',
        notes: '',
    };
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function StatCardSkeleton() {
    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden animate-pulse">
            <div className="w-[3px] shrink-0 bg-slate-200" />
            <div className="p-4 flex-1 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-sm bg-slate-200/80 shrink-0" />
                <div className="flex-1 space-y-2">
                    <div className="h-2.5 w-24 bg-slate-200/80 rounded-sm" />
                    <div className="h-5 w-16 bg-slate-200/90 rounded-sm" />
                    <div className="h-2.5 w-32 bg-slate-100 rounded-sm" />
                </div>
            </div>
        </div>
    );
}

export default function AkademikRombel() {
    const dispatch = useDispatch();
    const pagesCache = useSelector((state) => state.academic.classCache?.pages || {});
    const detailsCache = useSelector((state) => state.academic.classCache?.details || {});
    const cachedSummary = useSelector((state) => state.academic.classCache?.summary || null);
    const academicYearOptions = useSelector((state) => state.academic.classCache?.academicYearOptions || []);
    const majorOptions = useSelector((state) => state.academic.classCache?.majorOptions || []);
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [campusFilter, setCampusFilter] = useState('ALL');
    const [gradeFilter, setGradeFilter] = useState('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(() => createEmptyClass());
    const [deleteTarget, setDeleteTarget] = useState(null);

    const requestSeqRef = useRef(0);
    const editSeqRef = useRef(0);
    const editAbortRef = useRef(null);
    const editInFlightRef = useRef(new Map());

    useEffect(() => {
        const cleanSearch = sanitizeText(searchInput, 40);
        if (cleanSearch === debouncedSearch) return undefined;

        const timer = window.setTimeout(() => {
            setDebouncedSearch(cleanSearch);
            setPage(1);
        }, 300);

        return () => window.clearTimeout(timer);
    }, [searchInput, debouncedSearch]);

    const cacheKey = useMemo(
        () => `${campusFilter}|${gradeFilter}|${debouncedSearch}|${perPage}|${page}`,
        [campusFilter, gradeFilter, debouncedSearch, perPage, page],
    );

    const currentEntry = pagesCache[cacheKey] || null;

    useEffect(() => {
        if (currentEntry) {
            setIsLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        const currentSeq = ++requestSeqRef.current;
        setIsLoading(true);

        const params = new URLSearchParams({
            page: String(page),
            per_page: String(perPage),
            campus_unit: campusFilter,
            grade_level: gradeFilter,
            search: debouncedSearch,
        });

        fetch(`/akademik/rombel/records?${params.toString()}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat daftar rombel.');
                }
                return response.json();
            })
            .then((payload) => {
                if (requestSeqRef.current !== currentSeq) return;
                dispatch(
                    setClassPageCache({
                        cacheKey,
                        items: Array.isArray(payload.data) ? payload.data : [],
                        meta: payload.meta || {
                            current_page: page,
                            last_page: 1,
                            per_page: perPage,
                            total: 0,
                            from: 0,
                            to: 0,
                        },
                        summary: payload.summary || null,
                        academicYearOptions: payload.academic_year_options || [],
                        majorOptions: payload.major_options || [],
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Terjadi kesalahan saat memuat daftar rombel.');
            })
            .finally(() => {
                if (requestSeqRef.current === currentSeq) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [cacheKey, currentEntry, campusFilter, debouncedSearch, dispatch, gradeFilter, page, perPage]);

    useEffect(() => () => editAbortRef.current?.abort(), []);

    const closeModal = () => {
        editAbortRef.current?.abort();
        setShowModal(false);
        setIsEditLoading(false);
    };

    const openCreate = () => {
        editAbortRef.current?.abort();
        setEditingId(null);
        setIsEditLoading(false);
        setForm(createEmptyClass(academicYearOptions, majorOptions));
        setShowModal(true);
    };

    const openEdit = async (schoolClass) => {
        const recordKey = String(schoolClass.id);
        setEditingId(schoolClass.id);
        setShowModal(true);

        const baseForm = {
            academic_year_id: schoolClass.academic_year_id ? String(schoolClass.academic_year_id) : '',
            major_id: schoolClass.major_id ? String(schoolClass.major_id) : '',
            class_code: schoolClass.class_code || '',
            class_name: schoolClass.class_name || '',
            grade_level: schoolClass.grade_level || 'X',
            campus_unit: schoolClass.campus_unit || 'Putra',
            homeroom_teacher_name: schoolClass.homeroom_teacher_name || '',
            capacity: schoolClass.capacity ?? 36,
            students_count: schoolClass.students_count ?? 0,
            status: schoolClass.status || 'ACTIVE',
        };

        const hasCachedNotes =
            Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(schoolClass, 'notes');

        if (hasCachedNotes) {
            const storedNotes = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : schoolClass.notes;
            setForm({ ...baseForm, notes: storedNotes || '' });
            setIsEditLoading(false);
            return;
        }

        setForm({ ...baseForm, notes: '' });
        setIsEditLoading(true);
        const seq = ++editSeqRef.current;

        try {
            let promise = editInFlightRef.current.get(recordKey);
            if (!promise) {
                editAbortRef.current?.abort();
                const controller = new AbortController();
                editAbortRef.current = controller;

                promise = fetch(`/akademik/rombel/${schoolClass.id}`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) {
                            throw new Error('Gagal memuat catatan rombel.');
                        }
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedNotes = payload?.data?.notes ?? '';
                        dispatch(setClassDetailCache({ id: schoolClass.id, notes: fetchedNotes }));
                        return fetchedNotes;
                    })
                    .finally(() => {
                        editInFlightRef.current.delete(recordKey);
                    });

                editInFlightRef.current.set(recordKey, promise);
            }

            const notesValue = await promise;
            if (editSeqRef.current !== seq) return;
            setForm({ ...baseForm, notes: notesValue || '' });
        } catch (error) {
            if (error?.name === 'AbortError') return;
            toast.error(error?.message || 'Gagal memuat catatan rombel.');
        } finally {
            if (editSeqRef.current === seq) {
                setIsEditLoading(false);
            }
        }
    };

    const handleSaveRombel = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const payload = {
                academic_year_id: Number(form.academic_year_id),
                major_id: Number(form.major_id),
                class_code: sanitizeCode(form.class_code, 40),
                class_name: sanitizeText(form.class_name, 100),
                grade_level: ['X', 'XI', 'XII'].includes(form.grade_level) ? form.grade_level : 'X',
                campus_unit: form.campus_unit === 'Putri' ? 'Putri' : 'Putra',
                homeroom_teacher_name: sanitizeText(form.homeroom_teacher_name, 140),
                capacity: clampNumber(form.capacity, 1, 50, 36),
                students_count: clampNumber(form.students_count, 0, 50, 30),
                status: ['ACTIVE', 'INACTIVE', 'ARCHIVED'].includes(form.status) ? form.status : 'ACTIVE',
                notes: sanitizeText(form.notes, 1000) || null,
            };

            if (!payload.academic_year_id || !payload.major_id || !payload.class_code || !payload.class_name || !payload.homeroom_teacher_name) {
                toast.error('Tahun ajaran, jurusan, kode, nama rombel, dan wali kelas wajib diisi.');
                return;
            }

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/rombel/${editingId}` : '/akademik/rombel';
            const method = isEditing ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(payload),
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
                toast.error(firstError || json?.message || 'Gagal menyimpan data rombel.');
                return;
            }

            if (isEditing) {
                dispatch(patchClassAfterUpdate({ item: json.data, summary: json.summary }));
            } else {
                dispatch(patchClassAfterCreate({ item: json.data, summary: json.summary }));
                setPage(1);
            }

            toast.success(json.message || 'Rombel berhasil disimpan.');
            setShowModal(false);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        runLocked(async () => {
            const response = await fetch(`/akademik/rombel/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal menghapus rombel.');
                return;
            }

            const remainingRows = (currentEntry?.items?.length || 1) - 1;
            const nextPage = remainingRows === 0 && page > 1 ? page - 1 : page;
            dispatch(patchClassAfterDelete({ deletedId: deleteTarget.id, summary: json.summary }));
            toast.success(json.message || 'Rombel berhasil dihapus.');
            setDeleteTarget(null);
            if (nextPage !== page) {
                setPage(nextPage);
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode',
                accessorKey: 'class_code',
                cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span>,
            },
            {
                header: 'Nama Rombel',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <span className="font-semibold text-slate-900">{row.original.class_name}</span>
                        <p className="text-[11px] text-slate-500">
                            {row.original.major_code || '-'} &bull; {row.original.academic_year_name || '-'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'campus_unit',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            { header: 'Wali Kelas', accessorKey: 'homeroom_teacher_name' },
            {
                header: 'Siswa / Kapasitas',
                accessorKey: 'students_count',
                cell: ({ row }) => (
                    <span className="font-mono font-bold text-emerald-700">
                        {row.original.students_count}/{row.original.capacity} Siswa
                    </span>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const meta = STATUS_META[getValue()] || { label: getValue(), tone: 'slate' };
                    return (
                        <Badge tone={meta.tone} dot>
                            {meta.label}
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
                    <div className="inline-flex items-center gap-1">
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => openEdit(row.original)}
                            title="Edit Rombel"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer disabled:opacity-50"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => setDeleteTarget(row.original)}
                            title="Hapus Rombel"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [isLocked, detailsCache],
    );

    const rows = currentEntry?.items || [];
    const meta = currentEntry?.meta || {
        current_page: page,
        last_page: 1,
        per_page: perPage,
        total: 0,
        from: 0,
        to: 0,
    };

    const showCardSkeleton = isLoading && !cachedSummary;

    return (
        <AppLayout
            title="Rombel (Kelas)"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Rombel (Kelas)' },
            ]}
        >
            <PageHeader variant="list" title="Rombel (Kelas)" description="Manajemen rombongan belajar aktif, penempatan wali kelas, dan kapasitas siswa per unit SMK." />

            {showCardSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="TOTAL ROMBEL" value={cachedSummary?.total_count ?? 0} unit="Rombel" subtitle="Putra & Putri Aktif" color="blue" icon={Layers} />
                    <StatCard title="GURU WALI KELAS" value={cachedSummary?.homeroom_count ?? 0} unit="Wali" subtitle="Aktif membina kelas" color="emerald" icon={UserCheck} />
                    <StatCard title="SISWA TERALOKASI" value={cachedSummary?.total_students ?? 0} unit="Siswa" subtitle="Total populasi dalam rombel" color="purple" icon={Users} />
                    <StatCard title="KOMPOSISI UNIT SMK" value={`${cachedSummary?.putra_count ?? 0} / ${cachedSummary?.putri_count ?? 0}`} unit="Pa / Pi" subtitle="Sebaran Putra & Putri" color="orange" icon={Building2} />
                </div>
            )}

            <DataTable
                title="Daftar Rombongan Belajar (Rombel)"
                subtitle="Distribusi rombel per jurusan PPLG dan Tata Busana."
                countLabel="Rombel"
                searchPlaceholder="Cari kode, nama kelas, wali..."
                data={rows}
                columns={columns}
                exportFilename="daftar-rombel-smk.csv"
                preferenceKey="akademik_rombel"
                loading={isLoading && !currentEntry}
                skeletonRows={perPage}
                serverSide
                serverMeta={{
                    currentPage: meta.current_page,
                    lastPage: meta.last_page,
                    perPage: meta.per_page,
                    total: meta.total,
                    from: meta.from,
                    to: meta.to,
                    searchValue: searchInput,
                    onSearchChange: (val) => setSearchInput(val),
                    onPageChange: (nextPage) => setPage(nextPage),
                    onPerPageChange: (nextSize) => {
                        setPerPage(nextSize);
                        setPage(1);
                    },
                }}
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => {
                                setCampusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'ALL', label: 'Semua Unit' },
                                { value: 'Putra', label: 'Unit SMK Putra' },
                                { value: 'Putri', label: 'Unit SMK Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Tingkat:"
                            size="sm"
                            value={gradeFilter}
                            onChange={(e) => {
                                setGradeFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'ALL', label: 'Semua Tingkat' },
                                { value: 'X', label: 'Kelas X' },
                                { value: 'XI', label: 'Kelas XI' },
                                { value: 'XII', label: 'Kelas XII' },
                            ]}
                        />
                    </div>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
                        Tambah Rombel
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('ALL');
                    setGradeFilter('ALL');
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                }}
            />

            <Modal
                open={showModal}
                onClose={closeModal}
                title={editingId ? 'Edit Rombel' : 'Tambah Rombel Baru'}
                subtitle={
                    editingId
                        ? 'Perbarui data rombongan belajar, wali kelas, atau kapasitas siswa.'
                        : 'Tambahkan rombongan belajar baru untuk tahun ajaran berjalan.'
                }
                maxWidth="max-w-xl"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="h-9 bg-slate-100 rounded-sm" />
                            <div className="h-9 bg-slate-100 rounded-sm" />
                        </div>
                        <div className="h-20 bg-slate-200/80 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSaveRombel} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Tahun Ajaran"
                                value={form.academic_year_id}
                                onChange={(e) => setForm((p) => ({ ...p, academic_year_id: e.target.value }))}
                                options={academicYearOptions.map((y) => ({
                                    value: String(y.id),
                                    label: y.is_active ? `${y.name} (Aktif)` : y.name,
                                }))}
                            />
                            <Select
                                label="Jurusan"
                                value={form.major_id}
                                onChange={(e) => setForm((p) => ({ ...p, major_id: e.target.value }))}
                                options={majorOptions.map((m) => ({
                                    value: String(m.id),
                                    label: `${m.code} — ${m.name}`,
                                }))}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Input
                                label="Kode Rombel"
                                required
                                value={form.class_code}
                                onChange={(e) => setForm((p) => ({ ...p, class_code: e.target.value }))}
                                placeholder="XII-PPLG-3"
                            />
                            <Input
                                label="Nama Rombel"
                                required
                                value={form.class_name}
                                onChange={(e) => setForm((p) => ({ ...p, class_name: e.target.value }))}
                                placeholder="XII PPLG 3"
                                containerClassName="sm:col-span-2"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Select
                                label="Tingkat"
                                value={form.grade_level}
                                onChange={(e) => setForm((p) => ({ ...p, grade_level: e.target.value }))}
                                options={[
                                    { value: 'X', label: 'Kelas X' },
                                    { value: 'XI', label: 'Kelas XI' },
                                    { value: 'XII', label: 'Kelas XII' },
                                ]}
                            />
                            <Select
                                label="Unit SMK"
                                value={form.campus_unit}
                                onChange={(e) => setForm((p) => ({ ...p, campus_unit: e.target.value }))}
                                options={[
                                    { value: 'Putra', label: 'Unit SMK Putra' },
                                    { value: 'Putri', label: 'Unit SMK Putri' },
                                ]}
                            />
                            <Select
                                label="Status"
                                value={form.status}
                                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'ACTIVE', label: 'Aktif' },
                                    { value: 'INACTIVE', label: 'Non-Aktif' },
                                    { value: 'ARCHIVED', label: 'Arsip' },
                                ]}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Input
                                label="Wali Kelas"
                                required
                                value={form.homeroom_teacher_name}
                                onChange={(e) => setForm((p) => ({ ...p, homeroom_teacher_name: e.target.value }))}
                                placeholder="Ahmad Fauzi, S.Kom., M.T."
                                containerClassName="sm:col-span-1"
                            />
                            <Input
                                label="Jumlah Siswa"
                                type="number"
                                min="0"
                                max="50"
                                value={form.students_count}
                                onChange={(e) => setForm((p) => ({ ...p, students_count: e.target.value }))}
                            />
                            <Input
                                label="Kapasitas Maks."
                                type="number"
                                min="1"
                                max="50"
                                value={form.capacity}
                                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                            />
                        </div>
                        <Textarea
                            label="Catatan Rombel (Opsional)"
                            rows={2}
                            value={form.notes}
                            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                            placeholder="Catatan pembinaan kelas, jadwal lab, atau ruang kelas..."
                        />
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeModal}>Batal</Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Rombel'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Rombel"
                subtitle="Tindakan ini menghapus data rombongan belajar."
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed">
                        Yakin ingin menghapus rombel{' '}
                        <span className="font-bold text-slate-900">{deleteTarget?.class_name}</span> ({deleteTarget?.class_code})?
                    </p>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
                            Batal
                        </Button>
                        <Button variant="danger" size="sm" loading={isLocked} onClick={handleConfirmDelete}>
                            Ya, Hapus Data
                        </Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
