import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Cloud, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { invalidateSatelliteCache, setSatellitePageCache } from '../../store/slices/settingsSlice';

export default function PengaturanSatelit() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.settings?.satelliteCache?.pages || {});

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({
        code: '',
        name: '',
        client_id: '',
        redirect_uri: '',
        scope: 'read:people',
        connected_devices: 'Web App',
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

    const cacheKey = useMemo(() => `SAT|${page}|${perPage}|${debouncedSearch}`, [page, perPage, debouncedSearch]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchApps = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
            if (debouncedSearch) params.set('search', debouncedSearch);
            const res = await fetch(`/pengaturan/satelit/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat aplikasi satelit.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setSatellitePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, page, perPage, debouncedSearch, dispatch]);

    useEffect(() => {
        fetchApps(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchApps]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/pengaturan/satelit', {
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
            toast.error(json.message || 'Gagal menambahkan aplikasi satelit.');
            return;
        }
        toast.success(json.message || 'Aplikasi satelit ditambahkan.');
        setModalOpen(false);
        setForm({ code: '', name: '', client_id: '', redirect_uri: '', scope: 'read:people', connected_devices: 'Web App' });
        dispatch(invalidateSatelliteCache());
        fetchApps(true);
    };

    const handleToggle = async (row) => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/pengaturan/satelit/${row.id}/toggle`, {
            method: 'PATCH',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal mengubah status.');
            return;
        }
        toast.success(json.message || 'Status diperbarui.');
        dispatch(invalidateSatelliteCache());
        fetchApps(true);
    };

    const columns = [
        {
            key: 'name',
            label: 'Nama Aplikasi / Modul',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-900">{row.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">{row.client_id}</div>
                </div>
            ),
        },
        { key: 'redirect_uri', label: 'Endpoint / Redirect URI', render: (row) => <span className="font-mono text-[11px] text-slate-700">{row.redirect_uri}</span> },
        { key: 'scope', label: 'Scope OAuth 2.0', render: (row) => <span className="font-mono text-[11px] text-emerald-700">{row.scope}</span> },
        {
            key: 'status',
            label: 'Status',
            render: (row) => (
                <button
                    type="button"
                    onClick={() => handleToggle(row)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}
                >
                    {row.status}
                </button>
            ),
        },
    ];

    return (
        <AppLayout title="Aplikasi Satelit" breadcrumb={[{ label: 'Lembaga & Satelit', href: '/pengaturan/lembaga' }, { label: 'Aplikasi Satelit' }]}>
            <PageHeader
                variant="list"
                title="Aplikasi Satelit & OAuth 2.0"
                description="Integrasi portal eksternal seperti Portal Wali Mobile dan CBT Exam Center yang terhubung dengan sistem terpadu."
                actions={
                    <button type="button" onClick={() => setModalOpen(true)} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700">
                        + Tambah Client OAuth
                    </button>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="CLIENT OAUTH 2.0 AKTIF" value={meta.total} unit="Client" subtitle="Single Sign-On Data Center" color="blue" icon={Cloud} />
                <StatCard title="OTORISASI AMAN" value="OAuth 2.0" subtitle="Token scope per modul aktif" color="emerald" icon={ShieldCheck} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-4">
                    <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aplikasi atau client id..." className="w-64 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                {isLoading && !activePageData ? (
                    <div className="space-y-3 py-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                    </div>
                ) : (
                    <DataTable columns={columns} data={items} preferenceKey="pengaturan_satelit_columns" persistColumns emptyMessage="Belum ada aplikasi satelit terdaftar." />
                )}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Tambah Client OAuth 2.0</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kode</label>
                                    <input type="text" required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Client ID</label>
                                    <input type="text" required value={form.client_id} onChange={(e) => setForm((f) => ({ ...f, client_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Nama Aplikasi</label>
                                <input type="text" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Redirect URI</label>
                                <input type="text" required value={form.redirect_uri} onChange={(e) => setForm((f) => ({ ...f, redirect_uri: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Scope</label>
                                <input type="text" required value={form.scope} onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">Batal</button>
                                <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
