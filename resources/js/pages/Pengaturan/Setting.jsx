import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { setSystemSettingCache } from '../../store/slices/settingsSlice';

export default function PengaturanSetting() {
    const dispatch = useDispatch();
    const { loaded, items } = useSelector((state) => state.settings.systemSettingCache);

    const [draft, setDraft] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchSettings = useCallback(async (force = false) => {
        if (!force && loaded) {
            setDraft(items);
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch('/pengaturan/setting/records', { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat pengaturan sistem.');
            const json = await res.json();
            dispatch(setSystemSettingCache(json.data || []));
            setDraft(json.data || []);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat data.');
        } finally {
            setIsLoading(false);
        }
    }, [loaded, items, dispatch]);

    useEffect(() => {
        fetchSettings(false);
    }, [fetchSettings]);

    const handleChange = (key, value) => {
        setDraft((prev) => prev.map((row) => (row.setting_key === key ? { ...row, setting_value: value } : row)));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/pengaturan/setting', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    settings: draft.map((d) => ({
                        setting_key: d.setting_key,
                        setting_value: d.setting_value,
                    })),
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan pengaturan.');
                return;
            }
            dispatch(setSystemSettingCache(json.data || draft));
            setDraft(json.data || draft);
            toast.success(json.message || 'Pengaturan disimpan.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout title="Pengaturan Sistem" breadcrumb={[{ label: 'Pengaturan', href: '/pengaturan' }, { label: 'Pengaturan Sistem' }]}>
            <PageHeader
                variant="list"
                title="Pengaturan Sistem Terpadu"
                description="Konfigurasi parameter global aplikasi, presensi otomatis, dan gateway notifikasi."
            />

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                {isLoading && !loaded ? (
                    <div className="space-y-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                    </div>
                ) : (
                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {draft.map((row) => (
                                <div key={row.setting_key} className="rounded-xl border border-slate-200 p-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold text-slate-700">{row.label}</label>
                                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500">{row.setting_group}</span>
                                    </div>
                                    {row.value_type === 'boolean' ? (
                                        <select
                                            value={row.setting_value || 'false'}
                                            onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                        >
                                            <option value="true">Aktif</option>
                                            <option value="false">Nonaktif</option>
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            value={row.setting_value || ''}
                                            onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end pt-2">
                            <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50">
                                {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
