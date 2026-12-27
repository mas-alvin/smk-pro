import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import {
    Bell,
    Download,
    Globe,
    HardDrive,
    Monitor,
    Moon,
    Shield,
    Sun,
    Wrench,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { Badge, Button, Input, Select, Switch, Textarea } from '../../components/ui';
import { setSystemSettingCache } from '../../store/slices/settingsSlice';
import { applyStyleTemplate, applyThemeMode } from '../../utils/theme';

const GROUPS = [
    { key: 'GENERAL', label: 'Umum, Aplikasi & Tema', icon: Globe },
    { key: 'NOTIFICATION', label: 'Notifikasi WhatsApp Wali', icon: Bell },
    { key: 'SECURITY', label: 'Keamanan & Backup Drive', icon: Shield },
];

const THEME_OPTIONS = [
    { value: 'light', label: 'Terang (Light)', icon: Sun },
    { value: 'dark', label: 'Gelap (Dark)', icon: Moon },
    { value: 'system', label: 'Ikuti Sistem (OS)', icon: Monitor },
];

const STYLE_TEMPLATES = [
    {
        value: 'emerald_classic',
        label: 'Hijau Klasik',
        desc: 'Light: #044735 • Dark: #06281f',
        lightBar: 'bg-[#044735]',
        darkBar: 'bg-[#06281f]',
    },
    {
        value: 'clean_neutral',
        label: 'Putih / Gelap Minimalis',
        desc: 'Light: Putih bersih • Dark: Slate gelap',
        lightBar: 'bg-white border border-slate-300',
        darkBar: 'bg-slate-900 border border-slate-700',
    },
];

function formatBytes(bytes) {
    const val = Number(bytes || 0);
    if (val < 1024) return `${val} B`;
    if (val < 1024 * 1024) return `${(val / 1024).toFixed(1)} KB`;
    return `${(val / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PengaturanSetting() {
    const dispatch = useDispatch();
    const { loaded, items, backupHistory } = useSelector((state) => state.settings.systemSettingCache);

    const [activeGroup, setActiveGroup] = useState('GENERAL');
    const [draft, setDraft] = useState([]);
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [backingUp, setBackingUp] = useState(false);

    const fetchSettings = useCallback(async (force = false) => {
        if (!force && loaded) {
            setDraft(items);
            setHistory(backupHistory || []);
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch('/pengaturan/setting/records', { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat pengaturan sistem.');
            const json = await res.json();
            dispatch(setSystemSettingCache({ items: json.data || [], backupHistory: json.backup_history || [] }));
            setDraft(json.data || []);
            setHistory(json.backup_history || []);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat data.');
        } finally {
            setIsLoading(false);
        }
    }, [loaded, items, backupHistory, dispatch]);

    useEffect(() => {
        fetchSettings(false);
    }, [fetchSettings]);

    const handleChange = (key, value) => {
        setDraft((prev) => prev.map((row) => (row.setting_key === key ? { ...row, setting_value: value } : row)));
        if (key === 'theme_mode') {
            applyThemeMode(value);
        } else if (key === 'style_template') {
            applyStyleTemplate(value);
        }
    };

    const getVal = useCallback(
        (key, fallback = '') => draft.find((d) => d.setting_key === key)?.setting_value ?? fallback,
        [draft],
    );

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
                    settings: draft
                        .filter((d) => d.setting_key !== 'last_backup_at')
                        .map((d) => ({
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
            const nextItems = json.data || draft;
            dispatch(setSystemSettingCache({ items: nextItems, backupHistory: history }));
            setDraft(nextItems);
            const savedTheme = nextItems.find((r) => r.setting_key === 'theme_mode')?.setting_value;
            if (savedTheme) applyThemeMode(savedTheme);
            const savedTemplate = nextItems.find((r) => r.setting_key === 'style_template')?.setting_value;
            if (savedTemplate) applyStyleTemplate(savedTemplate);
            toast.success(json.message || 'Pengaturan sistem berhasil disimpan.');
            router.reload({ only: ['institution', 'ui', 'maintenance'], preserveState: true, preserveScroll: true });
        } finally {
            setSaving(false);
        }
    };

    const handleBackupNow = async () => {
        if (backingUp) return;
        setBackingUp(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/pengaturan/setting/backup-now', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal membuat arsip backup.');
                return;
            }
            const nextItems = json.data?.settings || draft;
            const nextHistory = json.data?.history || history;
            dispatch(setSystemSettingCache({ items: nextItems, backupHistory: nextHistory }));
            setDraft(nextItems);
            setHistory(nextHistory);
            toast.success(json.message || 'Backup selesai dibuat.');
            if (json.data?.download_url) {
                window.open(json.data.download_url, '_blank', 'noopener');
            }
        } catch {
            toast.error('Terjadi kesalahan saat mengekspor backup.');
        } finally {
            setBackingUp(false);
        }
    };

    const maintenanceEnabled = getVal('maintenance_mode', 'false') === 'true';

    return (
        <AppLayout title="Pengaturan Sistem" breadcrumb={[{ label: 'Pengaturan Sistem' }]}>
            <PageHeader
                variant="list"
                title="Pengaturan Sistem Terpadu"
                description="Kelola identitas aplikasi, tema tampilan, mode pemeliharaan akses, gateway WhatsApp wali, dan pencadangan data ke Drive."
            />

            <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs">
                <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-3 pt-2 gap-1">
                    {GROUPS.map((grp) => {
                        const Icon = grp.icon;
                        const isActive = activeGroup === grp.key;
                        return (
                            <button
                                key={grp.key}
                                type="button"
                                onClick={() => setActiveGroup(grp.key)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                    isActive
                                        ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900 rounded-t-sm'
                                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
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
                                <div key={idx} className="h-16 animate-pulse rounded-sm bg-slate-100 dark:bg-slate-800" />
                            ))}
                        </div>
                    ) : (
                        <form onSubmit={handleSave} className="space-y-5">
                            {activeGroup === 'GENERAL' ? (
                                <div className="space-y-5">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-4 space-y-3">
                                            <div>
                                                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                                                    Identitas &amp; Nama Aplikasi
                                                </h3>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Tampil pada header sidebar, judul tab browser, dan footer aplikasi.
                                                </p>
                                            </div>
                                            <Input
                                                label="Nama Aplikasi"
                                                value={getVal('app_name', 'e-SMK MT Pro')}
                                                onChange={(e) => handleChange('app_name', e.target.value)}
                                                placeholder="Contoh: e-SMK MT Pro"
                                            />
                                            <Input
                                                label="Sub-judul di Bawah Nama Aplikasi"
                                                value={getVal('app_subtitle', 'Sistem Informasi Akademik')}
                                                onChange={(e) => handleChange('app_subtitle', e.target.value)}
                                                placeholder="Contoh: Sistem Informasi Akademik"
                                            />
                                            <Input
                                                label="Nama Resmi Lembaga"
                                                value={getVal('school_name', "SMK Al-Mujtama' Pro")}
                                                onChange={(e) => handleChange('school_name', e.target.value)}
                                            />
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                                                Catatan: Tahun Ajaran &amp; Semester aktif dikelola terpisah pada menu{' '}
                                                <a href="/akademik/tahun-ajaran" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                                                    Tahun Ajaran
                                                </a>
                                                .
                                            </p>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-4 space-y-3">
                                                <div>
                                                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                                                        Tema Tampilan Sistem
                                                    </h3>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                        Atur mode terang, gelap, atau otomatis mengikuti pengaturan perangkat/sistem.
                                                    </p>
                                                </div>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {THEME_OPTIONS.map((opt) => {
                                                        const Icon = opt.icon;
                                                        const active = getVal('theme_mode', 'system') === opt.value;
                                                        return (
                                                            <button
                                                                key={opt.value}
                                                                type="button"
                                                                onClick={() => handleChange('theme_mode', opt.value)}
                                                                className={`flex flex-col items-center justify-center gap-1.5 rounded-sm border px-3 py-3 text-xs font-semibold transition-all cursor-pointer ${
                                                                    active
                                                                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 shadow-2xs'
                                                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                                                                }`}
                                                            >
                                                                <Icon className="w-4 h-4" />
                                                                <span>{opt.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
                                                    <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                                        Template Gaya Warna Sidebar
                                                    </p>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                        {STYLE_TEMPLATES.map((tpl) => {
                                                            const active = getVal('style_template', 'emerald_classic') === tpl.value;
                                                            return (
                                                                <button
                                                                    key={tpl.value}
                                                                    type="button"
                                                                    onClick={() => handleChange('style_template', tpl.value)}
                                                                    className={`flex items-center gap-3 rounded-sm border px-3 py-2.5 text-left transition-all cursor-pointer ${
                                                                        active
                                                                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                                                                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center gap-1 shrink-0">
                                                                        <span className={`w-3.5 h-6 rounded-xs ${tpl.lightBar}`} title="Mode Terang" />
                                                                        <span className={`w-3.5 h-6 rounded-xs ${tpl.darkBar}`} title="Mode Gelap" />
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <p className="text-xs font-bold truncate">{tpl.label}</p>
                                                                        <p className="text-[10px] opacity-80 truncate">{tpl.desc}</p>
                                                                    </div>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className={`rounded-sm border p-4 space-y-3 ${
                                                maintenanceEnabled
                                                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40'
                                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40'
                                            }`}>
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="space-y-0.5">
                                                        <div className="flex items-center gap-2">
                                                            <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                                                                Mode Pemeliharaan Sistem
                                                            </h3>
                                                            <Badge tone={maintenanceEnabled ? 'amber' : 'slate'} dot>
                                                                {maintenanceEnabled ? 'AKTIF' : 'NONAKTIF'}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            Jika diaktifkan, seluruh pengguna akan melihat halaman notifikasi pemeliharaan. Hanya role{' '}
                                                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                                                                SUPER_ADMIN / smks.api.admin / SYS_ADMIN
                                                            </span>{' '}
                                                            yang tetap dapat mengakses aplikasi.
                                                        </p>
                                                    </div>
                                                    <Switch
                                                        checked={maintenanceEnabled}
                                                        onChange={(checked) => handleChange('maintenance_mode', checked ? 'true' : 'false')}
                                                    />
                                                </div>

                                                <Textarea
                                                    label="Pesan Notifikasi Pemeliharaan"
                                                    rows={2}
                                                    value={getVal('maintenance_message', '')}
                                                    onChange={(e) => handleChange('maintenance_message', e.target.value)}
                                                    placeholder="Tulis informasi estimasi selesai atau kontak admin..."
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : activeGroup === 'SECURITY' ? (
                                <div className="space-y-5">
                                    <div className="rounded-sm border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 text-xs text-sky-900 dark:text-sky-200 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                            <HardDrive className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">Backup Data Absensi &amp; Transaksi ke Drive</p>
                                                <p className="text-[11px] opacity-90 mt-0.5">
                                                    Siapkan target Drive &amp; jadwal pencadangan berkala, atau jalankan ekspor arsip ZIP/JSON secara langsung untuk disimpan ke Google Drive.
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            leftIcon={Download}
                                            onClick={handleBackupNow}
                                            disabled={backingUp}
                                        >
                                            {backingUp ? 'Membuat Arsip...' : 'Backup & Unduh Sekarang'}
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5 flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Aktifkan Backup Otomatis ke Drive</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Menyiapkan jadwal arsip rutin harian</p>
                                            </div>
                                            <Switch
                                                checked={getVal('backup_enabled', 'false') === 'true'}
                                                onChange={(checked) => handleChange('backup_enabled', checked ? 'true' : 'false')}
                                            />
                                        </div>

                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5">
                                            <Select
                                                label="Provider Penyimpanan Drive"
                                                value={getVal('backup_drive_provider', 'local_archive')}
                                                onChange={(e) => handleChange('backup_drive_provider', e.target.value)}
                                                options={[
                                                    { value: 'local_archive', label: 'Arsip Lokal Server + Unduh Manual ke Drive' },
                                                    { value: 'google_drive', label: 'Google Drive (Siap Integrasi Service Account)' },
                                                ]}
                                            />
                                        </div>

                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5">
                                            <Input
                                                label="ID Folder / Path Tujuan Drive"
                                                value={getVal('backup_drive_folder', 'smk-pro-backups')}
                                                onChange={(e) => handleChange('backup_drive_folder', e.target.value)}
                                                placeholder="Contoh: 1AbCdeFgHiJkL_DriveFolderId"
                                            />
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5">
                                            <Input
                                                label="Jadwal Backup Harian"
                                                type="time"
                                                value={getVal('backup_schedule', '02:00')}
                                                onChange={(e) => handleChange('backup_schedule', e.target.value)}
                                            />
                                            <Input
                                                label="Retensi Arsip (Hari)"
                                                type="number"
                                                min="1"
                                                value={getVal('backup_retention_days', '30')}
                                                onChange={(e) => handleChange('backup_retention_days', e.target.value)}
                                            />
                                        </div>

                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5 flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Sertakan Data Presensi &amp; Jurnal Mapel</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">attendances, attendance_events, lesson_meetings, journal_attendance</p>
                                            </div>
                                            <Switch
                                                checked={getVal('backup_include_attendance', 'true') === 'true'}
                                                onChange={(checked) => handleChange('backup_include_attendance', checked ? 'true' : 'false')}
                                            />
                                        </div>

                                        <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5 flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Sertakan Data Transaksi Kesiswaan &amp; Akademik</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">perizinan, poin kedisiplinan, follow-up BK, jadwal &amp; kalender</p>
                                            </div>
                                            <Switch
                                                checked={getVal('backup_include_transactions', 'true') === 'true'}
                                                onChange={(checked) => handleChange('backup_include_transactions', checked ? 'true' : 'false')}
                                            />
                                        </div>
                                    </div>

                                    <div className="rounded-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                                        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-800 dark:text-slate-100">Riwayat Arsip Backup Terbaru</span>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Backup terakhir: {getVal('last_backup_at', '') || 'Belum pernah dijalankan'}
                                            </span>
                                        </div>
                                        {history.length === 0 ? (
                                            <p className="p-4 text-center text-xs text-slate-400">
                                                Belum ada file backup tersimpan. Klik &ldquo;Backup &amp; Unduh Sekarang&rdquo; untuk membuat arsip pertama.
                                            </p>
                                        ) : (
                                            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                                                {history.map((file) => (
                                                    <div key={file.filename} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                                        <div>
                                                            <p className="font-mono font-semibold text-slate-800 dark:text-slate-100">{file.filename}</p>
                                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                                {file.created_at} &bull; {formatBytes(file.size_bytes)}
                                                            </p>
                                                        </div>
                                                        <a
                                                            href={file.download_url}
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                                        >
                                                            <Download className="w-3.5 h-3.5" />
                                                            Unduh
                                                        </a>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {visibleItems.map((row) => (
                                        <div key={row.setting_key} className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 p-3.5">
                                            {row.value_type === 'boolean' ? (
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{row.label}</p>
                                                        <span className="font-mono text-[10px] text-slate-400">{row.setting_key}</span>
                                                    </div>
                                                    <Switch
                                                        checked={row.setting_value === 'true'}
                                                        onChange={(checked) => handleChange(row.setting_key, checked ? 'true' : 'false')}
                                                    />
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <label className="text-xs font-semibold text-slate-800 dark:text-slate-100">{row.label}</label>
                                                        <span className="font-mono text-[10px] text-slate-400">{row.setting_key}</span>
                                                    </div>
                                                    <Input
                                                        type="text"
                                                        value={row.setting_value || ''}
                                                        onChange={(e) => handleChange(row.setting_key, e.target.value)}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    Perubahan berlaku langsung untuk seluruh modul terkait.
                                </span>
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
