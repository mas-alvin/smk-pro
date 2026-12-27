import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Send, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Select } from '../../components/ui';
import { invalidateNotificationCache, setNotificationDetailCache, setNotificationPageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiNotifikasiWali() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.notificationCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.notificationCache?.details || {});
    const summary = useSelector((state) => state.attendance?.notificationCache?.summary || {});

    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [selectedLog, setSelectedLog] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `${statusFilter}|${page}|${perPage}|${searchQuery}`, [statusFilter, page, perPage, searchQuery]);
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
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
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
    }, [cacheKey, cachedPages, statusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchLogs(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchLogs]);

    const handleResend = (row) => {
        runLocked(async () => {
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
        });
    };

    const handleOpenDetail = async (row) => {
        setSelectedLog(row);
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

    const columns = useMemo(
        () => [
            { header: 'Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Nomor Wali', accessorKey: 'recipient_phone', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue()}</span> },
            { header: 'Event Pemicu', accessorKey: 'message_type', cell: ({ getValue }) => <Badge tone="amber">{getValue()}</Badge> },
            { header: 'Waktu Kirim', accessorKey: 'sent_at', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-500">{getValue() || '-'}</span> },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => <Badge tone={getValue() === 'SENT' ? 'emerald' : 'amber'}>{getValue()}</Badge>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => handleOpenDetail(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">
                            Detail &rarr;
                        </button>
                        <Button variant="ghost" size="xs" leftIcon={Send} onClick={() => handleResend(row.original)}>
                            Kirim Ulang
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Notifikasi Wali & Pesan" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/timeline' }, { label: 'Notifikasi Wali & Pesan' }]}>
            <PageHeader variant="list" title="Notifikasi Wali & Pesan" description="Pengiriman otomatis status kehadiran, keterlambatan, dan alpa siswa ke WhatsApp wali murid serta aplikasi wali." />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="TOTAL LOG NOTIFIKASI" value={summary.total_logs ?? 0} unit="Pesan" subtitle="WhatsApp & App Wali" color="blue" icon={Send} />
                <StatCard title="BERHASIL TERKIRIM" value={summary.sent_count ?? 0} unit="Pesan" subtitle="Status SENT" color="emerald" icon={CheckCircle2} />
                <StatCard title="ANTRE / GAGAL" value={(summary.failed_count ?? 0) + (summary.queued_count ?? 0)} unit="Pesan" subtitle="Perlu pengiriman ulang" color="orange" icon={Clock} />
            </div>

            <DataTable
                title="Riwayat Pengiriman Notifikasi Wali"
                subtitle="Log pesan otomatis dari tap gerbang dan cutoff alpa."
                searchPlaceholder="Cari nama siswa atau nomor WA..."
                data={items}
                columns={columns}
                loading={isLoading && !activePageData}
                serverSide
                serverMeta={{
                    currentPage: meta.current_page,
                    lastPage: meta.last_page,
                    perPage: meta.per_page,
                    total: meta.total,
                    searchValue: searchQuery,
                    onSearchChange: (val) => {
                        setSearchQuery(val);
                        setPage(1);
                    },
                    onPageChange: (next) => setPage(next),
                    onPerPageChange: (nextSize) => {
                        setPerPage(nextSize);
                        setPage(1);
                    },
                }}
                preferenceKey="presensi_notifikasi_columns"
                persistColumns
                exportFilename="log-notifikasi-wali.csv"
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
                            { value: 'all', label: 'Semua Status' },
                            { value: 'SENT', label: 'SENT' },
                            { value: 'QUEUED', label: 'QUEUED' },
                            { value: 'FAILED', label: 'FAILED' },
                        ]}
                    />
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} title="Detail Pesan Notifikasi Wali">
                {selectedLog && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div><strong className="text-slate-800">Siswa:</strong> {selectedLog.student_name}</div>
                        <div><strong className="text-slate-800">Nomor Tujuan:</strong> {selectedLog.recipient_phone}</div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Isi Pesan:</strong>
                            {isLoadingDetail ? (
                                <div className="h-14 animate-pulse rounded-sm bg-slate-100" />
                            ) : (
                                <p className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-slate-700">
                                    {detailData?.payload_summary || 'Tidak ada ringkasan pesan.'}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
