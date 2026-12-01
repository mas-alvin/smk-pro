import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from '@inertiajs/react';
import { CheckCircle2, CreditCard, Maximize2, Minimize2, Radio, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { recordRfidTap } from '../../store/slices/attendanceSlice';

const SAMPLE_CARDS = [
    { uid: 'RF-8841209A', name: 'Randi Pangalila Putra', number: 'NIS 2024001', type: 'SISWA', unit: 'XII RPL 1 • Kampus Putra', status: 'ON_TIME', statusLabel: 'Hadir Tepat Waktu', notif: 'WA & App Wali Terkirim + Siap Mapel' },
    { uid: 'RF-5520194B', name: 'Muhammad Ilham', number: 'NIS 20260102', type: 'SISWA', unit: 'X TKJ 1 • Kampus Putra', status: 'LATE', statusLabel: 'Terlambat (07:12 WIB)', notif: 'Peringatan Telat Terkirim ke Wali' },
    { uid: 'RF-1029384F', name: 'Ahmad Fauzi, S.Kom', number: 'NIP 198804152015051001', type: 'GURU', unit: 'Kaprog RPL • Kampus Putra', status: 'ON_TIME', statusLabel: 'Hadir Guru Tepat Waktu', notif: 'Akses Jurnal Mengajar Dibuka' },
    { uid: 'RF-9910023D', name: 'Bagus Setiawan', number: 'NIS 20260105', type: 'SISWA', unit: 'XII TKJ 2 • Kampus Putra', status: 'BLOCKED', statusLabel: 'Ditolak: Kartu Diblokir', notif: 'Kartu dilaporkan hilang — hub. satpam' },
];

export default function PresensiRfidGerbang() {
    const dispatch = useDispatch();
    const { rfidStats, rfidLogs, scheduleRule } = useSelector((state) => state.attendance);

    const stageRef = useRef(null);
    const uidInputRef = useRef(null);
    const lastTapRef = useRef(new Map());

    const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 8));
    const [terminal, setTerminal] = useState('GATE-PUTRA-01');
    const [direction, setDirection] = useState('CHECK_IN');
    const [simTime, setSimTime] = useState('');
    const [uidInput, setUidInput] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [showManualModal, setShowManualModal] = useState(false);
    const [manualForm, setManualForm] = useState({ name: '', type: 'SISWA', number: 'NIS 20260188' });
    const [isFullscreen, setIsFullscreen] = useState(false);

    const [lastResult, setLastResult] = useState({
        bannerBg: 'bg-emerald-600',
        headline: 'PRESENSI GERBANG DITERIMA',
        subheadline: 'Hadir Tepat Waktu',
        dirPill: 'CHECK_IN',
        avatarBg: 'bg-emerald-100 text-emerald-700',
        initials: 'RP',
        name: 'Randi Pangalila Putra',
        meta: 'NIS 2024001 • XII RPL 1 • Kampus Putra',
        uid: 'RF-8841209A',
        time: '06:34:12 WIB',
        gate: 'GATE-PUTRA-01',
        notif: 'WA & App Wali Terkirim + Siap Mapel',
    });

    useEffect(() => {
        const timer = setInterval(() => {
            setClock(new Date().toTimeString().slice(0, 8));
        }, 1000);
        const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFsChange);
        return () => {
            clearInterval(timer);
            document.removeEventListener('fullscreenchange', onFsChange);
        };
    }, []);

    const processTap = (rec) => {
        const tapClock = simTime ? `${simTime}:00 WIB` : `${new Date().toTimeString().slice(0, 8)} WIB`;
        let st = rec.status;
        let label = rec.statusLabel;
        let notif = rec.notif;

        if (simTime && direction === 'CHECK_IN' && st !== 'BLOCKED' && st !== 'UNKNOWN') {
            if (simTime < scheduleRule.minCheckIn) {
                st = 'REJECTED';
                label = `Ditolak: Sebelum ${scheduleRule.minCheckIn} WIB (Belum Buka)`;
                notif = `Jam minimal check-in adalah ${scheduleRule.minCheckIn} WIB`;
            } else if (simTime <= scheduleRule.onTimeEnd) {
                st = 'ON_TIME';
                label = 'Hadir Tepat Waktu';
                notif = rec.type === 'SISWA' ? 'WA & App Wali Terkirim + Siap Mapel' : 'Penugasan Guru Aktif';
            } else if (simTime <= scheduleRule.maxCheckIn) {
                st = 'LATE';
                label = `Terlambat (Dalam Batas ${scheduleRule.maxCheckIn})`;
                notif = 'Status otomatis TERLAMBAT • Notif ke Wali';
            } else {
                st = 'LATE';
                label = `Terlambat Melewati ${scheduleRule.maxCheckIn} WIB`;
                notif = 'Perlu verifikasi piket • Notif ke Wali';
            }
        }

        const key = `${terminal}:${rec.uid}`;
        const prev = lastTapRef.current.get(key) || 0;
        const nowMs = Date.now();
        if (!rec.isManual && st !== 'BLOCKED' && st !== 'UNKNOWN' && st !== 'REJECTED' && nowMs - prev < 15000) {
            st = 'REJECTED';
            label = 'Ditolak: Debounce 15s (Duplikat)';
            notif = 'Tap ganda < 15 detik diabaikan sistem';
        } else {
            lastTapRef.current.set(key, nowMs);
            if (st === 'BLOCKED' || st === 'UNKNOWN') st = 'REJECTED';
            else if (direction === 'CHECK_OUT' && !simTime) {
                st = 'CHECK_OUT';
                label = 'Pulang / Check-Out Tercatat';
                notif = rec.type === 'SISWA' ? 'Notif Pulang Terkirim ke Wali' : 'Tap Keluar Pegawai Tercatat';
            }
        }

        const themeMap = {
            ON_TIME: ['bg-emerald-600', 'PRESENSI GERBANG DITERIMA', 'bg-emerald-100 text-emerald-700'],
            LATE: ['bg-amber-500', 'PRESENSI TERLAMBAT TERCATAT', 'bg-amber-100 text-amber-800'],
            CHECK_OUT: ['bg-blue-600', 'PRESENSI PULANG TERCATAT', 'bg-blue-100 text-blue-700'],
            REJECTED: ['bg-rose-600', 'TAP KARTU DITOLAK READER', 'bg-rose-100 text-rose-700'],
        };
        const [bannerBg, headline, avatarBg] = themeMap[st] || themeMap.ON_TIME;
        const initials = rec.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'RF';

        setLastResult({
            bannerBg,
            headline,
            subheadline: label,
            dirPill: st === 'REJECTED' ? 'REJECTED' : direction,
            avatarBg,
            initials,
            name: rec.name,
            meta: `${rec.number} • ${rec.unit}`,
            uid: rec.uid,
            time: tapClock,
            gate: terminal,
            notif,
        });

        dispatch(
            recordRfidTap({
                id: `TAP-${Date.now()}`,
                time: tapClock,
                name: rec.name,
                identity: `${rec.number} • ${rec.unit}`,
                type: rec.type,
                uid: rec.uid,
                gate: `${terminal} (${direction})`,
                status: st,
                status_label: label,
                notif,
            }),
        );

        if (st === 'REJECTED') toast.error(`${rec.name}: ${label}`);
        else if (st === 'LATE') toast.warning(`${rec.name}: ${label}`);
        else toast.success(`${rec.name}: ${label}`);

        uidInputRef.current?.focus();
    };

    const handleFormScan = (e) => {
        e.preventDefault();
        const uid = uidInput.trim().toUpperCase();
        if (!uid) return;
        const matched = SAMPLE_CARDS.find((c) => c.uid === uid);
        processTap(
            matched || {
                uid,
                name: 'Kartu Tidak Terdaftar',
                number: 'UID Belum Dikenali',
                type: 'SISWA',
                unit: 'Silakan daftarkan di Kartu RFID',
                status: 'UNKNOWN',
                statusLabel: 'Ditolak: Kartu Tidak Terdaftar',
                notif: 'Registrasikan kartu terlebih dahulu',
            },
        );
        setUidInput('');
    };

    const handleManualSubmit = (e) => {
        e.preventDefault();
        processTap({
            uid: 'MANUAL-GATE',
            name: manualForm.name.trim() || 'Siswa Manual',
            number: manualForm.number.trim() || 'NIS 2026',
            type: manualForm.type,
            unit: 'Input Manual Satpam (Tanpa Kartu)',
            status: 'ON_TIME',
            statusLabel: 'Hadir Manual Gerbang',
            notif: 'Source: MANUAL • Notif Wali Terkirim',
            isManual: true,
        });
        setManualForm({ name: '', type: 'SISWA', number: 'NIS 20260188' });
        setShowManualModal(false);
    };

    const handleToggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement) await stageRef.current?.requestFullscreen();
            else await document.exitFullscreen();
        } catch {
            toast.warning('Mode layar penuh tidak diizinkan oleh browser.');
        }
    };

    const filteredLogs = useMemo(
        () => rfidLogs.filter((l) => typeFilter === 'all' || l.type === typeFilter),
        [rfidLogs, typeFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Waktu Tap', accessorKey: 'time', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800 whitespace-nowrap">{getValue()}</span> },
            { header: 'Nama & Identitas', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400">{row.original.identity}</div></div> },
            { header: 'Tipe', accessorKey: 'type', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{getValue()}</span> },
            { header: 'UID Kartu', accessorKey: 'uid', cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue()}</span> },
            { header: 'Gerbang', accessorKey: 'gate' },
            {
                header: 'Status',
                accessorKey: 'status_label',
                cell: ({ row }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.original.status === 'ON_TIME' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : row.original.status === 'LATE' ? 'bg-amber-50 text-amber-800 border-amber-200' : row.original.status === 'CHECK_OUT' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {row.original.status_label}
                    </span>
                ),
            },
            { header: 'Keterangan / Notif', accessorKey: 'notif', cell: ({ getValue }) => <span className="text-[11px] text-slate-500">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi RFID Gerbang" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Presensi RFID Gerbang' }]}>
            <div ref={stageRef} className="space-y-6 bg-slate-50">
                <PageHeader variant="list" title="Presensi RFID Gerbang" description={`Layar pemindaian kartu RFID gerbang siswa & guru yang terhubung langsung ke jadwal minimal check-in (${scheduleRule.minCheckIn}), toleransi terlambat (${scheduleRule.maxCheckIn}), debounce 15 detik, dan notifikasi wali.`} />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="TOTAL TAP VALID HARI INI" value={rfidStats.valid} unit="Tap" subtitle="Gerbang Putra & Putri" color="emerald" icon={Radio} />
                    <StatCard title="SISWA HADIR GERBANG" value={rfidStats.students} unit="Siswa" subtitle="Siap ditarik ke Absensi Mapel" color="blue" icon={Users} />
                    <StatCard title="GURU & STAF HADIR" value={rfidStats.teachers} unit="Pegawai" subtitle="Lintas Kampus Putra & Putri" color="purple" icon={CheckCircle2} />
                    <StatCard title="TERLAMBAT / DITOLAK" value={rfidStats.alerts} unit="Event" subtitle="Debounce 15s, Blokir & Telat" color="orange" icon={ShieldAlert} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-5 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2">
                            <div>
                                <h2 className="font-bold text-slate-900 text-sm md:text-base">Terminal Scanner Gerbang</h2>
                                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                    <span>USB/TCP Reader Siap &bull; Min Check-In {scheduleRule.minCheckIn} WIB</span>
                                </p>
                            </div>
                            <button type="button" onClick={handleToggleFullscreen} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer">
                                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                                <span>{isFullscreen ? 'Keluar' : 'Layar Penuh'}</span>
                            </button>
                        </div>

                        <div className="p-4 sm:p-5 space-y-4 flex-1">
                            <div className="rounded-sm bg-slate-900 text-white p-4 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Waktu Server Gerbang</p>
                                    <p className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-emerald-400 mt-0.5">{clock}</p>
                                    <p className="text-[11px] text-slate-300 mt-0.5">WIB &bull; Real-Time Terminal</p>
                                </div>
                                <div className="text-right text-[10px] text-slate-300 space-y-0.5">
                                    <p>Min Check-In: <strong className="text-white">{scheduleRule.minCheckIn}</strong></p>
                                    <p>Masuk: <strong className="text-emerald-400">{scheduleRule.onTimeEnd}</strong></p>
                                    <p>Batas Telat: <strong className="text-amber-300">{scheduleRule.maxCheckIn}</strong></p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Gerbang</label>
                                    <select value={terminal} onChange={(e) => setTerminal(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs cursor-pointer">
                                        <option value="GATE-PUTRA-01">GATE-PUTRA-01</option>
                                        <option value="GATE-PUTRA-02">GATE-PUTRA-02</option>
                                        <option value="GATE-PUTRI-01">GATE-PUTRI-01</option>
                                        <option value="GATE-PUTRI-02">GATE-PUTRI-02</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Mode Arah</label>
                                    <select value={direction} onChange={(e) => setDirection(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs cursor-pointer">
                                        <option value="CHECK_IN">CHECK_IN</option>
                                        <option value="CHECK_OUT">CHECK_OUT</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Simulasi Jam</label>
                                    <select value={simTime} onChange={(e) => setSimTime(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs cursor-pointer">
                                        <option value="">Real-Time</option>
                                        <option value="06:15">06:15 (&lt; 06:30 Ditolak)</option>
                                        <option value="06:45">06:45 (Tepat Waktu)</option>
                                        <option value="07:15">07:15 (Status Terlambat)</option>
                                        <option value="07:45">07:45 (&gt; Batas 07:30)</option>
                                    </select>
                                </div>
                            </div>

                            <form onSubmit={handleFormScan} className="rounded-sm border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-4 space-y-2.5">
                                <p className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <CreditCard className="w-4 h-4 text-emerald-600" />
                                    <span>Tempelkan Kartu RFID / Scan UID</span>
                                </p>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <input ref={uidInputRef} type="text" value={uidInput} onChange={(e) => setUidInput(e.target.value)} autoFocus placeholder="Scan / ketik UID (misal: RF-8841209A)" className="flex-1 bg-white border border-slate-200 rounded-sm px-3 py-2 text-xs font-mono" />
                                    <button type="submit" className="px-4 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">Proses Tap</button>
                                </div>
                            </form>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-[10px] text-slate-400">
                                    <span className="font-bold uppercase tracking-wider text-slate-500">Uji Tap Cepat</span>
                                    <span>Klik 2x &lt; 15s untuk uji Debounce</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                                    {SAMPLE_CARDS.map((card) => (
                                        <button
                                            key={card.uid}
                                            type="button"
                                            onClick={() => processTap(card)}
                                            className={`p-2.5 rounded-sm border text-left cursor-pointer transition-colors ${card.status === 'BLOCKED' ? 'border-rose-200 bg-rose-50/60 hover:bg-rose-100' : 'border-slate-200 bg-slate-50/70 hover:bg-emerald-50'}`}
                                        >
                                            <p className={`font-semibold text-xs ${card.status === 'BLOCKED' ? 'text-rose-800' : 'text-slate-800'}`}>{card.name}</p>
                                            <p className="text-[10px] font-mono text-slate-500">{card.uid} &bull; {card.type}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-7 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                        <div className={`p-4 sm:p-5 ${lastResult.bannerBg} text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors`}>
                            <div>
                                <p className="font-bold text-sm sm:text-base tracking-wide">{lastResult.headline}</p>
                                <p className="text-xs text-white/90">{lastResult.subheadline}</p>
                            </div>
                            <span className="px-3 py-1 rounded-full bg-white/20 text-white font-mono text-xs font-bold self-start sm:self-center">
                                {lastResult.dirPill}
                            </span>
                        </div>

                        <div className="p-4 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                            <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                                <div className={`w-16 h-16 rounded-sm ${lastResult.avatarBg} flex items-center justify-center font-bold text-xl shrink-0`}>
                                    {lastResult.initials}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">{lastResult.name}</h3>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{lastResult.meta}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80"><p className="text-[10px] font-bold uppercase text-slate-400">UID Kartu RFID</p><p className="font-mono font-bold text-slate-800 text-sm mt-1">{lastResult.uid}</p></div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80"><p className="text-[10px] font-bold uppercase text-slate-400">Waktu Tap</p><p className="font-mono font-bold text-slate-800 text-sm mt-1">{lastResult.time}</p></div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80"><p className="text-[10px] font-bold uppercase text-slate-400">Terminal Gerbang</p><p className="font-semibold text-slate-800 mt-1">{lastResult.gate}</p></div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80"><p className="text-[10px] font-bold uppercase text-slate-400">Tindak Lanjut Otomatis</p><p className="font-semibold text-emerald-700 mt-1">{lastResult.notif}</p></div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                <button type="button" onClick={() => setShowManualModal(true)} className="px-3.5 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                                    + Input Manual (Tanpa Kartu)
                                </button>
                                <div className="flex items-center gap-3 text-xs font-semibold">
                                    <Link href="/presensi/jadwal" className="text-slate-600 hover:text-emerald-700">Atur Jam Check-In →</Link>
                                    <Link href="/presensi/mapel" className="text-emerald-700 hover:text-emerald-800">Tarik ke Mapel →</Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <DataTable
                    title="Log Tap Presensi Gerbang Hari Ini"
                    subtitle="Semua tap kartu siswa dan guru tervalidasi otomatis dan siap ditarik ke Absensi Mapel."
                    searchPlaceholder="Cari nama, UID, NIS..."
                    data={filteredLogs}
                    columns={columns}
                    exportFilename="log-tap-rfid-gerbang.csv"
                    filters={(
                        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Tipe</option>
                            <option value="SISWA">Siswa</option>
                            <option value="GURU">Guru</option>
                        </select>
                    )}
                    onResetFilters={() => setTypeFilter('all')}
                />

                <Modal open={showManualModal} onClose={() => setShowManualModal(false)} title="Presensi Manual Gerbang (Kartu Tertinggal)">
                    <form onSubmit={handleManualSubmit} className="space-y-3">
                        <input type="text" required value={manualForm.name} onChange={(e) => setManualForm((p) => ({ ...p, name: e.target.value }))} placeholder="Ketik nama lengkap..." className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                        <div className="grid grid-cols-2 gap-3">
                            <select value={manualForm.type} onChange={(e) => setManualForm((p) => ({ ...p, type: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2">
                                <option value="SISWA">Siswa</option>
                                <option value="GURU">Guru</option>
                            </select>
                            <input type="text" value={manualForm.number} onChange={(e) => setManualForm((p) => ({ ...p, number: e.target.value }))} className="w-full border border-slate-200 rounded-sm px-3 py-2 font-mono" />
                        </div>
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <button type="button" onClick={() => setShowManualModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                            <button type="submit" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Manual</button>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
