import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Bell, Clock, Globe, Shield } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { Button, Input, Select } from '../../components/ui';
import { setSystemSettingCache } from '../../store/slices/settingsSlice';

const GROUPS = [
    { key: 'GENERAL', label: 'Umum & Akademik', icon: Globe },
    { key: 'ATTENDANCE', label: 'Gerbang RFID & Presensi', icon: Clock },
    { key: 'NOTIFICATION', label: 'Notifikasi WhatsApp Wali', icon: Bell },
    { key: 'SECURITY', label: 'Keamanan & Sinkronisasi', icon: Shield },
];

export default function PengaturanSetting() {
    const dispatch = useDispatch();
    const { loaded, items } = useSelector((state) => state.settings.systemSettingCache);

    const [activeGroup, setActiveGroup] = useState('GENERAL');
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

    const visibleItems = useMemo(
        () => draft.filter((row) => row.setting_group === activeGroup),
        [draft, activeGroup],
    );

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
            toast.success(json.message || 'Pengaturan sistem berhasil disimpan.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout title="Pengaturan Sistem" breadcrumb={[{ label: 'Pengaturan', href: '/pengaturan' }, { label: 'Pengaturan Sistem' }]}>
            <PageHeader
                variant="list"
                title="Pengaturan Sistem Terpadu"
                description="Konfigurasi operasional lembaga, batas jam gerbang RFID, gateway WhatsApp wali, dan keamanan sinkronisasi."
            />

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs">
                <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/70 px-3 pt-2 gap-1">
                    {GROUPS.map((grp) => {
                        const Icon = grp.icon;
                        const isActive = activeGroup === grp.key;
                        return (
                            <button
                                key={grp.key}
                                type="button"
                                onClick={() => setActiveGroup(grp.key)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
                                    isActive
                                        ? 'border-teal-600 text-teal-700 bg-white rounded-t-sm'
                                        : 'border-transparent text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {grp.label}
                            </button>
                        );
                    })}
                </div>

                <div className="p-5">
                    {isLoading && !loaded ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-16 animate-pulse rounded-sm bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <form onSubmit={handleSave} className="space-y-5">
                            {activeGroup === 'ATTENDANCE' ? (
                                <div className="rounded-sm border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs text-teal-900 flex flex-wrap items-center justify-between gap-2">
                                    <span>
                                        Perubahan jam di sini otomatis disinkronkan ke aturan default siswa. Untuk mengatur batas lengkap Check-In / Check-Out per kategori (Siswa, Guru, Staf) &amp; cronjob, kelola melalui menu <strong>Jadwal Presensi &amp; Jam</strong>.
                                    </span>
                                    <Button variant="secondary" size="xs" href="/presensi/jadwal">
                                        Buka Jadwal Presensi
                                    </Button>
                                </div>
                            ) : null}
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {visibleItems.map((row) => (
                                    <div key={row.setting_key} className="rounded-sm border border-slate-200 bg-slate-50/40 p-3.5">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="text-xs font-semibold text-slate-800">{row.label}</label>
                                            <span className="font-mono text-[10px] text-slate-400">{row.setting_key}</span>
                                        </div>
                                        {row.value_type === 'boolean' ? (
                                            <Select
                                                value={row.setting_value || 'false'}
                                                onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            >
                                                <option value="true">Aktif</option>
                                                <option value="false">Nonaktif</option>
                                            </Select>
                                        ) : row.value_type === 'time' ? (
                                            <Input
                                                type="time"
                                                value={row.setting_value || ''}
                                                onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            />
                                        ) : row.value_type === 'integer' ? (
                                            <Input
                                                type="number"
                                                min="0"
                                                value={row.setting_value || '0'}
                                                onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            />
                                        ) : (
                                            <Input
                                                type="text"
                                                value={row.setting_value || ''}
                                                onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                                <span className="text-xs text-slate-500">Perubahan berlaku langsung untuk seluruh modul terkait.</span>
                                <Button type="submit" disabled={saving}>
                                    {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
