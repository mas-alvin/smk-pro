import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Building2, School } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import { invalidateInstitutionCache, setInstitutionCache } from '../../store/slices/settingsSlice';

export default function PengaturanLembaga() {
    const dispatch = useDispatch();
    const { loaded, campuses, units } = useSelector((state) => state.settings.institutionCache);

    const [isLoading, setIsLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({
        code: '',
        kind: 'CAMPUS',
        name: '',
        npsn: '',
        level: '',
        leader: '',
        address: '',
        students_count: 0,
    });

    const fetchUnits = useCallback(async (force = false) => {
        if (!force && loaded) return;
        setIsLoading(true);
        try {
            const res = await fetch('/pengaturan/lembaga/records', { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat data lembaga.');
            const json = await res.json();
            dispatch(setInstitutionCache(json));
        } catch (err) {
            toast.error(err.message || 'Gagal memuat data.');
        } finally {
            setIsLoading(false);
        }
    }, [loaded, dispatch]);

    useEffect(() => {
        fetchUnits(false);
    }, [fetchUnits]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/pengaturan/lembaga', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                ...form,
                students_count: Number(form.students_count),
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal menambahkan unit.');
            return;
        }
        toast.success(json.message || 'Unit ditambahkan.');
        setModalOpen(false);
        setForm({ code: '', kind: 'CAMPUS', name: '', npsn: '', level: '', leader: '', address: '', students_count: 0 });
        dispatch(invalidateInstitutionCache());
        fetchUnits(true);
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Hapus unit "${name}"?`)) return;
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/pengaturan/lembaga/${id}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal menghapus unit.');
            return;
        }
        toast.success(json.message || 'Unit dihapus.');
        dispatch(invalidateInstitutionCache());
        fetchUnits(true);
    };

    return (
        <AppLayout title="Lembaga & Unit" breadcrumb={[{ label: 'Lembaga & Satelit', href: '/pengaturan/lembaga' }, { label: 'Lembaga & Unit' }]}>
            <PageHeader
                variant="list"
                title="Lembaga & Unit Kerja"
                description="Profil lembaga, pembagian lokasi unit SMK Putra & Putri terintegrasi."
                actions={
                    <button type="button" onClick={() => setModalOpen(true)} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700">
                        + Tambah Unit / Kampus
                    </button>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="LOKASI UNIT SMK" value={campuses.length} unit="Lokasi" subtitle="Unit SMK Putra & SMK Putri" color="blue" icon={Building2} />
                <StatCard title="UNIT PENDIDIKAN" value={units.length} unit="Unit" subtitle="Kompetensi Kejuruan SMK" color="emerald" icon={School} />
            </div>

            {isLoading && !loaded ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="h-28 animate-pulse rounded-xl bg-slate-100" />
                    ))}
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {campuses.map((c) => (
                            <div key={c.id} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">{c.code}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">{c.status}</span>
                                        <button type="button" onClick={() => handleDelete(c.id, c.name)} className="text-[10px] font-semibold text-rose-600 hover:underline">
                                            Hapus
                                        </button>
                                    </div>
                                </div>
                                <h3 className="font-bold text-slate-900 text-sm">{c.name}</h3>
                                <p className="text-slate-500">{c.address || '-'}</p>
                                <p className="text-slate-600">
                                    <strong>Pimpinan:</strong> {c.leader || '-'} &bull; <strong>Siswa:</strong> {c.students_count}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {units.map((u) => (
                            <div key={u.id} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                                        {u.code} &bull; NPSN {u.npsn || '-'}
                                    </span>
                                    <button type="button" onClick={() => handleDelete(u.id, u.name)} className="text-[10px] font-semibold text-rose-600 hover:underline">
                                        Hapus
                                    </button>
                                </div>
                                <h3 className="font-bold text-slate-900 text-sm">{u.name}</h3>
                                <p className="text-slate-500">{u.level || '-'}</p>
                                <p className="text-slate-600">
                                    <strong>Kepala Unit:</strong> {u.leader || '-'}
                                </p>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Tambah Unit / Kampus</h3>
                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Kode</label>
                                    <input type="text" required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Jenis</label>
                                    <select value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                        <option value="CAMPUS">Lokasi Kampus</option>
                                        <option value="UNIT">Unit Pendidikan</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Nama</label>
                                <input type="text" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Pimpinan</label>
                                    <input type="text" value={form.leader} onChange={(e) => setForm((f) => ({ ...f, leader: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">NPSN</label>
                                    <input type="text" value={form.npsn} onChange={(e) => setForm((f) => ({ ...f, npsn: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Alamat / Jenjang</label>
                                <input type="text" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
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
