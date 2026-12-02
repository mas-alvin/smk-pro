import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Plus } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import { Button, Combobox, Input, Select } from '../../components/ui';
import { addManualGateTap } from '../../store/slices/attendanceSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

export default function PresensiTerminalGate() {
    const dispatch = useDispatch();
    const { terminals, recentGateTaps: recentTaps } = useSelector((state) => state.attendance);
    const { students = [] } = useSelector((state) => state.civitas || {});
    const { runLocked } = useActionLock();

    const [showTapModal, setShowTapModal] = useState(false);
    const [form, setForm] = useState({
        name: students[0]?.name || 'Randi Pangalila Putra',
        terminalCode: terminals[0]?.code || 'GATE-PTRA-01',
        direction: 'IN',
    });

    const handleSubmitTap = (e) => {
        e.preventDefault();
        runLocked(() => {
            const safeName = sanitizeText(form.name, { maxLength: 120 });
            if (!safeName) {
                toast.error('Nama civitas wajib diisi.');
                return;
            }
            const matched = students.find((s) => s.name === safeName);
            const selectedTerminal = terminals.find((t) => t.code === form.terminalCode) || terminals[0];
            const nowTime = new Date().toTimeString().slice(0, 8);
            dispatch(
                addManualGateTap({
                    terminalCode: form.terminalCode,
                    tap: {
                        name: safeName,
                        role: matched ? `Siswa - ${matched.rombel}` : 'Civitas / Tamu Resmi',
                        card_uid: matched?.rfid_uid || 'MANUAL-POS',
                        time: nowTime,
                        terminal: selectedTerminal?.name || form.terminalCode,
                        direction: form.direction,
                        gate_action: 'BARRIER_OPENED',
                    },
                }),
            );
            setShowTapModal(false);
            toast.success(`Event tap manual (${form.direction}) untuk "${safeName}" tercatat & palang dibuka.`);
        });
    };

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
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowTapModal(true)} className="shrink-0 self-start sm:self-auto">
                        Tap Manual Satpam
                    </Button>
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
                                <p className="text-[11px] text-slate-500 mt-0.5">{tap.role} &bull; {tap.direction}</p>
                                <div className="mt-2 flex items-center justify-between text-[10px]">
                                    <span className="font-mono font-semibold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">UID: {tap.card_uid}</span>
                                    <span className="px-1.5 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800">PALANG TERBUKA</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <Modal open={showTapModal} onClose={() => setShowTapModal(false)} title="Input Tap Manual Satpam / Pos Gerbang">
                <form onSubmit={handleSubmitTap} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa / Civitas"
                        required
                        options={students.map((s) => ({ value: s.name, label: s.name, description: `${s.rombel} • UID ${s.rfid_uid}` }))}
                        value={form.name}
                        onChange={(val) => setForm((p) => ({ ...p, name: val }))}
                        placeholder="Ketik nama siswa atau guru..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Terminal Gerbang"
                            value={form.terminalCode}
                            onChange={(e) => setForm((p) => ({ ...p, terminalCode: e.target.value }))}
                            options={terminals.map((t) => ({ value: t.code, label: `${t.code} — ${t.name}` }))}
                        />
                        <Select
                            label="Arah Pergerakan"
                            value={form.direction}
                            onChange={(e) => setForm((p) => ({ ...p, direction: e.target.value }))}
                            options={[
                                { value: 'IN', label: 'Masuk Gerbang (CHECK_IN)' },
                                { value: 'OUT', label: 'Keluar Gerbang (CHECK_OUT)' },
                            ]}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowTapModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Catat Event</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
