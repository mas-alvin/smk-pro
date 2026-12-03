import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import AppLayout from '../../layouts/AppLayout';
import DataTable from '../../components/tables/DataTable';
import PageHeader from '../../components/common/PageHeader';
import { toast } from 'react-toastify';
import { setPointLeaderboardPageCache } from '../../store/slices/kesiswaanSlice';

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function PelanggaranAkumulasi() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.kesiswaan?.pointLeaderboardCache?.pages || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.pointLeaderboardCache?.summaryByKind?.PELANGGARAN || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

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
        () => `PELANGGARAN|${page}|${perPage}|${debouncedSearch}`,
        [page, perPage, debouncedSearch],
    );

    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchLeaderboard = useCallback(async (force = false) => {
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
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) {
                params.set('search', debouncedSearch);
            }
            const res = await fetch(`/kesiswaan/poin/leaderboard?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) {
                throw new Error('Gagal memuat akumulasi poin pelanggaran.');
            }
            const json = await res.json();
            if (seq !== seqRef.current) {
                return;
            }
            dispatch(
                setPointLeaderboardPageCache({
                    cacheKey,
                    kind: 'PELANGGARAN',
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') {
                toast.error(err.message || 'Gagal memuat data.');
            }
        } finally {
            if (seq === seqRef.current) {
                setIsLoading(false);
            }
        }
    }, [cacheKey, cachedPages, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchLeaderboard(false);
        return () => {
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchLeaderboard]);

    const columns = [
        {
            key: 'rank',
            label: 'Urutan',
            render: (row) => <span className="font-bold text-slate-700">#{row.rank}</span>,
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
            key: 'records_count',
            label: 'Jumlah Kasus',
            render: (row) => <span className="text-sm font-medium text-slate-700">{row.records_count} kasus</span>,
        },
        {
            key: 'total_points',
            label: 'Akumulasi Poin',
            render: (row) => (
                <span className="inline-flex rounded-full bg-rose-100 px-3 py-0.5 text-xs font-bold text-rose-700">
                    {row.total_points} poin
                </span>
            ),
        },
        {
            key: 'sp_status',
            label: 'Status Peringatan',
            render: (row) => {
                const pts = row.total_points;
                if (pts >= 75) {
                    return <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white">SP 3 / Panggilan Orang Tua</span>;
                }
                if (pts >= 50) {
                    return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">SP 2</span>;
                }
                if (pts >= 25) {
                    return <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-800">SP 1</span>;
                }
                return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Pembinaan</span>;
            },
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Akumulasi Poin Pelanggaran"
                    subtitle="Rekapitulasi total poin pelanggaran dan status surat peringatan siswa"
                    breadcrumbs={[
                        { label: 'Kesiswaan', href: '/kesiswaan/pelanggaran' },
                        { label: 'Akumulasi Poin Pelanggaran' },
                    ]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Siswa Tercatat</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.total_students ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Poin Tertinggi</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summaryCache.top_points ?? 0}</div>
                        <div className="text-xs text-slate-400">{summaryCache.top_student_name || '-'}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Perlu Peringatan (SP)</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summaryCache.sp_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama siswa..."
                            className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                        />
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
                            preferenceKey="kesiswaan_pelanggaran_akumulasi_columns"
                            persistColumns
                            emptyMessage="Belum ada akumulasi poin pelanggaran."
                        />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} siswa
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
        </AppLayout>
    );
}
