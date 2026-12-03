import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateAutoRuleCache, setAutoRuleDetailCache, setAutoRulePageCache } from '../../store/slices/attendanceSlice';

const DAYS_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function Otomatis() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.autoRuleCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.autoRuleCache?.details || {});
    const summary = useSelector((state) => state.attendance?.autoRuleCache?.summary || {});
    const personOptions = useSelector((state) => state.attendance?.autoRuleCache?.personOptions || []);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRule, setSelectedRule] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        activity: '',
        days_json: ['Senin', 'Rabu'],
        is_forever: true,
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        status_effect: 'AUTO',
        person_ids: [],
        notes: '',
    });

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

    const cacheKey = useMemo(() => `${statusFilter}|${page}|${perPage}|${debouncedSearch}`, [statusFilter, page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRules = useCallback(async (force = false) => {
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
            const res = await fetch(`/presensi/otomatis/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat aturan presensi otomatis.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setAutoRulePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    personOptions: json.person_options || [],
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchRules(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRules]);

    const toggleDay = (day) => {
        setForm((prev) => ({
            ...prev,
            days_json: prev.days_json.includes(day) ? prev.days_json.filter((d) => d !== day) : [...prev.days_json, day],
        }));
    };

    const togglePerson = (id) => {
        setForm((prev) => ({
            ...prev,
            person_ids: prev.person_ids.includes(id) ? prev.person_ids.filter((p) => p !== id) : [...prev.person_ids, id],
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.days_json.length === 0 || form.person_ids.length === 0) {
            toast.error('Pilih minimal satu hari berlaku dan satu peserta.');
            return;
        }
        await withLock('create-auto-rule', async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/otomatis', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify(form),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal membuat aturan presensi otomatis.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan presensi otomatis dibuat.');
            setModalOpen(false);
            fetchRules(true);
        });
    };

    const handleToggleActive = async (row) => {
        await withLock(`toggle-auto-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/otomatis/${row.id}/toggle`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui status.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Status aturan diperbarui.');
            fetchRules(true);
        });
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Hapus aturan "${row.activity}"?`)) return;
        await withLock(`delete-auto-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/otomatis/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus aturan.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan dihapus.');
            fetchRules(true);
        });
    };

    const handleOpenDetail = async (row) => {
        setSelectedRule(row);
        setDetailModalOpen(true);
        if (detailCache[row.id]) {
            setDetailData(detailCache[row.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/presensi/otomatis/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan aturan.');
            const json = await res.json();
            dispatch(setAutoRuleDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = [
        {
            key: 'activity',
            label: 'Aktivitas / Jadwal Khusus',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.activity}</div>
                    <div className="text-xs text-slate-500">Hari: {(row.days_json || []).join(', ')}</div>
                </div>
            ),
        },
        {
            key: 'duration',
            label: 'Masa Berlaku',
            render: (row) =>
                row.is_forever ? (
                    <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        Terus-Menerus (Tanpa Batas)
                    </span>
                ) : (
                    <span className="text-xs text-slate-600">
                        {row.start_date} s/d {row.end_date}
                    </span>
                ),
        },
        {
            key: 'participants',
            label: 'Peserta',
            render: (row) => <span className="text-xs font-medium text-slate-700">{(row.participants || []).length} orang</span>,
        },
        {
            key: 'status_effect',
            label: 'Efek Status',
            render: (row) => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{row.status_effect}</span>,
        },
        {
            key: 'active',
            label: 'Status',
            render: (row) => (
                <button
                    type="button"
                    disabled={isLocked(`toggle-auto-${row.id}`)}
                    onClick={() => handleToggleActive(row)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                >
                    {row.active ? 'Aktif' : 'Nonaktif'}
                </button>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleOpenDetail(row)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        Detail
                    </button>
                    <button
                        type="button"
                        disabled={isLocked(`delete-auto-${row.id}`)}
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
                    title="Presensi Otomatis (Jadwal Khusus)"
                    subtitle="Otomatisasi status hadir untuk petugas piket, tugas luar, atau jadwal rutin khusus"
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'Presensi Otomatis' },
                    ]}
                    actions={
                        <button
                            type="button"
                            onClick={() => setModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                        >
                            + Tambah Jadwal Khusus
                        </button>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Aturan</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_rules ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Aturan Aktif</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.active_rules ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Mode Terus-Menerus</div>
                        <div className="mt-1 text-2xl font-bold text-indigo-600">{summary.forever_rules ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Peserta Terdaftar</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_participants ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aktivitas..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            >
                                <option value="all">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                            </select>
                        </div>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_otomatis_columns" persistColumns emptyMessage="Belum ada aturan presensi otomatis." />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                            Menampilkan {items.length} dari {meta.total} aturan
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

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Tambah Jadwal Presensi Otomatis</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Nama Aktivitas</label>
                                <input type="text" required value={form.activity} onChange={(e) => setForm((f) => ({ ...f, activity: e.target.value }))} placeholder="Contoh: Piket Kebersihan Lab" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Pilih Hari Berlaku</label>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {DAYS_OPTIONS.map((day) => (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => toggleDay(day)}
                                            className={`rounded-lg border px-3 py-1 text-xs font-semibold ${form.days_json.includes(day) ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
                                        >
                                            {day}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <input id="forever_check" type="checkbox" checked={form.is_forever} onChange={(e) => setForm((f) => ({ ...f, is_forever: e.target.checked }))} />
                                <label htmlFor="forever_check" className="text-xs font-semibold text-slate-700">
                                    Terus-Menerus (Tanpa Batas)
                                </label>
                            </div>
                            {!form.is_forever && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600">Tanggal Mulai</label>
                                        <input type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600">Tanggal Selesai</label>
                                        <input type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                    </div>
                                </div>
                            )}
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Efek Status Kehadiran</label>
                                <select value={form.status_effect} onChange={(e) => setForm((f) => ({ ...f, status_effect: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    <option value="AUTO">AUTO (Hadir Otomatis)</option>
                                    <option value="OFFICIAL_DUTY">OFFICIAL_DUTY (Tugas Dinas)</option>
                                    <option value="EXCUSED">EXCUSED (Dispensasi)</option>
                                    <option value="PRESENT">PRESENT (Hadir)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Peserta ({form.person_ids.length} dipilih)</label>
                                <div className="mt-1 max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                                    {personOptions.map((p) => (
                                        <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-slate-50">
                                            <input type="checkbox" checked={form.person_ids.includes(p.id)} onChange={() => togglePerson(p.id)} />
                                            <span>{p.full_name} ({p.person_type})</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Catatan</label>
                                <textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
                                    Batal
                                </button>
                                <button type="submit" disabled={isLocked('create-auto-rule')} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                                    Simpan Jadwal
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedRule && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">{selectedRule.activity}</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div>
                                <span className="font-semibold text-slate-700">Peserta:</span>{' '}
                                {(selectedRule.participants || []).map((p) => p.full_name).join(', ') || '-'}
                            </div>
                            <div>
                                <span className="block font-semibold text-slate-700">Catatan:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan tambahan.'}</p>
                                )}
                            </div>
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button type="button" onClick={() => setDetailModalOpen(false)} className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white">
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
