import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Archive,
    Calendar,
    CalendarCheck,
    CheckCircle2,
    DatabaseZap,
    Pencil,
    Plus,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchAcademicYearAfterActivate,
    patchAcademicYearAfterCreate,
    patchAcademicYearAfterDelete,
    patchAcademicYearAfterUpdate,
    setAcademicYearDetailCache,
    setAcademicYearPageCache,
} from '../../store/slices/academicSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

const STATUS_META = {
    ACTIVE: { label: 'Aktif', tone: 'emerald' },
    SCHEDULED: { label: 'Terjadwal', tone: 'blue' },
    ARCHIVED: { label: 'Arsip', tone: 'slate' },
};

const EMPTY_FORM = {
    name: '',
    start_date: '',
    end_date: '',
    status: 'SCHEDULED',
    notes: '',
};

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function formatDateRange(startDate, endDate) {
    if (!startDate || !endDate) return '-';
    return `${startDate} s.d. ${endDate}`;
}

function StatCardSkeleton() {
    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden animate-pulse">
            <div className="w-[3px] shrink-0 bg-slate-200" />
            <div className="p-4 flex-1 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-sm bg-slate-200/80 shrink-0" />
                <div className="flex-1 space-y-2">
                    <div className="h-2.5 w-24 bg-slate-200/80 rounded-sm" />
                    <div className="h-5 w-20 bg-slate-200/90 rounded-sm" />
                    <div className="h-2.5 w-32 bg-slate-100 rounded-sm" />
                </div>
            </div>
        </div>
    );
}

export default function AkademikTahunAjaran() {
    const dispatch = useDispatch();
    const pagesCache = useSelector((state) => state.academic.academicYearCache?.pages || {});
    const detailsCache = useSelector((state) => state.academic.academicYearCache?.details || {});
    const cachedSummary = useSelector((state) => state.academic.academicYearCache?.summary || null);
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(5);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isLoading, setIsLoading] = useState(true);
    const [dataOrigin, setDataOrigin] = useState('server');
    const [isEditLoading, setIsEditLoading] = useState(false);
    const [editNotesFromCache, setEditNotesFromCache] = useState(false);

    const [showFormModal, setShowFormModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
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
        () => `${statusFilter}|${debouncedSearch}|${perPage}|${page}`,
        [statusFilter, debouncedSearch, perPage, page],
    );

    const currentEntry = pagesCache[cacheKey] || null;

    useEffect(() => {
        if (currentEntry) {
            setIsLoading(false);
            setDataOrigin('cache');
            return undefined;
        }

        const controller = new AbortController();
        const currentSeq = ++requestSeqRef.current;
        setIsLoading(true);

        const params = new URLSearchParams({
            page: String(page),
            per_page: String(perPage),
            status: statusFilter,
            search: debouncedSearch,
        });

        fetch(`/akademik/tahun-ajaran/records?${params.toString()}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat data tahun ajaran.');
                }
                return response.json();
            })
            .then((payload) => {
                if (requestSeqRef.current !== currentSeq) return;
                dispatch(
                    setAcademicYearPageCache({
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
                setDataOrigin('server');
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Terjadi kesalahan saat memuat tahun ajaran.');
            })
            .finally(() => {
                if (requestSeqRef.current === currentSeq) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [cacheKey, currentEntry, debouncedSearch, dispatch, page, perPage, statusFilter]);

    useEffect(() => () => editAbortRef.current?.abort(), []);

    const closeFormModal = () => {
        editAbortRef.current?.abort();
        setShowFormModal(false);
        setIsEditLoading(false);
    };

    const openCreateModal = () => {
        editAbortRef.current?.abort();
        setEditingId(null);
        setEditNotesFromCache(false);
        setIsEditLoading(false);
        setForm({
            name: '2028/2029',
            start_date: '2028-07-10',
            end_date: '2029-06-16',
            status: 'SCHEDULED',
            notes: '',
        });
        setShowFormModal(true);
    };

    const openEditModal = async (record) => {
        const recordKey = String(record.id);
        setEditingId(record.id);
        setShowFormModal(true);

        const baseForm = {
            name: record.name || '',
            start_date: record.start_date || '',
            end_date: record.end_date || '',
            status: record.status || 'SCHEDULED',
        };

        const hasCachedNotes =
            Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(record, 'notes');

        if (hasCachedNotes) {
            const storedNotes = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : record.notes;
            setForm({ ...baseForm, notes: storedNotes || '' });
            setEditNotesFromCache(true);
            setIsEditLoading(false);
            return;
        }

        setEditNotesFromCache(false);
        setForm({ ...baseForm, notes: '' });
        setIsEditLoading(true);

        const seq = ++editSeqRef.current;

        try {
            let promise = editInFlightRef.current.get(recordKey);
            if (!promise) {
                editAbortRef.current?.abort();
                const controller = new AbortController();
                editAbortRef.current = controller;

                promise = fetch(`/akademik/tahun-ajaran/${record.id}`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) {
                            throw new Error('Gagal mengambil catatan internal tahun ajaran.');
                        }
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedNotes = payload?.data?.notes ?? '';
                        dispatch(setAcademicYearDetailCache({ id: record.id, notes: fetchedNotes }));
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
            toast.error(error?.message || 'Gagal memuat catatan internal tahun ajaran.');
        } finally {
            if (editSeqRef.current === seq) {
                setIsEditLoading(false);
            }
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const payload = {
                name: sanitizeText(form.name, 30),
                start_date: sanitizeText(form.start_date, 20),
                end_date: sanitizeText(form.end_date, 20),
                status: ['ACTIVE', 'SCHEDULED', 'ARCHIVED'].includes(form.status) ? form.status : 'SCHEDULED',
                notes: sanitizeText(form.notes, 1000) || null,
            };

            if (!payload.name || !payload.start_date || !payload.end_date) {
                toast.error('Nama tahun ajaran, tanggal mulai, dan tanggal selesai wajib diisi.');
                return;
            }

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/tahun-ajaran/${editingId}` : '/akademik/tahun-ajaran';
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
                toast.error(firstError || json?.message || 'Gagal menyimpan tahun ajaran.');
                return;
            }

            if (isEditing) {
                dispatch(patchAcademicYearAfterUpdate({ item: json.data, summary: json.summary }));
            } else {
                dispatch(patchAcademicYearAfterCreate({ item: json.data, summary: json.summary }));
                setPage(1);
            }

            toast.success(json.message || 'Data tahun ajaran berhasil disimpan.');
            setShowFormModal(false);
        });
    };

    const handleActivate = (record) => {
        runLocked(async () => {
            const response = await fetch(`/akademik/tahun-ajaran/${record.id}/activate`, {
                method: 'PATCH',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal mengaktifkan periode.');
                return;
            }

            dispatch(patchAcademicYearAfterActivate({ item: json.data, summary: json.summary }));
            toast.success(json.message || `Tahun ajaran ${record.name} diaktifkan.`);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        runLocked(async () => {
            const response = await fetch(`/akademik/tahun-ajaran/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
                toast.error(firstError || json?.message || 'Gagal menghapus tahun ajaran.');
                return;
            }

            const remainingRows = (currentEntry?.items?.length || 1) - 1;
            const nextPage = remainingRows === 0 && page > 1 ? page - 1 : page;
            dispatch(patchAcademicYearAfterDelete({ deletedId: deleteTarget.id, summary: json.summary }));
            toast.success(json.message || 'Tahun ajaran berhasil dihapus.');
            setDeleteTarget(null);
            if (nextPage !== page) {
                setPage(nextPage);
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Tahun Ajaran',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <span className="font-bold text-slate-900">{row.original.name}</span>
                        <p className="text-[11px] text-slate-400 font-mono truncate max-w-[190px]">{row.original.uuid}</p>
                    </div>
                ),
            },
            {
                header: 'Periode Efektif',
                accessorKey: 'start_date',
                cell: ({ row }) => (
                    <span className="font-mono text-xs text-slate-700">
                        {formatDateRange(row.original.start_date, row.original.end_date)}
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
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="inline-flex items-center justify-end gap-1.5">
                            {item.is_active ? (
                                <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1 mr-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Berjalan
                                </span>
                            ) : (
                                <Button
                                    variant="secondary"
                                    size="xs"
                                    disabled={isLocked}
                                    onClick={() => handleActivate(item)}
                                >
                                    Aktifkan
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Edit Tahun Ajaran"
                                disabled={isLocked}
                                onClick={() => openEditModal(item)}
                            >
                                <Pencil className="w-3.5 h-3.5 text-slate-600" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                title={item.is_active ? 'Tahun aktif tidak dapat dihapus' : 'Hapus Tahun Ajaran'}
                                disabled={isLocked || item.is_active}
                                onClick={() => setDeleteTarget(item)}
                            >
                                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            </Button>
                        </div>
                    );
                },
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
            title="Tahun Ajaran"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Tahun Ajaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Calendar}
                title="Master Data Tahun Ajaran"
                description="Layered Service BE, proyeksi kolom minimal, delta-fetch kolom catatan saat Edit, cache Redux in-place, dan animasi skeleton."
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
                        title="TAHUN AJARAN AKTIF"
                        value={cachedSummary?.active_year?.name || '-'}
                        subtitle={formatDateRange(cachedSummary?.active_year?.start_date, cachedSummary?.active_year?.end_date)}
                        color="emerald"
                        icon={CalendarCheck}
                    />
                    <StatCard
                        title="PERIODE TERJADWAL"
                        value={cachedSummary?.scheduled_count ?? 0}
                        unit="Periode"
                        subtitle="Menunggu aktivasi tahun baru"
                        color="blue"
                        icon={Sparkles}
                    />
                    <StatCard
                        title="ARSIP PERIODE"
                        value={cachedSummary?.archived_count ?? 0}
                        unit="Periode"
                        subtitle="Riwayat tahun ajaran lampau"
                        color="purple"
                        icon={Archive}
                    />
                    <StatCard
                        title="TOTAL DATA MASTER"
                        value={cachedSummary?.total_count ?? 0}
                        unit="Tahun"
                        subtitle="Hanya 7 kolom penting dimuat"
                        color="orange"
                        icon={Calendar}
                    />
                </div>
            )}

            <DataTable
                title="Daftar Tahun Ajaran"
                subtitle="Hanya satu tahun ajaran berstatus Aktif dalam satu waktu (transisi atomik)."
                countLabel="Tahun Ajaran"
                searchPlaceholder="Cari tahun ajaran (misal 2026)..."
                data={rows}
                columns={columns}
                exportFilename="master-tahun-ajaran-smk.csv"
                preferenceKey="akademik_tahun_ajaran"
                loading={isLoading}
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
                toolbarBadge={(
                    <Badge tone={dataOrigin === 'cache' ? 'emerald' : 'blue'} className="rounded-sm gap-1">
                        <DatabaseZap className="w-3 h-3" />
                        {isLoading
                            ? 'Memuat...'
                            : dataOrigin === 'cache'
                                ? 'Cache Lokal (Tanpa Request Ulang)'
                                : 'Server • 7 Kolom Terpilih'}
                    </Badge>
                )}
                filters={(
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
                            { value: 'SCHEDULED', label: 'Terjadwal' },
                            { value: 'ARCHIVED', label: 'Arsip' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah Tahun Ajaran
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('ALL');
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                }}
            />

            <Modal
                open={showFormModal}
                onClose={closeFormModal}
                title={editingId ? 'Edit Tahun Ajaran' : 'Tambah Tahun Ajaran Baru'}
                subtitle={
                    editingId
                        ? editNotesFromCache
                            ? 'Catatan internal dimuat langsung dari state/cache (0 request tambahan).'
                            : 'Hanya mengambil 1 kolom catatan internal yang belum ada di state.'
                        : 'Mengikuti skema tabel academic_years & Layered Service.'
                }
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="grid grid-cols-2 gap-3 opacity-60">
                            <div className="h-9 bg-slate-100 rounded-sm" />
                            <div className="h-9 bg-slate-100 rounded-sm" />
                        </div>
                        <div className="space-y-1.5">
                            <div className="h-3 w-44 bg-slate-200/80 rounded-sm" />
                            <div className="h-20 bg-slate-200/80 rounded-sm" />
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSave} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Nama Tahun Ajaran"
                                required
                                value={form.name}
                                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                                placeholder="2028/2029"
                            />
                            <Select
                                label="Status Periode"
                                value={form.status}
                                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                                options={[
                                    { value: 'SCHEDULED', label: 'Terjadwal' },
                                    { value: 'ACTIVE', label: 'Aktif (Berjalan)' },
                                    { value: 'ARCHIVED', label: 'Arsip' },
                                ]}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Tanggal Mulai"
                                type="date"
                                required
                                value={form.start_date}
                                onChange={(e) => setForm((prev) => ({ ...prev, start_date: e.target.value }))}
                            />
                            <Input
                                label="Tanggal Berakhir"
                                type="date"
                                required
                                value={form.end_date}
                                onChange={(e) => setForm((prev) => ({ ...prev, end_date: e.target.value }))}
                            />
                        </div>
                        <Textarea
                            label="Catatan Internal (Lazy-loaded 1x lalu disimpan ke state)"
                            rows={3}
                            value={form.notes}
                            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                            placeholder="Catatan penetapan kalender atau kebijakan tahun ajaran..."
                        />
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeFormModal}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Tahun Ajaran'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Tahun Ajaran"
                subtitle="Tindakan ini menghapus data periode non-aktif dari basis data."
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed">
                        Yakin ingin menghapus Tahun Ajaran{' '}
                        <span className="font-bold text-slate-900">{deleteTarget?.name}</span>? Pastikan belum ada data rombel atau
                        kehadiran yang bergantung pada periode ini.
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
