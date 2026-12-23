import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, BookOpen, Clock, Edit3, Layers, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchSubjectAfterCreate,
    patchSubjectAfterDelete,
    patchSubjectAfterUpdate,
    setSubjectDetailCache,
    setSubjectPageCache,
} from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

const STATUS_META = {
    ACTIVE: { label: 'Aktif', tone: 'emerald' },
    INACTIVE: { label: 'Non-Aktif', tone: 'amber' },
};

function createEmptySubject() {
    return {
        subject_code: '',
        subject_name: '',
        major_id: '',
        subject_type: 'Kejuruan Produktif',
        weekly_hours: 4,
        lead_teacher_name: '',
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

export default function AkademikMapel() {
    const dispatch = useDispatch();
    const pagesCache = useSelector((state) => state.academic.subjectCache?.pages || {});
    const detailsCache = useSelector((state) => state.academic.subjectCache?.details || {});
    const cachedSummary = useSelector((state) => state.academic.subjectCache?.summary || null);
    const majorOptions = useSelector((state) => state.academic.subjectCache?.majorOptions || []);
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(createEmptySubject);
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
        () => `${typeFilter}|${debouncedSearch}|${perPage}|${page}`,
        [typeFilter, debouncedSearch, perPage, page],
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
            subject_type: typeFilter,
            search: debouncedSearch,
        });

        fetch(`/akademik/mapel/records?${params.toString()}`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat daftar mata pelajaran.');
                }
                return response.json();
            })
            .then((payload) => {
                if (requestSeqRef.current !== currentSeq) return;
                dispatch(
                    setSubjectPageCache({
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
                        majorOptions: payload.major_options || [],
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Terjadi kesalahan saat memuat daftar mata pelajaran.');
            })
            .finally(() => {
                if (requestSeqRef.current === currentSeq) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [cacheKey, currentEntry, debouncedSearch, dispatch, page, perPage, typeFilter]);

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
        setForm(createEmptySubject());
        setShowModal(true);
    };

    const openEdit = async (subject) => {
        const recordKey = String(subject.id);
        setEditingId(subject.id);
        setShowModal(true);

        const baseForm = {
            subject_code: subject.subject_code || '',
            subject_name: subject.subject_name || '',
            major_id: subject.major_id ? String(subject.major_id) : '',
            subject_type: subject.subject_type || 'Kejuruan Produktif',
            weekly_hours: subject.weekly_hours ?? 4,
            lead_teacher_name: subject.lead_teacher_name || '',
            status: subject.status || 'ACTIVE',
        };

        const hasCachedDescription =
            Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(subject, 'description');

        if (hasCachedDescription) {
            const storedDesc = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : subject.description;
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

                promise = fetch(`/akademik/mapel/${subject.id}`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) {
                            throw new Error('Gagal memuat deskripsi mata pelajaran.');
                        }
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedDesc = payload?.data?.description ?? '';
                        dispatch(setSubjectDetailCache({ id: subject.id, description: fetchedDesc }));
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
            toast.error(error?.message || 'Gagal memuat deskripsi mata pelajaran.');
        } finally {
            if (editSeqRef.current === seq) {
                setIsEditLoading(false);
            }
        }
    };

    const handleSaveMapel = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const payload = {
                subject_code: sanitizeCode(form.subject_code, 40),
                subject_name: sanitizeText(form.subject_name, 120),
                major_id: form.major_id ? Number(form.major_id) : null,
                subject_type: ['Kejuruan Produktif', 'Muatan Nasional', 'Kejuruan', 'Mulok'].includes(form.subject_type)
                    ? form.subject_type
                    : 'Kejuruan Produktif',
                weekly_hours: clampNumber(form.weekly_hours, 1, 16, 4),
                lead_teacher_name: sanitizeText(form.lead_teacher_name, 140),
                status: form.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
                description: sanitizeText(form.description, 1500) || null,
            };

            if (!payload.subject_code || !payload.subject_name || !payload.lead_teacher_name) {
                toast.error('Kode mapel, nama mata pelajaran, dan guru pengampu wajib diisi.');
                return;
            }

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/mapel/${editingId}` : '/akademik/mapel';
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
                toast.error(firstError || json?.message || 'Gagal menyimpan mata pelajaran.');
                return;
            }

            if (isEditing) {
                dispatch(patchSubjectAfterUpdate({ item: json.data, summary: json.summary }));
            } else {
                dispatch(patchSubjectAfterCreate({ item: json.data, summary: json.summary }));
                setPage(1);
            }

            toast.success(json.message || 'Mata pelajaran berhasil disimpan.');
            setShowModal(false);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        runLocked(async () => {
            const response = await fetch(`/akademik/mapel/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal menghapus mata pelajaran.');
                return;
            }

            const remainingRows = (currentEntry?.items?.length || 1) - 1;
            const nextPage = remainingRows === 0 && page > 1 ? page - 1 : page;
            dispatch(patchSubjectAfterDelete({ deletedId: deleteTarget.id, summary: json.summary }));
            toast.success(json.message || 'Mata pelajaran berhasil dihapus.');
            setDeleteTarget(null);
            if (nextPage !== page) {
                setPage(nextPage);
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode Mapel',
                accessorKey: 'subject_code',
                cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span>,
            },
            {
                header: 'Mata Pelajaran',
                accessorKey: 'subject_name',
                cell: ({ row }) => (
                    <div>
                        <span className="font-semibold text-slate-900">{row.original.subject_name}</span>
                        <p className="text-[11px] text-slate-500">
                            {row.original.major_code ? `Kejuruan ${row.original.major_code}` : 'Lintas Jurusan / Umum'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Kelompok Kurikulum',
                accessorKey: 'subject_type',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Kejuruan Produktif' ? 'purple' : 'blue'}>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Jam / Minggu',
                accessorKey: 'weekly_hours',
                cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue()} JP</span>,
            },
            {
                header: 'Guru Pengampu',
                accessorKey: 'lead_teacher_name',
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
                            title="Edit Mata Pelajaran"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer disabled:opacity-50"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => setDeleteTarget(row.original)}
                            title="Hapus Mata Pelajaran"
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
            title="Mata Pelajaran"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Mata Pelajaran' },
            ]}
        >
            <PageHeader variant="list" title="Mata Pelajaran" description="Daftar mata pelajaran kejuruan produktif & muatan nasional beserta guru pengampu utama." />

            {showCardSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <StatCard title="TOTAL MATA PELAJARAN" value={cachedSummary?.total_count ?? 0} unit="Mapel" subtitle="Kurikulum SMK Merdeka" color="emerald" icon={BookOpen} />
                    <StatCard title="GURU PENGAMPU" value={cachedSummary?.teacher_count ?? 0} unit="Guru" subtitle="Koordinator Mapel Aktif" color="blue" icon={Users} />
                    <StatCard title="KEJURUAN PRODUKTIF" value={cachedSummary?.productive_count ?? 0} unit="Mapel" subtitle="Kompetensi Keahlian Utama" color="purple" icon={Layers} />
                    <StatCard title="MUATAN NASIONAL & KEJURUAN" value={cachedSummary?.national_count ?? 0} unit="Mapel" subtitle="Normatif, Adaptif & Kewirausahaan" color="orange" icon={Award} />
                    <StatCard title="TOTAL BEBAN JAM (JP)" value={cachedSummary?.total_hours ?? 0} unit="JP/Minggu" subtitle="Akumulasi slot jam mengajar" color="blue" icon={Clock} />
                    <StatCard title="RATA-RATA JAM / MAPEL" value={cachedSummary?.avg_hours ?? 0} unit="JP" subtitle="Distribusi alokasi jam per pekan" color="emerald" icon={Sparkles} />
                </div>
            )}

            <DataTable
                title="Daftar Mata Pelajaran & Guru Pengampu"
                subtitle="Terhubung dengan penjadwalan KBM dan Absensi Mapel."
                countLabel="Mapel"
                searchPlaceholder="Cari kode, nama mapel, guru..."
                data={rows}
                columns={columns}
                exportFilename="mata-pelajaran-smk.csv"
                preferenceKey="akademik_mapel"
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
                    <Select
                        inlinePrefix="Kelompok:"
                        size="sm"
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'ALL', label: 'Semua Kelompok' },
                            { value: 'Kejuruan Produktif', label: 'Kejuruan Produktif' },
                            { value: 'Muatan Nasional', label: 'Muatan Nasional' },
                            { value: 'Kejuruan', label: 'Kejuruan' },
                            { value: 'Mulok', label: 'Mulok' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
                        Tambah Mapel
                    </Button>
                )}
                onResetFilters={() => {
                    setTypeFilter('ALL');
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                }}
            />

            <Modal
                open={showModal}
                onClose={closeModal}
                title={editingId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
                subtitle={
                    editingId
                        ? 'Perbarui detail mata pelajaran, beban jam, atau guru pengampu utama.'
                        : 'Tambahkan mata pelajaran ke katalog kurikulum sekolah.'
                }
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
                    <form onSubmit={handleSaveMapel} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Kode Mapel"
                                required
                                value={form.subject_code}
                                onChange={(e) => setForm((p) => ({ ...p, subject_code: e.target.value }))}
                                placeholder="PPLG-302"
                            />
                            <Input
                                label="Beban Jam / Minggu (JP)"
                                type="number"
                                min="1"
                                max="16"
                                value={form.weekly_hours}
                                onChange={(e) => setForm((p) => ({ ...p, weekly_hours: e.target.value }))}
                            />
                        </div>
                        <Input
                            label="Nama Mata Pelajaran"
                            required
                            value={form.subject_name}
                            onChange={(e) => setForm((p) => ({ ...p, subject_name: e.target.value }))}
                            placeholder="Contoh: Pemrograman Layanan Cloud"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Kelompok Kurikulum"
                                value={form.subject_type}
                                onChange={(e) => setForm((p) => ({ ...p, subject_type: e.target.value }))}
                                options={[
                                    { value: 'Kejuruan Produktif', label: 'Kejuruan Produktif' },
                                    { value: 'Muatan Nasional', label: 'Muatan Nasional' },
                                    { value: 'Kejuruan', label: 'Kejuruan' },
                                    { value: 'Mulok', label: 'Mulok' },
                                ]}
                            />
                            <Select
                                label="Jurusan Terkait (Opsional)"
                                value={form.major_id}
                                onChange={(e) => setForm((p) => ({ ...p, major_id: e.target.value }))}
                                options={[
                                    { value: '', label: 'Semua Jurusan / Umum' },
                                    ...majorOptions.map((m) => ({ value: String(m.id), label: `${m.code} — ${m.name}` })),
                                ]}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Guru Pengampu Utama"
                                required
                                value={form.lead_teacher_name}
                                onChange={(e) => setForm((p) => ({ ...p, lead_teacher_name: e.target.value }))}
                                placeholder="Ahmad Fauzi, S.Kom"
                            />
                            <Select
                                label="Status Mata Pelajaran"
                                value={form.status}
                                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'ACTIVE', label: 'Aktif' },
                                    { value: 'INACTIVE', label: 'Non-Aktif' },
                                ]}
                            />
                        </div>
                        <Textarea
                            label="Deskripsi / Capaian Pembelajaran (Opsional)"
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Ringkasan kompetensi inti atau topik pembelajaran semester..."
                        />
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeModal}>Batal</Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Mapel'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Mata Pelajaran"
                subtitle="Tindakan ini menghapus data mata pelajaran dari katalog kurikulum."
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed">
                        Yakin ingin menghapus mata pelajaran{' '}
                        <span className="font-bold text-slate-900">{deleteTarget?.subject_name}</span> ({deleteTarget?.subject_code})?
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
