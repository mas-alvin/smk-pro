import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { setDailyAttendancePageCache } from '../../store/slices/attendanceSlice';

export default function Siswa() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.dailyAttendanceCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.dailyAttendanceCache?.summaryByScope?.STUDENT || {});

    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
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

    const cacheKey = useMemo(() => `SISWA|${date}|${statusFilter}|${page}|${perPage}|${debouncedSearch}`, [date, statusFilter, page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchDaily = useCallback(async () => {
        if (cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                date,
                person_type: 'STUDENT',
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/harian/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat presensi siswa.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDailyAttendancePageCache({
                    cacheKey,
                    scope: 'STUDENT',
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, date, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchDaily();
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchDaily]);

    const columns = [
        {
            key: 'full_name',
            label: 'Siswa',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.full_name}</div>
                    <div className="text-xs text-slate-500">{row.class_name || '-'} • {row.unit_placement || '-'}</div>
                </div>
            ),
        },
        { key: 'first_check_in_at', label: 'Tap Masuk', render: (row) => <span className="font-mono text-xs text-slate-700">{row.first_check_in_at || '-'}</span> },
        { key: 'last_check_out_at', label: 'Tap Pulang', render: (row) => <span className="font-mono text-xs text-slate-700">{row.last_check_out_at || '-'}</span> },
        {
            key: 'attendance_status',
            label: 'Status',
            render: (row) => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{row.attendance_status}</span>,
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Presensi Harian Siswa"
                    subtitle="Rekap kehadiran harian siswa berdasarkan tap gerbang dan perizinan"
                    breadcrumbs={[{ label: 'Presensi', href: '/presensi' }, { label: 'Presensi Siswa' }]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Hadir / Otomatis</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.present_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Terlambat</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summary.late_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Izin / Sakit / Alpa</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summary.absent_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama siswa..." className="w-60 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Status</option>
                            <option value="PRESENT">PRESENT</option>
                            <option value="LATE">LATE</option>
                            <option value="AUTO">AUTO</option>
                            <option value="ABSENT">ABSENT</option>
                        </select>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_siswa_columns" persistColumns emptyMessage="Belum ada data presensi siswa." />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>Menampilkan {items.length} dari {meta.total} siswa</span>
                        <div className="flex items-center gap-2">
                            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 disabled:opacity-50">
                                Sebelumnya
                            </button>
                            <span className="font-semibold text-slate-700">{meta.current_page} / {meta.last_page}</span>
                            <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 disabled:opacity-50">
                                Berikutnya
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
