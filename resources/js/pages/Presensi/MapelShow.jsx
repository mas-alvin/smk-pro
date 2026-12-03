import React, { useMemo, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    Download,
    Edit3,
    FileSpreadsheet,
    FileText,
    Info,
    Printer,
    RefreshCw,
    RotateCcw,
    Settings,
    X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import { Badge, Button, Select } from '../../components/ui';
import { sanitizeCsvCell, useActionLock } from '../../utils/security';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';

const SUBJECT_CATALOG = {
    'MKB-RPL-01': {
        code: 'MKB-RPL-01',
        name: 'PEMROGRAMAN WEB & MOBILE',
        major: 'Rekayasa Perangkat Lunak (RPL)',
        cohort: '2024 / 2025',
        academicYear: '2026/2027 Ganjil • Semester Gasal',
        className: 'XII RPL 1',
        room: 'LAB KOMPUTER RPL 1',
        teacher: 'AHMAD FAUZI, S.KOM., M.T.',
        dayTime: 'Senin / 07:30 s.d 09:45 WIB',
        jp: 6,
    },
    'MKB-RPL-02': {
        code: 'MKB-RPL-02',
        name: 'BASIS DATA & MODELING SQL',
        major: 'Rekayasa Perangkat Lunak (RPL)',
        cohort: '2025 / 2026',
        academicYear: '2026/2027 Ganjil • Semester Gasal',
        className: 'XI RPL 1',
        room: 'LAB KOMPUTER RPL 2',
        teacher: 'SITI AMINAH, M.KOM.',
        dayTime: 'Selasa / 07:30 s.d 09:50 WIB',
        jp: 4,
    },
    'MKB-TKJ-01': {
        code: 'MKB-TKJ-01',
        name: 'ADMINISTRASI SISTEM JARINGAN',
        major: 'Teknik Komputer & Jaringan (TKJ)',
        cohort: '2025 / 2026',
        academicYear: '2026/2027 Ganjil • Semester Gasal',
        className: 'XI TKJ 2',
        room: 'LAB JARINGAN TKJ',
        teacher: 'BUDI SANTOSO, S.T.',
        dayTime: 'Rabu / 07:30 s.d 11:00 WIB',
        jp: 6,
    },
    'MKB-TB-01': {
        code: 'MKB-TB-01',
        name: 'PEMBUATAN BUSANA INDUSTRI',
        major: 'Tata Busana (TB)',
        cohort: '2025 / 2026',
        academicYear: '2026/2027 Ganjil • Semester Gasal',
        className: 'XI TB 1',
        room: 'STUDIO BUSANA PUTRI',
        teacher: 'NUR LAILATUL, S.PD.',
        dayTime: 'Kamis / 07:30 s.d 10:30 WIB',
        jp: 6,
    },
    'UMUM-01': {
        code: 'UMUM-01',
        name: 'MATEMATIKA TERAPAN & LOGIKA',
        major: 'Teknik Komputer & Jaringan (TKJ)',
        cohort: '2026 / 2027',
        academicYear: '2026/2027 Ganjil • Semester Gasal',
        className: 'X TKJ 1',
        room: 'RUANG TEORI 105',
        teacher: 'AGUS PRIYONO, M.SI.',
        dayTime: 'Sabtu / 08:40 s.d 09:50 WIB',
        jp: 4,
    },
};

const MEETING_META = [
    { num: 1, shortDate: '11-09', fullDate: '11 Sep 2026', label: 'ke-1', tag: null, defaultState: 'done' },
    { num: 2, shortDate: '18-09', fullDate: '18 Sep 2026', label: 'ke-2', tag: null, defaultState: 'done' },
    { num: 3, shortDate: '25-09', fullDate: '25 Sep 2026', label: 'ke-3', tag: null, defaultState: 'done' },
    { num: 4, shortDate: '02-10', fullDate: '02 Okt 2026', label: 'ke-4', tag: null, defaultState: 'done' },
    { num: 5, shortDate: '09-10', fullDate: '09 Okt 2026', label: 'ke-5', tag: null, defaultState: 'done' },
    { num: 6, shortDate: '16-10', fullDate: '16 Okt 2026', label: 'ke-6', tag: null, defaultState: 'done' },
    { num: 7, shortDate: '23-10', fullDate: '23 Okt 2026', label: 'ke-7', tag: null, defaultState: 'done' },
    { num: 8, shortDate: '30-10', fullDate: '30 Okt 2026', label: 'ke-8', tag: 'PTS', defaultState: 'done' },
    { num: 9, shortDate: '06-11', fullDate: '06 Nov 2026', label: 'ke-9', tag: null, defaultState: 'done' },
    { num: 10, shortDate: '13-11', fullDate: '13 Nov 2026', label: 'ke-10', tag: null, defaultState: 'done' },
    { num: 11, shortDate: '20-11', fullDate: '20 Nov 2026', label: 'ke-11', tag: null, defaultState: 'done' },
    { num: 12, shortDate: '01-12', fullDate: '01 Des 2026', label: 'ke-12', tag: null, defaultState: 'done' },
    { num: 13, shortDate: '04-12', fullDate: '04 Des 2026', label: 'ke-13', tag: null, defaultState: 'missed' },
    { num: 14, shortDate: '11-12', fullDate: '11 Des 2026', label: 'ke-14', tag: null, defaultState: 'missed' },
    { num: 15, shortDate: '14-12', fullDate: '14 Des 2026', label: 'ke-15', tag: null, defaultState: 'missed' },
    { num: 16, shortDate: '18-12', fullDate: '18 Des 2026', label: 'ke-16', tag: 'PAS', defaultState: 'upcoming' },
];

const INITIAL_ROSTER = [
    { nisn: '0081234567', name: 'RANDI PANGALILA PUTRA', marks: Array.from({ length: 16 }, (_, i) => (i < 12 ? '✓' : '-')) },
    { nisn: '0081234569', name: 'MUHAMMAD ZAKY AL-FARUQ', marks: Array.from({ length: 16 }, (_, i) => (i === 11 ? 'I' : i < 12 ? '✓' : '-')) },
    { nisn: '0081234571', name: 'FARIS DIMAS HIDAYATULLAH', marks: Array.from({ length: 16 }, (_, i) => (i === 7 ? 'S' : i < 12 ? '✓' : '-')) },
    { nisn: '0081234574', name: 'BAGUS SETIAWAN', marks: Array.from({ length: 16 }, (_, i) => (i === 11 ? 'A' : i < 12 ? '✓' : '-')) },
    { nisn: '0081234577', name: 'MUHAMMAD ILHAM FIRMANSYAH', marks: Array.from({ length: 16 }, (_, i) => (i < 12 ? '✓' : '-')) },
    { nisn: '0081234578', name: 'AHMAD RAZIQIN', marks: Array.from({ length: 16 }, (_, i) => (i === 4 ? 'I' : i < 12 ? '✓' : '-')) },
    { nisn: '0081234579', name: 'BAHRUL ULUM AS-SUYUTHI', marks: Array.from({ length: 16 }, (_, i) => (i < 12 ? '✓' : '-')) },
    { nisn: '0081234580', name: 'FAHMI AHMAD MAULANA', marks: Array.from({ length: 16 }, (_, i) => (i < 12 ? '✓' : '-')) },
];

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

export default function PresensiMapelShow({ code = 'MKB-RPL-01' }) {
    const subjectInfo = SUBJECT_CATALOG[code] || SUBJECT_CATALOG['MKB-RPL-01'];
    const { runLocked } = useActionLock();

    const [roster, setRoster] = useState(INITIAL_ROSTER);
    const [meetingStates, setMeetingStates] = useState(() =>
        MEETING_META.reduce((acc, m) => {
            acc[m.num] = m.defaultState;
            return acc;
        }, {}),
    );
    const [showResetModal, setShowResetModal] = useState(false);

    const realizedMeetings = useMemo(
        () => MEETING_META.filter((m) => meetingStates[m.num] === 'done'),
        [meetingStates],
    );

    const realizedCount = realizedMeetings.length;
    const realizedPct = Math.round((realizedCount / 16) * 100);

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
        const mNum = meetingIndex + 1;
        setMeetingStates((prev) => (prev[mNum] === 'done' ? prev : { ...prev, [mNum]: 'done' }));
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

    const handleClearMeetingColumn = (meetingNum) => {
        runLocked(() => {
            setRoster((prev) =>
                prev.map((stu) => {
                    const nextMarks = [...stu.marks];
                    nextMarks[meetingNum - 1] = '-';
                    return { ...stu, marks: nextMarks };
                }),
            );
            setMeetingStates((prev) => ({
                ...prev,
                [meetingNum]: meetingNum === 16 ? 'upcoming' : 'missed',
            }));
            toast.info(`Absensi pertemuan ke-${meetingNum} dikosongkan.`);
        });
    };

    const handleSyncNextMeetingFromGate = () => {
        const nextPending = MEETING_META.find((m) => meetingStates[m.num] !== 'done')?.num || 12;
        runLocked(() => {
            setRoster((prev) =>
                prev.map((stu, idx) => {
                    const nextMarks = [...stu.marks];
                    nextMarks[nextPending - 1] = idx === 3 ? 'A' : idx === 1 ? 'I' : '✓';
                    return { ...stu, marks: nextMarks };
                }),
            );
            setMeetingStates((prev) => ({ ...prev, [nextPending]: 'done' }));
            toast.success(`Data tap gerbang untuk pertemuan ke-${nextPending} berhasil disinkronkan.`);
        });
    };

    const handleResetAll = () => {
        runLocked(() => {
            setRoster((prev) => prev.map((stu) => ({ ...stu, marks: Array(16).fill('-') })));
            setMeetingStates(
                MEETING_META.reduce((acc, m) => {
                    acc[m.num] = m.num === 16 ? 'upcoming' : 'missed';
                    return acc;
                }, {}),
            );
            setShowResetModal(false);
            toast.warning(`Seluruh matriks absensi ${subjectInfo.code} telah di-reset.`);
        });
    };

    const handleExportCsv = () => {
        const headers = ['No', 'NISN', 'Nama Siswa', ...MEETING_META.map((m) => `Ke-${m.num}`), 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Total (%)'];
        const rows = roster.map((stu, idx) => {
            const h = stu.marks.filter((x) => x === '✓').length;
            const i = stu.marks.filter((x) => x === 'I').length;
            const s = stu.marks.filter((x) => x === 'S').length;
            const a = stu.marks.filter((x) => x === 'A').length;
            const totalRecorded = h + i + s + a;
            const pct = totalRecorded > 0 ? Math.round((h / totalRecorded) * 100) : 0;
            return [idx + 1, stu.nisn, stu.name, ...stu.marks, h, i, s, a, `${pct}%`];
        });
        const csv = [headers, ...rows]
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
        toast.success(`Rekap matriks ${subjectInfo.code} berhasil diekspor ke CSV.`);
    };

    const buildMatrixExportPayload = () => {
        const headers = ['No', 'NISN', 'Nama Siswa', ...MEETING_META.map((m) => `P${m.num}`), 'H', 'I', 'S', 'A', 'Total (%)'];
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
            title: `Rekap Absensi Kelas ${subjectInfo.className} — ${subjectInfo.code} (${subjectInfo.name})`,
            subtitle: `Jurusan: ${subjectInfo.major} • Pengampu: ${subjectInfo.teacher} • Ruang: ${subjectInfo.room}`,
            filename: `rekap-absensi-${subjectInfo.code.toLowerCase()}.xls`,
            headers,
            rows,
            metaPairs: [
                { label: 'Mata Pelajaran', value: `${subjectInfo.code} - ${subjectInfo.name}` },
                { label: 'Kelas / Ruang', value: `${subjectInfo.className} / ${subjectInfo.room}` },
                { label: 'Realisasi', value: `${realizedCount} / 16 Pertemuan (${realizedPct}%)` },
            ],
        };
    };

    const handleExportMatrixExcel = () => {
        const payload = buildMatrixExportPayload();
        exportGenericTableToExcel(payload);
        toast.success(`Rekap matriks ${subjectInfo.code} berhasil diekspor ke Excel (.xls).`);
    };

    const handleExportMatrixPdf = () => {
        const payload = buildMatrixExportPayload();
        if (exportGenericTableToPdf(payload)) {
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
                {/* Split Card Header Strip */}
                <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200 bg-slate-50/90 text-xs">
                    <div className="lg:col-span-8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 lg:border-r border-slate-200">
                        <div className="font-bold text-slate-900">
                            Absensi Kelas: {subjectInfo.className} - ({subjectInfo.code} - {subjectInfo.name})
                        </div>
                        <Badge tone="emerald" dot>
                            <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Sudah Sync Gerbang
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

                {/* Split Card Body */}
                <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Left 8 Cols: Structured Metadata Pairs */}
                    <div className="lg:col-span-8 p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs lg:border-r border-slate-200">
                        <div className="space-y-2">
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Jurusan</span>
                                <span className="col-span-8 font-semibold text-slate-800">: {subjectInfo.major}</span>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Thn. Angkatan</span>
                                <span className="col-span-8 font-medium text-slate-700">: {subjectInfo.cohort}</span>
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
                                <span className="col-span-4 text-slate-500 font-medium">Mata Pelajaran</span>
                                <div className="col-span-8 flex items-center gap-1.5">
                                    <span>:</span>
                                    <div className="flex-1 min-w-0">
                                        <Select
                                            size="sm"
                                            value={subjectInfo.code}
                                            onChange={(e) => router.visit(`/presensi/mapel/${e.target.value}`)}
                                            options={Object.values(SUBJECT_CATALOG).map((item) => ({
                                                value: item.code,
                                                label: `${item.code} - ${item.name} (${item.jp} JP)`,
                                            }))}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-12 gap-2 items-center">
                                <span className="col-span-4 text-slate-500 font-medium">Guru Pengampu</span>
                                <span className="col-span-8 font-bold text-slate-800">: {subjectInfo.teacher}</span>
                            </div>
                        </div>

                        <div className="space-y-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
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
                                <span className="col-span-4 text-slate-500 font-medium">Minimal TM</span>
                                <div className="col-span-8 flex items-center gap-1.5">
                                    <span>: 13 /</span>
                                    <span className="px-1.5 py-0.5 rounded-sm bg-emerald-600 text-white text-[10px] font-bold">80%</span>
                                </div>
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

                    {/* Right 4 Cols: Info Banner + Scrollable Clickable History */}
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
                                            href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${m.num}`}
                                            className="inline-flex items-center gap-1.5 text-sky-700 hover:text-emerald-700 hover:underline font-medium truncate"
                                        >
                                            <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <span>ke-{m.num}. {m.fullDate} - {m.tag ? `${m.tag} / ` : ''}Tatap Muka</span>
                                        </Link>
                                        <button
                                            type="button"
                                            title={`Hapus realisasi ke-${m.num}`}
                                            onClick={() => handleClearMeetingColumn(m.num)}
                                            className="w-5 h-5 rounded-sm bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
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
                        href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${Math.max(realizedCount, 1)}`}
                    >
                        Edit Pertemuan (Ke-{Math.max(realizedCount, 1)})
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        leftIcon={RotateCcw}
                        onClick={() => setShowResetModal(true)}
                    >
                        Reset Absensi
                    </Button>
                    <Button
                        variant="soft-emerald"
                        size="sm"
                        leftIcon={RefreshCw}
                        onClick={handleSyncNextMeetingFromGate}
                    >
                        Tarik Tap Gerbang
                    </Button>
                </div>
            </div>

            {/* 16-RTM Matrix Table (Mirrors Reference Visual Layout) */}
            <div className="bg-white rounded-sm border border-slate-200 shadow-2xs overflow-x-auto">
                <table className="w-full border-collapse text-[11px]">
                    <thead>
                        {/* Header Row 1: Group Headers */}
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

                        {/* Header Row 2: ke-1..ke-16 Colored Cells + Vertical Colored Kehadiran Subheaders */}
                        <tr className="text-[10px] font-bold text-white text-center">
                            {MEETING_META.map((m) => {
                                const state = meetingStates[m.num];
                                const bgCls =
                                    state === 'done'
                                        ? 'bg-emerald-600 hover:bg-emerald-700'
                                        : state === 'missed'
                                            ? 'bg-rose-600 hover:bg-rose-700'
                                            : 'bg-slate-400 hover:bg-slate-500';
                                return (
                                    <th key={m.num} className={`border border-white/25 p-0 min-w-[44px] ${bgCls} transition-colors`}>
                                        <Link
                                            href={`/presensi/mapel/${subjectInfo.code}/pertemuan/${m.num}`}
                                            className="block px-1 py-1.5 hover:underline"
                                            title={`Buka Jurnal & Validasi Tap Pertemuan ke-${m.num}`}
                                        >
                                            {m.tag ? <span className="block text-[9px] text-amber-200 leading-none mb-0.5">{m.tag}</span> : null}
                                            <span className="block leading-tight">{m.label}</span>
                                            <span className="block font-mono font-normal text-[9px] text-white/90">{m.shortDate}</span>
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
                        {roster.map((stu, rIdx) => {
                            const h = stu.marks.filter((x) => x === '✓').length;
                            const i = stu.marks.filter((x) => x === 'I').length;
                            const s = stu.marks.filter((x) => x === 'S').length;
                            const a = stu.marks.filter((x) => x === 'A').length;
                            const recorded = h + i + s + a;
                            const pct = recorded > 0 ? Math.round((h / recorded) * 100) : 0;

                            return (
                                <tr key={stu.nisn} className={rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                                    <td className="px-2.5 py-2 border-r border-slate-200 text-center font-medium text-slate-500">{rIdx + 1}</td>
                                    <td className="px-3 py-2 border-r border-slate-200 font-mono text-slate-600">{stu.nisn}</td>
                                    <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-900">{stu.name}</td>

                                    {stu.marks.map((mark, mIdx) => (
                                        <td key={`${stu.nisn}-${mIdx}`} className="border-r border-slate-200 p-0 text-center">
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
                        })}
                    </tbody>
                </table>
            </div>

            <Modal open={showResetModal} onClose={() => setShowResetModal(false)} title="Reset Seluruh Matriks Absensi?" maxWidth="max-w-md">
                <div className="space-y-3 text-xs">
                    <p className="text-slate-600">
                        Tindakan ini akan mengosongkan seluruh tanda kehadiran pada <strong>16 pertemuan</strong> di mapel <strong>{subjectInfo.code}</strong> pada sesi antarmuka saat ini.
                    </p>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowResetModal(false)}>Batal</Button>
                        <Button variant="danger" size="sm" onClick={handleResetAll}>Ya, Reset Matriks</Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
