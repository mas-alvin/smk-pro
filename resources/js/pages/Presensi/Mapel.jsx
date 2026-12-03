import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { setLessonSchedulePageCache } from '../../store/slices/attendanceSlice';

export default function Mapel() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.lessonScheduleCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.lessonScheduleCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [campusFilter, setCampusFilter] = useState('all');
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

    const cacheKey = useMemo(() => `MAPEL|${campusFilter}|${page}|${perPage}|${debouncedSearch}`, [campusFilter, page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchSchedules = useCallback(async () => {
        if (cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                campus: campusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/mapel/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat jadwal jurnal mapel.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setLessonSchedulePageCache({
                    cacheKey,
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
    }, [cacheKey, cachedPages, campusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchSchedules();
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchSchedules]);

    const columns = [
        {
            key: 'subject_name',
            label: 'Mata Pelajaran',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.subject_name}</div>
                    <div className="font-mono text-xs text-slate-500">{row.subject_code}</div>
                </div>
            ),
        },
        { key: 'class_name', label: 'Rombel', render: (row) => <span className="text-sm font-medium text-slate-700">{row.class_name || '-'}</span> },
        { key: 'teacher_name', label: 'Pengampu', render: (row) => <span className="text-sm text-slate-600">{row.teacher_name || '-'}</span> },
        { key: 'schedule', label: 'Jadwal', render: (row) => <span className="text-xs text-slate-600">{row.day_name} • {row.time_range}</span> },
        { key: 'meetings_count', label: 'Pertemuan', render: (row) => <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{row.meetings_count} pertemuan</span> },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <Link href={`/presensi/mapel/${row.subject_code}`} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700">
                    Buka Jurnal
                </Link>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Presensi & Jurnal Mata Pelajaran"
                    subtitle="Daftar jadwal mengajar dan pengelolaan jurnal pertemuan per mata pelajaran"
                    breadcrumbs={[{ label: 'Presensi', href: '/presensi' }, { label: 'Jurnal Mapel' }]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Jadwal Mengajar</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_schedules ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Pertemuan Terbuka</div>
                        <div className="mt-1 text-2xl font-bold text-indigo-600">{summary.total_meetings ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Jurnal Difinalisasi</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.finalized_meetings ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari mapel atau guru..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <select value={campusFilter} onChange={(e) => { setCampusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Kampus</option>
                            <option value="Putra">Putra</option>
                            <option value="Putri">Putri</option>
                        </select>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_mapel_columns" persistColumns emptyMessage="Belum ada jadwal mata pelajaran." />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>Menampilkan {items.length} dari {meta.total} jadwal</span>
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
