import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateNotificationCache, setNotificationDetailCache, setNotificationPageCache } from '../../store/slices/attendanceSlice';

export default function NotifikasiWali() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.notificationCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.notificationCache?.details || {});
    const summary = useSelector((state) => state.attendance?.notificationCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);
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

    const cacheKey = useMemo(() => `${statusFilter}|${page}|${perPage}|${debouncedSearch}`, [statusFilter, page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchLogs = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/notifikasi/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat log notifikasi wali.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setNotificationPageCache({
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
    }, [cacheKey, cachedPages, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchLogs(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchLogs]);

    const handleResend = async (row) => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/presensi/notifikasi/${row.id}/resend`, {
            method: 'PATCH',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal mengirim ulang notifikasi.');
            return;
        }
        toast.success(json.message || 'Notifikasi dikirim ulang.');
        dispatch(invalidateNotificationCache({ summary: json.summary }));
        fetchLogs(true);
    };

    const handleOpenDetail = async (row) => {
        setSelectedLog(row);
        setDetailModalOpen(true);
        if (detailCache[row.id]) {
            setDetailData(detailCache[row.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/presensi/notifikasi/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat isi pesan.');
            const json = await res.json();
            dispatch(setNotificationDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = [
        { key: 'sent_at', label: 'Waktu Kirim', render: (row) => <span className="font-mono text-xs text-slate-600">{row.sent_at || '-'}</span> },
        { key: 'student_name', label: 'Siswa', render: (row) => <span className="font-semibold text-slate-800">{row.student_name}</span> },
        { key: 'recipient_phone', label: 'Nomor Wali', render: (row) => <span className="font-mono text-xs text-slate-700">{row.recipient_phone}</span> },
        { key: 'message_type', label: 'Jenis', render: (row) => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{row.message_type}</span> },
        {
            key: 'status',
            label: 'Status',
            render: (row) => (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.status === 'SENT' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {row.status}
                </span>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleOpenDetail(row)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        Isi Pesan
                    </button>
                    <button type="button" onClick={() => handleResend(row)} className="rounded-lg border border-teal-200 px-2.5 py-1 text-xs font-medium text-teal-600 hover:bg-teal-50">
                        Kirim Ulang
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Log Notifikasi Wali Siswa"
                    subtitle="Riwayat pengiriman pesan WhatsApp dan aplikasi wali untuk kehadiran dan keterlambatan"
                    breadcrumbs={[{ label: 'Presensi', href: '/presensi' }, { label: 'Notifikasi Wali' }]}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Notifikasi</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_logs ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Terkirim</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.sent_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Gagal / Antre</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{(summary.failed_count ?? 0) + (summary.queued_count ?? 0)}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari siswa atau nomor WA..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Status</option>
                            <option value="SENT">SENT</option>
                            <option value="QUEUED">QUEUED</option>
                            <option value="FAILED">FAILED</option>
                        </select>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_notifikasi_columns" persistColumns emptyMessage="Belum ada log notifikasi wali." />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>Menampilkan {items.length} dari {meta.total} log</span>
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

            {detailModalOpen && selectedLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Isi Pesan Notifikasi</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div><span className="font-semibold text-slate-700">Siswa:</span> {selectedLog.student_name}</div>
                            <div><span className="font-semibold text-slate-700">Nomor:</span> {selectedLog.recipient_phone}</div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Ringkasan Pesan:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">{detailData?.payload_summary || 'Tidak ada ringkasan pesan.'}</p>
                                )}
                            </div>
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button type="button" onClick={() => setDetailModalOpen(false)} className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white">Tutup</button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
