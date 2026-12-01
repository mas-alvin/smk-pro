import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

const NOTIF_LOGS = [
    { id: 'N-1', student: 'Ahmad (X TKJ 1)', guardian: 'Bpk. Hendra (0812-3456-7890)', event: 'Terlambat 07:12', summary: 'Ananda Ahmad hari ini tercatat TERLAMBAT masuk pukul 07:12 WIB.', channel: 'WA', status: 'WA Terkirim' },
    { id: 'N-2', student: 'Randi Pangalila (XII RPL 1)', guardian: 'Ibu Kartika (App Wali)', event: 'Hadir 06:34', summary: 'Ananda Randi telah hadir tepat waktu di Kampus Putra pukul 06:34 WIB.', channel: 'APP', status: 'App Dibaca' },
    { id: 'N-3', student: 'Bagus Setiawan (XII TKJ 2)', guardian: 'Bpk. Slamet (0856-9911-2233)', event: 'Alpa Cutoff', summary: 'Ananda Bagus belum tercatat tap gerbang hingga 08:30 WIB.', channel: 'WA', status: 'WA Terkirim' },
    { id: 'N-4', student: 'Siti Nurhaliza (XI TB 1)', guardian: 'Ibu Aminah (App Wali)', event: 'Pulang 15:08', summary: 'Ananda Siti Nurhaliza telah tap pulang di Gerbang Putri.', channel: 'APP', status: 'App Terkirim' },
    { id: 'N-5', student: 'Faris Dimas (XI TKJ 1)', guardian: 'Ibu Sulastri (0813-8822-1199)', event: 'Piket Otomatis', summary: 'Ananda Faris tercatat hadir melalui jadwal piket dapur pesantren.', channel: 'WA', status: 'WA Terkirim' },
];

export default function PresensiNotifikasiWali() {
    const [channelFilter, setChannelFilter] = useState('all');
    const [showAppModal, setShowAppModal] = useState(false);
    const [showTriggerModal, setShowTriggerModal] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);

    const filteredLogs = useMemo(
        () => NOTIF_LOGS.filter((n) => channelFilter === 'all' || n.channel === channelFilter),
        [channelFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Siswa & Rombel', accessorKey: 'student', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Wali Murid', accessorKey: 'guardian' },
            { header: 'Event Pemicu', accessorKey: 'event', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">{getValue()}</span> },
            { header: 'Ringkasan Pesan', accessorKey: 'summary', cell: ({ getValue }) => <span className="truncate block max-w-xs">{getValue()}</span> },
            { header: 'Kanal', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">{getValue()}</span> },
            { id: 'actions', header: 'Aksi', meta: { align: 'right' }, enableSorting: false, cell: ({ row }) => <button type="button" onClick={() => setSelectedLog(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">Detail →</button> },
        ],
        [],
    );

    return (
        <AppLayout title="Notifikasi Wali & Pesan" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Notifikasi Wali & Pesan' }]}>
            <PageHeader variant="list" title="Notifikasi Wali & Pesan" description="Pengiriman otomatis status kehadiran, keterlambatan, dan alpa siswa ke WhatsApp wali murid serta persiapan Aplikasi Pesan & Portal Wali Mandiri." />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-sm border border-emerald-200/90 p-5 shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">Kanal Aktif Saat Ini</span>
                            <h3 className="font-bold text-slate-900 text-sm md:text-base mt-1.5">WhatsApp Gateway Sekolah</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Mengirim pesan otomatis begitu siswa tap gerbang atau melewati batas Alpa.</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">Terhubung</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-sm p-3 text-xs text-slate-600 flex items-center justify-between">
                        <span>Trigger: <strong>Tap Masuk, Terlambat, Izin, Alpa</strong></span>
                        <button type="button" onClick={() => setShowTriggerModal(true)} className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer">Atur Trigger →</button>
                    </div>
                </div>

                <div className="bg-white rounded-sm border border-indigo-200/90 p-5 shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800">Pengembangan Mandiri (Non-WA)</span>
                            <h3 className="font-bold text-slate-900 text-sm md:text-base mt-1.5">Aplikasi Pesan &amp; Portal Wali Murid</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Aplikasi khusus orang tua untuk menerima pesan absensi sekaligus memantau rapor dan nilai anak.</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">Siap Integrasi</span>
                    </div>
                    <div className="bg-indigo-50/50 border border-indigo-200/70 rounded-sm p-3 text-xs text-indigo-900 flex items-center justify-between">
                        <span>Inbox orang tua: <strong>Notifikasi Absensi + Portal Rapor</strong></span>
                        <button type="button" onClick={() => setShowAppModal(true)} className="text-indigo-700 hover:text-indigo-800 font-semibold cursor-pointer">Lihat Preview UI Wali →</button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="PESAN TERKIRIM HARI INI" value={548} unit="Pesan" subtitle="WA Gateway & App Wali" color="emerald" icon={CheckCircle2} />
                <StatCard title="NOTIFIKASI KETERLAMBATAN" value={14} unit="Pesan" subtitle="Dikirim instan saat tap > 07:00" color="orange" icon={Clock} />
                <StatCard title="NOTIFIKASI ALPA CUTOFF" value={6} unit="Pesan" subtitle="Tanpa tap hingga batas cek" color="rose" icon={ShieldAlert} />
                <StatCard title="AKUN ORANG TUA AKTIF" value={412} unit="Wali" subtitle="Terhubung ke Portal Rapor" color="blue" icon={Users} />
            </div>

            <DataTable
                title="Log Pengiriman Pesan Kehadiran ke Orang Tua / Wali"
                subtitle="Riwayat notifikasi otomatis WhatsApp dan Inbox Aplikasi Pesan Wali Mandiri."
                searchPlaceholder="Cari nama siswa, wali, kanal..."
                data={filteredLogs}
                columns={columns}
                exportFilename="log-notifikasi-wali.csv"
                filters={(
                    <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Kanal</option>
                        <option value="WA">WhatsApp Gateway</option>
                        <option value="APP">App Pesan Wali</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => toast.success('Batch notifikasi kehadiran berhasil dikirim ke wali murid.')} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Kirim Notifikasi Batch
                    </button>
                )}
                onResetFilters={() => setChannelFilter('all')}
            />

            <Modal open={showAppModal} onClose={() => setShowAppModal(false)} title="Aplikasi Pesan & Portal Wali" subtitle="Preview Tampilan Orang Tua (Non-WA)" maxWidth="max-w-sm">
                <div className="space-y-3 bg-slate-50 p-3 rounded-sm border border-slate-200">
                    <div className="bg-white p-3 rounded-sm border border-slate-200 space-y-1">
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">07:12 WIB • INFO PRESENSI</span>
                        <p className="font-bold text-slate-800">Ananda Ahmad hari ini TERLAMBAT masuk</p>
                        <p className="text-slate-500">Tap gerbang pukul 07:12 WIB di GATE-PUTRA-01.</p>
                    </div>
                    <div className="bg-white p-3 rounded-sm border border-slate-200 space-y-1">
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">AKADEMIK &amp; RAPOR</span>
                        <p className="font-bold text-slate-800">Nilai Rata-Rata UTS &amp; Poin Siswa</p>
                        <p className="text-slate-500">Kehadiran: 96% &bull; Poin Prestasi: +30 &bull; Rapor tersedia.</p>
                    </div>
                </div>
            </Modal>

            <Modal open={showTriggerModal} onClose={() => setShowTriggerModal(false)} title="Trigger Otomatis Notifikasi Wali">
                <div className="space-y-2.5">
                    <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" defaultChecked className="rounded text-emerald-600" /><span>Kirim pesan otomatis saat siswa hadir tepat waktu</span></label>
                    <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" defaultChecked className="rounded text-emerald-600" /><span>Kirim peringatan langsung saat siswa tap terlambat (&gt; 07:00)</span></label>
                    <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200"><input type="checkbox" defaultChecked className="rounded text-emerald-600" /><span>Kirim peringatan otomatis saat alpa per mata pelajaran</span></label>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowTriggerModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowTriggerModal(false); toast.success('Trigger notifikasi wali disimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Trigger</button>
                    </div>
                </div>
            </Modal>

            <Modal open={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} title={`Detail Pesan ke ${selectedLog?.guardian || ''}`}>
                <div className="space-y-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm text-slate-700">{selectedLog?.summary}</div>
                    <div className="flex justify-end">
                        <button type="button" onClick={() => setSelectedLog(null)} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Tutup</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
