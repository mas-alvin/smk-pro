import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { Button, Input } from '../../components/ui';
import { updateSystemSettings } from '../../store/slices/settingsSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

export default function PengaturanSetting() {
    const dispatch = useDispatch();
    const settings = useSelector((state) => state.settings.systemSettings);
    const { isLocked, runLocked } = useActionLock();

    const [form, setForm] = useState({
        app_name: settings.app_name || '',
        academic_year: `${settings.academic_year || ''} (${settings.semester || ''})`,
        gate_open_time: settings.gate_open_time || '05:30',
        tap_debounce_seconds: settings.tap_debounce_seconds ?? 10,
    });

    const handleSave = (e) => {
        e.preventDefault();
        runLocked(() => {
            dispatch(
                updateSystemSettings({
                    app_name: sanitizeText(form.app_name, 120) || settings.app_name,
                    gate_open_time: sanitizeText(form.gate_open_time, 10) || '05:30',
                    tap_debounce_seconds: clampNumber(form.tap_debounce_seconds, 1, 120, 10),
                }),
            );
            toast.success('Pengaturan sistem berhasil disimpan ke state aplikasi.');
        });
    };

    return (
        <AppLayout title="Pengaturan Sistem" breadcrumb={[{ label: 'Akses & Sistem', href: '/pengaturan/setting' }, { label: 'Pengaturan Sistem' }]}>
            <PageHeader variant="list" title="Pengaturan Sistem" description="Konfigurasi tahun ajaran aktif, jam buka gerbang pagi, debounce tap, dan retensi log." />

            <form onSubmit={handleSave} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        label="Nama Aplikasi"
                        value={form.app_name}
                        onChange={(e) => setForm((p) => ({ ...p, app_name: e.target.value }))}
                    />
                    <Input
                        label="Tahun Ajaran & Semester"
                        value={form.academic_year}
                        onChange={(e) => setForm((p) => ({ ...p, academic_year: e.target.value }))}
                    />
                    <Input
                        label="Jam Buka Gerbang Pagi"
                        type="time"
                        value={form.gate_open_time}
                        onChange={(e) => setForm((p) => ({ ...p, gate_open_time: e.target.value }))}
                    />
                    <Input
                        label="Debounce Tap RFID (Detik)"
                        type="number"
                        min="1"
                        max="120"
                        value={form.tap_debounce_seconds}
                        onChange={(e) => setForm((p) => ({ ...p, tap_debounce_seconds: e.target.value }))}
                    />
                </div>
                <div className="flex justify-end pt-3 border-t border-slate-100">
                    <Button type="submit" variant="primary" size="sm" disabled={isLocked}>
                        Simpan Pengaturan
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
