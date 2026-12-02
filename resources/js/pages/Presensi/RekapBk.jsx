import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    BookOpen,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Clock,
    Download,
    FileSpreadsheet,
    FileText,
    HeartHandshake,
    MessageSquare,
    ShieldAlert,
    UserCheck,
    Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Input, Select, Tabs, Textarea } from '../../components/ui';
import { recordBkFollowUp, sendBatchNotifications } from '../../store/slices/attendanceSlice';
import { addTakzirRecord } from '../../store/slices/kesiswaanSlice';
import { exportBkToExcel, exportBkToPdf } from '../../utils/bkExport';
import { sanitizeText, useActionLock } from '../../utils/security';

const RISK_META = {
    CRITICAL: { label: 'Perlu Panggilan BK', tone: 'rose' },
    WARNING: { label: 'Pantauan Wali & BK', tone: 'amber' },
    SAFE: { label: 'Aman / Terkendali', tone: 'emerald' },
};

const FOLLOW_UP_OPTIONS = [
    { value: 'Panggilan Orang Tua / Wali', label: 'Panggilan Orang Tua / Wali' },
    { value: 'Konseling Individu', label: 'Konseling Individu Siswa' },
    { value: 'Home Visit Terjadwal', label: 'Home Visit (Kunjungan Rumah)' },
    { value: 'Pembinaan & Kontrak Belajar', label: 'Pembinaan & Kontrak Belajar' },
    { value: 'Koordinasi Kesehatan UKS', label: 'Koordinasi UKS & Wali Kelas' },
];

export default function PresensiRekapBk() {
    const dispatch = useDispatch();
    const {
        bkStudentRecaps = [],
        bkTeacherRecaps = [],
        bkClassRecaps = [],
        bkFollowUps = [],
    } = useSelector((state) => state.attendance || {});
    const { academicYears = [], majors = [] } = useSelector((state) => state.academic || {});
    const { runLocked } = useActionLock();

    const activeYear = useMemo(
        () => academicYears.find((y) => y.status === 'Aktif') || { year: '2026/2027', semester: 'Ganjil' },
        [academicYears],
    );
    const activePeriodLabel = `T.A. ${activeYear.year} • Semester ${activeYear.semester}`;

    const [activeTab, setActiveTab] = useState('students');
    const [periodFilter, setPeriodFilter] = useState(activePeriodLabel);
    const [majorFilter, setMajorFilter] = useState('all');
    const [campusFilter, setCampusFilter] = useState('all');
    const [riskFilter, setRiskFilter] = useState('all');

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [followUpForm, setFollowUpForm] = useState({
        actionType: 'Panggilan Orang Tua / Wali',
        counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
        notes: '',
        logToDiscipline: false,
        notifyGuardian: true,
    });

    const filteredStudents = useMemo(
        () =>
            bkStudentRecaps.filter((row) => {
                if (periodFilter !== 'all' && row.period !== periodFilter) return false;
                if (majorFilter !== 'all' && row.major !== majorFilter) return false;
                if (campusFilter !== 'all' && row.campus !== campusFilter) return false;
                if (riskFilter !== 'all' && row.bk_risk !== riskFilter) return false;
                return true;
            }),
        [bkStudentRecaps, periodFilter, majorFilter, campusFilter, riskFilter],
    );

    const filteredTeachers = useMemo(
        () =>
            bkTeacherRecaps.filter((row) => {
                if (campusFilter !== 'all' && !row.campus.includes(campusFilter) && !row.campus.includes('Lintas')) {
                    return false;
                }
                if (majorFilter !== 'all' && !row.role.toUpperCase().includes(majorFilter) && row.role.includes('Kaprog')) {
                    return false;
                }
                return true;
            }),
        [bkTeacherRecaps, campusFilter, majorFilter],
    );

    const filteredClasses = useMemo(
        () =>
            bkClassRecaps.filter((row) => {
                if (majorFilter !== 'all' && row.major !== majorFilter) return false;
                if (campusFilter !== 'all' && row.campus !== campusFilter) return false;
                return true;
            }),
        [bkClassRecaps, majorFilter, campusFilter],
    );

    const metrics = useMemo(() => {
        const criticalCount = filteredStudents.filter((s) => s.bk_risk === 'CRITICAL').length;
        const warningCount = filteredStudents.filter((s) => s.bk_risk === 'WARNING').length;
        const safeCount = filteredStudents.filter((s) => s.bk_risk === 'SAFE').length;
        const putraCount = filteredStudents.filter((s) => s.campus === 'Putra').length;
        const putriCount = filteredStudents.filter((s) => s.campus === 'Putri').length;

        const totals = filteredStudents.reduce(
            (acc, s) => ({
                present: acc.present + (s.present || 0),
                late: acc.late + (s.late || 0),
                sick: acc.sick + (s.sick || 0),
                permit: acc.permit + (s.permit || 0),
                alpha: acc.alpha + (s.alpha || 0),
                effective: acc.effective + (s.effective_days || 0),
            }),
            { present: 0, late: 0, sick: 0, permit: 0, alpha: 0, effective: 0 },
        );

        const avgStudentPct = filteredStudents.length
            ? (
                  filteredStudents.reduce((acc, s) => {
                      const pct = s.effective_days > 0 ? ((s.present + s.late) / s.effective_days) * 100 : 100;
                      return acc + pct;
                  }, 0) / filteredStudents.length
              ).toFixed(1)
            : '0.0';

        const avgTeacherPct = filteredTeachers.length
            ? (
                  filteredTeachers.reduce((acc, t) => {
                      const pct = t.work_days > 0 ? ((t.on_time + t.late + t.official_duty) / t.work_days) * 100 : 100;
                      return acc + pct;
                  }, 0) / filteredTeachers.length
              ).toFixed(1)
            : '0.0';

        const waSentCount = bkFollowUps.filter((f) => f.notify_guardian).length;
        const atRiskClasses = filteredClasses.filter((c) => c.present_pct < 95 || c.total_alpha >= 5).length;

        return {
            criticalCount,
            warningCount,
            safeCount,
            atRisk: criticalCount + warningCount,
            putraCount,
            putriCount,
            totalPresent: totals.present,
            totalLate: totals.late,
            totalSick: totals.sick,
            totalPermit: totals.permit,
            totalAlpha: totals.alpha,
            totalAbsenceDays: totals.sick + totals.permit + totals.alpha,
            avgStudentPct,
            avgTeacherPct,
            followUpCount: bkFollowUps.length,
            waSentCount,
            atRiskClasses,
        };
    }, [filteredStudents, filteredTeachers, filteredClasses, bkFollowUps]);

    const cohortStats = useMemo(() => {
        const cohorts = [
            { id: 'PPLG-PA', title: 'PPLG • Unit SMK Putra', major: 'PPLG', campus: 'Putra', tone: 'blue' },
            { id: 'PPLG-PI', title: 'PPLG • Unit SMK Putri', major: 'PPLG', campus: 'Putri', tone: 'emerald' },
            { id: 'TBS-PI', title: 'TBS • Unit SMK Putri', major: 'TBS', campus: 'Putri', tone: 'purple' },
        ];
        return cohorts.map((cohort) => {
            const rows = filteredStudents.filter((s) => s.major === cohort.major && s.campus === cohort.campus);
            const avg = rows.length
                ? Math.round(
                      rows.reduce(
                          (acc, r) => acc + (r.effective_days > 0 ? ((r.present + r.late) / r.effective_days) * 100 : 100),
                          0,
                      ) / rows.length,
                  )
                : 0;
            const alpha = rows.reduce((acc, r) => acc + (r.alpha || 0), 0);
            const late = rows.reduce((acc, r) => acc + (r.late || 0), 0);
            const urgent = rows.filter((r) => r.bk_risk === 'CRITICAL').length;
            return { ...cohort, count: rows.length, avg, alpha, late, urgent };
        });
    }, [filteredStudents]);

    const openFollowUpModal = (row) => {
        setSelectedStudent(row);
        setFollowUpForm({
            actionType: row.bk_risk === 'CRITICAL' ? 'Panggilan Orang Tua / Wali' : 'Konseling Individu',
            counselor: row.counselor || 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            notes: `Tindak lanjut kehadiran ${row.name} (${row.alpha}x alpa, ${row.late}x terlambat).`,
            logToDiscipline: row.alpha >= 3,
            notifyGuardian: true,
        });
    };

    const handleSaveFollowUp = (e) => {
        e.preventDefault();
        if (!selectedStudent) return;
        runLocked(() => {
            const safeNotes = sanitizeText(followUpForm.notes, { maxLength: 300 });
            const safeCounselor = sanitizeText(followUpForm.counselor, { maxLength: 100 }) || 'Guru BK';
            if (!safeNotes) {
                toast.error('Catatan rencana atau hasil tindak lanjut BK wajib diisi.');
                return;
            }
            const stamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
            const nextRisk = followUpForm.actionType === 'Panggilan Orang Tua / Wali' ? 'CRITICAL' : 'WARNING';

            dispatch(
                recordBkFollowUp({
                    recapId: selectedStudent.id,
                    bkStatus: `Ditindaklanjuti: ${followUpForm.actionType}`,
                    bkRisk: selectedStudent.bk_risk === 'SAFE' ? 'SAFE' : nextRisk,
                    followUp: {
                        id: `FU-BK-${Date.now().toString().slice(-4)}`,
                        student_name: selectedStudent.name,
                        rombel: selectedStudent.rombel,
                        campus: selectedStudent.campus,
                        action_type: followUpForm.actionType,
                        counselor: safeCounselor,
                        notes: safeNotes,
                        created_at: `Hari Ini • ${stamp}`,
                        notify_guardian: followUpForm.notifyGuardian,
                    },
                }),
            );

            if (followUpForm.logToDiscipline) {
                dispatch(
                    addTakzirRecord({
                        id: `TKZ-BK-${Date.now().toString().slice(-4)}`,
                        student_name: selectedStudent.name,
                        class: selectedStudent.rombel,
                        campus: selectedStudent.campus,
                        category: selectedStudent.alpha >= 3 ? 'Sedang' : 'Ringan',
                        points: selectedStudent.alpha >= 3 ? 25 : 10,
                        violation: `Rekap Absensi BK: ${selectedStudent.alpha}x Alpa / ${selectedStudent.late}x Terlambat`,
                        date: 'Hari Ini',
                        counselor: safeCounselor,
                        sanction: `${followUpForm.actionType} — ${safeNotes}`,
                        status: 'Dalam Pembinaan',
                    }),
                );
            }

            if (followUpForm.notifyGuardian) {
                dispatch(
                    sendBatchNotifications({
                        id: `N-BK-${Date.now().toString().slice(-4)}`,
                        student: `${selectedStudent.name} (${selectedStudent.rombel})`,
                        guardian: selectedStudent.guardian_name || 'Wali Murid',
                        event: followUpForm.actionType,
                        summary: `[Guru BK] ${followUpForm.actionType}: ${safeNotes}`,
                        channel: 'WA',
                        status: 'WA Terkirim',
                    }),
                );
            }

            toast.success(`Tindak lanjut BK untuk ${selectedStudent.name} berhasil dicatat.`);
            setSelectedStudent(null);
        });
    };

    const exportPayload = {
        periodLabel: periodFilter === 'all' ? activePeriodLabel : periodFilter,
        campusFilter,
        majorFilter,
        metrics,
        students: filteredStudents,
        teachers: filteredTeachers,
        classes: filteredClasses,
        followUps: bkFollowUps,
    };

    const handleExportExcel = () => {
        exportBkToExcel(exportPayload);
        toast.success('Laporan Rekap Presensi BK (.xls) berhasil diunduh dengan format tabel rapi.');
    };

    const handleExportPdf = () => {
        const ok = exportBkToPdf(exportPayload);
        if (ok) {
            toast.info('Pratinjau cetak PDF resmi disiapkan — pilih "Save as PDF" pada dialog cetak.');
        } else {
            toast.error('Gagal membuka dialog cetak PDF.');
        }
    };

    const handleExportCsv = () => {
        const headers = ['NISN', 'Nama Siswa', 'Jurusan', 'Rombel', 'Unit SMK', 'Hadir', 'Telat', 'Sakit', 'Izin', 'Alpa', 'Alpa Beruntun', 'Status BK'];
        const rows = filteredStudents.map((s) => [
            s.nisn,
            `"${s.name}"`,
            s.major,
            s.rombel,
            `SMK ${s.campus}`,
            s.present,
            s.late,
            s.sick,
            s.permit,
            s.alpha,
            s.consecutive_alpha,
            `"${s.bk_status}"`,
        ]);
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob(['\uFEFF', csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `rekap-presensi-bk-${periodFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.info('Berkas CSV rekap presensi BK berhasil diunduh.');
    };

    const studentColumns = useMemo(
        () => [
            {
                header: 'Siswa & NISN',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                            NISN {row.original.nisn} &bull; {row.original.major} ({row.original.rombel} • {row.original.campus})
                        </p>
                    </div>
                ),
            },
            {
                header: 'Wali Kelas & Konselor BK',
                accessorKey: 'counselor',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-semibold text-slate-800">{row.original.counselor}</p>
                        <p className="text-[11px] text-slate-500">Wali: {row.original.wali}</p>
                    </div>
                ),
            },
            {
                header: 'H / T / I / S / A',
                accessorKey: 'alpha',
                cell: ({ row }) => (
                    <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold" title="Hadir">{row.original.present}H</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold" title="Terlambat">{row.original.late}T</span>
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold" title="Izin">{row.original.permit}I</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-bold" title="Sakit">{row.original.sick}S</span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${row.original.alpha >= 3 ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-rose-50 text-rose-700'}`} title="Alpa">
                            {row.original.alpha}A
                        </span>
                    </div>
                ),
            },
            {
                header: 'Alpa Beruntun & %',
                accessorKey: 'consecutive_alpha',
                cell: ({ row }) => {
                    const pct = row.original.effective_days > 0
                        ? Math.round(((row.original.present + row.original.late) / row.original.effective_days) * 100)
                        : 100;
                    return (
                        <div className="text-xs">
                            <p className={`font-bold ${pct < 85 ? 'text-rose-700' : pct < 92 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                {pct}% Hadir ({row.original.effective_days} hari)
                            </p>
                            <p className="text-[11px] text-slate-500">
                                Alpa berturut: <strong className={row.original.consecutive_alpha >= 2 ? 'text-rose-700' : 'text-slate-700'}>{row.original.consecutive_alpha} hari</strong>
                            </p>
                        </div>
                    );
                },
            },
            {
                header: 'Prioritas BK',
                accessorKey: 'bk_risk',
                cell: ({ row }) => {
                    const meta = RISK_META[row.original.bk_risk] || RISK_META.SAFE;
                    return (
                        <div>
                            <Badge tone={meta.tone} className="rounded-sm">{meta.label}</Badge>
                            <p className="text-[10px] text-slate-500 mt-1 max-w-[180px] truncate" title={row.original.last_follow_up}>
                                {row.original.last_follow_up}
                            </p>
                        </div>
                    );
                },
            },
            {
                header: 'Aksi BK',
                id: 'actions',
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => openFollowUpModal(row.original)}
                        className="px-2.5 py-1.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                        <HeartHandshake className="w-3.5 h-3.5" />
                        Tindak Lanjut BK
                    </button>
                ),
            },
        ],
        [],
    );

    const teacherColumns = useMemo(
        () => [
            {
                header: 'Guru & Staf (NIP)',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">NIP {row.original.nip} &bull; {row.original.role}</p>
                    </div>
                ),
            },
            { header: 'Penempatan Unit', accessorKey: 'campus' },
            {
                header: 'Kehadiran Periode',
                accessorKey: 'on_time',
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">{row.original.on_time} Tepat</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">{row.original.late} Telat</span>
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">{row.original.official_duty} Dinas</span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">{row.original.unexcused} Alpa</span>
                    </div>
                ),
            },
            {
                header: 'Kepatuhan Tap & Jurnal',
                accessorKey: 'journal_compliance',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() >= 95 ? 'emerald' : 'amber'} className="rounded-sm">
                        {getValue()}% Tercapai
                    </Badge>
                ),
            },
        ],
        [],
    );

    const classColumns = useMemo(
        () => [
            {
                header: 'Rombel & Jurusan',
                accessorKey: 'rombel',
                cell: ({ row }) => (
                    <div>
                        <div className="flex items-center gap-1.5">
                            <Badge tone="emerald" className="rounded-sm">{row.original.rombel}</Badge>
                            <Badge tone="blue" className="rounded-sm">{row.original.major}</Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">Unit SMK {row.original.campus} &bull; {row.original.student_count} Siswa</p>
                    </div>
                ),
            },
            {
                header: 'Wali & Konselor BK',
                accessorKey: 'wali',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-semibold text-slate-800">{row.original.wali}</p>
                        <p className="text-[11px] text-slate-500">{row.original.counselor}</p>
                    </div>
                ),
            },
            {
                header: 'Rata-rata & Akumulasi',
                accessorKey: 'present_pct',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className={`font-bold ${row.original.present_pct < 94 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {row.original.present_pct}% Hadir
                        </p>
                        <p className="text-[11px] text-slate-500">
                            {row.original.total_alpha} Total Alpa &bull; {row.original.total_late} Terlambat
                        </p>
                    </div>
                ),
            },
            { header: 'Rekomendasi Program BK', accessorKey: 'bk_recommendation' },
            {
                header: 'Matriks Mapel',
                id: 'mapelLink',
                cell: ({ row }) => (
                    <Link
                        href={`/presensi/mapel/${row.original.priority_mapel}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
                    >
                        <span>Lihat RTM ({row.original.priority_mapel})</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                ),
            },
        ],
        [],
    );

    const followUpColumns = useMemo(
        () => [
            { header: 'Waktu Catat', accessorKey: 'created_at' },
            {
                header: 'Siswa & Rombel',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.student_name}</p>
                        <p className="text-[11px] text-slate-500">{row.original.rombel} &bull; Unit SMK {row.original.campus}</p>
                    </div>
                ),
            },
            {
                header: 'Bentuk Layanan BK',
                accessorKey: 'action_type',
                cell: ({ getValue }) => <Badge tone="blue" className="rounded-sm">{getValue()}</Badge>,
            },
            { header: 'Konselor BK', accessorKey: 'counselor' },
            { header: 'Catatan Penanganan', accessorKey: 'notes' },
            {
                header: 'Notifikasi Wali',
                accessorKey: 'notify_guardian',
                cell: ({ getValue }) => (
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${getValue() ? 'text-emerald-700' : 'text-slate-400'}`}>
                        <MessageSquare className="w-3.5 h-3.5" />
                        {getValue() ? 'Terkirim WA' : 'Internal BK'}
                    </span>
                ),
            },
        ],
        [],
    );

    const majorOptions = useMemo(() => {
        const items = majors.length
            ? majors.map((m) => ({ value: m.code, label: `${m.code} — ${m.name}` }))
            : [
                  { value: 'PPLG', label: 'PPLG — Putra & Putri' },
                  { value: 'TBS', label: 'TBS — Khusus Putri' },
              ];
        return [{ value: 'all', label: 'Semua Jurusan (PPLG & TBS)' }, ...items];
    }, [majors]);

    const tabs = useMemo(
        () => [
            { id: 'students', label: 'Rekap Siswa (Fokus Guru BK)', icon: Users, badge: filteredStudents.length },
            { id: 'teachers', label: 'Rekap Guru & Staf', icon: UserCheck, badge: filteredTeachers.length },
            { id: 'classes', label: 'Rekap Rombel & Mapel', icon: BookOpen, badge: filteredClasses.length },
            { id: 'followups', label: 'Riwayat Tindak Lanjut BK', icon: ClipboardList, badge: bkFollowUps.length },
        ],
        [filteredStudents.length, filteredTeachers.length, filteredClasses.length, bkFollowUps.length],
    );

    return (
        <AppLayout title="Rekap Presensi Terpadu (Fokus Guru BK)" breadcrumb={['Presensi & Kehadiran', 'Rekap Presensi (BK)']}>
            <PageHeader
                variant="list"
                title="Rekap Presensi Terpadu & Triage Guru BK"
                subtitle={`${activePeriodLabel} • Pemantauan presensi siswa PPLG (Putra & Putri) & TBS (Putri), guru/staf, serta ekspor laporan PDF & Excel.`}
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" onClick={handleExportExcel}>
                        <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-700" />
                        Ekspor Excel
                    </Button>
                    <Button variant="outline" onClick={handleExportPdf}>
                        <FileText className="w-4 h-4 mr-1.5 text-rose-600" />
                        Ekspor PDF
                    </Button>
                    <Button variant="outline" onClick={handleExportCsv}>
                        <Download className="w-4 h-4 mr-1.5 text-slate-600" />
                        CSV
                    </Button>
                </div>
            </PageHeader>

            {/* 8 StatCard Lengkap (2 Baris x 4 Kolom) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <StatCard
                    title="Total Siswa Dipantau"
                    value={filteredStudents.length}
                    unit="Siswa"
                    subtitle={`Putra: ${metrics.putraCount} • Putri: ${metrics.putriCount}`}
                    color="blue"
                    icon={Users}
                />
                <StatCard
                    title="Siswa Rawan / Panggilan BK"
                    value={metrics.atRisk}
                    unit="Siswa"
                    subtitle={`Kritis: ${metrics.criticalCount} • Pantauan: ${metrics.warningCount}`}
                    color="rose"
                    icon={ShieldAlert}
                />
                <StatCard
                    title="Rata-Rata Hadir Siswa"
                    value={`${metrics.avgStudentPct}%`}
                    subtitle={`Aman Disiplin: ${metrics.safeCount} Siswa`}
                    color="emerald"
                    icon={CheckCircle2}
                />
                <StatCard
                    title="Sesi Tindak Lanjut BK"
                    value={metrics.followUpCount}
                    unit="Kasus"
                    subtitle={`Notif WA Wali: ${metrics.waSentCount} Terkirim`}
                    color="purple"
                    icon={HeartHandshake}
                />
                <StatCard
                    title="Akumulasi Hadir & Terlambat"
                    value={metrics.totalPresent + metrics.totalLate}
                    unit="Hari"
                    subtitle={`Hadir Penuh: ${metrics.totalPresent} • Terlambat: ${metrics.totalLate}`}
                    color="emerald"
                    icon={Clock}
                />
                <StatCard
                    title="Akumulasi Sakit / Izin / Alpa"
                    value={metrics.totalAbsenceDays}
                    unit="Hari"
                    subtitle={`Sakit: ${metrics.totalSick} • Izin: ${metrics.totalPermit} • Alpa: ${metrics.totalAlpha}`}
                    color="orange"
                    icon={Calendar}
                />
                <StatCard
                    title="Rata-Rata Hadir Guru & Staf"
                    value={`${metrics.avgTeacherPct}%`}
                    subtitle={`${filteredTeachers.length} Pendidik Lintas Unit Aktif`}
                    color="blue"
                    icon={UserCheck}
                />
                <StatCard
                    title="Rombel Rawan Bimbingan"
                    value={metrics.atRiskClasses}
                    unit={`/ ${filteredClasses.length} Rombel`}
                    subtitle="Target Bimbingan Klasikal BK"
                    color="rose"
                    icon={BarChart3}
                />
            </div>

            {/* Ringkasan Analitik Per Jurusan PPLG (Pa/Pi) & TBS (Pi) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                {cohortStats.map((item) => (
                    <div key={item.id} className="bg-white border border-slate-200/90 rounded-sm p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-bold text-slate-900">{item.title}</span>
                            <Badge tone={item.urgent > 0 ? 'rose' : 'emerald'} className="rounded-sm">
                                {item.urgent > 0 ? `${item.urgent} Kritis BK` : 'Terkendali'}
                            </Badge>
                        </div>
                        <div className="flex items-baseline justify-between text-xs mb-1.5">
                            <span className="text-slate-500">{item.count} siswa terpantau &bull; {item.alpha} Alpa &bull; {item.late} Telat</span>
                            <span className="font-bold text-slate-900">{item.avg}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden border border-slate-200/70">
                            <div
                                className={`h-full transition-all ${
                                    item.avg >= 95 ? 'bg-emerald-600' : item.avg >= 85 ? 'bg-amber-500' : 'bg-rose-600'
                                }`}
                                style={{ width: `${item.avg}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white border border-slate-200/90 rounded-sm p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <Select
                        aria-label="Filter Periode Rekap"
                        value={periodFilter}
                        onChange={(e) => setPeriodFilter(e.target.value)}
                        className="w-60"
                        options={[
                            { value: activePeriodLabel, label: activePeriodLabel },
                            { value: 'Desember 2026', label: 'Bulan Berjalan (Desember 2026)' },
                            { value: 'November 2026', label: 'Bulan November 2026' },
                            { value: 'all', label: 'Semua Periode Rekap' },
                        ]}
                    />
                    <Select
                        aria-label="Filter Jurusan"
                        value={majorFilter}
                        onChange={(e) => setMajorFilter(e.target.value)}
                        className="w-56"
                        options={majorOptions}
                    />
                    <Select
                        aria-label="Filter Unit SMK"
                        value={campusFilter}
                        onChange={(e) => setCampusFilter(e.target.value)}
                        className="w-44"
                        options={[
                            { value: 'all', label: 'Semua Unit SMK' },
                            { value: 'Putra', label: 'Unit SMK Putra' },
                            { value: 'Putri', label: 'Unit SMK Putri' },
                        ]}
                    />
                    {activeTab === 'students' ? (
                        <Select
                            aria-label="Filter Prioritas BK"
                            value={riskFilter}
                            onChange={(e) => setRiskFilter(e.target.value)}
                            className="w-48"
                            options={[
                                { value: 'all', label: 'Semua Prioritas BK' },
                                { value: 'CRITICAL', label: 'Perlu Panggilan BK' },
                                { value: 'WARNING', label: 'Pantauan Wali & BK' },
                                { value: 'SAFE', label: 'Aman / Terkendali' },
                            ]}
                        />
                    ) : null}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600 bg-amber-50/70 border border-amber-200/80 px-3 py-1.5 rounded-sm">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Prioritas Panggilan BK aktif otomatis jika alpa &ge; 3 hari atau terlambat &ge; 5 kali.</span>
                </div>
            </div>

            <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} bodyClassName="p-0">
                {activeTab === 'students' ? (
                    <DataTable
                        columns={studentColumns}
                        data={filteredStudents}
                        searchPlaceholder="Cari nama siswa, NISN, atau rombel..."
                        emptyMessage="Belum ada data rekap siswa untuk filter periode ini."
                        embedded
                    />
                ) : null}
                {activeTab === 'teachers' ? (
                    <DataTable
                        columns={teacherColumns}
                        data={filteredTeachers}
                        searchPlaceholder="Cari nama guru, staf, atau NIP..."
                        emptyMessage="Belum ada data rekap guru atau staf untuk unit ini."
                        embedded
                    />
                ) : null}
                {activeTab === 'classes' ? (
                    <DataTable
                        columns={classColumns}
                        data={filteredClasses}
                        searchPlaceholder="Cari rombel PPLG/TBS, wali kelas, atau konselor BK..."
                        emptyMessage="Belum ada data rekap kelas untuk unit ini."
                        embedded
                    />
                ) : null}
                {activeTab === 'followups' ? (
                    <DataTable
                        columns={followUpColumns}
                        data={bkFollowUps}
                        searchPlaceholder="Cari riwayat tindak lanjut BK..."
                        emptyMessage="Belum ada catatan tindak lanjut BK yang dibuat."
                        embedded
                    />
                ) : null}
            </Tabs>

            <Modal
                open={Boolean(selectedStudent)}
                onClose={() => setSelectedStudent(null)}
                title="Catat Tindak Lanjut Bimbingan Konseling (BK)"
                subtitle={
                    selectedStudent
                        ? `${selectedStudent.name} • NISN ${selectedStudent.nisn} (${selectedStudent.rombel})`
                        : ''
                }
                maxWidth="max-w-lg"
            >
                {selectedStudent ? (
                    <form onSubmit={handleSaveFollowUp} className="space-y-4">
                        <div className="p-3 rounded-sm bg-slate-50 border border-slate-200 text-xs grid grid-cols-3 gap-2 text-center">
                            <div>
                                <p className="text-slate-500 text-[10px]">TOTAL ALPA</p>
                                <p className="font-bold text-rose-700 text-sm">{selectedStudent.alpha} Hari</p>
                            </div>
                            <div>
                                <p className="text-slate-500 text-[10px]">ALPA BERUNTUN</p>
                                <p className="font-bold text-rose-700 text-sm">{selectedStudent.consecutive_alpha} Hari</p>
                            </div>
                            <div>
                                <p className="text-slate-500 text-[10px]">TERLAMBAT</p>
                                <p className="font-bold text-amber-700 text-sm">{selectedStudent.late} Kali</p>
                            </div>
                        </div>

                        <Select
                            label="Bentuk Tindak Lanjut BK"
                            value={followUpForm.actionType}
                            onChange={(e) => setFollowUpForm((p) => ({ ...p, actionType: e.target.value }))}
                            options={FOLLOW_UP_OPTIONS}
                        />

                        <Input
                            label="Konselor BK Penanggung Jawab"
                            required
                            value={followUpForm.counselor}
                            onChange={(e) => setFollowUpForm((p) => ({ ...p, counselor: e.target.value }))}
                        />

                        <Textarea
                            label="Catatan Hasil / Rencana Pembinaan BK"
                            required
                            rows={3}
                            value={followUpForm.notes}
                            onChange={(e) => setFollowUpForm((p) => ({ ...p, notes: e.target.value }))}
                            placeholder="Ringkasan akar masalah ketidakhadiran & jadwal pertemuan wali..."
                        />

                        <div className="space-y-2 pt-1">
                            <Checkbox
                                label="Catat eskalasi ke Pelanggaran Disiplin Kesiswaan"
                                checked={followUpForm.logToDiscipline}
                                onChange={(e) => setFollowUpForm((p) => ({ ...p, logToDiscipline: e.target.checked }))}
                            />
                            <Checkbox
                                label={`Kirim ringkasan ke WhatsApp Wali (${selectedStudent.guardian_name})`}
                                checked={followUpForm.notifyGuardian}
                                onChange={(e) => setFollowUpForm((p) => ({ ...p, notifyGuardian: e.target.checked }))}
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                            <Button type="button" variant="outline" onClick={() => setSelectedStudent(null)}>
                                Batal
                            </Button>
                            <Button type="submit">
                                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                                Simpan Tindak Lanjut BK
                            </Button>
                        </div>
                    </form>
                ) : null}
            </Modal>
        </AppLayout>
    );
}
