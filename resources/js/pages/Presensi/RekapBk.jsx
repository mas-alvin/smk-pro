import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { invalidateBkFollowUpCache, setBkFollowUpDetailCache, setBkFollowUpPageCache } from '../../store/slices/attendanceSlice';

export default function RekapBk() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.bkFollowUpCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.bkFollowUpCache?.details || {});
    const summary = useSelector((state) => state.attendance?.bkFollowUpCache?.summary || {});
    const studentOptions = useSelector((state) => state.attendance?.bkFollowUpCache?.studentOptions || []);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [riskFilter, setRiskFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        student_person_id: '',
        risk_level: 'WARNING',
        action_type: 'Konseling Individu',
        alpha_count: 0,
        consecutive_alpha: 0,
        late_count: 0,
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

    const cacheKey = useMemo(() => `${riskFilter}|${page}|${perPage}|${debouncedSearch}`, [riskFilter, page, perPage, debouncedSearch]);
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
                risk_level: riskFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/presensi/rekap/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat rekap presensi BK.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setBkFollowUpPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    studentOptions: json.student_options || [],
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, riskFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchRecords(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRecords]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/presensi/rekap', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                ...form,
                student_person_id: Number(form.student_person_id),
                alpha_count: Number(form.alpha_count),
                consecutive_alpha: Number(form.consecutive_alpha),
                late_count: Number(form.late_count),
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal mencatat tindak lanjut BK.');
            return;
        }
        toast.success(json.message || 'Tindak lanjut BK dicatat.');
        setModalOpen(false);
        dispatch(invalidateBkFollowUpCache({ summary: json.summary }));
        fetchRecords(true);
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Hapus catatan tindak lanjut untuk "${row.student_name}"?`)) return;
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/presensi/rekap/${row.id}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal menghapus catatan.');
            return;
        }
        toast.success(json.message || 'Catatan dihapus.');
        dispatch(invalidateBkFollowUpCache({ summary: json.summary }));
        fetchRecords(true);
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
            const res = await fetch(`/presensi/rekap/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan BK.');
            const json = await res.json();
            dispatch(setBkFollowUpDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const exportBkToExcel = () => {
        exportGenericTableToExcel({
            fileName: 'rekap-presensi-bk',
            title: 'Rekap Presensi & Tindak Lanjut Guru BK',
            columns: ['Siswa', 'Kelas', 'Risiko', 'Tindak Lanjut', 'Alpa', 'Terlambat'],
            rows: items.map((r) => [r.student_name, r.class_name, r.risk_level, r.action_type, r.alpha_count, r.late_count]),
        });
    };

    const exportBkToPdf = () => {
        exportGenericTableToPdf({
            fileName: 'rekap-presensi-bk',
            title: 'Rekap Presensi & Tindak Lanjut Guru BK',
            columns: ['Siswa', 'Kelas', 'Risiko', 'Tindak Lanjut', 'Alpa', 'Terlambat'],
            rows: items.map((r) => [r.student_name, r.class_name, r.risk_level, r.action_type, r.alpha_count, r.late_count]),
        });
    };

    const columns = [
        {
            key: 'student_name',
            label: 'Siswa',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.student_name}</div>
                    <div className="text-xs text-slate-500">{row.class_name || '-'} • {row.unit_placement || '-'}</div>
                </div>
            ),
        },
        {
            key: 'risk_level',
            label: 'Risiko',
            render: (row) => {
                const tone =
                    row.risk_level === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-700'
                        : row.risk_level === 'WARNING'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700';
                return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{row.risk_level}</span>;
            },
        },
        { key: 'action_type', label: 'Tindak Lanjut', render: (row) => <span className="text-sm font-medium text-slate-700">{row.action_type}</span> },
        { key: 'counts', label: 'Alpa / Telat', render: (row) => <span className="text-xs text-slate-600">{row.alpha_count} alpa • {row.late_count} telat</span> },
        { key: 'followed_up_at', label: 'Waktu', render: (row) => <span className="text-xs text-slate-500">{row.followed_up_at}</span> },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleOpenDetail(row)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        Catatan
                    </button>
                    <button type="button" onClick={() => handleDelete(row)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50">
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
                    title="Rekap Presensi Terpadu & Tindak Lanjut Guru BK"
                    subtitle="Pemantauan kedisiplinan kehadiran siswa per unit (PPLG • Unit SMK Putra & TBS • Unit SMK Putri)"
                    breadcrumbs={[{ label: 'Presensi', href: '/presensi' }, { label: 'Rekap BK' }]}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" onClick={exportBkToExcel} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Ekspor Excel
                            </button>
                            <button type="button" onClick={exportBkToPdf} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Ekspor PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setForm({
                                        student_person_id: studentOptions[0]?.id ? String(studentOptions[0].id) : '',
                                        risk_level: 'WARNING',
                                        action_type: 'Konseling Individu',
                                        alpha_count: 0,
                                        consecutive_alpha: 0,
                                        late_count: 0,
                                        notes: '',
                                    });
                                    setModalOpen(true);
                                }}
                                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                                + Catat Tindak Lanjut BK
                            </button>
                        </div>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Tindak Lanjut</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_follow_ups ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Risiko Kritis</div>
                        <div className="mt-1 text-2xl font-bold text-rose-600">{summary.critical_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Peringatan (Warning)</div>
                        <div className="mt-1 text-2xl font-bold text-amber-600">{summary.warning_count ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Unit Terpantau</div>
                        <div className="mt-1 text-xs font-semibold text-slate-700">PPLG • Unit SMK Putra</div>
                        <div className="text-xs font-semibold text-slate-700">TBS • Unit SMK Putri</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama siswa..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <select value={riskFilter} onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="all">Semua Tingkat Risiko</option>
                            <option value="CRITICAL">CRITICAL</option>
                            <option value="WARNING">WARNING</option>
                            <option value="SAFE">SAFE</option>
                        </select>
                    </div>

                    {isLoading && !activePageData ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_rekap_bk_columns" persistColumns emptyMessage="Belum ada catatan tindak lanjut Guru BK." />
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
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Catat Tindak Lanjut Guru BK</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Siswa</label>
                                <select required value={form.student_person_id} onChange={(e) => setForm((f) => ({ ...f, student_person_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    <option value="">Pilih siswa...</option>
                                    {studentOptions.map((s) => (
                                        <option key={s.id} value={s.id}>{s.full_name} ({s.unit_placement || '-'})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Tingkat Risiko</label>
                                    <select value={form.risk_level} onChange={(e) => setForm((f) => ({ ...f, risk_level: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                        <option value="CRITICAL">CRITICAL</option>
                                        <option value="WARNING">WARNING</option>
                                        <option value="SAFE">SAFE</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Jenis Tindak Lanjut</label>
                                    <select value={form.action_type} onChange={(e) => setForm((f) => ({ ...f, action_type: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                        <option value="Konseling Individu">Konseling Individu</option>
                                        <option value="Panggilan Orang Tua / Wali">Panggilan Orang Tua / Wali</option>
                                        <option value="Home Visit Terjadwal">Home Visit Terjadwal</option>
                                        <option value="Pembinaan & Kontrak Belajar">Pembinaan & Kontrak Belajar</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Total Alpa</label>
                                    <input type="number" min="0" value={form.alpha_count} onChange={(e) => setForm((f) => ({ ...f, alpha_count: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Alpa Beruntun</label>
                                    <input type="number" min="0" value={form.consecutive_alpha} onChange={(e) => setForm((f) => ({ ...f, consecutive_alpha: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Total Telat</label>
                                    <input type="number" min="0" value={form.late_count} onChange={(e) => setForm((f) => ({ ...f, late_count: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Catatan Konseling</label>
                                <textarea rows={3} required value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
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
                        <h3 className="text-lg font-bold text-slate-800">Catatan Tindak Lanjut BK</h3>
                        <div className="mt-3 space-y-2 text-sm text-slate-600">
                            <div><span className="font-semibold text-slate-700">Siswa:</span> {selectedItem.student_name}</div>
                            <div><span className="font-semibold text-slate-700">Tindakan:</span> {selectedItem.action_type}</div>
                            <div className="pt-2">
                                <span className="block font-semibold text-slate-700">Catatan:</span>
                                {isLoadingDetail ? (
                                    <div className="mt-1 h-16 animate-pulse rounded-xl bg-slate-100" />
                                ) : (
                                    <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan.'}</p>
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
