import React from 'react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';

export default function PengaturanSetting({ settings = {} }) {
    return (
        <AppLayout title="Pengaturan Sistem" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Pengaturan Sistem' }]}>
            <PageHeader variant="list" title="Pengaturan Sistem" description="Konfigurasi tahun ajaran aktif, jam buka gerbang pagi, debounce tap, dan retensi log." />

            <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Nama Aplikasi</label>
                        <input type="text" defaultValue={settings.app_name} className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Tahun Ajaran &amp; Semester</label>
                        <input type="text" defaultValue={`${settings.academic_year} (${settings.semester})`} className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Jam Buka Gerbang Pagi</label>
                        <input type="time" defaultValue={settings.gate_open_time} className="w-full border border-slate-200 rounded-sm px-3 py-2 font-mono" />
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Debounce Tap RFID (Detik)</label>
                        <input type="number" defaultValue={settings.tap_debounce_seconds} className="w-full border border-slate-200 rounded-sm px-3 py-2 font-mono" />
                    </div>
                </div>
                <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button type="button" onClick={() => toast.success('Pengaturan sistem berhasil disimpan.')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm font-semibold cursor-pointer">
                        Simpan Pengaturan
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
