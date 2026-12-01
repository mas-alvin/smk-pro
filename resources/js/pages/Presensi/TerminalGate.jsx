import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';

export default function PresensiTerminalGate() {
    const { terminals, recentGateTaps: recentTaps } = useSelector((state) => state.attendance);
    const [showTapModal, setShowTapModal] = useState(false);

    return (
        <AppLayout title="Terminal Gerbang" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/rfid' }, { label: 'Terminal Gerbang' }]}>
            <PageHeader variant="hub" title="Terminal Gerbang" description="Pemantauan status perangkat reader kartu RFID, gerbang masuk keluar, dan stream verifikasi langsung." />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {terminals.map((t) => (
                    <div key={t.code} className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs space-y-3">
                        <div className="flex items-start justify-between">
                            <div>
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700">{t.code}</span>
                                <h4 className="font-bold text-slate-800 text-sm mt-1.5">{t.name}</h4>
                            </div>
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {t.status}
                            </span>
                        </div>
                        <div className="text-xs space-y-1 text-slate-600">
                            <p className="text-[11px]"><strong className="text-slate-700">IP:</strong> <span className="font-mono">{t.ip}</span></p>
                            <p className="text-[11px]"><strong className="text-slate-700">Tipe:</strong> {t.device_type}</p>
                            <p className="text-[11px]"><strong className="text-slate-700">Lokasi:</strong> {t.location}</p>
                        </div>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="text-slate-400 text-[11px]">Tap Hari Ini:</span>
                            <span className="font-bold text-slate-800">{t.today_taps} Kali</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                        <h3 className="font-bold text-slate-800 text-sm md:text-base">Live Stream Tap Gerbang Satpam Terkini</h3>
                        <p className="text-xs text-slate-500">Event verifikasi waktu nyata yang diterima gateway server dari sensor RFID.</p>
                    </div>
                    <button type="button" onClick={() => setShowTapModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold shadow-2xs cursor-pointer shrink-0 self-start sm:self-auto">
                        + Tap Manual Satpam
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {recentTaps.map((tap, i) => (
                        <div key={`${tap.card_uid}-${i}`} className="p-3.5 rounded-sm border border-slate-200/80 bg-slate-50/50 flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                                {tap.name.slice(0, 1)}
                            </div>
                            <div className="text-xs flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                    <p className="font-bold text-slate-900 truncate">{tap.name}</p>
                                    <span className="text-[10px] font-mono text-slate-400">{tap.time}</span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">{tap.role}</p>
                                <div className="mt-2 flex items-center justify-between text-[10px]">
                                    <span className="font-mono font-semibold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">UID: {tap.card_uid}</span>
                                    <span className="px-1.5 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800">PALANG TERBUKA</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <Modal open={showTapModal} onClose={() => setShowTapModal(false)} title="Input Tap Manual Satpam / Pos Kos">
                <div className="space-y-3">
                    <input type="text" placeholder="Nama siswa / guru..." className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowTapModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowTapModal(false); toast.success('Event tap manual satpam berhasil dicatat.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Catat Event</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
