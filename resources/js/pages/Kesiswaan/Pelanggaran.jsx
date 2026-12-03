import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import AppLayout from '../../layouts/AppLayout';
import DataTable from '../../components/tables/DataTable';
import PageHeader from '../../components/common/PageHeader';
import { toast } from 'react-toastify';
import {
    patchPointTransactionAfterMutation,
    setPointTransactionDetailCache,
    setPointTransactionPageCache,
} from '../../store/slices/kesiswaanSlice';

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function Pelanggaran() {
    const dispatch = useDispatch();
    const lockRef = useRef({});
    const isLocked = (key) => Boolean(lockRef.current[key]);
    const withLock = async (key, fn) => {
        if (lockRef.current[key]) return;
        lockRef.current[key] = true;
        try {
            return await fn();
        } finally {
            lockRef.current[key] = false;
        }
    };
    const cachedPages = useSelector((state) => state.kesiswaan?.pointTransactionCache?.pages || {});
    const detailCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.details || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.summaryByKind?.PELANGGARAN || {});
    const categoryOptions = useSelector((state) => state.kesiswaan?.pointTransactionCache?.categoryOptionsByKind?.PELANGGARAN || []);
    const studentOptions = useSelector((state) => state.kesiswaan?.pointTransactionCache?.studentOptions || []);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        person_id: '',
        category_id: '',
        title: '',
        points: 10,
        handler_name: '',
        sanction: '',
        recorded_at: new Date().toISOString().slice(0, 10),
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const cacheKey = useMemo(
        () => `PELANGGARAN|${campusFilter}|${statusFilter}|${page}|${perPage}|${debouncedSearch}`,
        [campusFilter, statusFilter, page, perPage, debouncedSearch],
    );

    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRecords = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) {
            return;
        }
        if (abortRef.current) {
            abortRef.current.abort();
        }
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                kind: 'PELANGGARAN',
                campus: campusFilter,
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) {
                params.set('search', debouncedSearch);
            }
            const res = await fetch(`/kesiswaan/poin/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) {
                throw new Error('Gagal memuat log pelanggaran.');
            }
            const json = await res.json();
            if (seq !== seqRef.current) {
                return;
            }
            dispatch(
                setPointTransactionPageCache({
                    cacheKey,
                    kind: 'PELANGGARAN',
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    categoryOptions: json.category_options || [],
                    studentOptions: json.student_options || [],
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') {
                toast.error(err.message || 'Gagal memuat data pelanggaran.');
            }
        } finally {
            if (seq === seqRef.current) {
                setIsLoading(false);
            }
        }
    }, [cacheKey, cachedPages, campusFilter, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchRecords(false);
        return () => {
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchRecords]);

    const handleOpenCreate = () => {
        setForm({
            person_id: studentOptions[0]?.id ? String(studentOptions[0].id) : '',
            category_id: categoryOptions[0]?.id ? String(categoryOptions[0].id) : '',
            title: '',
            points: categoryOptions[0]?.points ?? 10,
            handler_name: '',
            sanction: categoryOptions[0]?.default_sanction || '',
            recorded_at: new Date().toISOString().slice(0, 10),
        });
        setModalOpen(true);
    };

    const handleCategoryChange = (catId) => {
        const matched = categoryOptions.find((c) => String(c.id) === String(catId));
        setForm((prev) => ({
            ...prev,
            category_id: catId,
            points: matched ? matched.points : prev.points,
            sanction: matched?.default_sanction ? matched.default_sanction : prev.sanction,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await withLock('create-pelanggaran', async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/kesiswaan/poin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    kind: 'PELANGGARAN',
                    person_id: Number(form.person_id),
                    category_id: form.category_id ? Number(form.category_id) : null,
                    points: Number(form.points),
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mencatat pelanggaran.');
                return;
            }
            dispatch(
                patchPointTransactionAfterMutation({
                    kind: 'PELANGGARAN',
                    summary: json.summary,
                    detail: json.detail,
                }),
            );
            toast.success(json.message || 'Pelanggaran berhasil dicatat.');
            setModalOpen(false);
            fetchRecords(true);
        });
    };

    const handleToggleStatus = async (row) => {
        await withLock(`toggle-pelanggaran-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/poin/${row.id}/toggle-status`, {
                method: 'PATCH',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui status.');
                return;
            }
            dispatch(patchPointTransactionAfterMutation({ kind: 'PELANGGARAN', summary: json.summary }));
            toast.success(json.message || 'Status pembinaan diperbarui.');
            fetchRecords(true);
        });
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Hapus catatan pelanggaran "${row.title}"?`)) {
            return;
        }
        await withLock(`delete-pelanggaran-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/poin/${row.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus pelanggaran.');
                return;
            }
            dispatch(
                patchPointTransactionAfterMutation({
                    kind: 'PELANGGARAN',
                    summary: json.summary,
                    deletedId: json.deleted_id,
                }),
            );
            toast.success(json.message || 'Catatan pelanggaran dihapus.');
            fetchRecords(true);
        });
    };

    const handleOpenDetail = async (row) => {
        setSelectedItem(row);
        setDetailModalOpen(true);
        if (detailCache[row.id]) {
            setDetailData(detailCache[row.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/kesiswaan/poin/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) {
                throw new Error('Gagal memuat detail sanksi.');
            }
            const json = await res.json();
            dispatch(setPointTransactionDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = [
        {
            key: 'recorded_at',
            label: 'Tanggal',
            render: (row) => <span className="text-xs font-medium text-slate-600">{row.recorded_at}</span>,
        },
        {
            key: 'student_name',
            label: 'Siswa',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.student_name}</div>
                    <div className="text-xs text-slate-500">
                        {row.class_name || '-'} • {row.unit_placement || '-'}
                    </div>
                </div>
            ),
        },
        {
            key: 'title',
            label: 'Pelanggaran',
            render: (row) => (
                <div>
                    <div className="font-medium text-slate-800">{row.title}</div>
                    <div className="text-xs text-slate-500">{row.category_name || 'Umum'}</div>
                </div>
            ),
        },
        {
            key: 'points',
            label: 'Poin',
            render: (row) => (
                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    +{row.points}
                </span>
            ),
        },
        {
            key: 'severity',
            label: 'Tingkat',
            render: (row) => {
                const badgeClass =
                    row.severity === 'Berat'
                        ? 'bg-rose-100 text-rose-700'
                        : row.severity === 'Sedang'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-700';
                return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>{row.severity}</span>;
            },
        },
        {
            key: 'status',
            label: 'Status',
            render: (row) => (
                <button
                    type="button"
                    disabled={isLocked(`toggle-pelanggaran-${row.id}`)}
                    onClick={() => handleToggleStatus(row)}
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                        row.status === 'Selesai Dibina'
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    }`}
                >
                    {row.status}
                </button>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleOpenDetail(row)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                        Detail
                    </button>
                    <button
                        type="button"
                        disabled={isLocked(`delete-pelanggaran-${row.id}`)}
                        onClick={() => handleDelete(row)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                        Hapus
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Log Pelanggaran Siswa"
                    subtitle="Pencatatan kedisiplinan, poin pelanggaran, dan status pembinaan siswa"
                    breadcrumbs={[
                        { label: 'Kesiswaan', href: '/kesiswaan/pelanggaran' },
                        { label: 'Log Pelanggaran Siswa' },
                    ]}
                    actions={
                        <button
                            type="button"
                            onClick={handleOpenCreate}
                            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700"
                        >
                            + Catat Pelanggaran Siswa
                        </button>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Pelanggaran</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.total_records ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Poin Pelanggaran</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summaryCache.total_points ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Dalam Pembinaan</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summaryCache.in_progress_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Pelanggaran Berat</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.severe_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama siswa atau pelanggaran..."
                                className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                            />
                            <select
                                value={campusFilter}
                                onChange={(e) => {
                                    setCampusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                            >
                                <option value="all">Semua Kampus</option>
                                <option value="Putra">Kampus Putra</option>
                                <option value="Putri">Kampus Putri</option>
                            </select>
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                            >
                                <option value="all">Semua Status / Tingkat</option>
                                <option value="Dalam Pembinaan">Dalam Pembinaan</option>
                                <option value="Selesai Dibina">Selesai Dibina</option>
                                <option value="Ringan">Tingkat Ringan</option>
                                <option value="Sedang">Tingkat Sedang</option>
                                <option value="Berat">Tingkat Berat</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-slate-600">
                            <span>Tampilkan</span>
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    setPerPage(Number(e.target.value));
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm"
                            >
                                {PER_PAGE_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                        {opt}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable
                            columns={columns}
                            data={items}
                            preferenceKey="kesiswaan_pelanggaran_columns"
                            persistColumns
                            emptyMessage="Belum ada catatan pelanggaran siswa."
                        />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} data
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 disabled:opacity-50"
                            >
                                Sebelumnya
                            </button>
                            <span className="font-semibold text-slate-700">
                                {meta.current_page} / {meta.last_page}
                            </span>
                            <button
                                type="button"
                                disabled={page >= meta.last_page}
                                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 disabled:opacity-50"
                            >
                                Berikutnya
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Catat Pelanggaran Siswa</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Siswa</label>
                                <select
                                    required
                                    value={form.person_id}
                                    onChange={(e) => setForm((f) => ({ ...f, person_id: e.target.value }))}
                                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                >
                                    <option value="">Pilih siswa...</option>
                                    {studentOptions.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.full_name} ({s.class_name || '-'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kategori Pelanggaran</label>
                                    <select
                                        value={form.category_id}
                                        onChange={(e) => handleCategoryChange(e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value="">Umum</option>
                                        {categoryOptions.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name} ({c.points} poin)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Tanggal Kejadian</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.recorded_at}
                                        onChange={(e) => setForm((f) => ({ ...f, recorded_at: e.target.value }))}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Judul / Uraian Pelanggaran</label>
                                <input
                                    type="text"
                                    required
                                    value={form.title}
                                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                                    placeholder="Contoh: Terlambat mengikuti apel pagi"
                                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Poin</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={form.points}
                                        onChange={(e) => setForm((f) => ({ ...f, points: e.target.value }))}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Petugas Pencatat</label>
                                    <input
                                        type="text"
                                        value={form.handler_name}
                                        onChange={(e) => setForm((f) => ({ ...f, handler_name: e.target.value }))}
                                        placeholder="Nama guru BK / pembina"
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Tindak Lanjut / Sanksi</label>
                                <textarea
                                    rows={3}
                                    value={form.sanction}
                                    onChange={(e) => setForm((f) => ({ ...f, sanction: e.target.value }))}
                                    placeholder="Pembinaan atau sanksi yang diberikan..."
                                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLocked('create-pelanggaran')}
                                    className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                    Simpan Pelanggaran
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Detail Pelanggaran</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div>
                                <span className="font-semibold text-slate-700">Siswa:</span> {selectedItem.student_name}
                            </div>
                            <div>
                                <span className="font-semibold text-slate-700">Pelanggaran:</span> {selectedItem.title}
                            </div>
                            <div>
                                <span className="font-semibold text-slate-700">Petugas:</span> {selectedItem.handler_name || '-'}
                            </div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Sanksi & Tindak Lanjut:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">
                                        {detailData?.sanction || 'Belum ada rincian sanksi.'}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDetailModalOpen(false)}
                                className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
