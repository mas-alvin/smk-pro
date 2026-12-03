import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { invalidateRuleCache, setRulePageCache } from '../../store/slices/attendanceSlice';

export default function Jadwal() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.ruleCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.ruleCache?.summary || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [personTypeFilter, setPersonTypeFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingRule, setEditingRule] = useState(null);
    const [simTime, setSimTime] = useState('06:55');
    const [simType, setSimType] = useState('CHECK_IN');
    const [form, setForm] = useState({
        rule_code: '',
        person_type: 'STUDENT',
        min_check_in: '06:30',
        on_time_end: '07:00',
        max_check_in: '07:30',
        min_check_out: '15:00',
        max_check_out: '17:30',
        night_curfew: '21:00',
        debounce_seconds: 15,
        status: 'ACTIVE',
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

    const cacheKey = useMemo(
        () => `${personTypeFilter}|${page}|${perPage}|${debouncedSearch}`,
        [personTypeFilter, page, perPage, debouncedSearch],
    );

    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRules = useCallback(async (force = false) => {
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
                person_type: personTypeFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (debouncedSearch) {
                params.set('search', debouncedSearch);
            }
            const res = await fetch(`/presensi/jadwal/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) {
                throw new Error('Gagal memuat aturan jam presensi.');
            }
            const json = await res.json();
            if (seq !== seqRef.current) {
                return;
            }
            dispatch(
                setRulePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') {
                toast.error(err.message || 'Gagal memuat aturan jam presensi.');
            }
        } finally {
            if (seq === seqRef.current) {
                setIsLoading(false);
            }
        }
    }, [cacheKey, cachedPages, personTypeFilter, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchRules(false);
        return () => {
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchRules]);

    const activeRule = items[0] || {
        min_check_in: '06:30:00',
        on_time_end: '07:00:00',
        max_check_in: '07:30:00',
        min_check_out: '15:00:00',
        max_check_out: '17:30:00',
    };

    const simResult = useMemo(() => {
        const t = `${simTime}:00`;
        if (simType === 'CHECK_IN') {
            if (t < activeRule.min_check_in) return { label: 'DITOLAK (Terlalu Pagi)', tone: 'bg-rose-100 text-rose-700' };
            if (t <= activeRule.on_time_end) return { label: 'VALID (Tepat Waktu)', tone: 'bg-emerald-100 text-emerald-700' };
            if (t <= activeRule.max_check_in) return { label: 'VALID (Terlambat)', tone: 'bg-amber-100 text-amber-700' };
            return { label: 'DITOLAK (Melewati Batas Check-In)', tone: 'bg-rose-100 text-rose-700' };
        }
        if (t < activeRule.min_check_out) return { label: 'DITOLAK (Belum Jam Pulang)', tone: 'bg-rose-100 text-rose-700' };
        if (t <= activeRule.max_check_out) return { label: 'VALID (Check-Out Normal)', tone: 'bg-emerald-100 text-emerald-700' };
        return { label: 'VALID (Pulang Terlambat)', tone: 'bg-amber-100 text-amber-700' };
    }, [simTime, simType, activeRule]);

    const openCreate = () => {
        setEditingRule(null);
        setForm({
            rule_code: '',
            person_type: 'STUDENT',
            min_check_in: '06:30',
            on_time_end: '07:00',
            max_check_in: '07:30',
            min_check_out: '15:00',
            max_check_out: '17:30',
            night_curfew: '21:00',
            debounce_seconds: 15,
            status: 'ACTIVE',
        });
        setModalOpen(true);
    };

    const openEdit = (row) => {
        setEditingRule(row);
        setForm({
            rule_code: row.rule_code,
            person_type: row.person_type,
            min_check_in: (row.min_check_in || '06:30:00').slice(0, 5),
            on_time_end: (row.on_time_end || '07:00:00').slice(0, 5),
            max_check_in: (row.max_check_in || '07:30:00').slice(0, 5),
            min_check_out: (row.min_check_out || '15:00:00').slice(0, 5),
            max_check_out: (row.max_check_out || '17:30:00').slice(0, 5),
            night_curfew: row.night_curfew ? row.night_curfew.slice(0, 5) : '',
            debounce_seconds: row.debounce_seconds ?? 15,
            status: row.status || 'ACTIVE',
        });
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await withLock('save-rule', async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const url = editingRule ? `/presensi/jadwal/${editingRule.id}` : '/presensi/jadwal';
            const method = editingRule ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    debounce_seconds: Number(form.debounce_seconds),
                    night_curfew: form.night_curfew || null,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan aturan jam presensi.');
                return;
            }
            dispatch(invalidateRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan jam presensi disimpan.');
            setModalOpen(false);
            fetchRules(true);
        });
    };

    const handleDelete = async (row) => {
        if (!window.confirm(`Hapus aturan "${row.rule_code}"?`)) return;
        await withLock(`delete-rule-${row.id}`, async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/jadwal/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus aturan.');
                return;
            }
            dispatch(invalidateRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan dihapus.');
            fetchRules(true);
        });
    };

    const columns = [
        {
            key: 'rule_code',
            label: 'Kode & Target',
            render: (row) => (
                <div>
                    <div className="font-mono text-xs font-bold text-slate-800">{row.rule_code}</div>
                    <div className="text-xs text-slate-500">{row.person_type}</div>
                </div>
            ),
        },
        {
            key: 'check_in',
            label: 'Jendela Check-In',
            render: (row) => (
                <div className="text-xs text-slate-700">
                    <div>Buka: {row.min_check_in}</div>
                    <div>Tepat: ≤ {row.on_time_end} • Tutup: {row.max_check_in}</div>
                </div>
            ),
        },
        {
            key: 'check_out',
            label: 'Jendela Check-Out',
            render: (row) => (
                <div className="text-xs text-slate-700">
                    {row.min_check_out} – {row.max_check_out}
                </div>
            ),
        },
        {
            key: 'debounce_seconds',
            label: 'Debounce',
            render: (row) => <span className="text-xs font-semibold text-slate-600">{row.debounce_seconds} detik</span>,
        },
        {
            key: 'status',
            label: 'Status',
            render: (row) => (
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {row.status}
                </span>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => openEdit(row)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        Ubah
                    </button>
                    <button
                        type="button"
                        disabled={isLocked(`delete-rule-${row.id}`)}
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
                    title="Jadwal Presensi & Batas Jam Check-In / Check-Out"
                    subtitle="Pengaturan jendela waktu tap gerbang, toleransi keterlambatan, dan anti-duplikasi tap"
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'Jadwal Presensi' },
                    ]}
                    actions={
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                        >
                            + Tambah Aturan Jam
                        </button>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">MINIMAL BUKA CHECK-IN</div>
                        <div className="mt-1 text-2xl font-bold text-teal-600">{(activeRule.min_check_in || '06:30:00').slice(0, 5)} WIB</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">BATAS TEPAT WAKTU</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{(activeRule.on_time_end || '07:00:00').slice(0, 5)} WIB</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">BATAS MAKSIMAL CHECK-OUT</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{(activeRule.max_check_out || '17:30:00').slice(0, 5)} WIB</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">ATURAN AKTIF</div>
                        <div className="mt-1 text-2xl font-bold text-indigo-600">
                            {summary.active_rules ?? 0} / {summary.total_rules ?? 0}
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800">Simulasi Uji Aturan Jam Presensi</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <select value={simType} onChange={(e) => setSimType(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                            <option value="CHECK_IN">Simulasi Check-In</option>
                            <option value="CHECK_OUT">Simulasi Check-Out</option>
                        </select>
                        <input type="time" value={simTime} onChange={(e) => setSimTime(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                        <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${simResult.tone}`}>{simResult.label}</span>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari kode aturan..."
                                className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            <select
                                value={personTypeFilter}
                                onChange={(e) => {
                                    setPersonTypeFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            >
                                <option value="all">Semua Target</option>
                                <option value="STUDENT">Siswa</option>
                                <option value="TEACHER">Guru</option>
                                <option value="STAFF">Staf</option>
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
                        <DataTable columns={columns} data={items} preferenceKey="presensi_jadwal_columns" persistColumns emptyMessage="Belum ada aturan jam presensi." />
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
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">{editingRule ? 'Ubah Aturan Jam Presensi' : 'Tambah Aturan Jam Presensi'}</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kode Aturan</label>
                                    <input type="text" required value={form.rule_code} onChange={(e) => setForm((f) => ({ ...f, rule_code: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Target</label>
                                    <select value={form.person_type} onChange={(e) => setForm((f) => ({ ...f, person_type: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                        <option value="STUDENT">STUDENT</option>
                                        <option value="TEACHER">TEACHER</option>
                                        <option value="STAFF">STAFF</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Min Check-In</label>
                                    <input type="time" required value={form.min_check_in} onChange={(e) => setForm((f) => ({ ...f, min_check_in: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Batas Tepat Waktu</label>
                                    <input type="time" required value={form.on_time_end} onChange={(e) => setForm((f) => ({ ...f, on_time_end: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Max Check-In</label>
                                    <input type="time" required value={form.max_check_in} onChange={(e) => setForm((f) => ({ ...f, max_check_in: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Min Check-Out</label>
                                    <input type="time" required value={form.min_check_out} onChange={(e) => setForm((f) => ({ ...f, min_check_out: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Max Check-Out</label>
                                    <input type="time" required value={form.max_check_out} onChange={(e) => setForm((f) => ({ ...f, max_check_out: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Debounce (detik)</label>
                                    <input type="number" min="1" required value={form.debounce_seconds} onChange={(e) => setForm((f) => ({ ...f, debounce_seconds: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">
                                    Batal
                                </button>
                                <button type="submit" disabled={isLocked('save-rule')} className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50">
                                    Simpan Aturan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
