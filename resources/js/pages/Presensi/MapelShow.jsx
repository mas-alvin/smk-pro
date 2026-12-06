import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    CalendarDays,
    CheckCircle2,
    Download,
    Edit3,
    FileSpreadsheet,
    FileText,
    Info,
    Plus,
    RefreshCw,
    RotateCcw,
    Settings,
    X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Textarea } from '../../components/ui';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { sanitizeCsvCell, useActionLock } from '../../utils/security';

const MEETING_SLOTS = Array.from({ length: 16 }, (_, idx) => ({
    num: idx + 1,
    label: `ke-${idx + 1}`,
    tag: idx + 1 === 8 ? 'PTS' : idx + 1 === 16 ? 'PAS' : null,
}));

const MARK_CYCLE = ['✓', 'I', 'S', 'A', '-'];

function renderMarkSymbol(mark) {
    if (mark === '✓') {
        return <span className="text-emerald-600 font-bold text-xs">✓</span>;
    }
    if (mark === 'I') {
        return <span className="inline-flex items-center justify-center w-5 h-5 rounded-sm bg-amber-50 text-amber-700 font-bold text-[10px] border border-amber-200">I</span>;
    }
    if (mark === 'S') {
        return <span className="inline-flex items-center justify-center w-5 h-5 rounded-sm bg-sky-50 text-sky-700 font-bold text-[10px] border border-sky-200">S</span>;
    }
    if (mark === 'A') {
        return <span className="inline-flex items-center justify-center w-5 h-5 rounded-sm bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">A</span>;
    }
    return <span className="text-slate-300 font-medium">-</span>;
}

export default function PresensiMapelShow({ code = 'PPLG-WEB', scheduleId = null }) {
    const resolvedScheduleId = scheduleId ?? (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('schedule_id') : null);
    const scheduleQuery = resolvedScheduleId ? `?schedule_id=${encodeURIComponent(resolvedScheduleId)}` : '';
    const { runLocked } = useActionLock();
    const [subjectInfo, setSubjectInfo] = useState({
        code,
        name: code,
        major: '-',
        cohort: '-',
        academicYear: '2026/2027 • Semester Ganjil',
        className: '-',
        room: '-',
        teacher: '-',
        dayTime: '-',
        jp: 2,
        scheduleId: null,
    });
    const [realizedMeetings, setRealizedMeetings] = useState([]);
    const [roster, setRoster] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showResetModal, setShowResetModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createForm, setCreateForm] = useState({
        meeting_number: 1,
        meeting_date: new Date().toISOString().slice(0, 10),
        journal_topic: '',
        learning_objective: '',
    });

    const fetchMatrix = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/matrix${scheduleQuery}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat matriks pertemuan.');
            const json = await res.json();
            if (json.subject_info) setSubjectInfo(json.subject_info);
            setRealizedMeetings(json.meetings || []);
            setRoster(json.roster || []);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat matriks pertemuan.');
        } finally {
            setIsLoading(false);
        }
    }, [code, scheduleQuery]);

    useEffect(() => {
        fetchMatrix();
    }, [fetchMatrix]);

    const realizedCount = realizedMeetings.length;
    const realizedPct = Math.round((realizedCount / 16) * 100);
    const realizedMap = useMemo(() => {
        const m = {};
        realizedMeetings.forEach((item) => {
            m[item.num] = item;
        });
        return m;
    }, [realizedMeetings]);

    const handleCycleCell = (studentIndex, meetingIndex) => {
        setRoster((prev) =>
            prev.map((stu, idx) => {
                if (idx !== studentIndex) return stu;
                const current = stu.marks[meetingIndex] || '-';
                const nextMark = MARK_CYCLE[(MARK_CYCLE.indexOf(current) + 1) % MARK_CYCLE.length];
                const nextMarks = [...stu.marks];
                nextMarks[meetingIndex] = nextMark;
                return { ...stu, marks: nextMarks };
            }),
        );
    };

    const handleClearStudentRow = (studentIndex) => {
        runLocked(() => {
            const targetName = roster[studentIndex]?.name;
            setRoster((prev) =>
                prev.map((stu, idx) => (idx === studentIndex ? { ...stu, marks: Array(16).fill('-') } : stu)),
            );
            toast.warning(`Seluruh tanda kehadiran pada baris ${targetName} dikosongkan.`);
        });
    };

    const handleCreateMeetingAndSync = (e) => {
        e.preventDefault();
        if (!subjectInfo.scheduleId) {
            toast.error('Jadwal mata pelajaran tidak ditemukan.');
            return;
        }
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/mapel/pertemuan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    schedule_id: subjectInfo.scheduleId,
                    meeting_number: Number(createForm.meeting_number),
                    meeting_date: createForm.meeting_date,
                    journal_topic: createForm.journal_topic,
                    learning_objective: createForm.learning_objective,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal membuka pertemuan.');
                return;
            }
            toast.success(json.message || 'Pertemuan dibuka & data tap gerbang disinkronkan.');
            setShowCreateModal(false);
            fetchMatrix();
        });
    };

    const handleResetAll = () => {
        runLocked(() => {
            setRoster((prev) => prev.map((stu) => ({ ...stu, marks: Array(16).fill('-') })));
            setShowResetModal(false);
            toast.warning(`Matriks tampilan ${subjectInfo.code} telah di-reset.`);
        });
    };

    const buildMatrixExportPayload = () => {
        const columns = [
            'No',
            'NISN',
            'Nama Siswa',
            ...MEETING_SLOTS.map((m) => `P${m.num}`),
            'Hadir',
            'Izin',
            'Sakit',
            'Alpa',
            'Total (%)',
        ];
        const rows = roster.map((stu, idx) => {
            const h = stu.marks.filter((x) => x === '✓').length;
            const i = stu.marks.filter((x) => x === 'I').length;
            const s = stu.marks.filter((x) => x === 'S').length;
            const a = stu.marks.filter((x) => x === 'A').length;
            const totalRecorded = h + i + s + a;
            const pct = totalRecorded > 0 ? Math.round((h / totalRecorded) * 100) : 0;
            return [idx + 1, stu.nisn, stu.name, ...stu.marks, h, i, s, a, `${pct}%`];
        });
        return {
            fileName: `matriks-${subjectInfo.code}`,
            title: `Matriks 16 RTM — ${subjectInfo.code} (${subjectInfo.className})`,
            columns,
            rows,
        };
    };

    const handleExportCsv = () => {
        const { columns, rows } = buildMatrixExportPayload();
        const csv = [columns, ...rows]
            .map((line) => line.map((cell) => sanitizeCsvCell(cell)).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `absensi-${subjectInfo.code}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast.success(`Matriks absensi ${subjectInfo.code} berhasil diekspor ke CSV.`);
    };

    const handleExportMatrixExcel = () => {
        exportGenericTableToExcel(buildMatrixExportPayload());
        toast.success(`Rekap matriks ${subjectInfo.code} berhasil diekspor ke Excel (.xls).`);
    };

    const handleExportMatrixPdf = () => {
        if (exportGenericTableToPdf(buildMatrixExportPayload())) {
            toast.info('Pratinjau PDF matriks 16 RTM siap dicetak / disimpan sebagai PDF.');
        } else {
            toast.error('Gagal membuka dialog cetak PDF.');
        }
    };

    return (
        <AppLayout
            title={`Absensi Mapel — ${subjectInfo.code}`}
            breadcrumb={[
                { label: 'Presensi Harian & Mapel', href: '/presensi/mapel' },
                { label: 'Absensi & Jurnal Mapel', href: '/presensi/mapel' },
                { label: subjectInfo.code },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/presensi/mapel"
                backTooltip="Kembali ke daftar mata pelajaran"
                title={`Absensi Kelas: ${subjectInfo.className} — (${subjectInfo.code})`}
                description="Matriks 16 Rencana Tatap Muka (RTM). Klik angka pertemuan di header tabel untuk membuka form jurnal, atau klik langsung sel kehadiran untuk mengoreksi."
            />

            {/* Top Reference Card: Left Info Table + Right Scrollable Meeting History */}
            <div className="bg-white rounded-sm border border-slate-200 shadow-2xs overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200 bg-slate-50/90 text-xs">
                    <div className="lg:col-span-8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 lg:border-r border-slate-200">
                        <div className="font-bold text-slate-900">
                            Absensi Kelas: {subjectInfo.className} - ({subjectInfo.code} - {subjectInfo.name})
                        </div>
                        <Badge tone="emerald" dot>
                            <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Terhubung ke Database
                            </span>
                        </Badge>
                    </div>
                    <div className="lg:col-span-4 px-4 py-2.5 flex items-center gap-2 font-bold text-slate-800 border-t lg:border-t-0 border-slate-200">
                        <span className="px-1.5 py-0.5 rounded-sm bg-emerald-600 text-white text-[10px] font-mono">
                            {realizedCount}
                        </span>
                        <span>Histori Tgl. Absen, klik untuk melihatnya!</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-8 p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs lg:border-r border-slate-200">
                        <div className="space-y-2">
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Jurusan</span>
                                <span className="col-span-8 font-semibold text-slate-800">: {subjectInfo.major}</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Thn. Akademik</span>
                                <span className="col-span-8 font-medium text-slate-700">: {subjectInfo.academicYear}</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Kelas / Ruang</span>
                                <div className="col-span-8 flex items-center gap-1.5 flex-wrap">
                                    <span>:</span>
                                    <span className="px-2 py-0.5 rounded-sm bg-sky-600 text-white font-bold text-[11px]">
                                        {subjectInfo.className}
                                    </span>
                                    <span className="text-slate-600 font-medium">/ {subjectInfo.room}</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Pengampu</span>
                                <span className="col-span-8 font-semibold text-slate-800">: {subjectInfo.teacher}</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Jumlah JP</span>
                                <span className="col-span-8 font-medium text-slate-700">: {subjectInfo.jp} JP / Pekan</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Peserta</span>
                                <span className="col-span-8 font-semibold text-slate-800">: {roster.length} siswa tercatat</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Hari / Jam</span>
                                <span className="col-span-8 font-medium text-slate-700">: {subjectInfo.dayTime}</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">RTM</span>
                                <span className="col-span-8 font-semibold text-slate-800">: 16 Pertemuan</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Realisasi</span>
                                <div className="col-span-8 flex items-center gap-1.5">
                                    <span>: {realizedCount} Pert. /</span>
                                    <span className={`px-1.5 py-0.5 rounded-sm text-white text-[10px] font-bold ${realizedPct >= 75 ? 'bg-emerald-600' : 'bg-amber-500'}`}>
                                        {realizedPct}%
                                    </span>
                                </div>
                            </div>
                            <div className="pt-1">
                                <div className="w-full h-5 bg-slate-100 border border-slate-200 rounded-sm overflow-hidden">
                                    <div
                                        className="h-full bg-sky-600 text-[10px] font-bold text-white flex items-center justify-center transition-all"
                                        style={{ width: `${Math.max(realizedPct, 8)}%` }}
                                    >
                                        ({realizedCount} TM) {realizedPct}%
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4 p-3 flex flex-col gap-2 bg-slate-50/40">
                        <div className="p-2.5 rounded-sm bg-sky-50 border border-sky-200/80 text-[11px] text-sky-900 flex items-start gap-2">
                            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                            <span>
                                Histori Absensi ini terhitung sebagai realisasi tatap muka Guru Pengampu pada mata pelajaran ini.
                            </span>
                        </div>

                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/70 border border-slate-200 rounded-sm bg-white text-xs">
                            {realizedMeetings.length === 0 ? (
                                <p className="p-3 text-center text-slate-400">Belum ada pertemuan terealisasi.</p>
                            ) : (
                                realizedMeetings.map((m) => (
                                    <div key={m.num} className="px-2.5 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                                        <Link
                                            href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${m.num}${scheduleQuery}`}
                                            className="inline-flex items-center gap-1.5 text-sky-700 hover:text-emerald-700 hover:underline font-medium truncate"
                                        >
                                            <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <span>ke-{m.num}. {m.fullDate} — {m.status}</span>
                                        </Link>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Action Strip Above Matrix Table */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">Keterangan Klik Sel:</span>
                    <span className="inline-flex items-center gap-1">{renderMarkSymbol('✓')} Hadir</span>
                    <span className="inline-flex items-center gap-1">{renderMarkSymbol('I')} Izin</span>
                    <span className="inline-flex items-center gap-1">{renderMarkSymbol('S')} Sakit</span>
                    <span className="inline-flex items-center gap-1">{renderMarkSymbol('A')} Alpa</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="soft-emerald" size="sm" leftIcon={FileSpreadsheet} onClick={handleExportMatrixExcel} className="border-emerald-300 text-emerald-700">
                        Ekspor Excel
                    </Button>
                    <Button variant="soft-rose" size="sm" leftIcon={FileText} onClick={handleExportMatrixPdf} className="border-rose-300 text-rose-700">
                        Ekspor PDF
                    </Button>
                    <Button variant="soft-blue" size="sm" leftIcon={Download} onClick={handleExportCsv} className="border-blue-300 text-blue-700">
                        Cetak / CSV
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={Edit3}
                        href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${Math.max(realizedCount, 1)}${scheduleQuery}`}
                    >
                        Edit Pertemuan (Ke-{Math.max(realizedCount, 1)})
                    </Button>
                    <Button variant="danger" size="sm" leftIcon={RotateCcw} onClick={() => setShowResetModal(true)}>
                        Reset Absensi
                    </Button>
                    <Button
                        variant="soft-emerald"
                        size="sm"
                        leftIcon={Plus}
                        onClick={() => {
                            setCreateForm({
                                meeting_number: Math.min(16, realizedCount + 1),
                                meeting_date: new Date().toISOString().slice(0, 10),
                                journal_topic: '',
                                learning_objective: '',
                            });
                            setShowCreateModal(true);
                        }}
                    >
                        Tarik Tap Gerbang (Pertemuan Baru)
                    </Button>
                </div>
            </div>

            {/* 16-RTM Matrix Table */}
            <div className="bg-white rounded-sm border border-slate-200 shadow-2xs overflow-x-auto">
                {isLoading ? (
                    <div className="p-6 space-y-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="h-8 animate-pulse rounded-sm bg-slate-100" />
                        ))}
                    </div>
                ) : (
                    <table className="w-full border-collapse text-[11px]">
                        <thead>
                            <tr className="bg-[#1e6091] text-white font-bold text-center">
                                <th rowSpan={2} className="px-2.5 py-2 border border-white/20 w-10">No.</th>
                                <th rowSpan={2} className="px-3 py-2 border border-white/20 text-left min-w-[105px]">NISN</th>
                                <th rowSpan={2} className="px-3 py-2 border border-white/20 text-left min-w-[210px]">Nama Siswa</th>
                                <th colSpan={16} className="px-2 py-1.5 border border-white/20 tracking-wide">
                                    16 Rencana Tatap Muka (RTM) — Klik Pertemuan untuk Isi Jurnal
                                </th>
                                <th colSpan={4} className="px-2 py-1.5 border border-white/20">Kehadiran</th>
                                <th rowSpan={2} className="px-2.5 py-2 border border-white/20 w-14">Total (%)</th>
                                <th rowSpan={2} className="px-2 py-2 border border-white/20 w-10">
                                    <Settings className="w-3.5 h-3.5 mx-auto" />
                                </th>
                            </tr>
                            <tr className="text-[10px] font-bold text-white text-center">
                                {MEETING_SLOTS.map((m) => {
                                    const saved = realizedMap[m.num];
                                    const bgCls = saved ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#2a6f97] hover:bg-[#1b4965]';
                                    return (
                                        <th key={m.num} className={`border border-white/25 p-0 min-w-[40px] ${bgCls}`}>
                                            <Link
                                                href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${m.num}${scheduleQuery}`}
                                                className="block px-1 py-1.5 text-white hover:underline"
                                                title={`Buka jurnal & absensi pertemuan ke-${m.num}`}
                                            >
                                                <div>{m.label}</div>
                                                <div className="text-[9px] opacity-90">{saved ? saved.shortDate : (m.tag || '-')}</div>
                                            </Link>
                                        </th>
                                    );
                                })}
                                <th className="bg-emerald-600 border border-white/25 px-1.5 py-2 w-9" title="Hadir">Hadir</th>
                                <th className="bg-amber-500 border border-white/25 px-1.5 py-2 w-9" title="Izin">Izin</th>
                                <th className="bg-sky-600 border border-white/25 px-1.5 py-2 w-9" title="Sakit">Sakit</th>
                                <th className="bg-rose-600 border border-white/25 px-1.5 py-2 w-9" title="Alpa">Alpa</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-slate-700">
                            {roster.length === 0 ? (
                                <tr>
                                    <td colSpan={25} className="p-6 text-center text-slate-400">
                                        Belum ada siswa terdaftar di rombel ini.
                                    </td>
                                </tr>
                            ) : (
                                roster.map((stu, rIdx) => {
                                    const h = stu.marks.filter((x) => x === '✓').length;
                                    const i = stu.marks.filter((x) => x === 'I').length;
                                    const s = stu.marks.filter((x) => x === 'S').length;
                                    const a = stu.marks.filter((x) => x === 'A').length;
                                    const recorded = h + i + s + a;
                                    const pct = recorded > 0 ? Math.round((h / recorded) * 100) : 0;

                                    return (
                                        <tr key={stu.person_id || stu.nisn} className={rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                                            <td className="px-2.5 py-2 border-r border-slate-200 text-center font-medium text-slate-500">{rIdx + 1}</td>
                                            <td className="px-3 py-2 border-r border-slate-200 font-mono text-slate-600">{stu.nisn}</td>
                                            <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-900">{stu.name}</td>

                                            {stu.marks.map((mark, mIdx) => (
                                                <td key={`${stu.person_id}-${mIdx}`} className="border-r border-slate-200 p-0 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCycleCell(rIdx, mIdx)}
                                                        title={`Klik untuk ubah status pertemuan ke-${mIdx + 1}`}
                                                        className="w-full h-8 flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
                                                    >
                                                        {renderMarkSymbol(mark)}
                                                    </button>
                                                </td>
                                            ))}

                                            <td className="bg-emerald-600 text-white font-bold text-center border-r border-white/20">{h}</td>
                                            <td className="bg-amber-500 text-white font-bold text-center border-r border-white/20">{i}</td>
                                            <td className="bg-sky-600 text-white font-bold text-center border-r border-white/20">{s}</td>
                                            <td className="bg-rose-600 text-white font-bold text-center border-r border-slate-200">{a}</td>
                                            <td className="px-2 py-2 text-center font-bold text-slate-800 border-r border-slate-200">{pct}</td>
                                            <td className="px-2 py-2 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleClearStudentRow(rIdx)}
                                                    title={`Kosongkan baris ${stu.name}`}
                                                    className="w-5 h-5 rounded-sm bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <Modal open={showResetModal} onClose={() => setShowResetModal(false)} title="Reset Seluruh Matriks Absensi?" maxWidth="max-w-md">
                <div className="space-y-3 text-xs">
                    <p className="text-slate-600">
                        Tindakan ini akan mengosongkan tampilan matriks pada <strong>{subjectInfo.code}</strong> saat ini.
                    </p>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowResetModal(false)}>Batal</Button>
                        <Button variant="danger" size="sm" onClick={handleResetAll}>Ya, Reset Matriks</Button>
                    </div>
                </div>
            </Modal>

            <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Buka Pertemuan Baru & Tarik Tap Gerbang" maxWidth="max-w-md">
                <form onSubmit={handleCreateMeetingAndSync} className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="Pertemuan Ke-" type="number" min="1" max="16" required value={createForm.meeting_number} onChange={(e) => setCreateForm((f) => ({ ...f, meeting_number: e.target.value }))} />
                        <Input label="Tanggal" type="date" required value={createForm.meeting_date} onChange={(e) => setCreateForm((f) => ({ ...f, meeting_date: e.target.value }))} />
                    </div>
                    <Textarea label="Pokok Bahasan / Materi" rows={3} required value={createForm.journal_topic} onChange={(e) => setCreateForm((f) => ({ ...f, journal_topic: e.target.value }))} />
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" leftIcon={RefreshCw}>Buka &amp; Sinkronkan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
