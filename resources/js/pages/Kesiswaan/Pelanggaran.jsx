import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, CheckCircle2, Clock, Eye, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import {
    patchPointTransactionAfterMutation,
    setPointTransactionDetailCache,
    setPointTransactionPageCache,
} from '../../store/slices/kesiswaanSlice';
import { useActionLock } from '../../utils/security';

export default function KesiswaanPelanggaran() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.kesiswaan?.pointTransactionCache?.pages || {});
    const detailCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.details || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.pointTransactionCache?.summaryByKind?.PELANGGARAN || {});
    const categoryOptions = useSelector((state) => state.kesiswaan?.pointTransactionCache?.categoryOptionsByKind?.PELANGGARAN || []);
    const studentOptions = useSelector((state) => state.kesiswaan?.pointTransactionCache?.studentOptions || []);

    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [showRecordModal, setShowRecordModal] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        person_id: '',
        category_id: '',
        points: 10,
        title: '',
        sanction: '',
        handler_name: 'Guru BK & Kesiswaan',
        recorded_at: new Date().toISOString().slice(0, 10),
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(
        () => `PELANGGARAN|all|${statusFilter}|${page}|${perPage}|${searchQuery}`,
        [statusFilter, page, perPage, searchQuery],
    );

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
            if (!res.ok) throw new Error('Gagal memuat log pelanggaran.');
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
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data pelanggaran.');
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

    const handleOpenCreate = () => {
        setForm({
            person_id: studentOptions[0]?.id ? String(studentOptions[0].id) : '',
            category_id: categoryOptions[0]?.id ? String(categoryOptions[0].id) : '',
            points: categoryOptions[0]?.points ?? 10,
            title: '',
            sanction: categoryOptions[0]?.default_sanction || '',
            handler_name: 'Guru BK & Kesiswaan',
            recorded_at: new Date().toISOString().slice(0, 10),
        });
        setShowRecordModal(true);
    };

    const handleCategoryChange = (catId) => {
        const selected = categoryOptions.find((c) => String(c.id) === String(catId));
        setForm((prev) => ({
            ...prev,
            category_id: catId,
            points: selected ? selected.points : prev.points,
            sanction: selected?.default_sanction ? selected.default_sanction : prev.sanction,
        }));
    };

    const handleCreateRecord = (e) => {
        e.preventDefault();
        if (!form.person_id || !form.title.trim()) {
            toast.error('Siswa dan kronologi pelanggaran wajib diisi.');
            return;
        }
        runLocked(async () => {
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
                    points: Number(form.points) || 10,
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
            toast.warning(`Pelanggaran (-${form.points} poin) berhasil dicatat.`);
            setShowRecordModal(false);
            fetchRecords(true);
        });
    };

    const handleToggleStatus = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/poin/${row.id}/toggle-status`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui status.');
                return;
            }
            dispatch(patchPointTransactionAfterMutation({ kind: 'PELANGGARAN', summary: json.summary }));
            toast.info(`Status pembinaan ${row.student_name} diperbarui.`);
            fetchRecords(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/poin/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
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
            toast.info(`Kasus pelanggaran "${row.title}" dihapus.`);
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
            if (!res.ok) throw new Error('Gagal memuat detail sanksi.');
            const json = await res.json();
            dispatch(setPointTransactionDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const recordColumns = useMemo(
        () => [
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.class_name || '-'} &bull; {row.original.recorded_at}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kategori Pelanggaran',
                accessorKey: 'category_name',
                cell: ({ getValue }) => <Badge tone="amber">{getValue() || 'Tata Tertib'}</Badge>,
            },
            {
                header: 'Kronologi',
                accessorKey: 'title',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-slate-800">{row.original.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Petugas: {row.original.handler_name || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Pengurangan Poin',
                accessorKey: 'points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                header: 'Status Pembinaan',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => handleToggleStatus(row.original)}
                        className="cursor-pointer"
                        title="Klik untuk ubah status pembinaan"
                    >
                        <Badge tone={row.original.status === 'Selesai Dibina' ? 'emerald' : 'rose'} dot>
                            {row.original.status}
                        </Badge>
                    </button>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => handleOpenDetail(row.original)}>
                            Sanksi
                        </Button>
                        <Button
                            variant="ghost"
                            size="xs"
                            leftIcon={Trash2}
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDelete(row.original)}
                        >
                            Hapus
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const comboboxStudents = useMemo(
        () =>
            studentOptions.map((s) => ({
                value: String(s.id),
                label: s.full_name,
                description: `${s.class_name || '-'} • ${s.unit_placement || '-'}`,
            })),
        [studentOptions],
    );

    return (
        <AppLayout
            title="Log Pelanggaran Siswa"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Log Pelanggaran Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={ShieldAlert}
                title="Log Pelanggaran Siswa"
                description="Catatan pelanggaran tata tertib, status pembinaan BK/Kesiswaan, serta pemantauan sanksi siswa."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KASUS TERCATAT" value={summaryCache.total_records ?? 0} unit="Kasus" subtitle="Semester Aktif" color="orange" icon={AlertTriangle} />
                <StatCard title="DALAM PEMBINAAN" value={summaryCache.in_progress_count ?? 0} unit="Aktif" subtitle="Pemantauan Guru BK & Wali" color="purple" icon={Clock} />
                <StatCard title="KASUS BERAT" value={summaryCache.severe_count ?? 0} unit="Kasus" subtitle="Perlu Penanganan Khusus" color="emerald" icon={CheckCircle2} />
                <StatCard title="TOTAL PENGURANGAN POIN" value={`-${summaryCache.total_points ?? 0}`} unit="Poin" subtitle="Akumulasi Seluruh Siswa" color="blue" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Log Pelanggaran & Status Pembinaan"
                subtitle="Klik status pembinaan untuk menandai penanganan kasus sudah selesai."
                countLabel="Kasus"
                searchPlaceholder="Cari nama siswa, kategori, atau kronologi..."
                data={items}
                columns={recordColumns}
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
                preferenceKey="kesiswaan_pelanggaran_columns"
                persistColumns
                exportFilename="log-pelanggaran-siswa.csv"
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
                            { value: 'Dalam Pembinaan', label: 'Dalam Pembinaan' },
                            { value: 'Selesai Dibina', label: 'Selesai Dibina' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={handleOpenCreate}>
                        Catat Pelanggaran Siswa
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={showRecordModal} onClose={() => setShowRecordModal(false)} title="Catat Pelanggaran & Pengurangan Poin" maxWidth="max-w-lg">
                <form onSubmit={handleCreateRecord} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        value={form.person_id}
                        onChange={(val) => setForm((p) => ({ ...p, person_id: val }))}
                        options={comboboxStudents}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kategori Pelanggaran"
                            value={form.category_id}
                            onChange={(e) => handleCategoryChange(e.target.value)}
                            options={categoryOptions.map((c) => ({
                                value: String(c.id),
                                label: `${c.name} (-${c.points} Poin)`,
                            }))}
                        />
                        <Input
                            label="Pengurangan Poin (-)"
                            type="number"
                            min="1"
                            max="100"
                            required
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Input
                        label="Kronologi / Judul Pelanggaran"
                        required
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Terlambat mengikuti apel pagi"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Petugas Pencatat"
                            value={form.handler_name}
                            onChange={(e) => setForm((p) => ({ ...p, handler_name: e.target.value }))}
                        />
                        <Input
                            label="Tanggal Kejadian"
                            type="date"
                            required
                            value={form.recorded_at}
                            onChange={(e) => setForm((p) => ({ ...p, recorded_at: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Sanksi / Pembinaan"
                        rows={3}
                        value={form.sanction}
                        onChange={(e) => setForm((p) => ({ ...p, sanction: e.target.value }))}
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setShowRecordModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit">Simpan Pelanggaran</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title="Rincian Sanksi Pelanggaran">
                {selectedItem && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div>
                            <strong className="text-slate-800">Siswa:</strong> {selectedItem.student_name} ({selectedItem.class_name || '-'})
                        </div>
                        <div>
                            <strong className="text-slate-800">Pelanggaran:</strong> {selectedItem.title}
                        </div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Sanksi & Tindak Lanjut:</strong>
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
