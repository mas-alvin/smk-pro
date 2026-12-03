import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, Eye, Home, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchDormitoryAfterMutation,
    setDormitoryDetailCache,
    setDormitoryPageCache,
} from '../../store/slices/kesiswaanSlice';
import { useActionLock } from '../../utils/security';

export default function KesiswaanAsrama() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.kesiswaan?.dormitoryCache?.pages || {});
    const detailCache = useSelector((state) => state.kesiswaan?.dormitoryCache?.details || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.dormitoryCache?.summary || {});

    const [campusFilter, setCampusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        code: '',
        building: '',
        room_name: '',
        campus: 'Putra',
        capacity: 20,
        occupied: 0,
        supervisor: '',
        notes: '',
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `${campusFilter}|${page}|${perPage}|${searchQuery}`, [campusFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchDorms = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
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
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/kesiswaan/asrama/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat data asrama.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDormitoryPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data asrama.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, campusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchDorms(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchDorms]);

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/kesiswaan/asrama', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    capacity: Number(form.capacity),
                    occupied: Number(form.occupied),
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menambahkan kamar asrama.');
                return;
            }
            dispatch(patchDormitoryAfterMutation({ summary: json.summary }));
            toast.success('Data kamar asrama ditambahkan.');
            setShowModal(false);
            setForm({ code: '', building: '', room_name: '', campus: 'Putra', capacity: 20, occupied: 0, supervisor: '', notes: '' });
            fetchDorms(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/asrama/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus kamar asrama.');
                return;
            }
            dispatch(patchDormitoryAfterMutation({ summary: json.summary, deletedId: json.deleted_id }));
            toast.info(`Kamar "${row.room_name}" dihapus.`);
            fetchDorms(true);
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
            const res = await fetch(`/kesiswaan/asrama/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan kamar.');
            const json = await res.json();
            dispatch(setDormitoryDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = useMemo(
        () => [
            { header: 'Kode', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold">{getValue()}</span> },
            {
                header: 'Kamar & Gedung',
                accessorKey: 'room_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.room_name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.building}</div>
                    </div>
                ),
            },
            {
                header: 'Kampus',
                accessorKey: 'campus',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            { header: 'Penghuni', accessorKey: 'occupied', cell: ({ row }) => `${row.original.occupied} / ${row.original.capacity}` },
            { header: 'Pembina', accessorKey: 'supervisor', cell: ({ getValue }) => getValue() || '-' },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => handleOpenDetail(row.original)}>
                            Catatan
                        </Button>
                        <Button variant="ghost" size="xs" leftIcon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(row.original)}>
                            Hapus
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Asrama & Anak Kos" breadcrumb={[{ label: 'Asrama' }]}>
            <PageHeader variant="list" title="Asrama & Anak Kos" description="Pengelolaan kapasitas kamar asrama, kos mitra, pembina hunian, dan absen malam." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KAMAR / UNIT" value={summaryCache.total_dorms ?? 0} unit="Kamar" subtitle="Putra & Putri" color="blue" icon={Home} />
                <StatCard title="KAPASITAS TOTAL" value={summaryCache.total_capacity ?? 0} unit="Bed" subtitle="Tersedia untuk penghuni" color="emerald" icon={Building2} />
                <StatCard title="SISWA TINGGAL DI ASRAMA" value={summaryCache.mukim_students ?? 0} unit="Siswa" subtitle="Terpantau tap jam malam" color="purple" icon={Users} />
                <StatCard title="TINGKAT HUNIAN" value={`${summaryCache.occupancy_rate ?? 0}%`} subtitle="Kapasitas aktif" color="orange" icon={Home} />
            </div>

            <DataTable
                title="Daftar Kamar Asrama & Pos Anak Kos"
                subtitle="Penugasan pembina kamar dan monitoring tap malam."
                searchPlaceholder="Cari kamar, gedung, pembina..."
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
                preferenceKey="kesiswaan_asrama_columns"
                persistColumns
                exportFilename="data-asrama-smk.csv"
                filters={(
                    <Select
                        inlinePrefix="Kampus:"
                        size="sm"
                        value={campusFilter}
                        onChange={(e) => {
                            setCampusFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Kampus' },
                            { value: 'Putra', label: 'Kampus Putra' },
                            { value: 'Putri', label: 'Kampus Putri' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Kamar / Kos
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Kamar Asrama / Kos Mitra">
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="Kode Kamar" required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="ASR-PA-01" />
                        <Select
                            label="Kampus"
                            value={form.campus}
                            onChange={(e) => setForm((f) => ({ ...f, campus: e.target.value }))}
                            options={[
                                { value: 'Putra', label: 'Kampus Putra' },
                                { value: 'Putri', label: 'Kampus Putri' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="Gedung" required value={form.building} onChange={(e) => setForm((f) => ({ ...f, building: e.target.value }))} placeholder="Gedung Al-Fatih" />
                        <Input label="Nama Kamar" required value={form.room_name} onChange={(e) => setForm((f) => ({ ...f, room_name: e.target.value }))} placeholder="Kamar 01" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="Kapasitas" type="number" min="1" required value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} />
                        <Input label="Terisi" type="number" min="0" required value={form.occupied} onChange={(e) => setForm((f) => ({ ...f, occupied: e.target.value }))} />
                    </div>
                    <Input label="Musyrif / Pembina" value={form.supervisor} onChange={(e) => setForm((f) => ({ ...f, supervisor: e.target.value }))} />
                    <Textarea label="Catatan Kamar" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit">Simpan</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title="Catatan Kamar Asrama">
                {selectedItem && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div><strong className="text-slate-800">Kamar:</strong> {selectedItem.room_name} ({selectedItem.building})</div>
                        <div><strong className="text-slate-800">Pembina:</strong> {selectedItem.supervisor || '-'}</div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Catatan:</strong>
                            {isLoadingDetail ? (
                                <div className="h-14 animate-pulse rounded-sm bg-slate-100" />
                            ) : (
                                <p className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan tambahan.'}</p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
