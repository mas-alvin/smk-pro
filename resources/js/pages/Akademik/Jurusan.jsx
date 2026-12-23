import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, CheckCircle2, Cpu, Edit3, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchMajorAfterCreate,
    patchMajorAfterDelete,
    patchMajorAfterUpdate,
    setMajorDetailCache,
    setMajorPageCache,
} from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

const STATUS_META = {
    ACTIVE: { label: 'Aktif', tone: 'emerald' },
    INACTIVE: { label: 'Non-Aktif', tone: 'amber' },
};

function createEmptyMajor() {
    return {
        code: '',
        name: '',
        field: 'Teknologi Informasi & Rekayasa Perangkat Lunak',
        campus_scope: 'Putra & Putri',
        head_name: '',
        accreditation: 'A (Unggul)',
        spmb_quota: 72,
        status: 'ACTIVE',
        description: '',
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

export default function AkademikJurusan() {
    const dispatch = useDispatch();
    const pagesCache = useSelector((state) => state.academic.majorCache?.pages || {});
    const detailsCache = useSelector((state) => state.academic.majorCache?.details || {});
    const cachedSummary = useSelector((state) => state.academic.majorCache?.summary || null);
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [campusFilter, setCampusFilter] = useState('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(createEmptyMajor);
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
        () => `${statusFilter}|${campusFilter}|${debouncedSearch}|${perPage}|${page}`,
        [statusFilter, campusFilter, debouncedSearch, perPage, page],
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
            status: statusFilter,
            campus_scope: campusFilter,
            search: debouncedSearch,
        });

        fetch(`/akademik/jurusan/records?${params.toString()}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat daftar jurusan.');
                }
                return response.json();
            })
            .then((payload) => {
                if (requestSeqRef.current !== currentSeq) return;
                dispatch(
                    setMajorPageCache({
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
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Terjadi kesalahan saat memuat daftar jurusan.');
            })
            .finally(() => {
                if (requestSeqRef.current === currentSeq) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [cacheKey, currentEntry, campusFilter, debouncedSearch, dispatch, page, perPage, statusFilter]);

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
        setForm(createEmptyMajor());
        setShowModal(true);
    };

    const openEdit = async (major) => {
        const recordKey = String(major.id);
        setEditingId(major.id);
        setShowModal(true);

        const baseForm = {
            code: major.code || '',
            name: major.name || '',
            field: major.field || '',
            campus_scope: major.campus_scope || 'Putra & Putri',
            head_name: major.head_name || '',
            accreditation: major.accreditation || 'A (Unggul)',
            spmb_quota: major.spmb_quota ?? 72,
            status: major.status || 'ACTIVE',
        };

        const hasCachedDescription =
            Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(major, 'description');

        if (hasCachedDescription) {
            const storedDesc = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : major.description;
            setForm({ ...baseForm, description: storedDesc || '' });
            setIsEditLoading(false);
            return;
        }

        setForm({ ...baseForm, description: '' });
        setIsEditLoading(true);
        const seq = ++editSeqRef.current;

        try {
            let promise = editInFlightRef.current.get(recordKey);
            if (!promise) {
                editAbortRef.current?.abort();
                const controller = new AbortController();
                editAbortRef.current = controller;

                promise = fetch(`/akademik/jurusan/${major.id}`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) {
                            throw new Error('Gagal memuat deskripsi jurusan.');
                        }
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedDesc = payload?.data?.description ?? '';
                        dispatch(setMajorDetailCache({ id: major.id, description: fetchedDesc }));
                        return fetchedDesc;
                    })
                    .finally(() => {
                        editInFlightRef.current.delete(recordKey);
                    });

                editInFlightRef.current.set(recordKey, promise);
            }

            const descValue = await promise;
            if (editSeqRef.current !== seq) return;
            setForm({ ...baseForm, description: descValue || '' });
        } catch (error) {
            if (error?.name === 'AbortError') return;
            toast.error(error?.message || 'Gagal memuat deskripsi jurusan.');
        } finally {
            if (editSeqRef.current === seq) {
                setIsEditLoading(false);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const payload = {
                code: sanitizeCode(form.code, 20),
                name: sanitizeText(form.name, 150),
                field: sanitizeText(form.field, 120) || null,
                campus_scope: ['Putra & Putri', 'Putra', 'Putri'].includes(form.campus_scope)
                    ? form.campus_scope
                    : 'Putra & Putri',
                head_name: sanitizeText(form.head_name, 150),
                accreditation: sanitizeText(form.accreditation, 30) || 'A (Unggul)',
                spmb_quota: clampNumber(form.spmb_quota, 1, 500, 72),
                status: form.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
                description: sanitizeText(form.description, 1500) || null,
            };

            if (!payload.code || !payload.name || !payload.head_name) {
                toast.error('Kode, nama kompetensi keahlian, dan nama Kaprog wajib diisi.');
                return;
            }

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/jurusan/${editingId}` : '/akademik/jurusan';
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
                toast.error(firstError || json?.message || 'Gagal menyimpan data jurusan.');
                return;
            }

            if (isEditing) {
                dispatch(patchMajorAfterUpdate({ item: json.data, summary: json.summary }));
            } else {
                dispatch(patchMajorAfterCreate({ item: json.data, summary: json.summary }));
                setPage(1);
            }

            toast.success(json.message || 'Data jurusan berhasil disimpan.');
            setShowModal(false);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        runLocked(async () => {
            const response = await fetch(`/akademik/jurusan/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal menghapus jurusan.');
                return;
            }

            const remainingRows = (currentEntry?.items?.length || 1) - 1;
            const nextPage = remainingRows === 0 && page > 1 ? page - 1 : page;
            dispatch(patchMajorAfterDelete({ deletedId: deleteTarget.id, summary: json.summary }));
            toast.success(json.message || 'Jurusan berhasil dihapus.');
            setDeleteTarget(null);
            if (nextPage !== page) {
                setPage(nextPage);
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode & Kompetensi Keahlian',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <span className="px-2 py-1 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-bold shrink-0">
                            {row.original.code}
                        </span>
                        <div>
                            <p className="font-semibold text-slate-900">{row.original.name}</p>
                            <p className="text-[11px] text-slate-500">{row.original.field || '-'}</p>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Unit Sekolah',
                accessorKey: 'campus_scope',
                cell: ({ getValue }) => <Badge tone="blue">{getValue()}</Badge>,
            },
            {
                header: 'Ketua Program Keahlian',
                accessorKey: 'head_name',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue()}</span>,
            },
            {
                header: 'Akreditasi & Kuota',
                accessorKey: 'spmb_quota',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <Badge tone="purple">{row.original.accreditation}</Badge>
                        <span className="text-xs text-slate-600 font-medium">{row.original.spmb_quota} Kursi</span>
                    </div>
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
                            title="Edit Jurusan"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer disabled:opacity-50"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => setDeleteTarget(row.original)}
                            title="Hapus Jurusan"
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
            title="Jurusan & Kompetensi"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Jurusan & Kompetensi' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Cpu}
                title="Manajemen Jurusan & Kompetensi Keahlian"
                description="Master program keahlian SMK, penetapan ketua program keahlian (Kaprog), kuota SPMB, dan status akreditasi."
            />

            {showCardSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="TOTAL JURUSAN"
                        value={cachedSummary?.total_count ?? 0}
                        unit="Program"
                        subtitle="Katalog kompetensi keahlian"
                        color="blue"
                        icon={Cpu}
                    />
                    <StatCard
                        title="JURUSAN AKTIF"
                        value={cachedSummary?.active_count ?? 0}
                        unit="Program"
                        subtitle="Berjalan di Unit Putra & Putri"
                        color="emerald"
                        icon={CheckCircle2}
                    />
                    <StatCard
                        title="KUOTA SPMB AKTIF"
                        value={cachedSummary?.active_quota ?? 0}
                        unit="Kursi"
                        subtitle="Daya tampung kelas X baru"
                        color="orange"
                        icon={Users}
                    />
                    <StatCard
                        title="AKREDITASI UNGGUL (A)"
                        value={cachedSummary?.accredited_a_count ?? 0}
                        unit="Program"
                        subtitle="Terverifikasi akreditasi A"
                        color="purple"
                        icon={Award}
                    />
                </div>
            )}

            <DataTable
                title="Katalog Kompetensi Keahlian SMK"
                subtitle="Kelola profil jurusan yang terintegrasi dengan rombel, jadwal KBM, dan PKL industri."
                countLabel="Jurusan"
                searchPlaceholder="Cari kode, nama jurusan, atau Kaprog..."
                data={rows}
                columns={columns}
                exportFilename="jurusan-kompetensi-smk.csv"
                preferenceKey="akademik_jurusan"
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
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'ALL', label: 'Semua Status' },
                                { value: 'ACTIVE', label: 'Aktif' },
                                { value: 'INACTIVE', label: 'Non-Aktif' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Unit:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => {
                                setCampusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'ALL', label: 'Semua Unit' },
                                { value: 'Putra & Putri', label: 'Putra & Putri' },
                                { value: 'Putra', label: 'Khusus Putra' },
                                { value: 'Putri', label: 'Khusus Putri' },
                            ]}
                        />
                    </div>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
                        Tambah Jurusan
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('ALL');
                    setCampusFilter('ALL');
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                }}
            />

            <Modal
                open={showModal}
                onClose={closeModal}
                title={editingId ? 'Edit Kompetensi Keahlian' : 'Tambah Jurusan Baru'}
                subtitle={
                    editingId
                        ? 'Perbarui profil program keahlian, Kaprog, atau kuota penerimaan.'
                        : 'Lengkapi informasi program keahlian baru untuk sekolah.'
                }
                maxWidth="max-w-xl"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="grid grid-cols-3 gap-3">
                            <div className="h-9 bg-slate-100 rounded-sm" />
                            <div className="h-9 bg-slate-100 rounded-sm col-span-2" />
                        </div>
                        <div className="h-20 bg-slate-200/80 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Input
                                label="Kode Jurusan"
                                required
                                value={form.code}
                                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                                placeholder="PPLG"
                            />
                            <Input
                                label="Nama Kompetensi Keahlian"
                                required
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                placeholder="Pengembangan Perangkat Lunak dan Gim"
                                containerClassName="sm:col-span-2"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Bidang Keahlian"
                                value={form.field}
                                onChange={(e) => setForm((p) => ({ ...p, field: e.target.value }))}
                                placeholder="Teknologi Informasi & Komunikasi"
                            />
                            <Select
                                label="Cakupan Unit Sekolah"
                                value={form.campus_scope}
                                onChange={(e) => setForm((p) => ({ ...p, campus_scope: e.target.value }))}
                                options={[
                                    { value: 'Putra & Putri', label: 'Putra & Putri' },
                                    { value: 'Putra', label: 'Putra' },
                                    { value: 'Putri', label: 'Putri' },
                                ]}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Ketua Program Keahlian (Kaprog)"
                                required
                                value={form.head_name}
                                onChange={(e) => setForm((p) => ({ ...p, head_name: e.target.value }))}
                                placeholder="Ahmad Fauzi, S.Kom., M.T."
                            />
                            <Input
                                label="Predikat Akreditasi"
                                value={form.accreditation}
                                onChange={(e) => setForm((p) => ({ ...p, accreditation: e.target.value }))}
                                placeholder="A (Unggul)"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Kuota SPMB Kelas X"
                                type="number"
                                min="1"
                                max="500"
                                value={form.spmb_quota}
                                onChange={(e) => setForm((p) => ({ ...p, spmb_quota: e.target.value }))}
                            />
                            <Select
                                label="Status Program"
                                value={form.status}
                                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'ACTIVE', label: 'Aktif' },
                                    { value: 'INACTIVE', label: 'Non-Aktif' },
                                ]}
                            />
                        </div>
                        <Textarea
                            label="Deskripsi & Profil Kompetensi (Opsional)"
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Ringkasan kurikulum inti, prospek industri, atau fokus keahlian..."
                        />
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeModal}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Jurusan'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Jurusan"
                subtitle="Tindakan ini menghapus data program keahlian dari katalog."
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed">
                        Yakin ingin menghapus jurusan{' '}
                        <span className="font-bold text-slate-900">{deleteTarget?.name}</span> ({deleteTarget?.code})?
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
