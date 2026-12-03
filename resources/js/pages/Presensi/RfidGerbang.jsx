import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateDailyAttendanceCache, invalidateGateEventCache, setGateEventPageCache } from '../../store/slices/attendanceSlice';

export default function RfidGerbang() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.gateEventCache?.pages || {});
    const devices = useSelector((state) => state.attendance?.gateEventCache?.devices || []);
    const summary = useSelector((state) => state.attendance?.gateEventCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [cardUid, setCardUid] = useState('');
    const [deviceId, setDeviceId] = useState('');
    const [eventType, setEventType] = useState('CHECK_IN');
    const [submitting, setSubmitting] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const cacheKey = useMemo(() => `RFID|${page}|${perPage}|${debouncedSearch}`, [page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchEvents = useCallback(async (force = false) => {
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
            if (!res.ok) throw new Error('Gagal memuat log tap gerbang.');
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
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchEvents(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchEvents]);

    const handleTap = async (e) => {
        e.preventDefault();
        if (!cardUid.trim() || submitting) return;
        setSubmitting(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/gate/tap', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    card_uid: cardUid.trim(),
                    device_id: deviceId ? Number(deviceId) : null,
                    event_type: eventType,
                    source: 'RFID',
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Tap kartu ditolak.');
                return;
            }
            toast.success(json.message || 'Tap berhasil.');
            setCardUid('');
            dispatch(invalidateGateEventCache());
            dispatch(invalidateDailyAttendanceCache());
            fetchEvents(true);
        } finally {
            setSubmitting(false);
        }
    };

    const columns = [
        { key: 'event_time', label: 'Waktu Tap', render: (row) => <span className="font-mono text-xs text-slate-600">{row.event_time}</span> },
        {
            key: 'full_name',
            label: 'Nama & Tipe',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.full_name}</div>
                    <div className="text-xs text-slate-500">{row.person_type} • {row.unit_placement || '-'}</div>
                </div>
            ),
        },
        { key: 'device_name', label: 'Gerbang', render: (row) => <span className="text-xs text-slate-600">{row.device_name}</span> },
        { key: 'event_type', label: 'Arah', render: (row) => <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{row.event_type}</span> },
        {
            key: 'validation_status',
            label: 'Status',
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
                    title="Live Tap RFID Gerbang"
                    subtitle="Simulasi pemindaian kartu RFID gerbang dan riwayat log tap masuk/pulang"
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'RFID Gerbang' },
                    ]}
                />

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800">Pemindai Tap Kartu RFID</h3>
                    <form onSubmit={handleTap} className="mt-3 flex flex-wrap items-end gap-3">
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-xs font-semibold text-slate-600">UID Kartu RFID</label>
                            <input type="text" required value={cardUid} onChange={(e) => setCardUid(e.target.value)} placeholder="Tempel atau ketik UID kartu..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600">Gerbang</label>
                            <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                <option value="">Gerbang Utama</option>
                                {devices.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.location_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600">Jenis Tap</label>
                            <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                <option value="CHECK_IN">CHECK_IN (Masuk)</option>
                                <option value="CHECK_OUT">CHECK_OUT (Pulang)</option>
                            </select>
                        </div>
                        <button type="submit" disabled={submitting} className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50">
                            {submitting ? 'Memproses...' : 'Proses Tap'}
                        </button>
                    </form>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Tap</div>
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

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama siswa atau guru..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </div>
                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_rfid_columns" persistColumns emptyMessage="Belum ada log tap RFID." />
                    )}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} tap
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
