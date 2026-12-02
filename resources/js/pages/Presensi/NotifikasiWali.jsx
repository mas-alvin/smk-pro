import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Send, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Select } from '../../components/ui';
import { sendBatchNotifications, updateTriggerSettings } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiNotifikasiWali() {
    const dispatch = useDispatch();
    const { notificationLogs, triggerSettings } = useSelector((state) => state.attendance);
    const { runLocked } = useActionLock();

    const [channelFilter, setChannelFilter] = useState('all');
    const [showAppModal, setShowAppModal] = useState(false);
    const [showTriggerModal, setShowTriggerModal] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);
    const [draftTriggers, setDraftTriggers] = useState(triggerSettings);

    const filteredLogs = useMemo(
        () => notificationLogs.filter((n) => channelFilter === 'all' || n.channel === channelFilter),
        [notificationLogs, channelFilter],
    );

    const handleSendBatch = () => {
        runLocked(() => {
            dispatch(
                sendBatchNotifications({
                    id: `N-${Date.now().toString().slice(-4)}`,
                    student: 'Rekap Harian XII RPL 1 & XI TKJ 2',
                    guardian: 'Broadcast 62 Wali Aktif',
                    event: 'Rekap Harian',
                    summary: 'Ringkasan kehadiran hari ini telah dikirimkan serentak via WhatsApp Gateway & App Wali.',
                    channel: 'WA',
                    status: 'WA Terkirim',
                }),
            );
            toast.success('Batch notifikasi kehadiran berhasil dikirim ke wali murid.');
        });
    };

    const handleSaveTriggers = (e) => {
        e.preventDefault();
        runLocked(() => {
            dispatch(updateTriggerSettings(draftTriggers));
            setShowTriggerModal(false);
            toast.success('Pengaturan trigger otomatis notifikasi wali disimpan.');
        });
    };

    const columns = useMemo(
        () => [
            { header: 'Siswa & Rombel', accessorKey: 'student', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Wali Murid', accessorKey: 'guardian' },
            { header: 'Event Pemicu', accessorKey: 'event', cell: ({ getValue }) => <Badge tone="amber">{getValue()}</Badge> },
            { header: 'Ringkasan Pesan', accessorKey: 'summary', cell: ({ getValue }) => <span className="truncate block max-w-xs">{getValue()}</span> },
            { header: 'Kanal', accessorKey: 'status', cell: ({ getValue }) => <Badge tone="emerald">{getValue()}</Badge> },
            { id: 'actions', header: 'Aksi', meta: { align: 'right' }, enableSorting: false, cell: ({ row }) => <button type="button" onClick={() => setSelectedLog(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">Detail &rarr;</button> },
        ],
        [],
    );

    return (
        <AppLayout title="Notifikasi Wali & Pesan" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/rfid' }, { label: 'Notifikasi Wali & Pesan' }]}>
            <PageHeader variant="list" title="Notifikasi Wali & Pesan" description="Pengiriman otomatis status kehadiran, keterlambatan, dan alpa siswa ke WhatsApp wali murid serta persiapan Aplikasi Pesan & Portal Wali Mandiri." />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-sm border border-emerald-200/90 p-5 shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">Kanal Aktif Saat Ini</span>
                            <h3 className="font-bold text-slate-900 text-sm md:text-base mt-1.5">WhatsApp Gateway Sekolah</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Mengirim pesan otomatis begitu siswa tap gerbang atau melewati batas Alpa.</p>
                        </div>
                        <Badge tone="emerald" dot>Terhubung</Badge>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-sm p-3 text-xs text-slate-600 flex items-center justify-between">
                        <span>Trigger aktif: <strong>{[triggerSettings.onTime && 'Tepat Waktu', triggerSettings.late && 'Terlambat', triggerSettings.absentSubject && 'Alpa Mapel'].filter(Boolean).join(', ') || 'Nonaktif'}</strong></span>
                        <button
                            type="button"
                            onClick={() => {
                                setDraftTriggers(triggerSettings);
                                setShowTriggerModal(true);
                            }}
                            className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
                        >
                            Atur Trigger &rarr;
                        </button>
                    </div>
                </div>

                <div className="bg-white rounded-sm border border-indigo-200/90 p-5 shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800">Pengembangan Mandiri (Non-WA)</span>
                            <h3 className="font-bold text-slate-900 text-sm md:text-base mt-1.5">Aplikasi Pesan &amp; Portal Wali Murid</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Aplikasi khusus orang tua untuk menerima pesan absensi sekaligus memantau rapor dan nilai anak.</p>
                        </div>
                        <Badge tone="purple">Siap Integrasi</Badge>
                    </div>
                    <div className="bg-indigo-50/50 border border-indigo-200/70 rounded-sm p-3 text-xs text-indigo-900 flex items-center justify-between">
                        <span>Inbox orang tua: <strong>Notifikasi Absensi + Portal Rapor</strong></span>
                        <button type="button" onClick={() => setShowAppModal(true)} className="text-indigo-700 hover:text-indigo-800 font-semibold cursor-pointer">Lihat Preview UI Wali &rarr;</button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="PESAN TERKIRIM HARI INI" value={544 + notificationLogs.length} unit="Pesan" subtitle="WA Gateway & App Wali" color="emerald" icon={CheckCircle2} />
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
                    <Select
                        inlinePrefix="Kanal:"
                        size="sm"
                        value={channelFilter}
                        onChange={(e) => setChannelFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Kanal' },
                            { value: 'WA', label: 'WhatsApp Gateway' },
                            { value: 'APP', label: 'App Pesan Wali' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Send} onClick={handleSendBatch}>
                        Kirim Notifikasi Batch
                    </Button>
                )}
                onResetFilters={() => setChannelFilter('all')}
            />

            <Modal open={showAppModal} onClose={() => setShowAppModal(false)} title="Aplikasi Pesan & Portal Wali" subtitle="Preview Tampilan Orang Tua (Non-WA)" maxWidth="max-w-sm">
                <div className="space-y-3 bg-slate-50 p-3 rounded-sm border border-slate-200">
                    <div className="bg-white p-3 rounded-sm border border-slate-200 space-y-1">
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">06:52 WIB • INFO PRESENSI</span>
                        <p className="font-bold text-slate-800">Ananda Faris Dimas hari ini TERLAMBAT masuk</p>
                        <p className="text-slate-500">Tap gerbang pukul 06:52 WIB di GATE-PUTRA-01.</p>
                    </div>
                    <div className="bg-white p-3 rounded-sm border border-slate-200 space-y-1">
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">AKADEMIK &amp; RAPOR</span>
                        <p className="font-bold text-slate-800">Nilai Rata-Rata PTS &amp; Poin Siswa</p>
                        <p className="text-slate-500">Kehadiran: 96% &bull; Poin Prestasi: +30 &bull; Rapor tersedia.</p>
                    </div>
                </div>
            </Modal>

            <Modal open={showTriggerModal} onClose={() => setShowTriggerModal(false)} title="Trigger Otomatis Notifikasi Wali">
                <form onSubmit={handleSaveTriggers} className="space-y-3">
                    <div className="p-2.5 rounded border border-slate-200">
                        <Checkbox
                            label="Kirim pesan otomatis saat siswa hadir tepat waktu"
                            checked={draftTriggers.onTime}
                            onChange={(e) => setDraftTriggers((p) => ({ ...p, onTime: e.target.checked }))}
                        />
                    </div>
                    <div className="p-2.5 rounded border border-slate-200">
                        <Checkbox
                            label="Kirim peringatan langsung saat siswa tap terlambat (> 07:00)"
                            checked={draftTriggers.late}
                            onChange={(e) => setDraftTriggers((p) => ({ ...p, late: e.target.checked }))}
                        />
                    </div>
                    <div className="p-2.5 rounded border border-slate-200">
                        <Checkbox
                            label="Kirim peringatan otomatis saat alpa per mata pelajaran"
                            checked={draftTriggers.absentSubject}
                            onChange={(e) => setDraftTriggers((p) => ({ ...p, absentSubject: e.target.checked }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowTriggerModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Trigger</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} title={`Detail Pesan ke ${selectedLog?.guardian || ''}`}>
                <div className="space-y-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm text-slate-700">{selectedLog?.summary}</div>
                    <div className="flex justify-end">
                        <Button variant="primary" size="sm" onClick={() => setSelectedLog(null)}>Tutup</Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
