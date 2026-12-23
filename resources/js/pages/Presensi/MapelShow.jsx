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
    Search,
    Settings,
    Tag,
    X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { sanitizeCsvCell, useActionLock } from '../../utils/security';
import { usePermission } from '../../hooks/usePermission';
import { getLabelTemplate, LABEL_TEMPLATE_OPTIONS } from '../../utils/journalLabelTemplates';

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
    const { can } = usePermission();
    const canManageMeetings = can('presensi.mapel.manage_meetings');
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
        totalMeetings: 16,
        utsMeetingNumber: 8,
        uasMeetingNumber: 16,
        scheduleId: null,
    });
    const [realizedMeetings, setRealizedMeetings] = useState([]);
    const [scheduledMeetings, setScheduledMeetings] = useState([]);
    const [roster, setRoster] = useState([]);
    const [availableLabels, setAvailableLabels] = useState([]);
    const [labelMonitoring, setLabelMonitoring] = useState({ summary_by_label: [], students: [] });
    const [labelSearch, setLabelSearch] = useState('');
    const [selectedLabelFilter, setSelectedLabelFilter] = useState('all');
    const [isLoading, setIsLoading] = useState(true);
    const [showResetModal, setShowResetModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showConfigModal, setShowConfigModal] = useState(false);
    const [configForm, setConfigForm] = useState({
        total_meetings: 16,
        uts_meeting_number: 8,
        uas_meeting_number: 16,
    });
    const [createForm, setCreateForm] = useState({
        meeting_number: 1,
        meeting_date: new Date().toISOString().slice(0, 10),
        journal_topic: '',
        learning_objective: '',
        teacher_status: 'HADIR',
        substitute_teacher_name: '',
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
            setScheduledMeetings(json.scheduled_meetings || []);
            setRoster(json.roster || []);
            setAvailableLabels(json.available_labels || []);
            setLabelMonitoring(json.label_monitoring || { summary_by_label: [], students: [] });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat matriks pertemuan.');
        } finally {
            setIsLoading(false);
        }
    }, [code, scheduleQuery]);

    const filteredMonitoredStudents = useMemo(() => {
        const keyword = labelSearch.trim().toLowerCase();
        return (labelMonitoring.students || []).filter((st) => {
            const matchesKeyword =
                !keyword ||
                (st.name || '').toLowerCase().includes(keyword) ||
                (st.nisn || '').toLowerCase().includes(keyword);
            if (!matchesKeyword) return false;
            if (selectedLabelFilter === 'all') return true;
            return (st.labels_summary || []).some((ls) => String(ls.id) === String(selectedLabelFilter));
        });
    }, [labelMonitoring.students, labelSearch, selectedLabelFilter]);

    useEffect(() => {
        fetchMatrix();
    }, [fetchMatrix]);

    const totalMeetingsCount = Math.max(1, Math.min(40, Number(subjectInfo.totalMeetings || 16)));
    const meetingSlots = useMemo(
        () =>
            Array.from({ length: totalMeetingsCount }, (_, idx) => {
                const num = idx + 1;
                const tag =
                    num === Number(subjectInfo.utsMeetingNumber)
                        ? 'UTS'
                        : num === Number(subjectInfo.uasMeetingNumber)
                          ? 'UAS'
                          : null;
                return { num, label: `ke-${num}`, tag };
            }),
        [totalMeetingsCount, subjectInfo.utsMeetingNumber, subjectInfo.uasMeetingNumber],
    );

    const realizedCount = realizedMeetings.length;
    const realizedPct = Math.round((realizedCount / totalMeetingsCount) * 100);
    const realizedMap = useMemo(() => {
        const m = {};
        realizedMeetings.forEach((item) => {
            m[item.num] = item;
        });
        return m;
    }, [realizedMeetings]);

    const scheduledMap = useMemo(() => {
        const m = {};
        scheduledMeetings.forEach((item) => {
            m[item.num] = item;
        });
        return m;
    }, [scheduledMeetings]);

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
                    teacher_status: createForm.teacher_status,
                    substitute_teacher_name: createForm.teacher_status === 'DIGANTIKAN' ? createForm.substitute_teacher_name : null,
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

    const handleSaveMeetingConfig = (e) => {
        e.preventDefault();
        if (!subjectInfo.scheduleId) {
            toast.error('Jadwal mata pelajaran tidak ditemukan.');
            return;
        }
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/mapel/jadwal/${subjectInfo.scheduleId}/konfigurasi-pertemuan`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    total_meetings: Number(configForm.total_meetings),
                    uts_meeting_number: configForm.uts_meeting_number ? Number(configForm.uts_meeting_number) : null,
                    uas_meeting_number: configForm.uas_meeting_number ? Number(configForm.uas_meeting_number) : null,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan konfigurasi pertemuan.');
                return;
            }
            toast.success(json.message || 'Konfigurasi pertemuan & UTS/UAS berhasil disimpan.');
            setShowConfigModal(false);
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
            ...meetingSlots.map((m) => `P${m.num}`),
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
                            <div className="pt-1.5">
                                <div
                                    className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"
                                    title={`Realisasi ${realizedCount} dari 16 Pertemuan (${realizedPct}%)`}
                                >
                                    <div
                                        className={`h-full transition-all duration-500 rounded-full ${realizedPct >= 75 ? 'bg-emerald-600' : 'bg-sky-600'}`}
                                        style={{ width: `${realizedCount > 0 ? Math.max(realizedPct, 4) : 0}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4 p-3 flex flex-col gap-2 bg-slate-50/40">
                        <div className="p-2.5 rounded-sm bg-sky-50 border border-sky-200/80 text-[11px] text-sky-200/80 flex items-start gap-2">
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
                    {canManageMeetings && (
                        <>
                            <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={Settings}
                                onClick={() => {
                                    setConfigForm({
                                        total_meetings: totalMeetingsCount,
                                        uts_meeting_number: subjectInfo.utsMeetingNumber || '',
                                        uas_meeting_number: subjectInfo.uasMeetingNumber || '',
                                    });
                                    setShowConfigModal(true);
                                }}
                            >
                                Atur Pertemuan &amp; UTS/UAS
                            </Button>
                            <Button
                                variant="soft-emerald"
                                size="sm"
                                leftIcon={Plus}
                                onClick={() => {
                                    const nextNum = Math.min(totalMeetingsCount, realizedCount + 1);
                                    setCreateForm({
                                        meeting_number: nextNum,
                                        meeting_date: scheduledMap[nextNum]?.isoDate || new Date().toISOString().slice(0, 10),
                                        journal_topic: '',
                                        learning_objective: '',
                                        teacher_status: 'HADIR',
                                        substitute_teacher_name: '',
                                    });
                                    setShowCreateModal(true);
                                }}
                            >
                                + Buka Pertemuan
                            </Button>
                        </>
                    )}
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
                                <th colSpan={totalMeetingsCount} className="px-2 py-1.5 border border-white/20 tracking-wide">
                                    {totalMeetingsCount} Rencana Tatap Muka (RTM) — Klik Pertemuan untuk Isi Jurnal
                                </th>
                                <th colSpan={4} className="px-2 py-1.5 border border-white/20">Kehadiran</th>
                                <th rowSpan={2} className="px-2.5 py-2 border border-white/20 w-14">Total (%)</th>
                                <th rowSpan={2} className="px-2 py-2 border border-white/20 w-10">
                                    <Settings className="w-3.5 h-3.5 mx-auto" />
                                </th>
                            </tr>
                            <tr className="text-[10px] font-bold text-white text-center">
                                {meetingSlots.map((m) => {
                                    const saved = realizedMap[m.num];
                                    const scheduled = scheduledMap[m.num];
                                    const isAbsentTeacher = saved?.teacher_status === 'TIDAK_HADIR';
                                    const isSubTeacher = saved?.teacher_status === 'DIGANTIKAN';
                                    const bgCls = isAbsentTeacher
                                        ? 'bg-slate-600 hover:bg-slate-700'
                                        : saved
                                          ? 'bg-emerald-600 hover:bg-emerald-700'
                                          : 'bg-[#2a6f97] hover:bg-[#1b4965]';
                                    const subDate = m.tag || (saved ? saved.shortDate : (scheduled?.shortDate || '-'));
                                    const teacherNote = isAbsentTeacher
                                        ? ' • Guru Tidak Hadir (Tidak Perlu Absen)'
                                        : isSubTeacher
                                          ? ` • Pengganti: ${saved.substitute_teacher_name || '-'}`
                                          : '';
                                    const titleText = saved
                                        ? `Buka jurnal & absensi pertemuan ke-${m.num} (${saved.fullDate})${teacherNote}`
                                        : scheduled
                                          ? `Pertemuan ke-${m.num} — Terjadwal ${scheduled.dayName || ''}, ${scheduled.fullDate}${scheduled.isFuture ? ' (Mendatang)' : ''}`
                                          : `Buka jurnal & absensi pertemuan ke-${m.num}`;
                                    return (
                                        <th key={m.num} className={`border border-white/25 p-0 min-w-[40px] ${bgCls}`}>
                                            <Link
                                                href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${m.num}${scheduleQuery}`}
                                                className="block px-1 py-1.5 text-white hover:underline"
                                                title={titleText}
                                            >
                                                <div>{m.label}</div>
                                                <div className="text-[9px] opacity-90">{subDate}</div>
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

                                            {stu.marks.map((mark, mIdx) => {
                                                const cellLabels = stu.meeting_labels?.[mIdx] || [];
                                                const hasDanger = cellLabels.some((lbl) => lbl.severity === 'danger');
                                                const indicatorClass =
                                                    cellLabels.length > 0
                                                        ? hasDanger
                                                            ? 'bg-rose-500'
                                                            : getLabelTemplate(cellLabels[0].severity).dotClass
                                                        : '';
                                                const cellTitle =
                                                    cellLabels.length > 0
                                                        ? `Pertemuan ke-${mIdx + 1} • Label: ${cellLabels
                                                              .map((l) => `${l.name} (${getLabelTemplate(l.severity).shortLabel})`)
                                                              .join(', ')}`
                                                        : `Klik untuk ubah status pertemuan ke-${mIdx + 1}`;

                                                return (
                                                    <td key={`${stu.person_id}-${mIdx}`} className="border-r border-slate-200 p-0 text-center relative">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCycleCell(rIdx, mIdx)}
                                                            title={cellTitle}
                                                            className="w-full h-8 flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer relative"
                                                        >
                                                            {renderMarkSymbol(mark)}
                                                            {cellLabels.length > 0 && (
                                                                <span
                                                                    className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${indicatorClass}`}
                                                                />
                                                            )}
                                                        </button>
                                                    </td>
                                                );
                                            })}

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

            {/* Monitoring Label Siswa Lintas Pertemuan */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-slate-900 text-sm md:text-base flex items-center gap-2">
                            <Tag className="w-4 h-4 text-emerald-700" />
                            Monitoring Label Siswa (Khusus Guru &amp; Mapel Ini)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Pantau label per siswa di setiap pertemuan untuk jadwal ini saja. Tidak terhubung dengan data pelanggaran/BK atau guru lain.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {LABEL_TEMPLATE_OPTIONS.map((tpl) => (
                            <Badge key={tpl.key} tone={tpl.tone} dot className={tpl.badgeClass}>
                                {tpl.label}
                            </Badge>
                        ))}
                    </div>
                </div>

                {/* Ringkasan per Label */}
                {(labelMonitoring.summary_by_label || []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setSelectedLabelFilter('all')}
                            className={`px-2.5 py-1 rounded-sm border text-xs font-semibold transition-colors cursor-pointer ${
                                selectedLabelFilter === 'all'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            Semua ({(labelMonitoring.students || []).length} siswa)
                        </button>
                        {(labelMonitoring.summary_by_label || []).map((item) => {
                            const tpl = getLabelTemplate(item.severity);
                            const active = String(selectedLabelFilter) === String(item.id);
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setSelectedLabelFilter(active ? 'all' : String(item.id))}
                                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-sm border text-xs transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-400'
                                            : 'bg-white border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <Badge tone={tpl.tone} dot className={tpl.badgeClass}>
                                        {item.name}
                                    </Badge>
                                    <span className="text-[11px] font-semibold text-slate-700">
                                        {item.total_count}x &bull; {item.student_count} siswa
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                        ({(item.meetings || []).map((m) => `P${m}`).join(', ')})
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Filter Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={labelSearch}
                            onChange={(e) => setLabelSearch(e.target.value)}
                            placeholder="Cari siswa atau NISN berlabel..."
                            className="w-full h-8 pl-8 pr-3 text-xs rounded-sm border border-slate-200 focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Select
                            inlinePrefix="Filter Label:"
                            size="sm"
                            value={selectedLabelFilter}
                            onChange={(e) => setSelectedLabelFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Label' },
                                ...availableLabels.map((lbl) => ({
                                    value: String(lbl.id),
                                    label: `${lbl.name} (${getLabelTemplate(lbl.severity).shortLabel})`,
                                })),
                            ]}
                        />
                    </div>
                </div>

                {/* Tabel Monitoring Siswa */}
                {filteredMonitoredStudents.length === 0 ? (
                    <div className="rounded-sm border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                        Belum ada siswa yang diberi label pada pertemuan mapel ini. Buka salah satu pertemuan di atas untuk menandai siswa dengan label.
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-sm">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2 font-semibold w-10 text-center border-r border-slate-200">No</th>
                                    <th className="px-3 py-2 font-semibold border-r border-slate-200 min-w-[180px]">Siswa</th>
                                    <th className="px-3 py-2 font-semibold text-center border-r border-slate-200 w-24">Total Label</th>
                                    <th className="px-3 py-2 font-semibold border-r border-slate-200 min-w-[210px]">Rekap Label</th>
                                    <th className="px-3 py-2 font-semibold min-w-[280px]">Rincian Per Pertemuan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMonitoredStudents.map((st, idx) => (
                                    <tr key={st.person_id} className={idx % 2 === 1 ? 'bg-slate-50/60 border-b border-slate-200' : 'bg-white border-b border-slate-200'}>
                                        <td className="px-3 py-2.5 text-center text-slate-500 border-r border-slate-200">{idx + 1}</td>
                                        <td className="px-3 py-2.5 border-r border-slate-200">
                                            <Link href={`/civitas/siswa/${st.person_id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                                {st.name}
                                            </Link>
                                            <div className="text-[11px] font-mono text-slate-400">NISN {st.nisn || '-'}</div>
                                        </td>
                                        <td className="px-3 py-2.5 text-center font-bold text-slate-800 border-r border-slate-200">
                                            {st.total_tags}
                                        </td>
                                        <td className="px-3 py-2.5 border-r border-slate-200">
                                            <div className="flex flex-wrap gap-1.5">
                                                {(st.labels_summary || []).map((ls) => {
                                                    const tpl = getLabelTemplate(ls.severity);
                                                    return (
                                                        <Badge key={ls.id} tone={tpl.tone} dot className={tpl.badgeClass}>
                                                            {ls.name} &times;{ls.count}
                                                        </Badge>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex flex-col gap-1.5">
                                                {(st.by_meeting || []).map((bm) => (
                                                    <div key={`${st.person_id}-p${bm.meeting_number}`} className="flex flex-wrap items-center gap-1.5">
                                                        <Link
                                                            href={`/presensi/mapel/${encodeURIComponent(subjectInfo.code || code)}/pertemuan/${bm.meeting_number}${scheduleQuery}`}
                                                            className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 font-mono text-[11px] font-semibold"
                                                            title={`Buka Pertemuan ke-${bm.meeting_number}${bm.meeting_date ? ` (${bm.meeting_date})` : ''}`}
                                                        >
                                                            P{bm.meeting_number}
                                                        </Link>
                                                        {(bm.labels || []).map((lbl) => {
                                                            const tpl = getLabelTemplate(lbl.severity);
                                                            return (
                                                                <Badge key={`${bm.meeting_number}-${lbl.id}`} tone={tpl.tone} dot className={tpl.badgeClass}>
                                                                    {lbl.name}
                                                                    <span className="text-[9px] uppercase opacity-75">[{tpl.shortLabel}]</span>
                                                                </Badge>
                                                            );
                                                        })}
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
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

            <Modal open={showConfigModal} onClose={() => setShowConfigModal(false)} title="Atur Jumlah Pertemuan & Jadwal UTS/UAS" maxWidth="max-w-md">
                <form onSubmit={handleSaveMeetingConfig} className="space-y-3 text-xs">
                    <Input
                        label="Total Pertemuan dalam Semester"
                        type="number"
                        min="1"
                        max="40"
                        required
                        value={configForm.total_meetings}
                        onChange={(e) => setConfigForm((f) => ({ ...f, total_meetings: e.target.value }))}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="UTS / PTS di Pertemuan Ke-"
                            type="number"
                            min="1"
                            max={configForm.total_meetings || 40}
                            value={configForm.uts_meeting_number}
                            onChange={(e) => setConfigForm((f) => ({ ...f, uts_meeting_number: e.target.value }))}
                        />
                        <Input
                            label="UAS / PAS di Pertemuan Ke-"
                            type="number"
                            min="1"
                            max={configForm.total_meetings || 40}
                            value={configForm.uas_meeting_number}
                            onChange={(e) => setConfigForm((f) => ({ ...f, uas_meeting_number: e.target.value }))}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowConfigModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Pengaturan</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Buka Pertemuan Baru &amp; Status Guru" maxWidth="max-w-md">
                <form onSubmit={handleCreateMeetingAndSync} className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="Pertemuan Ke-"
                            type="number"
                            min="1"
                            max={totalMeetingsCount}
                            required
                            value={createForm.meeting_number}
                            onChange={(e) => {
                                const nextNum = Number(e.target.value);
                                setCreateForm((f) => ({
                                    ...f,
                                    meeting_number: e.target.value,
                                    meeting_date: scheduledMap[nextNum]?.isoDate || f.meeting_date,
                                }));
                            }}
                        />
                        <Input label="Tanggal" type="date" required value={createForm.meeting_date} onChange={(e) => setCreateForm((f) => ({ ...f, meeting_date: e.target.value }))} />
                    </div>
                    <Select
                        label="Status Kehadiran Guru"
                        value={createForm.teacher_status}
                        onChange={(e) => setCreateForm((f) => ({ ...f, teacher_status: e.target.value }))}
                        options={[
                            { value: 'HADIR', label: 'Guru Pengampu Hadir' },
                            { value: 'DIGANTIKAN', label: 'Digantikan Guru Lain' },
                            { value: 'TIDAK_HADIR', label: 'Tidak Hadir / Jam Kosong (Tanpa Absen Siswa)' },
                        ]}
                    />
                    {createForm.teacher_status === 'DIGANTIKAN' && (
                        <Input
                            label="Nama Guru Pengganti"
                            required
                            placeholder="Masukkan nama guru pengganti..."
                            value={createForm.substitute_teacher_name}
                            onChange={(e) => setCreateForm((f) => ({ ...f, substitute_teacher_name: e.target.value }))}
                        />
                    )}
                    <Textarea
                        label="Pokok Bahasan / Materi"
                        rows={3}
                        required={createForm.teacher_status !== 'TIDAK_HADIR'}
                        placeholder={createForm.teacher_status === 'TIDAK_HADIR' ? 'Opsional (otomatis dicatat sebagai jam kosong)...' : 'Tulis materi atau topik pertemuan...'}
                        value={createForm.journal_topic}
                        onChange={(e) => setCreateForm((f) => ({ ...f, journal_topic: e.target.value }))}
                    />
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" leftIcon={RefreshCw}>Buka Pertemuan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
