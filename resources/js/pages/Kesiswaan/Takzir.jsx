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

export default function Takzir() {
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

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('Dalam Pembinaan');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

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
        () => `TAKZIR|all|${statusFilter}|${page}|${perPage}|${debouncedSearch}`,
        [statusFilter, page, perPage, debouncedSearch],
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
                campus: 'all',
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
                throw new Error('Gagal memuat daftar takzir & pembinaan.');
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
                toast.error(err.message || 'Gagal memuat data takzir.');
            }
        } finally {
            if (seq === seqRef.current) {
                setIsLoading(false);
            }
        }
    }, [cacheKey, cachedPages, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchRecords(false);
        return () => {
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchRecords]);

    const handleToggleStatus = async (row) => {
        await withLock(`toggle-takzir-${row.id}`, async () => {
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
                toast.error(json.message || 'Gagal memperbarui status pembinaan.');
                return;
            }
            dispatch(patchPointTransactionAfterMutation({ kind: 'PELANGGARAN', summary: json.summary }));
            toast.success(json.message || 'Status pembinaan diperbarui.');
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
                throw new Error('Gagal memuat rincian takzir.');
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
            label: 'Kasus Pelanggaran',
            render: (row) => <span className="font-medium text-slate-800">{row.title}</span>,
        },
        {
            key: 'handler_name',
            label: 'Pembina',
            render: (row) => <span className="text-sm text-slate-600">{row.handler_name || '-'}</span>,
        },
        {
            key: 'status',
            label: 'Status Takzir',
            render: (row) => (
                <button
                    type="button"
                    disabled={isLocked(`toggle-takzir-${row.id}`)}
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
                <button
                    type="button"
                    onClick={() => handleOpenDetail(row)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                    Rincian Sanksi
                </button>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Takzir & Pembinaan Siswa"
                    subtitle="Pemantauan pelaksanaan sanksi edukatif dan pembinaan kedisiplinan siswa"
                    breadcrumbs={[
                        { label: 'Kesiswaan', href: '/kesiswaan/takzir' },
                        { label: 'Takzir & Pembinaan' },
                    ]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Sedang Dalam Pembinaan</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summaryCache.in_progress_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Kasus Tercatat</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.total_records ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Kasus Berat</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summaryCache.severe_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama siswa atau kasus..."
                                className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                            />
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                            >
                                <option value="Dalam Pembinaan">Dalam Pembinaan</option>
                                <option value="Selesai Dibina">Selesai Dibina</option>
                                <option value="all">Semua Status</option>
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
                            preferenceKey="kesiswaan_takzir_columns"
                            persistColumns
                            emptyMessage="Tidak ada siswa dalam antrean pembinaan takzir."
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

            {detailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Rincian Takzir & Pembinaan</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div>
                                <span className="font-semibold text-slate-700">Siswa:</span> {selectedItem.student_name}
                            </div>
                            <div>
                                <span className="font-semibold text-slate-700">Kasus:</span> {selectedItem.title}
                            </div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Bentuk Takzir / Sanksi:</span>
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
