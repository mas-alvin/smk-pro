import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from '@inertiajs/react';
import { CheckCircle2, CreditCard, Maximize2, Minimize2, Radio, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Select } from '../../components/ui';
import { invalidateDailyAttendanceCache, invalidateGateEventCache, setGateEventPageCache } from '../../store/slices/attendanceSlice';

export default function PresensiRfidGerbang() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.attendance?.gateEventCache?.pages || {});
    const devices = useSelector((state) => state.attendance?.gateEventCache?.devices || []);
    const summary = useSelector((state) => state.attendance?.gateEventCache?.summary || {});
    const { scheduleRule } = useSelector((state) => state.attendance);

    const stageRef = useRef(null);
    const uidInputRef = useRef(null);
    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 8));
    const [terminal, setTerminal] = useState('');
    const [direction, setDirection] = useState('CHECK_IN');
    const [uidInput, setUidInput] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showManualModal, setShowManualModal] = useState(false);
    const [manualForm, setManualForm] = useState({ person_id: '', attendance_status: 'PRESENT', notes: '' });
    const [isFullscreen, setIsFullscreen] = useState(false);

    const [lastResult, setLastResult] = useState({
        bannerBg: 'bg-slate-700',
        headline: 'MENUNGGU PEMINDAIAN KARTU',
        subheadline: 'Tempelkan kartu RFID pada scanner USB / ketik UID',
        dirPill: 'STANDBY',
        avatarBg: 'bg-slate-200 text-slate-700',
        initials: 'RF',
        name: 'Siap Memindai Kartu RFID',
        meta: 'Terminal Gerbang Putra & Putri Aktif',
        uid: '-',
        time: '-',
        gate: 'Gerbang Utama',
        notif: 'Terhubung ke database presensi',
    });

    const cacheKey = useMemo(() => `RFID|${typeFilter}|${page}|${perPage}|${searchQuery}`, [typeFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchEvents = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                person_type: typeFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/gate/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat log tap gerbang.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setGateEventPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    devices: json.devices || [],
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, typeFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchEvents(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchEvents]);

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

    const handleFormScan = async (e) => {
        e.preventDefault();
        const uid = uidInput.trim().toUpperCase();
        if (!uid || submitting) return;
        setSubmitting(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/gate/tap', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    card_uid: uid,
                    device_id: terminal ? Number(terminal) : null,
                    event_type: direction,
                    source: 'RFID',
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                setLastResult({
                    bannerBg: 'bg-rose-600',
                    headline: 'TAP KARTU DITOLAK READER',
                    subheadline: json.message || 'Kartu tidak valid atau diblokir',
                    dirPill: 'REJECTED',
                    avatarBg: 'bg-rose-100 text-rose-700',
                    initials: 'XX',
                    name: 'Tap Ditolak',
                    meta: uid,
                    uid,
                    time: `${clock} WIB`,
                    gate: devices.find((d) => String(d.id) === String(terminal))?.location_name || 'Gerbang Utama',
                    notif: json.message || 'Tap ditolak sistem',
                });
                toast.error(json.message || 'Tap kartu ditolak.');
                return;
            }

            const ev = json.event || {};
            const personName = ev.person?.full_name || 'Civitas';
            const initials = personName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'RF';
            const isOut = direction === 'CHECK_OUT';

            setLastResult({
                bannerBg: isOut ? 'bg-blue-600' : 'bg-emerald-600',
                headline: isOut ? 'PRESENSI PULANG TERCATAT' : 'PRESENSI GERBANG DITERIMA',
                subheadline: json.message || 'Tap Valid',
                dirPill: direction,
                avatarBg: isOut ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700',
                initials,
                name: personName,
                meta: `${ev.person?.person_type || 'CIVITAS'} • Unit SMK ${ev.person?.unit_placement || '-'}`,
                uid,
                time: `${clock} WIB`,
                gate: ev.device?.device_name || 'Gerbang Utama',
                notif: 'Tercatat ke database & notifikasi wali',
            });
            toast.success(json.message || 'Tap berhasil.');
            setUidInput('');
            dispatch(invalidateGateEventCache());
            dispatch(invalidateDailyAttendanceCache());
            fetchEvents(true);
            uidInputRef.current?.focus();
        } finally {
            setSubmitting(false);
        }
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
        () => items.filter((l) => typeFilter === 'all' || l.person_type === typeFilter),
        [items, typeFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Waktu Tap', accessorKey: 'event_time', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800 whitespace-nowrap">{getValue()}</span> },
            {
                header: 'Nama & Identitas',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name}</div>
                        <div className="text-[11px] text-slate-400">Unit SMK {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Tipe',
                accessorKey: 'person_type',
                cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">{getValue()}</span>,
            },
            { header: 'Gerbang', accessorKey: 'device_name' },
            {
                header: 'Arah',
                accessorKey: 'event_type',
                cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-blue-700">{getValue()}</span>,
            },
            {
                header: 'Validasi',
                accessorKey: 'validation_status',
                cell: ({ row }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.original.validation_status === 'VALID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {row.original.validation_status}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi RFID Gerbang" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/rfid' }, { label: 'Presensi RFID Gerbang' }]}>
            <div ref={stageRef} className="space-y-6 bg-slate-50">
                <PageHeader
                    variant="list"
                    title="Presensi RFID Gerbang"
                    description={`Layar pemindaian kartu RFID gerbang siswa & guru yang terhubung langsung ke jadwal minimal check-in (${scheduleRule.minCheckIn}), toleransi terlambat (${scheduleRule.maxCheckIn}), debounce 15 detik, dan notifikasi wali.`}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="TOTAL TAP VALID" value={summary.valid_events ?? 0} unit="Tap" subtitle="Gerbang Putra & Putri" color="emerald" icon={Radio} />
                    <StatCard title="TOTAL TAP TERCATAT" value={summary.total_events ?? 0} unit="Event" subtitle="Check-In & Check-Out" color="blue" icon={Users} />
                    <StatCard title="TERMINAL AKTIF" value={summary.active_devices ?? 0} unit="Gerbang" subtitle="Terhubung real-time" color="purple" icon={CheckCircle2} />
                    <StatCard title="TAP DITOLAK" value={summary.rejected_events ?? 0} unit="Event" subtitle="Debounce / Kartu Diblokir" color="orange" icon={ShieldAlert} />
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

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Gerbang</label>
                                    <select value={terminal} onChange={(e) => setTerminal(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs cursor-pointer">
                                        <option value="">Gerbang Utama</option>
                                        {devices.map((d) => (
                                            <option key={d.id} value={d.id}>{d.location_name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Mode Arah</label>
                                    <select value={direction} onChange={(e) => setDirection(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs cursor-pointer">
                                        <option value="CHECK_IN">CHECK_IN</option>
                                        <option value="CHECK_OUT">CHECK_OUT</option>
                                    </select>
                                </div>
                            </div>

                            <form onSubmit={handleFormScan} className="space-y-2">
                                <label className="block text-xs font-semibold text-slate-700">Input UID RFID (Tempel Kartu / Ketik UID)</label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            ref={uidInputRef}
                                            type="text"
                                            value={uidInput}
                                            onChange={(e) => setUidInput(e.target.value)}
                                            placeholder="Tempel kartu RFID atau ketik UID..."
                                            className="w-full pl-9 pr-3 py-2 text-xs font-mono border border-slate-200 rounded-sm bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
                                        />
                                    </div>
                                    <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#044735] hover:bg-emerald-900 text-white text-xs font-semibold rounded-sm cursor-pointer disabled:opacity-50">
                                        {submitting ? 'Proses...' : 'Tap'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-7 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                        <div className={`${lastResult.bannerBg} text-white px-5 py-4 flex items-center justify-between gap-3 transition-colors`}>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest opacity-85">Display Hasil Tap Terakhir</p>
                                <h3 className="text-lg font-extrabold tracking-tight mt-0.5">{lastResult.headline}</h3>
                                <p className="text-xs opacity-95 mt-0.5">{lastResult.subheadline}</p>
                            </div>
                            <span className="px-3 py-1 rounded-sm bg-white/20 font-mono text-xs font-bold">{lastResult.dirPill}</span>
                        </div>

                        <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                            <div className="flex items-center gap-4">
                                <div className={`w-14 h-14 rounded-full ${lastResult.avatarBg} flex items-center justify-center font-bold text-lg shrink-0`}>
                                    {lastResult.initials}
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-slate-900">{lastResult.name}</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">{lastResult.meta}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">UID Kartu RFID</p>
                                    <p className="font-mono font-bold text-slate-800 text-sm mt-1">{lastResult.uid}</p>
                                </div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">Waktu Tap</p>
                                    <p className="font-mono font-bold text-slate-800 text-sm mt-1">{lastResult.time}</p>
                                </div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">Terminal Gerbang</p>
                                    <p className="font-semibold text-slate-800 mt-1">{lastResult.gate}</p>
                                </div>
                                <div className="p-3.5 rounded-sm bg-slate-50 border border-slate-200/80">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">Tindak Lanjut Otomatis</p>
                                    <p className="font-semibold text-emerald-700 mt-1">{lastResult.notif}</p>
                                </div>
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
                    searchPlaceholder="Cari nama atau terminal..."
                    data={filteredLogs}
                    columns={columns}
                    loading={isLoading && !activePageData}
                    serverSide
                    serverMeta={{
                        currentPage: meta.current_page,
                        lastPage: meta.last_page,
                        perPage: meta.per_page,
                        total: meta.total,
                        searchValue: searchQuery,
                        onSearchChange: (val) => {
                            setSearchQuery(val);
                            setPage(1);
                        },
                        onPageChange: (next) => setPage(next),
                        onPerPageChange: (nextSize) => {
                            setPerPage(nextSize);
                            setPage(1);
                        },
                    }}
                    preferenceKey="presensi_rfid_columns"
                    persistColumns
                    exportFilename="log-tap-rfid-gerbang.csv"
                    filters={(
                        <Select
                            inlinePrefix="Tipe:"
                            size="sm"
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua Tipe' },
                                { value: 'STUDENT', label: 'Siswa' },
                                { value: 'TEACHER', label: 'Guru' },
                            ]}
                        />
                    )}
                    onResetFilters={() => {
                        setTypeFilter('all');
                        setSearchQuery('');
                        setPage(1);
                    }}
                />

                <Modal open={showManualModal} onClose={() => setShowManualModal(false)} title="Presensi Manual Gerbang (Kartu Tertinggal)">
                    <p className="text-xs text-slate-600 mb-3">
                        Untuk input manual kehadiran harian tanpa kartu RFID, silakan buka halaman Monitoring Presensi Harian.
                    </p>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setShowManualModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer text-xs">Tutup</button>
                        <Link href="/presensi" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold text-xs">
                            Buka Monitoring Harian &rarr;
                        </Link>
                    </div>
                </Modal>
            </div>
        </AppLayout>
    );
}
