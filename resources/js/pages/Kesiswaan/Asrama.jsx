import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import AppLayout from '../../layouts/AppLayout';
import DataTable from '../../components/tables/DataTable';
import PageHeader from '../../components/common/PageHeader';
import { toast } from 'react-toastify';
import {
    patchDormitoryAfterMutation,
    setDormitoryDetailCache,
    setDormitoryPageCache,
} from '../../store/slices/kesiswaanSlice';

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function Asrama() {
    const dispatch = useDispatch();
    const lockRef = useRef({});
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
    const cachedPages = useSelector((state) => state.kesiswaan?.dormitoryCache?.pages || {});
    const detailCache = useSelector((state) => state.kesiswaan?.dormitoryCache?.details || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.dormitoryCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [campusFilter, setCampusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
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

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const cacheKey = useMemo(
        () => `${campusFilter}|${page}|${perPage}|${debouncedSearch}`,
        [campusFilter, page, perPage, debouncedSearch],
    );

    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchDorms = useCallback(async (force = false) => {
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
                campus: campusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) {
                params.set('search', debouncedSearch);
            }
            const res = await fetch(`/kesiswaan/asrama/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) {
                throw new Error('Gagal memuat data asrama.');
            }
            const json = await res.json();
            if (seq !== seqRef.current) {
                return;
            }
            dispatch(
                setDormitoryPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') {
                toast.error(err.message || 'Gagal memuat data asrama.');
            }
        } finally {
            if (seq === seqRef.current) {
                setIsLoading(false);
            }
        }
    }, [cacheKey, cachedPages, campusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchDorms(false);
        return () => {
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchDorms]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        await withLock('create-asrama', async () => {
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
            toast.success(json.message || 'Kamar asrama ditambahkan.');
            setModalOpen(false);
            setForm({
                code: '',
                building: '',
                room_name: '',
                campus: 'Putra',
                capacity: 20,
                occupied: 0,
                supervisor: '',
                notes: '',
            });
            fetchDorms(true);
        });
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Hapus kamar asrama "${row.room_name}"?`)) {
            return;
        }
        await withLock(`delete-asrama-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/kesiswaan/asrama/${row.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus kamar asrama.');
                return;
            }
            dispatch(patchDormitoryAfterMutation({ summary: json.summary, deletedId: json.deleted_id }));
            toast.success(json.message || 'Kamar asrama dihapus.');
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
            if (!res.ok) {
                throw new Error('Gagal memuat catatan kamar.');
            }
            const json = await res.json();
            dispatch(setDormitoryDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = [
        {
            key: 'code',
            label: 'Kode',
            render: (row) => <span className="font-mono text-xs font-semibold text-slate-700">{row.code}</span>,
        },
        {
            key: 'room_name',
            label: 'Kamar & Gedung',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.room_name}</div>
                    <div className="text-xs text-slate-500">
                        {row.building} • Kampus {row.campus}
                    </div>
                </div>
            ),
        },
        {
            key: 'occupancy',
            label: 'Kapasitas',
            render: (row) => (
                <span className="text-sm font-medium text-slate-700">
                    {row.occupied} / {row.capacity} santri
                </span>
            ),
        },
        {
            key: 'supervisor',
            label: 'Musyrif / Pembina',
            render: (row) => <span className="text-sm text-slate-600">{row.supervisor || '-'}</span>,
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleOpenDetail(row)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                        Catatan
                    </button>
                    <button
                        type="button"
                        disabled={isLocked(`delete-asrama-${row.id}`)}
                        onClick={() => handleDelete(row)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                        Hapus
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Manajemen Asrama & Kamar"
                    subtitle="Pengelolaan gedung, kapasitas kamar mukim, dan pembina asrama"
                    breadcrumbs={[
                        { label: 'Kesiswaan', href: '/kesiswaan/asrama' },
                        { label: 'Asrama' },
                    ]}
                    actions={
                        <button
                            type="button"
                            onClick={() => setModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                        >
                            + Tambah Kamar Asrama
                        </button>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Kamar</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.total_dorms ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Kapasitas</div>
                        <div className="mt-1 text-2xl font-bold text-teal-600">{summaryCache.total_capacity ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Santri Mukim</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summaryCache.mukim_students ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Tingkat Hunian</div>
                        <div className="mt-1 text-2xl font-bold text-indigo-600">{summaryCache.occupancy_rate ?? 0}%</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari kode, kamar, atau gedung..."
                                className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                            />
                            <select
                                value={campusFilter}
                                onChange={(e) => {
                                    setCampusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                            >
                                <option value="all">Semua Kampus</option>
                                <option value="Putra">Kampus Putra</option>
                                <option value="Putri">Kampus Putri</option>
                            </select>
                        </div>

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
                            preferenceKey="kesiswaan_asrama_columns"
                            persistColumns
                            emptyMessage="Belum ada data kamar asrama."
                        />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} kamar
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

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Tambah Kamar Asrama</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kode Kamar</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.code}
                                        onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                                        placeholder="Contoh: ASR-PA-01"
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kampus</label>
                                    <select
                                        value={form.campus}
                                        onChange={(e) => setForm((f) => ({ ...f, campus: e.target.value }))}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value="Putra">Putra</option>
                                        <option value="Putri">Putri</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Gedung</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.building}
                                        onChange={(e) => setForm((f) => ({ ...f, building: e.target.value }))}
                                        placeholder="Contoh: Gedung Al-Fatih"
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Nama Kamar</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.room_name}
                                        onChange={(e) => setForm((f) => ({ ...f, room_name: e.target.value }))}
                                        placeholder="Contoh: Kamar 101"
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kapasitas</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={form.capacity}
                                        onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Terisi</label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={form.occupied}
                                        onChange={(e) => setForm((f) => ({ ...f, occupied: e.target.value }))}
                                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Musyrif / Pembina</label>
                                <input
                                    type="text"
                                    value={form.supervisor}
                                    onChange={(e) => setForm((f) => ({ ...f, supervisor: e.target.value }))}
                                    placeholder="Nama pembina kamar"
                                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Catatan Kamar</label>
                                <textarea
                                    rows={2}
                                    value={form.notes}
                                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                                    placeholder="Keterangan fasilitas atau kondisi kamar..."
                                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLocked('create-asrama')}
                                    className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                                >
                                    Simpan Kamar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Catatan Kamar Asrama</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div>
                                <span className="font-semibold text-slate-700">Kamar:</span> {selectedItem.room_name} ({selectedItem.building})
                            </div>
                            <div>
                                <span className="font-semibold text-slate-700">Pembina:</span> {selectedItem.supervisor || '-'}
                            </div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Catatan:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">
                                        {detailData?.notes || 'Tidak ada catatan tambahan.'}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDetailModalOpen(false)}
                                className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
