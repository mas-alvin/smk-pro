import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    FileText,
    LogIn,
    LogOut,
    Maximize2,
    Megaphone,
    Minimize2,
    Radio,
    Sparkles,
    Timer,
    UserCheck,
    Users,
    UserX,
} from 'lucide-react';
import { Badge, Button } from '../../components/ui';

function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function getInitials(name) {
    const parts = String(name || 'S').trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return String(name || 'S').slice(0, 2).toUpperCase();
}

function formatIndoDate(date) {
    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    }).format(date);
}

function formatWibClock(date) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value || '00';
    return `${get('hour')}:${get('minute')}:${get('second')}`;
}

function parseTodayTime(timeStr, baseDate) {
    if (!timeStr) return null;
    const [hh = '0', mm = '0', ss = '0'] = String(timeStr).split(':');
    const d = new Date(baseDate);
    d.setHours(Number(hh), Number(mm), Number(ss), 0);
    return d;
}

function formatDiffHMS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function shortTime(timeStr, fallback = '00:00') {
    if (!timeStr) return fallback;
    return String(timeStr).slice(0, 5);
}

function computePhaseProgress(startDate, endDate, currentDate) {
    if (!startDate || !endDate || endDate <= startDate) return 0;
    const ratio = ((currentDate - startDate) / (endDate - startDate)) * 100;
    return Math.max(0, Math.min(100, Math.round(ratio)));
}

function computeCountdown(now, schedule) {
    const minInStr = schedule?.min_check_in || '06:30:00';
    const onTimeEndStr = schedule?.on_time_end || '07:00:00';
    const tolEndRaw = schedule?.tolerance_end || onTimeEndStr;
    const maxInStr = schedule?.max_check_in || '07:30:00';
    const tolEndStr = tolEndRaw >= onTimeEndStr ? (tolEndRaw <= maxInStr ? tolEndRaw : maxInStr) : onTimeEndStr;
    const minOutStr = schedule?.min_check_out || '15:00:00';
    const maxOutStr = schedule?.max_check_out || '17:30:00';
    const ruleLabel = schedule?.rule_code || 'JADWAL PRESENSI';

    const minIn = parseTodayTime(minInStr, now);
    const onTimeEnd = parseTodayTime(onTimeEndStr, now);
    const tolEnd = parseTodayTime(tolEndStr, now);
    const maxIn = parseTodayTime(maxInStr, now);
    const minOut = parseTodayTime(minOutStr, now);
    const maxOut = parseTodayTime(maxOutStr, now);

    const hasTolerance = Boolean(tolEnd && onTimeEnd && tolEnd > onTimeEnd);
    const nextOpenAt = schedule?.next_open_at
        ? new Date(schedule.next_open_at)
        : (minIn ? new Date(minIn.getTime() + 24 * 60 * 60 * 1000) : null);
    const nextOpenLabel = schedule?.next_open_label || `Besok ${shortTime(minInStr)}`;

    if (schedule?.is_holiday) {
        return {
            phaseKey: 'HOLIDAY',
            tone: 'slate',
            title: 'HARI LIBUR SEKOLAH',
            target: `Buka ${nextOpenLabel}`,
            hms: nextOpenAt && nextOpenAt > now ? formatDiffHMS(nextOpenAt - now) : '00:00:00',
            progress: 100,
            note: 'Tidak ada jadwal presensi hari ini. Menunggu hari masuk berikutnya.',
            nextLabel: `Check-In Berikutnya (${shortTime(minInStr)}–${shortTime(onTimeEndStr)})`,
            timelineCaption: 'Hari libur sekolah — tidak ada aktivitas presensi reguler hari ini.',
            badge: 'LIBUR',
        };
    }

    if (minIn && now < minIn) {
        return {
            phaseKey: 'PRE_CHECK_IN',
            tone: 'slate',
            title: 'MENUNGGU CHECK IN',
            target: `Buka ${shortTime(minInStr)}`,
            hms: formatDiffHMS(minIn - now),
            progress: 0,
            note: `Gerbang check-in mulai dibuka pukul ${shortTime(minInStr)} WIB (${ruleLabel}).`,
            nextLabel: `Check-In Tepat Waktu (${shortTime(minInStr)}–${shortTime(onTimeEndStr)})`,
            timelineCaption: `Menunggu jendela check-in dibuka pukul ${shortTime(minInStr)} WIB.`,
            badge: 'BELUM BUKA',
        };
    }

    if (onTimeEnd && now <= onTimeEnd) {
        const diff = onTimeEnd - now;
        return {
            phaseKey: 'CHECK_IN_ON_TIME',
            tone: diff <= 15 * 60 * 1000 ? 'amber' : 'emerald',
            title: 'CHECK IN TEPAT WAKTU',
            target: `${shortTime(minInStr)} – ${shortTime(onTimeEndStr)}`,
            hms: formatDiffHMS(diff),
            progress: computePhaseProgress(minIn, onTimeEnd, now),
            note: `Tap masuk tepat waktu s/d pukul ${shortTime(onTimeEndStr)} WIB.`,
            nextLabel: hasTolerance
                ? `Masa Toleransi (${shortTime(onTimeEndStr)}–${shortTime(tolEndStr)})`
                : `Terlambat (${shortTime(onTimeEndStr)}–${shortTime(maxInStr)})`,
            timelineCaption: 'Status saat ini: Check-In Tepat Waktu — menampilkan siswa yang hadir tepat waktu.',
            badge: 'TEPAT WAKTU',
        };
    }

    if (hasTolerance && tolEnd && now <= tolEnd) {
        const diff = tolEnd - now;
        return {
            phaseKey: 'CHECK_IN_TOLERANCE',
            tone: 'blue',
            title: 'MASA TOLERANSI CHECK IN',
            target: `${shortTime(onTimeEndStr)} – ${shortTime(tolEndStr)}`,
            hms: formatDiffHMS(diff),
            progress: computePhaseProgress(onTimeEnd, tolEnd, now),
            note: `Tap masuk masih dalam toleransi (belum terhitung terlambat) s/d ${shortTime(tolEndStr)} WIB.`,
            nextLabel: `Terlambat (${shortTime(tolEndStr)}–${shortTime(maxInStr)})`,
            timelineCaption: 'Status saat ini: Masa Toleransi Check-In — belum terhitung terlambat.',
            badge: 'TOLERANSI',
        };
    }

    if (maxIn && now <= maxIn) {
        const startLate = hasTolerance ? tolEnd : onTimeEnd;
        const startLateStr = hasTolerance ? tolEndStr : onTimeEndStr;
        const diff = maxIn - now;
        return {
            phaseKey: 'CHECK_IN_LATE',
            tone: 'amber',
            title: 'CHECK IN TERLAMBAT',
            target: `${shortTime(startLateStr)} – ${shortTime(maxInStr)}`,
            hms: formatDiffHMS(diff),
            progress: computePhaseProgress(startLate, maxIn, now),
            note: `Tap masuk lewat pukul ${shortTime(startLateStr)} tercatat Terlambat hingga batas akhir ${shortTime(maxInStr)} WIB.`,
            nextLabel: `Menunggu Check-Out (Buka ${shortTime(minOutStr)})`,
            timelineCaption: 'Status saat ini: Check-In Terlambat — menampilkan siswa yang tap terlambat.',
            badge: 'TERLAMBAT',
        };
    }

    if (minOut && now < minOut) {
        const floor = maxIn || tolEnd || onTimeEnd || minIn;
        return {
            phaseKey: 'WAIT_CHECK_OUT',
            tone: 'blue',
            title: 'MENUNGGU CHECK OUT',
            target: `Buka ${shortTime(minOutStr)}`,
            hms: formatDiffHMS(minOut - now),
            progress: computePhaseProgress(floor, minOut, now),
            note: `Check-in ditutup pukul ${shortTime(maxInStr)} • Check-out dibuka pukul ${shortTime(minOutStr)}–${shortTime(maxOutStr)} WIB.`,
            nextLabel: `Waktu Check-Out (${shortTime(minOutStr)}–${shortTime(maxOutStr)})`,
            timelineCaption: `Status saat ini: Menunggu Check-Out (${shortTime(minOutStr)} WIB) — menampilkan siswa hadir hari ini.`,
            badge: 'MENUNGGU OUT',
        };
    }

    if (maxOut && now <= maxOut) {
        const diff = maxOut - now;
        return {
            phaseKey: 'CHECK_OUT',
            tone: 'emerald',
            title: 'WAKTU CHECK OUT',
            target: `${shortTime(minOutStr)} – ${shortTime(maxOutStr)}`,
            hms: formatDiffHMS(diff),
            progress: computePhaseProgress(minOut, maxOut, now),
            note: `Gerbang check-out dibuka s/d pukul ${shortTime(maxOutStr)} WIB. Lewat jam tersebut sesi selesai.`,
            nextLabel: `Sesi Presensi Selesai (${shortTime(maxOutStr)})`,
            timelineCaption: 'Status saat ini: Waktu Check-Out — menampilkan siswa yang sudah melakukan check-out.',
            badge: 'CHECK OUT',
        };
    }

    return {
        phaseKey: 'COMPLETED',
        tone: 'slate',
        title: 'SESI PRESENSI SELESAI',
        target: `Buka ${nextOpenLabel}`,
        hms: nextOpenAt && nextOpenAt > now ? formatDiffHMS(nextOpenAt - now) : '00:00:00',
        progress: 100,
        note: `Jam check-out (${shortTime(maxOutStr)} WIB) telah berakhir. Presensi hari ini dinyatakan selesai.`,
        nextLabel: `Check-In Berikutnya (${nextOpenLabel})`,
        timelineCaption: 'Status saat ini: Sesi Presensi Selesai — menampilkan siswa yang telah menyelesaikan check-out.',
        badge: 'SELESAI',
    };
}

const COUNTDOWN_STYLES = {
    emerald: { accent: 'bg-emerald-500', text: 'text-emerald-700', iconBg: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
    blue: { accent: 'bg-blue-500', text: 'text-blue-700', iconBg: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500' },
    amber: { accent: 'bg-amber-500', text: 'text-amber-700', iconBg: 'bg-amber-50 text-amber-600', bar: 'bg-amber-500' },
    rose: { accent: 'bg-rose-500', text: 'text-rose-700', iconBg: 'bg-rose-50 text-rose-600', bar: 'bg-rose-500' },
    slate: { accent: 'bg-slate-400', text: 'text-slate-700', iconBg: 'bg-slate-100 text-slate-600', bar: 'bg-slate-400' },
};

function VsStatCard({
    leftTag,
    leftTone = 'slate',
    leftValue,
    leftLabel,
    rightTag,
    rightTone = 'slate',
    rightValue,
    rightLabel,
    accentColor = 'bg-slate-400',
    icon: Icon,
    iconBg = 'bg-slate-100 text-slate-600',
}) {
    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden">
            <div className={`w-[3px] shrink-0 ${accentColor}`} />
            <div className="p-3 flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="text-center min-w-0">
                    <Badge tone={leftTone} className="text-[9px] px-1.5 py-0">{leftTag}</Badge>
                    <p className="text-xl font-bold font-mono text-slate-900 mt-1 leading-none">{leftValue}</p>
                    <p className="text-[10px] font-medium text-slate-500 mt-1 truncate">{leftLabel}</p>
                </div>
                <div className={`w-8 h-8 rounded-sm ${iconBg} flex items-center justify-center shrink-0`}>
                    {Icon ? <Icon className="w-4 h-4" /> : null}
                </div>
                <div className="text-center min-w-0">
                    <Badge tone={rightTone} className="text-[9px] px-1.5 py-0">{rightTag}</Badge>
                    <p className="text-xl font-bold font-mono text-slate-900 mt-1 leading-none">{rightValue}</p>
                    <p className="text-[10px] font-medium text-slate-500 mt-1 truncate">{rightLabel}</p>
                </div>
            </div>
        </div>
    );
}

function TimelineItemCard({ item, mode }) {
    const initials = getInitials(item.name);

    if (mode === 'single') {
        const isAbsent = item.status === 'ABSENT';
        const label = item.badge || (isAbsent ? 'ALPA' : item.status);
        return (
            <div className="p-2.5 mb-2 rounded-sm border border-slate-200/90 bg-slate-50/70 space-y-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-sm bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                        {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[10px] font-mono text-slate-500 truncate">{item.class_name}</p>
                    </div>
                    <Badge tone={isAbsent ? 'rose' : 'amber'}>{label}</Badge>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 bg-white border border-slate-200/80 rounded-sm px-2.5 py-1">
                    <span className="text-slate-400">TERCATAT</span>
                    <span className="font-semibold text-slate-800">{item.time || '--:--:--'}</span>
                </div>
            </div>
        );
    }

    const isAuto = Boolean(item.is_auto || String(item.badge || '').startsWith('OTOMATIS'));
    const isLate = !isAuto && (mode === 'late' || item.badge === 'TERLAMBAT');
    const isTolerance = !isAuto && !isLate && (mode === 'tolerance' || item.badge === 'TOLERANSI');
    const isCheckout = mode === 'checkout' && !isAuto;

    return (
        <div className="p-2.5 mb-2 rounded-sm border border-slate-200/90 bg-slate-50/70 space-y-2">
            <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-7 h-7 rounded-sm font-bold text-[11px] flex items-center justify-center shrink-0 ${
                    isAuto
                        ? 'bg-purple-100 text-purple-800'
                        : isCheckout
                            ? 'bg-blue-100 text-blue-800'
                            : isLate
                                ? 'bg-amber-100 text-amber-800'
                                : isTolerance
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                }`}>
                    {initials}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[10px] font-mono text-slate-500 truncate">
                        {item.class_name}{isAuto && item.activity ? ` • ${item.activity}` : ''}
                    </p>
                </div>
                {item.badge && (
                    <Badge tone={isAuto ? 'purple' : isCheckout ? (item.badge === 'PULANG AWAL' ? 'amber' : 'emerald') : isLate ? 'amber' : isTolerance ? 'blue' : 'emerald'}>
                        {item.badge}
                    </Badge>
                )}
            </div>
            {isAuto ? (
                <div className="flex items-center justify-between text-[11px] font-mono bg-white border border-purple-200/80 rounded-sm px-2.5 py-1">
                    <span className="text-purple-700 font-semibold truncate">{item.activity || 'Presensi Otomatis'}</span>
                    <span className="text-slate-500 shrink-0 ml-2">{item.time || 'AUTO'}</span>
                </div>
            ) : (
                <div className="grid grid-cols-2 divide-x divide-slate-200 bg-white border border-slate-200/80 rounded-sm text-[11px] font-mono">
                    <div className="px-2 py-1 flex items-center gap-1.5">
                        <LogIn className={`w-3 h-3 shrink-0 ${isLate ? 'text-amber-600' : isTolerance ? 'text-blue-600' : 'text-emerald-600'}`} />
                        <span className={`font-semibold ${isLate ? 'text-amber-700' : isTolerance ? 'text-blue-700' : 'text-emerald-700'}`}>
                            {item.check_in || '--:--:--'}
                        </span>
                    </div>
                    <div className="px-2 py-1 flex items-center gap-1.5">
                        <LogOut className={`w-3 h-3 shrink-0 ${item.check_out ? 'text-blue-600' : 'text-slate-300'}`} />
                        <span className={`font-semibold ${item.check_out ? 'text-slate-800' : 'text-slate-400'}`}>
                            {item.check_out || '--:--:--'}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}

const TIMELINE_PALETTES = {
    slate: {
        accent: 'bg-slate-400',
        headerBg: 'bg-slate-50 border-slate-200',
        iconBg: 'bg-slate-200 text-slate-700',
        titleColor: 'text-slate-800',
        badgeTone: 'slate',
    },
    rose: {
        accent: 'bg-rose-500',
        headerBg: 'bg-rose-50/70 border-rose-100',
        iconBg: 'bg-rose-100 text-rose-700',
        titleColor: 'text-rose-900',
        badgeTone: 'rose',
    },
    blue: {
        accent: 'bg-blue-500',
        headerBg: 'bg-blue-50/70 border-blue-100',
        iconBg: 'bg-blue-100 text-blue-700',
        titleColor: 'text-blue-900',
        badgeTone: 'blue',
    },
    emerald: {
        accent: 'bg-emerald-500',
        headerBg: 'bg-emerald-50/70 border-emerald-100',
        iconBg: 'bg-emerald-100 text-emerald-700',
        titleColor: 'text-emerald-900',
        badgeTone: 'emerald',
    },
    amber: {
        accent: 'bg-amber-500',
        headerBg: 'bg-amber-50/70 border-amber-100',
        iconBg: 'bg-amber-100 text-amber-700',
        titleColor: 'text-amber-900',
        badgeTone: 'amber',
    },
};

function TimelineColumn({ tone, title, countText, items, mode, icon: Icon, emptyText, headerActions = null }) {
    const palette = TIMELINE_PALETTES[tone] || TIMELINE_PALETTES.emerald;

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex flex-col overflow-hidden min-h-[280px]">
            <div className={`h-[3px] w-full ${palette.accent}`} />
            <div className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${palette.headerBg}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 ${palette.iconBg}`}>
                        {Icon ? <Icon className="w-4 h-4" /> : null}
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 leading-none">
                            TIMELINE
                        </p>
                        <h3 className={`text-xs font-bold truncate mt-0.5 ${palette.titleColor}`}>
                            {title}
                        </h3>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {headerActions}
                    <Badge tone={palette.badgeTone}>{countText}</Badge>
                </div>
            </div>

            {items.length === 0 ? (
                <div className="flex-1 p-5 flex flex-col items-center justify-center text-center">
                    <div className={`w-10 h-10 rounded-sm flex items-center justify-center mb-2.5 ${palette.iconBg}`}>
                        {Icon ? <Icon className="w-5 h-5" /> : null}
                    </div>
                    <p className="text-xs italic text-slate-500 leading-relaxed max-w-[28ch]">{emptyText}</p>
                </div>
            ) : (
                <div className="flex-1 min-h-0 max-h-[380px] overflow-y-auto p-2.5">
                    {items.map((item) => (
                        <TimelineItemCard key={item.id} item={item} mode={mode} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function PresensiTimeline({ initialData }) {
    const [data, setData] = useState(initialData || {});
    const [now, setNow] = useState(() => (initialData?.server_time ? new Date(initialData.server_time) : new Date()));
    const [syncState, setSyncState] = useState('online');
    const [isFullscreen, setIsFullscreen] = useState(false);

    const [tapMode, setTapMode] = useState('AUTO');
    const [uidInput, setUidInput] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [scanResult, setScanResult] = useState(null);

    const [annIndex, setAnnIndex] = useState(0);
    const [annProgress, setAnnProgress] = useState(0);
    const [timelineView, setTimelineView] = useState('current');

    const serverOffsetRef = useRef(
        initialData?.server_time ? new Date(initialData.server_time).getTime() - Date.now() : 0,
    );
    const pageRef = useRef(null);
    const rfidInputRef = useRef(null);
    const resetTimerRef = useRef(null);

    const school = data.school || { name: 'SMK PRO', address: 'Sistem Presensi Digital Terpadu' };
    const schedule = data.schedule || {};
    const stats = data.stats || {};
    const timelines = data.timelines || { alpa: [], izin_sakit: [], tepat: [], toleransi: [], terlambat: [], checked_in: [], checked_out: [] };
    const announcements = useMemo(() => {
        if (Array.isArray(data.announcements) && data.announcements.length > 0) {
            return data.announcements;
        }
        return [
            {
                id: 'default',
                badge: 'INFO',
                title: 'Stand Presensi RFID Aktif',
                description: 'Tempelkan kartu RFID pada scanner untuk mencatat kehadiran masuk dan pulang secara real-time.',
                date_label: formatIndoDate(now),
            },
        ];
    }, [data.announcements, now]);

    const hasSpecial = Boolean(schedule.special_event);

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(new Date(Date.now() + serverOffsetRef.current));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const focusScanner = useCallback(() => {
        if (rfidInputRef.current && document.activeElement !== rfidInputRef.current) {
            rfidInputRef.current.focus({ preventScroll: true });
        }
    }, []);

    useEffect(() => {
        focusScanner();
    }, [focusScanner]);

    useEffect(() => {
        const onFsChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement));
            focusScanner();
        };
        document.addEventListener('fullscreenchange', onFsChange);
        return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, [focusScanner]);

    const toggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement && pageRef.current) {
                await pageRef.current.requestFullscreen();
            } else if (document.fullscreenElement) {
                await document.exitFullscreen();
            }
        } catch {
            // Ignore browser fullscreen restrictions
        }
    };

    const fetchTimelineData = useCallback(async () => {
        setSyncState('syncing');
        try {
            const res = await fetch('/presensi/timeline/data', {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Sync failed');
            const json = await res.json();
            setData(json);
            if (json.server_time) {
                const srvMs = new Date(json.server_time).getTime();
                serverOffsetRef.current = srvMs - Date.now();
                setNow(new Date(srvMs));
            }
            setSyncState('online');
        } catch {
            setSyncState('off');
        }
    }, []);

    useEffect(() => {
        const poller = setInterval(fetchTimelineData, 10000);
        return () => clearInterval(poller);
    }, [fetchTimelineData]);

    useEffect(() => {
        if (announcements.length <= 1) {
            setAnnProgress(1);
            return undefined;
        }
        let step = 0;
        const totalSteps = 32;
        const ticker = setInterval(() => {
            step += 1;
            if (step >= totalSteps) {
                step = 0;
                setAnnIndex((prev) => (prev + 1) % announcements.length);
            }
            setAnnProgress((step + 1) / totalSteps);
        }, 250);
        return () => clearInterval(ticker);
    }, [announcements.length]);

    const safeAnnIndex = annIndex % announcements.length;
    const currentAnn = announcements[safeAnnIndex];

    const resolveEffectiveEventType = () => {
        if (tapMode !== 'AUTO') return tapMode;
        const minOut = parseTodayTime(schedule?.min_check_out || '15:00:00', now);
        if (minOut && now >= minOut) return 'CHECK_OUT';
        return 'CHECK_IN';
    };

    const handleTapSubmit = async (e) => {
        e.preventDefault();
        const cardUid = uidInput.trim();
        if (!cardUid || submitting) return;

        setSubmitting(true);
        setUidInput('');
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

        const eventType = resolveEffectiveEventType();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';

        try {
            const res = await fetch('/presensi/gate/tap', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    card_uid: cardUid,
                    event_type: eventType,
                    source: 'RFID',
                }),
            });
            const json = await res.json();

            if (!res.ok) {
                setScanResult({
                    tone: 'rose',
                    initials: '!',
                    name: 'Tap Ditolak / Gagal',
                    meta: `UID ${cardUid}`,
                    badge: 'GAGAL',
                    checkIn: '--:--:--',
                    checkOut: '--:--:--',
                    message: json.message || 'Kartu RFID tidak valid atau ditolak sistem.',
                });
            } else {
                const person = json.event?.person;
                const className = person?.active_class_enrollment?.school_class?.class_name || person?.person_type || 'Siswa';
                const attStatus = json.attendance?.attendance_status || 'PRESENT';
                const isLate = attStatus === 'LATE';
                const onTimeLimit = parseTodayTime(schedule?.on_time_end || '07:00:00', now);
                const tolLimit = parseTodayTime(schedule?.tolerance_end || schedule?.on_time_end || '07:15:00', now);
                const isTol = !isLate && eventType === 'CHECK_IN' && onTimeLimit && tolLimit && tolLimit > onTimeLimit && now > onTimeLimit;
                const dirLabel = eventType === 'CHECK_OUT' ? 'KELUAR' : 'MASUK';

                setScanResult({
                    tone: isLate ? 'amber' : 'emerald',
                    initials: getInitials(person?.full_name || 'S'),
                    name: person?.full_name || 'Berhasil',
                    meta: `${className} • UID ${cardUid}`,
                    badge: isLate ? `${dirLabel} • TERLAMBAT` : isTol ? `${dirLabel} • TOLERANSI` : `${dirLabel} • TEPAT WAKTU`,
                    checkIn: json.attendance?.first_check_in_at || '--:--:--',
                    checkOut: json.attendance?.last_check_out_at || '--:--:--',
                    message: json.message || 'Presensi berhasil disimpan.',
                });
                fetchTimelineData();
            }
        } catch {
            setScanResult({
                tone: 'rose',
                initials: '!',
                name: 'Koneksi Bermasalah',
                meta: `UID ${cardUid}`,
                badge: 'OFFLINE',
                checkIn: '--:--:--',
                checkOut: '--:--:--',
                message: 'Tidak dapat menghubungi server presensi.',
            });
        } finally {
            setSubmitting(false);
            focusScanner();
            resetTimerRef.current = setTimeout(() => {
                setScanResult(null);
            }, 6000);
        }
    };

    const cd = computeCountdown(now, schedule);
    const cdPalette = COUNTDOWN_STYLES[cd.tone] || COUNTDOWN_STYLES.slate;

    const clockStr = formatWibClock(now);
    const dateStr = formatIndoDate(now);

    const cycleTapMode = () => {
        setTapMode((prev) => (prev === 'AUTO' ? 'CHECK_IN' : prev === 'CHECK_IN' ? 'CHECK_OUT' : 'AUTO'));
        focusScanner();
    };

    return (
        <>
            <Head title={`Stand Absen - ${school.name}`} />

            <div
                ref={pageRef}
                onClick={(e) => {
                    if (!e.target.closest('button')) focusScanner();
                }}
                className="min-h-screen overflow-y-auto bg-slate-50 text-slate-900 flex flex-col p-3 sm:p-4 lg:p-5 gap-4"
            >
                {/* ================= HEADER ================= */}
                <header className="bg-white rounded-sm border border-slate-200/90 shadow-2xs px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 p-1.5 flex items-center justify-center shrink-0">
                            <img
                                src="/images/logo-almujtama.png"
                                alt={`Logo ${school.name}`}
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                                DASHBOARD {String(school.name).toUpperCase()}
                            </h1>
                            <p className="text-[11px] font-medium text-slate-500 truncate">{school.address}</p>
                        </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-2.5">
                        {!isFullscreen && (
                            <Button
                                href="/admin/dashboard"
                                variant="secondary"
                                size="sm"
                                leftIcon={ArrowLeft}
                                title="Kembali ke Dashboard Admin"
                            >
                                Dashboard
                            </Button>
                        )}
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={cycleTapMode}
                            title="Klik untuk ubah mode scan"
                        >
                            MODE: {tapMode === 'AUTO' ? `AUTO (${resolveEffectiveEventType() === 'CHECK_OUT' ? 'PULANG' : 'MASUK'})` : tapMode === 'CHECK_IN' ? 'MASUK' : 'PULANG'}
                        </Button>

                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={isFullscreen ? Minimize2 : Maximize2}
                            onClick={toggleFullscreen}
                        >
                            {isFullscreen ? 'Keluar' : 'Layar Penuh'}
                        </Button>

                        <div className="text-right px-2 hidden sm:block">
                            <p className="text-xs font-bold text-slate-800">{dateStr}</p>
                            <div className="mt-0.5 flex justify-end">
                                <Badge
                                    tone={syncState === 'off' ? 'rose' : syncState === 'syncing' ? 'blue' : 'emerald'}
                                    dot
                                >
                                    {syncState === 'off' ? 'Server Offline' : syncState === 'syncing' ? 'Syncing...' : 'System Online'}
                                </Badge>
                            </div>
                        </div>

                        <div className="rounded-sm bg-slate-900 text-emerald-400 px-3.5 py-2 font-mono text-xl sm:text-2xl font-bold tracking-wider leading-none">
                            {clockStr}
                        </div>
                    </div>
                </header>

                {/* ================= BARIS 1: Scanner | Hasil Scan | 1 Card Countdown Proses ================= */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 shrink-0">
                    {/* Card 1: Input RFID */}
                    <form
                        onSubmit={handleTapSubmit}
                        className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 flex flex-col justify-between gap-3"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-sm bg-emerald-50 text-emerald-700 flex items-center justify-center">
                                    <Radio className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">RFID Card Scanner</p>
                                    <p className="text-[10px] text-slate-400">Tempelkan kartu pada reader USB</p>
                                </div>
                            </div>
                            <Badge tone="emerald" dot>
                                {submitting ? 'PROSES' : 'SIAP'}
                            </Badge>
                        </div>

                        <div className="relative">
                            <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                ref={rfidInputRef}
                                type="text"
                                id="rfid"
                                name="rfid"
                                value={uidInput}
                                onChange={(e) => setUidInput(e.target.value)}
                                placeholder="[ TAP KARTU ANDA ]"
                                autoComplete="off"
                                autoFocus
                                disabled={submitting}
                                className="w-full h-12 pl-9 pr-3 text-center font-mono text-base font-bold tracking-widest rounded-sm border-2 border-emerald-600/40 bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-slate-900 placeholder:text-slate-400"
                            />
                        </div>

                        <p className="text-[10px] font-mono text-slate-400 flex items-center justify-between gap-2">
                            <span>Buka: {shortTime(schedule?.min_check_in || '06:30')}</span>
                            <span>Tepat: {shortTime(schedule?.on_time_end || '07:00')}</span>
                            <span>Tol: {shortTime(schedule?.tolerance_end || schedule?.on_time_end || '07:15')}</span>
                        </p>
                    </form>

                    {/* Card 2: Hasil Scan Real-Time */}
                    <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
                        {!scanResult ? (
                            <div className="p-4 flex-1 flex flex-col items-center justify-center text-center gap-2">
                                <div className="w-10 h-10 rounded-sm bg-slate-100 text-slate-400 flex items-center justify-center">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">MENUNGGU SCAN KARTU</h3>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                        Hasil absensi siswa tampil di sini secara real-time.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div
                                    className={`px-4 py-2 text-white flex items-center justify-between gap-2 ${scanResult.tone === 'emerald'
                                        ? 'bg-emerald-700'
                                        : scanResult.tone === 'amber'
                                            ? 'bg-amber-600'
                                            : 'bg-rose-600'
                                        }`}
                                >
                                    <span className="text-[10px] font-bold uppercase tracking-wider">HASIL TAP TERBARU</span>
                                    <span className="text-[10px] font-mono font-bold bg-white/20 px-2 py-0.5 rounded-sm">
                                        {scanResult.badge}
                                    </span>
                                </div>
                                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-10 h-10 rounded-sm bg-slate-100 text-slate-800 font-bold text-sm flex items-center justify-center shrink-0">
                                            {scanResult.initials}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold text-slate-900 truncate">{scanResult.name}</p>
                                            <p className="text-[11px] font-mono text-slate-500 truncate">{scanResult.meta}</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-slate-50 border border-slate-200/80 rounded-sm px-2.5 py-1.5">
                                        <div>
                                            <span className="text-[9px] text-slate-400 block">MASUK</span>
                                            <strong className="text-slate-800">{scanResult.checkIn}</strong>
                                        </div>
                                        <div>
                                            <span className="text-[9px] text-slate-400 block">KELUAR</span>
                                            <strong className="text-slate-800">{scanResult.checkOut}</strong>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-500 truncate">{scanResult.message}</p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Card 3: 1 Proses Countdown Jadwal Aktif */}
                    <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden">
                        <div className={`w-[3px] shrink-0 ${cdPalette.accent}`} />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${cdPalette.iconBg}`}>
                                        <Timer className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 truncate block">
                                            {cd.title}
                                        </span>
                                        {hasSpecial && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 truncate">
                                                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                                {schedule.special_event?.title}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <Badge tone={cd.tone}>{cd.target}</Badge>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-baseline justify-between gap-2">
                                    <p className={`text-3xl sm:text-4xl font-mono font-extrabold tracking-wider leading-none ${cdPalette.text}`}>
                                        {cd.hms}
                                    </p>
                                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase shrink-0">
                                        {cd.badge}
                                    </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-500 rounded-full ${cdPalette.bar}`}
                                        style={{ width: `${cd.progress ?? 0}%` }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-0.5">
                                <p className="text-[11px] text-slate-500 truncate">{cd.note}</p>
                                {cd.nextLabel && (
                                    <p className="text-[10px] font-mono text-slate-400 truncate">
                                        Berikutnya: {cd.nextLabel}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ================= BARIS 2: Statistik Harian | Pengumuman Sekolah ================= */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 shrink-0">
                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${hasSpecial ? 'lg:col-span-8 xl:grid-cols-4' : 'lg:col-span-7 xl:grid-cols-3'}`}>
                        <VsStatCard
                            leftTag="SISWA"
                            leftTone="blue"
                            leftValue={stats.total ?? 0}
                            leftLabel="Total Siswa"
                            rightTag="ALPA"
                            rightTone="rose"
                            rightValue={stats.alpa ?? 0}
                            rightLabel="Total Alpa"
                            accentColor="bg-blue-500"
                            icon={Users}
                            iconBg="bg-blue-50 text-blue-600"
                        />
                        <VsStatCard
                            leftTag="IZIN"
                            leftTone="amber"
                            leftValue={stats.izin ?? 0}
                            leftLabel="Total Izin"
                            rightTag="SAKIT"
                            rightTone="purple"
                            rightValue={stats.sakit ?? 0}
                            rightLabel="Total Sakit"
                            accentColor="bg-amber-500"
                            icon={FileText}
                            iconBg="bg-amber-50 text-amber-600"
                        />
                        <VsStatCard
                            leftTag="IN"
                            leftTone="emerald"
                            leftValue={stats.hadir ?? 0}
                            leftLabel="Telah Hadir"
                            rightTag="OUT"
                            rightTone="rose"
                            rightValue={stats.keluar ?? 0}
                            rightLabel="Telah Keluar"
                            accentColor="bg-emerald-500"
                            icon={UserCheck}
                            iconBg="bg-emerald-50 text-emerald-600"
                        />
                        <VsStatCard
                            leftTag="IN"
                            leftTone="slate"
                            leftValue={stats.belum_hadir ?? 0}
                            leftLabel="Belum Hadir"
                            rightTag="OUT"
                            rightTone="slate"
                            rightValue={stats.belum_keluar ?? 0}
                            rightLabel="Belum Keluar"
                            accentColor="bg-slate-400"
                            icon={UserX}
                            iconBg="bg-slate-100 text-slate-600"
                        />
                        <VsStatCard
                            leftTag="IN"
                            leftTone="emerald"
                            leftValue={stats.tepat_in ?? 0}
                            leftLabel="Tepat Waktu"
                            rightTag="OUT"
                            rightTone="emerald"
                            rightValue={stats.tepat_out ?? 0}
                            rightLabel="Tepat Waktu"
                            accentColor="bg-emerald-500"
                            icon={CheckCircle2}
                            iconBg="bg-emerald-50 text-emerald-600"
                        />
                        <VsStatCard
                            leftTag="IN"
                            leftTone="rose"
                            leftValue={stats.terlambat ?? 0}
                            leftLabel="Terlambat"
                            rightTag="OUT"
                            rightTone="amber"
                            rightValue={stats.lebih_awal ?? 0}
                            rightLabel="Lebih Awal"
                            accentColor="bg-rose-500"
                            icon={AlertTriangle}
                            iconBg="bg-rose-50 text-rose-600"
                        />
                        {hasSpecial && (
                            <div className="sm:col-span-2 bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden">
                                <div className="w-[3px] shrink-0 bg-blue-500" />
                                <div className="p-3 flex-1 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-8 h-8 rounded-sm bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                            <Sparkles className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 truncate">Presensi Khusus</p>
                                            <p className="text-[10px] text-slate-400 truncate">Jadwal khusus aktif</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-4 gap-3 text-center">
                                        <div><p className="text-base font-bold font-mono text-blue-700 leading-none">{stats.sp_total ?? 0}</p><p className="text-[9px] text-slate-400 mt-1">TOTAL</p></div>
                                        <div><p className="text-base font-bold font-mono text-emerald-700 leading-none">{stats.sp_hadir ?? 0}</p><p className="text-[9px] text-slate-400 mt-1">HADIR</p></div>
                                        <div><p className="text-base font-bold font-mono text-slate-700 leading-none">{stats.sp_belum ?? 0}</p><p className="text-[9px] text-slate-400 mt-1">BELUM</p></div>
                                        <div><p className="text-base font-bold font-mono text-slate-700 leading-none">{stats.sp_keluar ?? 0}</p><p className="text-[9px] text-slate-400 mt-1">KELUAR</p></div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Pengumuman Sekolah */}
                    <div className={`${hasSpecial ? 'lg:col-span-4' : 'lg:col-span-5'} bg-white rounded-sm border border-slate-200/90 shadow-2xs flex flex-col justify-between p-4 gap-3`}>
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-sm bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                    <Megaphone className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 leading-none">
                                        INFORMASI PENTING
                                    </p>
                                    <h2 className="text-xs font-bold text-slate-900 truncate mt-0.5">
                                        PENGUMUMAN SEKOLAH
                                    </h2>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    aria-label="Sebelumnya"
                                    onClick={() => setAnnIndex((prev) => (prev - 1 + announcements.length) % announcements.length)}
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </Button>
                                <span className="text-[11px] font-mono font-semibold text-slate-600 px-1">
                                    {safeAnnIndex + 1}/{announcements.length}
                                </span>
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    aria-label="Berikutnya"
                                    onClick={() => setAnnIndex((prev) => (prev + 1) % announcements.length)}
                                >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 rounded-sm border border-slate-200/80 bg-slate-50/70 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <Badge tone="blue">{currentAnn.badge}</Badge>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500">
                                    <Calendar className="w-3 h-3" />
                                    {currentAnn.date_label}
                                </span>
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">
                                <strong className="text-slate-900 block">{currentAnn.title}</strong>
                                {currentAnn.description}
                            </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[10px] font-mono text-slate-400">
                            <span>Sumber: Kalender Akademik Sekolah</span>
                            <div className="w-16 h-1.5 rounded-full bg-amber-100 overflow-hidden shrink-0">
                                <div
                                    className="h-full bg-amber-500 transition-transform duration-200 origin-left"
                                    style={{ transform: `scaleX(${annProgress})` }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ================= BARIS 3: Status Waktu Aktif + 1 Kartu Timeline ================= */}
                {(() => {
                    const activeTimeline = (() => {
                        switch (cd.phaseKey) {
                            case 'HOLIDAY':
                                return {
                                    tone: 'slate',
                                    title: 'HARI LIBUR SEKOLAH',
                                    countText: 'Libur',
                                    items: [],
                                    mode: 'ontime',
                                    icon: Calendar,
                                    emptyText: `Tidak ada presensi reguler hari ini. Check-in dibuka ${schedule?.next_open_label || 'besok'}.`,
                                };
                            case 'PRE_CHECK_IN':
                                return {
                                    tone: 'slate',
                                    title: 'MENUNGGU CHECK IN DIBUKA',
                                    countText: `${(timelines.checked_in || []).length} Siswa`,
                                    items: timelines.checked_in || [],
                                    mode: 'ontime',
                                    icon: Clock,
                                    emptyText: `Gerbang check-in mulai dibuka pukul ${shortTime(schedule?.min_check_in || '06:30')} WIB.`,
                                };
                            case 'CHECK_IN_ON_TIME':
                                return {
                                    tone: 'emerald',
                                    title: 'CHECK IN • TEPAT WAKTU',
                                    countText: `${(timelines.tepat || []).length} Siswa`,
                                    items: timelines.tepat || [],
                                    mode: 'ontime',
                                    icon: CheckCircle2,
                                    emptyText: 'Menunggu siswa melakukan tap check-in tepat waktu.',
                                };
                            case 'CHECK_IN_TOLERANCE':
                                return {
                                    tone: 'blue',
                                    title: 'CHECK IN • MASA TOLERANSI',
                                    countText: `${(timelines.toleransi || []).length} Siswa`,
                                    items: timelines.toleransi || [],
                                    mode: 'tolerance',
                                    icon: Clock,
                                    emptyText: 'Belum ada siswa yang tap check-in pada masa toleransi.',
                                };
                            case 'CHECK_IN_LATE':
                                return {
                                    tone: 'amber',
                                    title: 'CHECK IN • TERLAMBAT',
                                    countText: `${(timelines.terlambat || []).length} Siswa`,
                                    items: timelines.terlambat || [],
                                    mode: 'late',
                                    icon: AlertTriangle,
                                    emptyText: 'Alhamdulillah, belum ada siswa yang tercatat terlambat.',
                                };
                            case 'WAIT_CHECK_OUT':
                                return {
                                    tone: 'blue',
                                    title: 'SISWA HADIR HARI INI',
                                    countText: `${stats.hadir ?? 0} Hadir${stats.auto ? ` • ${stats.auto} Otomatis` : ''}`,
                                    items: timelines.checked_in || [],
                                    mode: 'ontime',
                                    icon: UserCheck,
                                    emptyText: 'Belum ada siswa yang tercatat hadir hari ini.',
                                };
                            case 'CHECK_OUT': {
                                const outIds = new Set((timelines.checked_out || []).map((c) => c.id));
                                const combined = [
                                    ...(timelines.checked_out || []),
                                    ...(timelines.auto || []).filter((a) => !outIds.has(a.id)),
                                ];
                                return {
                                    tone: 'emerald',
                                    title: stats.auto ? 'SUDAH CHECK OUT & OTOMATIS' : 'SUDAH CHECK OUT',
                                    countText: `${stats.keluar ?? 0} Pulang${stats.auto ? ` • ${stats.auto} Otomatis` : ''}`,
                                    items: combined,
                                    mode: 'checkout',
                                    icon: LogOut,
                                    emptyText: 'Menunggu siswa melakukan tap check-out pulang.',
                                };
                            }
                            case 'COMPLETED':
                            default: {
                                const outIds = new Set((timelines.checked_out || []).map((c) => c.id));
                                const combined = [
                                    ...(timelines.checked_out || []),
                                    ...(timelines.auto || []).filter((a) => !outIds.has(a.id)),
                                ];
                                return {
                                    tone: 'emerald',
                                    title: 'PRESENSI SELESAI • SUDAH CHECK OUT',
                                    countText: `${stats.keluar ?? 0} Selesai${stats.auto ? ` • ${stats.auto} Otomatis` : ''}`,
                                    items: combined,
                                    mode: 'checkout',
                                    icon: CheckCircle2,
                                    emptyText: 'Sesi presensi hari ini telah selesai.',
                                };
                            }
                        }
                    })();

                    return (
                        <section className="space-y-3.5">
                            {/* Versi Bawah (Terpisah): Hanya 1 Status Waktu Aktif Saat Ini */}
                            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                                <div className={`h-[3px] w-full ${cdPalette.accent}`} />
                                <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className={`w-11 h-11 rounded-sm flex items-center justify-center shrink-0 ${cdPalette.iconBg}`}>
                                            <Timer className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                                                    {cd.title}
                                                </span>
                                                <Badge tone={cd.tone}>{cd.target}</Badge>
                                                <Badge tone="slate">{cd.badge}</Badge>
                                            </div>
                                            <p className="text-[11px] text-slate-500">{cd.timelineCaption}</p>
                                            {cd.nextLabel && (
                                                <p className="text-[10px] font-mono text-slate-400">
                                                    Berikutnya: {cd.nextLabel}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col md:items-end gap-1.5 shrink-0 min-w-[200px]">
                                        <p className={`text-2xl sm:text-3xl font-mono font-extrabold tracking-wider leading-none ${cdPalette.text}`}>
                                            {cd.hms}
                                        </p>
                                        <div className="w-full md:w-48 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                            <div
                                                className={`h-full transition-all duration-500 rounded-full ${cdPalette.bar}`}
                                                style={{ width: `${cd.progress ?? 0}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Hanya 1 Kartu Timeline Sesuai Status Waktu Saat Ini */}
                            {(() => {
                                const izinSakitCount = (timelines.izin_sakit || []).length;
                                const displayed = timelineView === 'izin_sakit'
                                    ? {
                                        tone: 'amber',
                                        title: 'PERIZINAN DISETUJUI (IZIN & SAKIT)',
                                        countText: `${stats.izin ?? 0} Izin • ${stats.sakit ?? 0} Sakit`,
                                        items: timelines.izin_sakit || [],
                                        mode: 'single',
                                        icon: FileText,
                                        emptyText: 'Belum ada perizinan disetujui yang berlaku hari ini.',
                                    }
                                    : activeTimeline;

                                return (
                                    <TimelineColumn
                                        tone={displayed.tone}
                                        title={displayed.title}
                                        countText={displayed.countText}
                                        items={displayed.items}
                                        mode={displayed.mode}
                                        icon={displayed.icon}
                                        emptyText={displayed.emptyText}
                                        headerActions={(
                                            <div className="inline-flex items-center rounded-sm border border-slate-200 bg-white p-0.5 text-[10px] font-semibold">
                                                <button
                                                    type="button"
                                                    onClick={() => setTimelineView('current')}
                                                    className={`px-2 py-0.5 rounded-sm transition-colors cursor-pointer ${
                                                        timelineView === 'current'
                                                            ? 'bg-emerald-700 text-white'
                                                            : 'text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    Status Waktu Ini
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setTimelineView('izin_sakit')}
                                                    className={`px-2 py-0.5 rounded-sm transition-colors cursor-pointer ${
                                                        timelineView === 'izin_sakit'
                                                            ? 'bg-amber-600 text-white'
                                                            : 'text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    Izin & Sakit ({izinSakitCount})
                                                </button>
                                            </div>
                                        )}
                                    />
                                );
                            })()}
                        </section>
                    );
                })()}
            </div>
        </>
    );
}
