import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Eye, FileText, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Select } from '../../components/ui';
import {
    patchPointTransactionAfterMutation,
    setPointTransactionDetailCache,
    setPointTransactionPageCache,
} from '../../store/slices/kesiswaanSlice';
import { useActionLock } from '../../utils/security';

export default function KesiswaanTakzir() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.kesiswaan?.pointTransactionCache?.pages || {});
    const detailCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.details || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.summaryByKind?.PELANGGARAN || {});

    const [statusFilter, setStatusFilter] = useState('Dalam Pembinaan');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `TAKZIR|all|${statusFilter}|${page}|${perPage}|${searchQuery}`, [statusFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRecords = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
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
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/kesiswaan/poin/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat daftar takzir & pembinaan.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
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
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data takzir.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, statusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchRecords(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRecords]);

    const handleToggleStatus = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/poin/${row.id}/toggle-status`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui status pembinaan.');
                return;
            }
            dispatch(patchPointTransactionAfterMutation({ kind: 'PELANGGARAN', summary: json.summary }));
            toast.info(`Status pembinaan ${row.student_name} diperbarui.`);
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
            if (!res.ok) throw new Error('Gagal memuat rincian takzir.');
            const json = await res.json();
            dispatch(setPointTransactionDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = useMemo(
        () => [
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.class_name || '-'} &bull; Unit SMK {row.original.unit_placement || '-'}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Bentuk Pelanggaran',
                accessorKey: 'title',
                cell: ({ row }) => (
                    <div>
                        <div>{row.original.title}</div>
                        <div className="text-[10px] text-slate-400">{row.original.recorded_at}</div>
                    </div>
                ),
            },
            {
                header: 'Tingkat & Poin',
                accessorKey: 'points',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <Badge tone="amber">{row.original.severity}</Badge>
                        <span className="font-bold text-rose-600">+{row.original.points} Poin</span>
                    </div>
                ),
            },
            { header: 'Pembina', accessorKey: 'handler_name', cell: ({ getValue }) => getValue() || '-' },
            {
                header: 'Status (Klik Ubah)',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <button type="button" onClick={() => handleToggleStatus(row.original)} className="cursor-pointer">
                        <Badge tone={row.original.status === 'Selesai Dibina' ? 'emerald' : 'amber'} dot>
                            {row.original.status}
                        </Badge>
                    </button>
                ),
            },
            {
                id: 'actions',
                header: 'Rincian',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => handleOpenDetail(row.original)}>
                        Rincian Sanksi
                    </Button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Takzir & Pembinaan Siswa" breadcrumb={[{ label: 'Kesiswaan', href: '/kesiswaan/takzir' }, { label: 'Takzir & Pembinaan' }]}>
            <PageHeader
                variant="list"
                icon={Zap}
                title="Takzir & Pembinaan Kedisiplinan"
                description="Pemantauan pelaksanaan sanksi edukatif dan pembinaan kedisiplinan siswa oleh Guru BK dan pembina."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="DALAM PEMBINAAN" value={summaryCache.in_progress_count ?? 0} unit="Siswa" subtitle="Sedang menjalani takzir" color="orange" icon={Clock} />
                <StatCard title="TOTAL KASUS TERCATAT" value={summaryCache.total_records ?? 0} unit="Kasus" subtitle="Seluruh riwayat pelanggaran" color="blue" icon={FileText} />
                <StatCard title="KASUS BERAT" value={summaryCache.severe_count ?? 0} unit="Kasus" subtitle="Perlu perhatian khusus" color="emerald" icon={CheckCircle2} />
            </div>

            <DataTable
                title="Antrean Pembinaan & Takzir Siswa"
                subtitle="Klik status pembinaan untuk menandai takzir telah tuntas."
                countLabel="Kasus"
                searchPlaceholder="Cari nama siswa atau kasus..."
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
                preferenceKey="kesiswaan_takzir_columns"
                persistColumns
                exportFilename="takzir-pembinaan-siswa.csv"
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
                            { value: 'Dalam Pembinaan', label: 'Dalam Pembinaan' },
                            { value: 'Selesai Dibina', label: 'Selesai Dibina' },
                            { value: 'all', label: 'Semua Status' },
                        ]}
                    />
                )}
                onResetFilters={() => {
                    setStatusFilter('Dalam Pembinaan');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title="Rincian Takzir & Pembinaan">
                {selectedItem && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div>
                            <strong className="text-slate-800">Siswa:</strong> {selectedItem.student_name}
                        </div>
                        <div>
                            <strong className="text-slate-800">Kasus:</strong> {selectedItem.title}
                        </div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Bentuk Takzir / Sanksi:</strong>
                            {isLoadingDetail ? (
                                <div className="h-14 animate-pulse rounded-sm bg-slate-100" />
                            ) : (
                                <p className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-slate-700">
                                    {detailData?.sanction || 'Belum ada rincian sanksi.'}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
