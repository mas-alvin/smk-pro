import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateGateEventCache, setGateEventPageCache } from '../../store/slices/attendanceSlice';

export default function TerminalGate() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.gateEventCache?.pages || {});
    const devices = useSelector((state) => state.attendance?.gateEventCache?.devices || []);
    const summary = useSelector((state) => state.attendance?.gateEventCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const lockRef = useRef({});
    const abortRef = useRef(null);
    const seqRef = useRef(0);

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

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const cacheKey = useMemo(() => `TERM|${page}|${perPage}|${debouncedSearch}`, [page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchGate = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/gate/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat terminal gerbang.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setGateEventPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    devices: json.devices || [],
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data terminal.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchGate(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchGate]);

    const handleToggleDevice = async (device) => {
        await withLock(`toggle-dev-${device.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/gate/devices/${device.id}/toggle`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mengubah status terminal.');
                return;
            }
            dispatch(invalidateGateEventCache());
            toast.success(json.message || 'Status terminal diperbarui.');
            fetchGate(true);
        });
    };

    const columns = [
        { key: 'event_time', label: 'Waktu', render: (row) => <span className="font-mono text-xs text-slate-600">{row.event_time}</span> },
        { key: 'full_name', label: 'Nama', render: (row) => <span className="font-semibold text-slate-800">{row.full_name}</span> },
        { key: 'device_name', label: 'Terminal', render: (row) => <span className="text-xs text-slate-600">{row.device_name}</span> },
        { key: 'event_type', label: 'Tipe', render: (row) => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{row.event_type}</span> },
        {
            key: 'validation_status',
            label: 'Validasi',
            render: (row) => (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.validation_status === 'VALID' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {row.validation_status}
                </span>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Terminal Gerbang & Perangkat RFID"
                    subtitle="Status operasional pembaca RFID gerbang dan log transaksi perangkat"
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'Terminal Gerbang' },
                    ]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Terminal Aktif</div>
                        <div className="mt-1 text-2xl font-bold text-teal-600">{summary.active_devices ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Tap Tercatat</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_events ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Tap Valid</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.valid_events ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Tap Ditolak</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summary.rejected_events ?? 0}</div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {devices.map((dev) => (
                        <div key={dev.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <div>
                                <div className="font-mono text-xs font-bold text-slate-500">{dev.device_code}</div>
                                <div className="font-semibold text-slate-800">{dev.location_name}</div>
                                <div className="text-xs text-slate-500">{dev.campus_scope}</div>
                            </div>
                            <button
                                type="button"
                                disabled={isLocked(`toggle-dev-${dev.id}`)}
                                onClick={() => handleToggleDevice(dev)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${dev.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                            >
                                {dev.is_active ? 'Online' : 'Nonaktif'}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </div>
                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_terminal_columns" persistColumns emptyMessage="Belum ada log aktivitas terminal." />
                    )}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} log
                        </span>
                        <div className="flex items-center gap-2">
                            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 disabled:opacity-50">
                                Sebelumnya
                            </button>
                            <span className="font-semibold text-slate-700">
                                {meta.current_page} / {meta.last_page}
                            </span>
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
