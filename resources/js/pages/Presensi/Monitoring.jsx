import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateDailyAttendanceCache, setDailyAttendanceDetailCache, setDailyAttendancePageCache } from '../../store/slices/attendanceSlice';

export default function Monitoring() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.dailyAttendanceCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.dailyAttendanceCache?.details || {});
    const summary = useSelector((state) => state.attendance?.dailyAttendanceCache?.summaryByScope?.all || {});
    const personOptions = useSelector((state) => state.attendance?.dailyAttendanceCache?.personOptions || []);

    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [campusFilter, setCampusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        person_id: '',
        attendance_date: new Date().toISOString().slice(0, 10),
        attendance_status: 'PRESENT',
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

    const cacheKey = useMemo(() => `MON|${date}|${campusFilter}|${statusFilter}|${page}|${perPage}|${debouncedSearch}`, [date, campusFilter, statusFilter, page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchDaily = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                date,
                person_type: 'all',
                campus: campusFilter,
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/harian/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat monitoring presensi.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDailyAttendancePageCache({
                    cacheKey,
                    scope: 'all',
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
    }, [cacheKey, cachedPages, date, campusFilter, statusFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchDaily(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchDaily]);

    const handleSubmitManual = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/presensi/harian', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                ...form,
                person_id: Number(form.person_id),
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal menyimpan presensi.');
            return;
        }
        toast.success(json.message || 'Presensi disimpan.');
        setModalOpen(false);
        dispatch(invalidateDailyAttendanceCache());
        fetchDaily(true);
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
            const res = await fetch(`/presensi/harian/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan presensi.');
            const json = await res.json();
            dispatch(setDailyAttendanceDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = [
        {
            key: 'full_name',
            label: 'Nama & Peran',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.full_name}</div>
                    <div className="text-xs text-slate-500">{row.person_type} • {row.class_name || row.unit_placement || '-'}</div>
                </div>
            ),
        },
        { key: 'first_check_in_at', label: 'Masuk', render: (row) => <span className="font-mono text-xs text-slate-700">{row.first_check_in_at || '-'}</span> },
        { key: 'last_check_out_at', label: 'Pulang', render: (row) => <span className="font-mono text-xs text-slate-700">{row.last_check_out_at || '-'}</span> },
        {
            key: 'attendance_status',
            label: 'Status',
            render: (row) => {
                const tone =
                    row.attendance_status === 'LATE'
                        ? 'bg-amber-100 text-amber-700'
                        : row.attendance_status === 'ABSENT'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700';
                return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{row.attendance_status}</span>;
            },
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <button type="button" onClick={() => handleOpenDetail(row)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                    Catatan
                </button>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title="Monitoring Presensi Harian Terpadu"
                    subtitle="Pemantauan kehadiran siswa, guru, dan staf secara real-time"
                    breadcrumbs={[{ label: 'Presensi', href: '/presensi' }, { label: 'Monitoring' }]}
                    actions={
                        <button
                            type="button"
                            onClick={() => {
                                setForm({
                                    person_id: personOptions[0]?.id ? String(personOptions[0].id) : '',
                                    attendance_date: date,
                                    attendance_status: 'PRESENT',
                                    notes: '',
                                });
                                setModalOpen(true);
                            }}
                            className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                        >
                            + Input Manual
                        </button>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Tercatat</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_records ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Hadir / Otomatis</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.present_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Terlambat</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summary.late_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Izin / Sakit / Alpa</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summary.absent_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama..." className="w-60 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <select value={campusFilter} onChange={(e) => { setCampusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Kampus</option>
                            <option value="Putra">Putra</option>
                            <option value="Putri">Putri</option>
                        </select>
                        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Status</option>
                            <option value="PRESENT">PRESENT</option>
                            <option value="LATE">LATE</option>
                            <option value="AUTO">AUTO</option>
                            <option value="SICK">SICK</option>
                            <option value="LEAVE">LEAVE</option>
                            <option value="ABSENT">ABSENT</option>
                        </select>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_monitoring_columns" persistColumns emptyMessage="Belum ada data presensi pada tanggal ini." />
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>Menampilkan {items.length} dari {meta.total} data</span>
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

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Input Manual Presensi</h3>
                        <form onSubmit={handleSubmitManual} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Nama</label>
                                <select required value={form.person_id} onChange={(e) => setForm((f) => ({ ...f, person_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    <option value="">Pilih...</option>
                                    {personOptions.map((p) => (
                                        <option key={p.id} value={p.id}>{p.full_name} ({p.person_type})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Status</label>
                                <select value={form.attendance_status} onChange={(e) => setForm((f) => ({ ...f, attendance_status: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    <option value="PRESENT">PRESENT</option>
                                    <option value="LATE">LATE</option>
                                    <option value="SICK">SICK</option>
                                    <option value="LEAVE">LEAVE</option>
                                    <option value="OFFICIAL_DUTY">OFFICIAL_DUTY</option>
                                    <option value="ABSENT">ABSENT</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Catatan</label>
                                <textarea rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">Batal</button>
                                <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Catatan Kehadiran</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div><span className="font-semibold text-slate-700">Nama:</span> {selectedItem.full_name}</div>
                            <div><span className="font-semibold text-slate-700">Status:</span> {selectedItem.attendance_status}</div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Keterangan:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan tambahan.'}</p>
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
