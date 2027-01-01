import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    AlertTriangle, Calendar, ChevronLeft, ChevronRight, Clock, FileText, Info, LogIn, LogOut,
    Megaphone, Radio, ScanLine, ShieldCheck, Timer, UserCheck, Users, UserX,
} from 'lucide-react';
import { createTapQueue, sendGateTap } from '../../utils/tapQueue';
import '../../../css/scan-timeline.css';

function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function getInitials(name) {
    return String(name || 'S').trim().charAt(0).toUpperCase();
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

    if (minOut ? now < minOut : maxIn && now <= maxIn) {
        const startLate = hasTolerance ? tolEnd : onTimeEnd;
        const startLateStr = hasTolerance ? tolEndStr : onTimeEndStr;
        const end = minOut || maxIn;
        return {
            phaseKey: 'CHECK_IN_LATE',
            tone: 'amber',
            title: 'CHECK IN TERLAMBAT',
            target: `${shortTime(startLateStr)} – ${shortTime(minOutStr)}`,
            hms: formatDiffHMS(end - now),
            progress: computePhaseProgress(startLate, end, now),
            note: `Tap masuk lewat pukul ${shortTime(startLateStr)} tercatat Terlambat. Masih diterima sampai check-out dibuka pukul ${shortTime(minOutStr)} WIB.`,
            nextLabel: `Waktu Check-Out (${shortTime(minOutStr)}–${shortTime(maxOutStr)})`,
            timelineCaption: 'Status saat ini: Check-In Terlambat — menampilkan siswa yang tap terlambat.',
            badge: 'TERLAMBAT',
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

const CD_TONES = { emerald: 'ok', blue: 'info', amber: 'warn', rose: 'closed', slate: 'idle' };

function Num({ value }) {
    // key = value supaya animasi "bump" diputar ulang saat angka berubah
    return <div key={value} className="num bump">{value ?? 0}</div>;
}

function VsStat({ variant, icon: Icon, left, right }) {
    const side = ([tag, tone, value, caption]) => (
        <div className="side">
            <span className={`tag tag-${tone}`}>{tag}</span>
            <Num value={value} />
            <div className="cap">{caption}</div>
        </div>
    );

    return (
        <div className={`sc-stat sc-vs ${variant}`}>
            {side(left)}
            <span className="sc-bubble"><Icon size={26} /></span>
            {side(right)}
        </div>
    );
}

function Item({ item, type, index, isNew }) {
    const isLate = item.status === 'LATE';
    const isAlpa = type === 'alpa';

    return (
        <div className={`sc-li${isNew ? ' is-new' : ''}`} style={{ '--i': Math.min(index, 8) }}>
            <span className="sc-av">{getInitials(item.name)}</span>
            <div className="sc-li-main">
                <div className="sc-li-name">{item.name}</div>
                <div className="sc-li-sub">{[item.class_name, item.period].filter(Boolean).join(' · ')}</div>
            </div>
            {isAlpa || type === 'izin' || item.is_auto ? (
                <div className="sc-li-note">
                    <b className={isAlpa ? 't-late' : item.is_auto ? 't-ok' : 't-warn'}>
                        {isAlpa ? 'ALPA' : item.badge || 'IZIN'}
                    </b>
                    <span>{(item.is_auto ? item.activity : item.notes) || (isAlpa ? 'Tidak melakukan presensi' : 'Perizinan disetujui')}</span>
                </div>
            ) : (
                <div className="sc-times">
                    <span className={isLate ? 't-late' : 't-ok'}><LogIn size={13} />{item.check_in || '--:--:--'}</span>
                    <span className={item.check_out ? 't-ok' : 't-none'}><LogOut size={13} />{item.check_out || '--:--:--'}</span>
                </div>
            )}
        </div>
    );
}

/** Kartu timeline. Jika data >= 5 (dan autoScroll aktif), daftar bergulir otomatis tanpa putus. */
function TimelineCard({ color, title, items, type, emoji, emptyText, autoScroll = true }) {
    const bodyRef = useRef(null);
    const setRef = useRef(null);
    const seenRef = useRef(null);
    const [size, setSize] = useState({ min: 0, dur: 30 });
    const marquee = autoScroll && items.length >= 5;

    const keys = items.map((item) => `${item.id}-${item.check_in}-${item.check_out}`);
    const fresh = new Set(seenRef.current ? keys.filter((k) => !seenRef.current.has(k)) : []);

    useEffect(() => {
        seenRef.current = new Set(keys);
    });

    useLayoutEffect(() => {
        if (!marquee || !bodyRef.current || !setRef.current) return undefined;
        const measure = () => {
            const min = bodyRef.current.clientHeight;
            const height = Math.max(setRef.current.scrollHeight, min);
            setSize({ min, dur: Math.max(12, Math.round(height / 32)) });
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [marquee, items.length]);

    const list = (copy) => (
        <div
            className="sc-marq-set"
            ref={copy ? undefined : setRef}
            style={marquee ? { minHeight: size.min } : undefined}
            aria-hidden={copy || undefined}
        >
            {items.map((item, i) => (
                <Item key={item.id} item={item} type={type} index={i} isNew={fresh.has(keys[i])} />
            ))}
        </div>
    );

    return (
        <div className={`sc-card sc-tl ${color}`}>
            <div className="sc-tl-head">
                <span className="bubble"><Megaphone size={28} /></span>
                <div>
                    <small><i /> TIMELINE</small>
                    <h2>{title}</h2>
                </div>
            </div>
            {items.length === 0 ? (
                <div className="sc-tl-body">
                    <div className="emo">{emoji}</div>
                    <p>{emptyText}</p>
                </div>
            ) : (
                <div ref={bodyRef} className={`sc-tl-body has-list${marquee ? ' is-marquee' : ''}`}>
                    <div className={marquee ? 'sc-marq' : undefined} style={{ width: '100%', '--dur': `${size.dur}s` }}>
                        {list(false)}
                        {marquee && list(true)}
                    </div>
                </div>
            )}
        </div>
    );
}

const GRID_SIZE = 16;
const STATUS_LABEL = { processing: 'Diproses', ok: 'Berhasil', rejected: 'Ditolak', failed: 'Gagal kirim' };
const STATUS_MARK = { processing: '…', ok: '✓', rejected: '✕', failed: '!' };

function Avatar({ person }) {
    return (
        <>
            {person?.full_name ? getInitials(person.full_name) : '?'}
            {person?.photo_url && (
                <img key={person.photo_url} src={person.photo_url} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            )}
        </>
    );
}

/** Grid 4x4 tap terbaru: antrean di perangkat ini digabung dengan log tap dari server. */
function TapGrid({ taps }) {
    return (
        <div className="sc-card sc-tl violet sc-taps">
            <div className="sc-tl-head">
                <span className="bubble"><Megaphone size={28} /></span>
                <div>
                    <small><i /> TIMELINE</small>
                    <h2>{GRID_SIZE} TERBARU</h2>
                </div>
            </div>
            {taps.length === 0 ? (
                <div className="sc-tl-body">
                    <div className="emo">✨</div>
                    <p>Bismillah, menunggu tap kartu pertama hari ini.</p>
                </div>
            ) : (
                <ul className="sc-grid">
                    {taps.map((tap) => {
                        const name = tap.person?.short_name
                            || (tap.status === 'processing' ? 'Diproses' : tap.status === 'failed' ? 'Tap ulang' : 'Tak dikenal');
                        const detail = [tap.person?.full_name || `UID ${tap.uid}`, STATUS_LABEL[tap.status], tap.message].filter(Boolean).join(' · ');

                        return (
                            <li key={tap.key} className={`sc-tap is-${tap.status}`} title={detail} aria-label={detail}>
                                <span className="sc-tap-face">
                                    <span className="sc-tap-av"><Avatar person={tap.person} /></span>
                                    <i>{STATUS_MARK[tap.status]}</i>
                                </span>
                                <span className="sc-tap-name">{name}</span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

function toScanResult(tap) {
    const base = {
        key: `${tap.id}-${tap.status}`,
        person: tap.person,
        name: tap.person?.full_name || 'Kartu dipindai',
        meta: [tap.person?.class_name, `UID ${tap.uid}`].filter(Boolean).join(' • '),
        checkIn: tap.attendance?.first_check_in_at || '--:--:--',
        checkOut: tap.attendance?.last_check_out_at || '--:--:--',
        message: tap.message,
    };
    const dir = tap.eventType === 'CHECK_OUT' ? 'KELUAR' : 'MASUK';

    if (tap.status === 'processing') return { ...base, tone: 'info', badge: `${dir} • DIPROSES`, message: 'Menunggu jawaban server…' };
    if (tap.status === 'rejected') return { ...base, tone: 'bad', badge: 'DITOLAK' };
    if (tap.status === 'failed') return { ...base, tone: 'bad', badge: 'GAGAL KIRIM' };

    const late = tap.eventType === 'CHECK_IN' && tap.attendance?.attendance_status === 'LATE';
    return { ...base, tone: late ? 'warn' : 'ok', badge: `BERHASIL • ${dir}${late ? ' • TERLAMBAT' : ''}` };
}

export default function PresensiTimeline({ initialData }) {
    const [data, setData] = useState(initialData || {});
    const [now, setNow] = useState(() => (initialData?.server_time ? new Date(initialData.server_time) : new Date()));
    const [syncState, setSyncState] = useState('online');
    const [isFullscreen, setIsFullscreen] = useState(false);

    const [tapMode, setTapMode] = useState('AUTO');
    const [uidInput, setUidInput] = useState('');
    const [taps, setTaps] = useState([]);

    const [annIndex, setAnnIndex] = useState(0);
    const [annProgress, setAnnProgress] = useState(0);

    const serverOffsetRef = useRef(
        initialData?.server_time ? new Date(initialData.server_time).getTime() - Date.now() : 0,
    );
    const pageRef = useRef(null);
    const rfidInputRef = useRef(null);
    const refreshRef = useRef({ timer: null, busy: false, again: false });
    const queueRef = useRef(null);

    const school = data.school || { name: 'SMK PRO', address: 'Sistem Presensi Digital Terpadu' };
    const schedule = data.schedule || {};
    const stats = data.stats || {};
    const timelines = data.timelines || { alpa: [], izin_sakit: [], tepat: [], toleransi: [], terlambat: [], checked_in: [], checked_out: [] };
    const announcements = useMemo(() => (Array.isArray(data.announcements) ? data.announcements : []), [data.announcements]);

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
        const onKeyDown = (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
            focusScanner();
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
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

    // Banyak tap beruntun cukup memicu satu refresh, dan respons lama tidak bisa menimpa yang baru
    const requestRefresh = useCallback(() => {
        const state = refreshRef.current;
        if (state.busy) {
            state.again = true;
            return;
        }
        if (state.timer) return;
        state.timer = setTimeout(async () => {
            state.timer = null;
            state.busy = true;
            await fetchTimelineData();
            state.busy = false;
            if (state.again) {
                state.again = false;
                requestRefresh();
            }
        }, 800);
    }, [fetchTimelineData]);

    useEffect(() => {
        const poller = setInterval(requestRefresh, 10000);
        return () => clearInterval(poller);
    }, [requestRefresh]);

    if (!queueRef.current) {
        queueRef.current = createTapQueue({
            concurrency: 5,
            keep: GRID_SIZE,
            onChange: setTaps,
            send: async (job) => {
                const result = await sendGateTap(job);
                if (result.status !== 'failed') requestRefresh();
                return result;
            },
        });
    }

    const pendingCount = taps.filter((tap) => tap.status === 'processing').length;

    useEffect(() => {
        if (!pendingCount) return undefined;
        const warn = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [pendingCount]);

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

    const safeAnnIndex = announcements.length ? annIndex % announcements.length : 0;
    const currentAnn = announcements[safeAnnIndex] || {
        badge: 'NOT FOUND',
        date_label: formatIndoDate(now),
        description: 'Belum ada pengumuman baru yang diterbitkan oleh pihak sekolah.',
    };

    const resolveEffectiveEventType = () => {
        if (tapMode !== 'AUTO') return tapMode;
        const minOut = parseTodayTime(schedule?.min_check_out || '15:00:00', now);
        if (minOut && now >= minOut) return 'CHECK_OUT';
        return 'CHECK_IN';
    };

    const handleTapSubmit = (e) => {
        e.preventDefault();
        // Baca langsung dari DOM dan kosongkan seketika, supaya siap untuk tap berikutnya
        const input = rfidInputRef.current;
        const uid = input.value.trim();
        input.value = '';
        if (!uid) return;

        queueRef.current.push({ uid, eventType: resolveEffectiveEventType(), at: Date.now() + serverOffsetRef.current });
        focusScanner();
    };

    const cd = computeCountdown(now, schedule);
    
    const clockStr = formatWibClock(now);
    const dateStr = formatIndoDate(now);

    const cycleTapMode = () => {
        setTapMode((prev) => (prev === 'AUTO' ? 'CHECK_IN' : prev === 'CHECK_IN' ? 'CHECK_OUT' : 'AUTO'));
        focusScanner();
    };

    const closed = cd.phaseKey === 'COMPLETED' || cd.phaseKey === 'HOLIDAY';
    const [hh, mm, ss] = closed ? ['--', '--', '--'] : cd.hms.split(':');
    const specialTitle = schedule.special_event?.title;
    const effectiveType = resolveEffectiveEventType();

    const withPeriod = (list) => (list || []).map((item) => ({ ...item, period: data.period }));
    const alpa = withPeriod(timelines.alpa);
    const izin = withPeriod(timelines.izin_sakit);
    const tepat = withPeriod([...(timelines.tepat || []), ...(timelines.toleransi || [])]);
    const late = withPeriod(timelines.terlambat);

    const localEventIds = new Set(taps.map((tap) => tap.eventId).filter(Boolean));
    const gridTaps = [
        ...taps.map((tap) => ({ ...tap, key: tap.id })),
        ...(timelines.recent || [])
            .filter((row) => !localEventIds.has(row.event_id))
            .map((row) => ({
                key: `ev-${row.event_id}`,
                at: new Date(row.event_time).getTime(),
                status: row.status,
                message: row.message,
                person: row.person,
            })),
    ].sort((a, b) => b.at - a.at).slice(0, GRID_SIZE);

    const latest = taps[0];
    const scanResult = latest && (latest.status === 'processing' || Date.now() - latest.doneAt < 6000)
        ? toScanResult(latest)
        : null;

    const moveAnn = (step) => {
        if (announcements.length) setAnnIndex((i) => (i + step + announcements.length) % announcements.length);
    };

    return (
        <>
            <Head title={`Stand Absen - ${school.name}`} />

            <div
                ref={pageRef}
                className="scan-page"
                onClick={(e) => {
                    if (!e.target.closest('button, a')) focusScanner();
                }}
            >
                <div className="scan-wrap">
                    <header className="sc-head">
                        <div className="sc-brand">
                            <a className="sc-logo-link" href="/admin/dashboard" title="Kembali ke Dashboard Admin">
                                <img className="sc-logo" src="/images/logo-almujtama.png" alt={`Logo ${school.name}`} />
                            </a>
                            <div>
                                <h1 className="sc-title">DASHBOARD {String(school.name).toUpperCase()}</h1>
                                <p className="sc-sub">{school.address}</p>
                            </div>
                        </div>
                        <div className="sc-head-right">
                            <button type="button" className="sc-fs" onClick={toggleFullscreen}>
                                {isFullscreen ? 'KELUAR' : 'FULLSCREEN'}
                            </button>
                            <div className="sc-date">
                                <strong>{dateStr}</strong>
                                <span className={`sc-online${syncState === 'online' ? '' : ` ${syncState}`}`}>
                                    <i />
                                    <span>{syncState === 'off' ? 'Server Offline' : 'System Online'}</span>
                                </span>
                            </div>
                            <div className="sc-clock">{clockStr}</div>
                        </div>
                    </header>

                    <section className="sc-row sc-row-top">
                        <form className="sc-card sc-scan" onSubmit={handleTapSubmit}>
                            <div className="sc-chip">
                                <span className="ico"><Radio size={20} /></span>
                                RFID Card Scanner
                            </div>
                            <div className="sc-input-wrap">
                                <input
                                    ref={rfidInputRef}
                                    id="rfid"
                                    name="rfid"
                                    type="text"
                                    className="sc-input"
                                    placeholder="[ TAP KARTU ANDA ]"
                                    autoComplete="off"
                                    autoFocus
                                />
                                <ScanLine className="sc-input-ico" size={30} />
                            </div>
                            <button type="button" className="sc-ready" onClick={cycleTapMode} title="Klik untuk ubah mode scan">
                                <i />
                                {tapMode === 'AUTO' ? 'READER READY & ACTIVE' : `MODE ${tapMode === 'CHECK_IN' ? 'MASUK' : 'PULANG'}`}
                                {pendingCount > 0 && ` (${pendingCount} diproses)`}
                            </button>
                        </form>

                        {scanResult ? (
                            <div
                                key={scanResult.key}
                                className={`sc-card sc-wait is-result tone-${scanResult.tone}`}
                                aria-live="polite"
                            >
                                <div className="sc-res">
                                    <div className="sc-res-top">
                                        <span className="sc-av"><Avatar person={scanResult.person} /></span>
                                        <div className="sc-res-id">
                                            <div className="sc-res-name">{scanResult.name}</div>
                                            <div className="sc-res-class">{scanResult.meta}</div>
                                        </div>
                                    </div>
                                    <span className="sc-res-badge">{scanResult.badge}</span>
                                    <div className="sc-res-times">
                                        <div><b>MASUK</b>{scanResult.checkIn}</div>
                                        <div><b>KELUAR</b>{scanResult.checkOut}</div>
                                    </div>
                                    <div className="sc-res-msg">{scanResult.message}</div>
                                </div>
                            </div>
                        ) : (
                            <div className="sc-card sc-wait">
                                <span className="big"><Clock size={28} /></span>
                                <h3>MENUNGGU SCAN KARTU</h3>
                                <p>Hasil absensi siswa akan muncul di sini secara real-time.</p>
                            </div>
                        )}

                        <div className="sc-card sc-out" data-tone={closed ? 'idle' : CD_TONES[cd.tone]}>
                            <div className="sc-out-top">
                                <div className="sc-chip">
                                    <span className="ico"><Timer size={20} /></span>
                                    {cd.phaseKey === 'COMPLETED' ? 'PRESENSI TELAH DITUTUP' : cd.title}
                                </div>
                                <span className="sc-target">{closed ? 'Target: --:--:--' : cd.target}</span>
                            </div>
                            <div className="sc-count">
                                <span className="u">{hh}</span><span className="sep">:</span>
                                <span className="u">{mm}</span><span className="sep">:</span>
                                <span className="u">{ss}</span>
                            </div>
                            <p className="sc-out-note">
                                {cd.phaseKey === 'COMPLETED'
                                    ? 'Presensi hari ini telah berakhir. Silahkan datang kembali di hari berikutnya.'
                                    : `${specialTitle ? `${specialTitle} — ` : ''}${cd.note}`}
                            </p>
                            <span className="sc-water">{closed ? (cd.phaseKey === 'HOLIDAY' ? 'LIBUR' : 'SELESAI') : /OUT/.test(cd.phaseKey) ? 'OUT' : 'IN'}</span>
                        </div>
                    </section>

                    <section className="sc-row sc-row-mid">
                        <div className="sc-stats">
                            <VsStat variant="n" icon={Users} left={['SISWA', 'neu', stats.total, 'Total Siswa']} right={['ALPA', 'out', stats.alpa, 'Total Alpa']} />
                            <VsStat variant="n" icon={FileText} left={['IZIN', 'izn', stats.izin, 'Total Izin']} right={['SAKIT', 'skt', stats.sakit, 'Total Sakit']} />
                            <VsStat variant="g" icon={UserCheck} left={['IN', 'in', stats.hadir, 'Telah Hadir']} right={['OUT', 'out', stats.keluar, 'Telah Keluar']} />
                            <VsStat variant="n" icon={UserX} left={['IN', 'in', stats.belum_hadir, 'Belum Hadir']} right={['OUT', 'out', stats.belum_keluar, 'Belum Keluar']} />
                            <VsStat variant="g" icon={ShieldCheck} left={['IN', 'in', stats.tepat_in, 'Tepat Waktu']} right={['OUT', 'out', stats.tepat_out, 'Tepat Waktu']} />
                            <VsStat variant="r" icon={AlertTriangle} left={['IN', 'in', stats.terlambat, 'Terlambat']} right={['OUT', 'out', stats.lebih_awal, 'Lebih Awal']} />
                        </div>

                        <div className="sc-card sc-ann">
                            <div className="sc-ann-head">
                                <div className="sc-ann-title">
                                    <span className="bubble"><Megaphone size={28} /></span>
                                    <div>
                                        <small>INFORMASI PENTING</small>
                                        <h2>PENGUMUMAN SEKOLAH</h2>
                                    </div>
                                </div>
                                <div className="sc-pager">
                                    <button type="button" aria-label="Sebelumnya" onClick={() => moveAnn(-1)}><ChevronLeft size={18} /></button>
                                    <span>{announcements.length ? safeAnnIndex + 1 : 0}/{announcements.length}</span>
                                    <button type="button" aria-label="Berikutnya" onClick={() => moveAnn(1)}><ChevronRight size={18} /></button>
                                </div>
                            </div>
                            <div className="sc-ann-box">
                                <div className="sc-ann-meta">
                                    <span className="sc-badge">{currentAnn.badge}</span>
                                    <span className="sc-ann-date"><Calendar size={16} />{currentAnn.date_label}</span>
                                </div>
                                <p className="sc-ann-text" id="ann-text">
                                    {currentAnn.title && <><strong>{currentAnn.title}</strong><br /></>}
                                    {currentAnn.description}
                                </p>
                            </div>
                            <div className="sc-ann-foot">
                                <span><Info size={16} />Informasi sekolah terkait kalender akademik.</span>
                                <i><b style={{ transform: `scaleX(${annProgress})` }} /></i>
                            </div>
                        </div>
                    </section>

                    <section className="sc-row sc-row-bot">
                        <TapGrid taps={gridTaps} />
                        <TimelineCard color="red" title={`ALPA (${alpa.length})`} items={alpa} type="alpa" emoji="🤲" emptyText="Alhamdulillah, belum ada siswa yang tercatat alpa hari ini." />
                        <TimelineCard color="blue" title={`IZIN (${stats.izin ?? 0}) & SAKIT (${stats.sakit ?? 0})`} items={izin} type="izin" emoji="🌿" emptyText="Belum ada siswa yang izin atau sakit hari ini. Semoga semuanya sehat dan semangat." />
                        <TimelineCard color="green" title={`TEPAT WAKTU (${tepat.length})`} items={tepat} type="tepat" emoji="✨" emptyText="Bismillah, bersiap menyambut kedatangan siswa-siswi hebat hari ini." />
                        <TimelineCard color="amber" title={`TERLAMBAT (${late.length})`} items={late} type="late" emoji="🤲" emptyText="Bismillah, semoga barokah waktunya dan kita berharap tidak ada siswa yang terlambat hari ini." />
                    </section>
                </div>
            </div>
        </>
    );
}