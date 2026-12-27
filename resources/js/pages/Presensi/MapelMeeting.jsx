import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, CheckCheck, CheckCircle2, ChevronDown, Clock, FileCheck, Plus, RefreshCw, RotateCcw, Save, ShieldAlert, Tag, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { setLessonMeetingDetailCache } from '../../store/slices/attendanceSlice';
import { getLabelTemplate, LABEL_TEMPLATE_OPTIONS } from '../../utils/journalLabelTemplates';

const QUICK_STATUS_BUTTONS = [
    { code: 'HADIR', short: 'H', label: 'Hadir', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
    { code: 'IZIN', short: 'I', label: 'Izin', activeCls: 'bg-blue-600 text-white border-blue-600' },
    { code: 'SAKIT', short: 'S', label: 'Sakit', activeCls: 'bg-sky-600 text-white border-sky-600' },
    { code: 'ALPA', short: 'A', label: 'Alpa', activeCls: 'bg-rose-600 text-white border-rose-600' },
];

export default function PresensiMapelMeeting({ code = 'PPLG-WEB', meetingNumber = 1, scheduleId = null }) {
    const resolvedScheduleId = scheduleId ?? (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('schedule_id') : null);
    const scheduleQuery = resolvedScheduleId ? `?schedule_id=${encodeURIComponent(resolvedScheduleId)}` : '';
    const dispatch = useDispatch();
    const detailKey = `${code}|${resolvedScheduleId || 'default'}|${meetingNumber}`;
    const cached = useSelector((state) => state.attendance?.lessonMeetingCache?.meetingDetail?.[detailKey]);

    const [meeting, setMeeting] = useState(cached?.meeting || null);
    const [students, setStudents] = useState(cached?.entries || []);
    const [availableLabels, setAvailableLabels] = useState(cached?.available_labels || []);
    const [statusFilter, setStatusFilter] = useState('all');
    const [labelFilter, setLabelFilter] = useState('all');
    const [syncTime, setSyncTime] = useState('Sinkron gerbang: Aktif');
    const [materi, setMateri] = useState('');
    const [reflection, setReflection] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [meetingDate, setMeetingDate] = useState(cached?.meeting?.meeting_date || new Date().toISOString().slice(0, 10));
    const [labelPopover, setLabelPopover] = useState(null);
    const [newLabelName, setNewLabelName] = useState('');
    const [newLabelSeverity, setNewLabelSeverity] = useState('warning');
    const [savingLabel, setSavingLabel] = useState(false);
    const [togglingLabelKey, setTogglingLabelKey] = useState(null);

    const updateCache = useCallback(
        (nextMeeting, nextStudents, nextLabels) => {
            dispatch(
                setLessonMeetingDetailCache({
                    key: detailKey,
                    meeting: nextMeeting,
                    entries: nextStudents,
                    available_labels: nextLabels,
                }),
            );
        },
        [dispatch, detailKey],
    );

    const fetchDetail = useCallback(async (force = false) => {
        if (!force && cached && Array.isArray(cached.available_labels)) {
            setMeeting(cached.meeting);
            setStudents(cached.entries || []);
            setAvailableLabels(cached.available_labels || []);
            setMateri(cached.meeting?.journal_topic || '');
            setReflection(cached.meeting?.learning_objective || '');
            if (cached.meeting?.meeting_date) setMeetingDate(cached.meeting.meeting_date);
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/detail${scheduleQuery}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat data pertemuan.');
            const json = await res.json();
            const nextEntries = json.entries || [];
            const nextLabels = json.available_labels || [];
            setMeeting(json.meeting);
            setStudents(nextEntries);
            setAvailableLabels(nextLabels);
            setMateri(json.meeting?.journal_topic || '');
            setReflection(json.meeting?.learning_objective || '');
            if (json.meeting?.meeting_date) setMeetingDate(json.meeting.meeting_date);
            updateCache(json.meeting, nextEntries, nextLabels);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail pertemuan.');
        } finally {
            setIsLoading(false);
        }
    }, [code, meetingNumber, scheduleQuery, cached, updateCache]);

    useEffect(() => {
        fetchDetail(false);
    }, [fetchDetail]);

    const stats = useMemo(
        () => ({
            hadir: students.filter((s) => s.final_status === 'HADIR').length,
            lateGate: students.filter((s) => s.recommended_status === 'LATE').length,
            excused: students.filter((s) => s.final_status === 'SAKIT' || s.final_status === 'IZIN').length,
            absent: students.filter((s) => s.final_status === 'ALPA').length,
        }),
        [students],
    );

    const handleSyncFromGate = async () => {
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/detail${scheduleQuery}`, {
                headers: { Accept: 'application/json' },
            });
            const json = res.ok ? await res.json() : null;
            if (json?.meeting) setMeeting(json.meeting);
            if (json?.meeting?.is_future || meeting?.is_future) {
                const targetDate = json?.meeting?.meeting_date || meeting?.meeting_date || '-';
                toast.info(`Pertemuan ke-${meetingNumber} dijadwalkan pada ${targetDate}. Data tap gerbang belum tersedia sebelum tanggal pertemuan tiba.`);
                return;
            }
            const sourceStudents = Array.isArray(json?.entries) ? json.entries : students;
            const synced = sourceStudents.map((stu) => {
                const mapped =
                    stu.recommended_status === 'PRESENT'
                    || stu.recommended_status === 'LATE'
                    || stu.recommended_status === 'AUTO'
                    || stu.recommended_status === 'OFFICIAL_DUTY'
                        ? 'HADIR'
                        : stu.recommended_status === 'SICK'
                          ? 'SAKIT'
                          : stu.recommended_status === 'LEAVE' || stu.recommended_status === 'EXCUSED'
                            ? 'IZIN'
                            : 'ALPA';
                return { ...stu, final_status: mapped };
            });
            setStudents(synced);
            const nowStr = new Date().toTimeString().slice(0, 8);
            setSyncTime(`Sinkron gerbang: ${nowStr} WIB`);
            toast.success(`Berhasil menyinkronkan ${synced.length} status kehadiran siswa dari gerbang tanggal ${json?.meeting?.meeting_date || meeting?.meeting_date || 'hari ini'}.`);
        } catch {
            toast.error('Gagal mengambil data gerbang terbaru.');
        }
    };

    const handleResetMeetingAttendance = async () => {
        if (resetting) return;
        setResetting(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/reset`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    schedule_id: meeting?.schedule_id || resolvedScheduleId || null,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mereset absensi pertemuan.');
                return;
            }
            const cleared = students.map((stu) => ({ ...stu, final_status: null, is_overridden: false }));
            const nextMeeting = meeting ? { ...meeting, status: 'DRAFT' } : meeting;
            setStudents(cleared);
            setMeeting(nextMeeting);
            updateCache(nextMeeting, cleared, availableLabels);
            setShowResetModal(false);
            toast.warning(json.message || `Absensi pertemuan ke-${meetingNumber} telah di-reset.`);
        } catch {
            toast.error('Gagal mereset absensi pertemuan.');
        } finally {
            setResetting(false);
        }
    };

    const handleMarkAllPresent = () => {
        setStudents((prev) => prev.map((stu) => ({ ...stu, final_status: 'HADIR' })));
        toast.info('Seluruh daftar siswa ditandai Hadir. Jangan lupa simpan jurnal.');
    };

    const handleSave = async (finalize = true) => {
        if (!meeting || saving) return;
        const hasUnfilled = students.some((s) => !s.final_status);
        if (hasUnfilled) {
            toast.error('Masih ada siswa yang status kehadirannya belum dipilih (H / I / S / A).');
            return;
        }
        setSaving(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/simpan`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    schedule_id: meeting.schedule_id || null,
                    meeting_date: meetingDate || meeting.meeting_date || new Date().toISOString().slice(0, 10),
                    journal_topic: materi || `Pertemuan ke-${meetingNumber}`,
                    learning_objective: reflection || null,
                    entries: students.map((s) => ({
                        person_id: s.person_id,
                        final_status: s.final_status,
                        label_ids: s.label_ids || [],
                    })),
                    finalize,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan presensi pertemuan.');
                return;
            }
            toast.success(`Jurnal & absensi pertemuan ke-${meetingNumber} tersimpan (${stats.hadir} Hadir, ${stats.excused} Izin/Sakit, ${stats.absent} Alpa).`);
            fetchDetail(true);
        } finally {
            setSaving(false);
        }
    };

    const syncStudentLabels = useCallback(
        async (personId, nextLabelIds, optimisticLabels) => {
            const scheduleTarget = meeting?.schedule_id || resolvedScheduleId;
            if (!scheduleTarget) {
                toast.error('Jadwal pertemuan belum ditemukan.');
                return false;
            }
            const prevSnapshot = students;
            setStudents((prev) =>
                prev.map((s) =>
                    s.person_id === personId
                        ? { ...s, label_ids: nextLabelIds, labels: optimisticLabels }
                        : s,
                ),
            );
            try {
                const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
                const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/labels`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrf,
                    },
                    body: JSON.stringify({
                        schedule_id: Number(scheduleTarget),
                        person_id: Number(personId),
                        label_ids: nextLabelIds,
                    }),
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal menyimpan label siswa.');
                const serverLabels = json.labels || [];
                const nextStudents = prevSnapshot.map((s) =>
                    s.person_id === personId
                        ? { ...s, label_ids: serverLabels.map((l) => l.id), labels: serverLabels }
                        : s,
                );
                setStudents(nextStudents);
                updateCache(meeting, nextStudents, availableLabels);
                return true;
            } catch (err) {
                setStudents(prevSnapshot);
                toast.error(err.message || 'Gagal memperbarui label siswa.');
                return false;
            }
        },
        [meeting, resolvedScheduleId, students, code, meetingNumber, updateCache, availableLabels],
    );

    const handleToggleStudentLabel = useCallback(
        async (student, labelObj) => {
            const key = `${student.person_id}-${labelObj.id}`;
            if (togglingLabelKey === key) return;
            setTogglingLabelKey(key);
            const currentIds = student.label_ids || (student.labels || []).map((l) => l.id);
            const exists = currentIds.includes(labelObj.id);
            const nextIds = exists ? currentIds.filter((id) => id !== labelObj.id) : [...currentIds, labelObj.id];
            const optimisticLabels = nextIds
                .map((id) => availableLabels.find((l) => l.id === id) || (student.labels || []).find((l) => l.id === id))
                .filter(Boolean);
            await syncStudentLabels(student.person_id, nextIds, optimisticLabels);
            setTogglingLabelKey(null);
        },
        [availableLabels, syncStudentLabels, togglingLabelKey],
    );

    const handleCreateAndAttachLabel = async (e) => {
        e.preventDefault();
        const trimmedName = newLabelName.trim();
        const scheduleTarget = meeting?.schedule_id || resolvedScheduleId;
        if (!trimmedName || !scheduleTarget || savingLabel) return;

        setSavingLabel(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/mapel/labels', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    schedule_id: Number(scheduleTarget),
                    name: trimmedName,
                    severity: newLabelSeverity,
                }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.message || 'Gagal membuat label baru.');
            const created = json.data;
            const nextAvailable = availableLabels.some((l) => l.id === created.id)
                ? availableLabels.map((l) => (l.id === created.id ? created : l))
                : [...availableLabels, created];
            setAvailableLabels(nextAvailable);
            setNewLabelName('');

            if (labelPopover?.personId) {
                const targetStudent = students.find((s) => s.person_id === labelPopover.personId);
                if (targetStudent) {
                    const currentIds = targetStudent.label_ids || (targetStudent.labels || []).map((l) => l.id);
                    if (!currentIds.includes(created.id)) {
                        const nextIds = [...currentIds, created.id];
                        const optimisticLabels = [...(targetStudent.labels || []), created];
                        await syncStudentLabels(targetStudent.person_id, nextIds, optimisticLabels);
                    }
                }
            }
            toast.success(`Label "${created.name}" (${getLabelTemplate(created.severity).shortLabel}) siap digunakan.`);
        } catch (err) {
            toast.error(err.message || 'Gagal membuat label baru.');
        } finally {
            setSavingLabel(false);
        }
    };

    const handleDeleteMasterLabel = async (labelObj) => {
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/mapel/labels/${labelObj.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.message || 'Gagal menghapus label.');
            const nextAvailable = availableLabels.filter((l) => l.id !== labelObj.id);
            const nextStudents = students.map((s) => ({
                ...s,
                label_ids: (s.label_ids || []).filter((id) => id !== labelObj.id),
                labels: (s.labels || []).filter((l) => l.id !== labelObj.id),
            }));
            setAvailableLabels(nextAvailable);
            setStudents(nextStudents);
            updateCache(meeting, nextStudents, nextAvailable);
            toast.success(json.message || `Label "${labelObj.name}" dihapus.`);
        } catch (err) {
            toast.error(err.message || 'Gagal menghapus label.');
        }
    };

    const openPopoverForStudent = (event, student) => {
        if (labelPopover?.personId === student.person_id) {
            setLabelPopover(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const popoverWidth = 340;
        const popoverHeight = 410;
        const maxLeft = Math.max(12, window.innerWidth - popoverWidth - 16);
        const left = Math.min(Math.max(12, rect.left), maxLeft);
        const fitsBelow = rect.bottom + 6 + popoverHeight <= window.innerHeight - 12;
        const top = fitsBelow
            ? rect.bottom + 6
            : Math.max(12, rect.top - popoverHeight - 6);
        setLabelPopover({
            personId: student.person_id,
            studentName: student.student_name,
            top,
            left,
        });
    };

    const filteredStudents = useMemo(
        () =>
            students.filter((s) => {
                const passStatus = statusFilter === 'all' || s.final_status === statusFilter;
                if (!passStatus) return false;
                if (labelFilter === 'all') return true;
                const ids = s.label_ids || (s.labels || []).map((l) => l.id);
                if (labelFilter === 'has_any') return ids.length > 0;
                if (labelFilter === 'none') return ids.length === 0;
                return ids.includes(Number(labelFilter));
            }),
        [students, statusFilter, labelFilter],
    );

    const meetingLabelSummary = useMemo(() => {
        const grouped = {};
        students.forEach((s) => {
            (s.labels || []).forEach((lbl) => {
                if (!grouped[lbl.id]) {
                    grouped[lbl.id] = { ...lbl, students: [] };
                }
                grouped[lbl.id].students.push({
                    person_id: s.person_id,
                    student_name: s.student_name,
                });
            });
        });
        return Object.values(grouped);
    }, [students]);

    const activePopoverStudent = useMemo(
        () => (labelPopover ? students.find((s) => s.person_id === labelPopover.personId) || null : null),
        [labelPopover, students],
    );

    const columns = useMemo(
        () => [
            {
                header: 'Identitas Siswa',
                accessorKey: 'student_name',
                cell: ({ row }) => {
                    const historyLabels = row.original.history_labels || [];
                    return (
                        <div className="space-y-1">
                            <div>
                                <Link href={`/civitas/siswa/${row.original.person_id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                    {row.original.student_name}
                                </Link>
                                <div className="text-[11px] text-slate-400 font-mono">NISN {row.original.identity_number || '-'}</div>
                            </div>
                            {historyLabels.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                    <span className="text-[10px] text-slate-400">Riwayat:</span>
                                    {historyLabels.slice(0, 4).map((hl, idx) => {
                                        const tpl = getLabelTemplate(hl.severity);
                                        return (
                                            <span
                                                key={`${hl.meeting_number}-${hl.label_name}-${idx}`}
                                                title={`Pertemuan ke-${hl.meeting_number}: ${hl.label_name} (${tpl.shortLabel})`}
                                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-medium border ${tpl.chipClass}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${tpl.dotClass}`} />
                                                P{hl.meeting_number}: {hl.label_name}
                                            </span>
                                        );
                                    })}
                                    {historyLabels.length > 4 && (
                                        <span className="text-[10px] text-slate-400">+{historyLabels.length - 4} lagi</span>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                header: 'Rekomendasi Tap Gerbang',
                accessorKey: 'recommended_status',
                cell: ({ getValue }) => {
                    const val = getValue();
                    if (!val || val === 'BELUM') {
                        return <Badge tone="slate">BELUM TERJADWAL</Badge>;
                    }
                    return (
                        <Badge tone={val === 'PRESENT' ? 'emerald' : val === 'LATE' ? 'amber' : val === 'ABSENT' ? 'rose' : 'blue'}>
                            {val}
                        </Badge>
                    );
                },
            },
            {
                header: 'Presensi Cepat (H / I / S / A)',
                accessorKey: 'final_status',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1">
                        {QUICK_STATUS_BUTTONS.map((opt) => {
                            const active = row.original.final_status === opt.code;
                            return (
                                <button
                                    key={opt.code}
                                    type="button"
                                    title={opt.label}
                                    onClick={() =>
                                        setStudents((prev) =>
                                            prev.map((s) => (s.person_id === row.original.person_id ? { ...s, final_status: opt.code } : s)),
                                        )
                                    }
                                    className={`w-7 h-6 rounded-sm border text-[11px] font-bold transition-colors cursor-pointer ${
                                        active
                                            ? opt.activeCls
                                            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                                    }`}
                                >
                                    {opt.short}
                                </button>
                            );
                        })}
                    </div>
                ),
            },
            {
                header: 'Label Siswa (Khusus Guru & Mapel Ini)',
                accessorKey: 'labels',
                cell: ({ row }) => {
                    const student = row.original;
                    const studentLabels = student.labels || [];
                    const isOpen = labelPopover?.personId === student.person_id;
                    return (
                        <div className="flex flex-wrap items-center gap-1.5 min-w-[230px]">
                            {studentLabels.map((lbl) => {
                                const tpl = getLabelTemplate(lbl.severity);
                                return (
                                    <Badge
                                        key={lbl.id}
                                        tone={tpl.tone}
                                        dot
                                        className={`${tpl.badgeClass} pr-1`}
                                    >
                                        <span>{lbl.name}</span>
                                        <span className="text-[9px] uppercase opacity-75">[{tpl.shortLabel}]</span>
                                        <button
                                            type="button"
                                            title={`Hapus label ${lbl.name}`}
                                            onClick={() => handleToggleStudentLabel(student, lbl)}
                                            className="ml-0.5 rounded-full hover:bg-black/10 p-0.5 cursor-pointer"
                                        >
                                            <X className="w-2.5 h-2.5" />
                                        </button>
                                    </Badge>
                                );
                            })}
                            <button
                                type="button"
                                onClick={(e) => openPopoverForStudent(e, student)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    isOpen
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                                        : 'bg-white border-dashed border-slate-300 text-slate-600 hover:border-emerald-500 hover:text-emerald-700'
                                }`}
                            >
                                <Tag className="w-3 h-3" />
                                <span>{studentLabels.length > 0 ? 'Ubah Label' : '+ Pilih / Buat Label'}</span>
                                <ChevronDown className="w-3 h-3" />
                            </button>
                        </div>
                    );
                },
            },
        ],
        [labelPopover, availableLabels, togglingLabelKey, handleToggleStudentLabel],
    );

    return (
        <AppLayout
            title={`Pertemuan ke-${meetingNumber} — ${code}`}
            breadcrumb={[
                { label: 'Presensi Harian & Mapel', href: '/presensi/mapel' },
                { label: 'Absensi & Jurnal Mapel', href: '/presensi/mapel' },
                { label: code, href: `/presensi/mapel/${code}${scheduleQuery}` },
                { label: `Pertemuan ke-${meetingNumber}` },
            ]}
        >
            <PageHeader
                variant="detail"
                icon={BookOpen}
                backHref={`/presensi/mapel/${code}${scheduleQuery}`}
                backTooltip="Kembali ke matriks pertemuan"
                title={`Pertemuan ke-${meetingNumber} • ${code}`}
                description="Validasi kehadiran siswa 1-klik berdasarkan tap gerbang hari ini. Siswa yang belum tap otomatis Alpa sampai disesuaikan guru."
            />

            {/* Teacher Gate Info & Sync Controls Card */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {meeting?.teacher_name ? meeting.teacher_name.slice(0, 2).toUpperCase() : 'GP'}
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="font-bold text-slate-900 text-sm">{meeting?.teacher_name || 'Guru Pengampu'}</h2>
                                <Badge tone={meeting?.status === 'FINALIZED' ? 'emerald' : 'amber'} dot>
                                    {meeting ? `${meeting.subject_name} • ${meeting.status}` : 'Pertemuan Belum Dibuka'}
                                </Badge>
                                {meeting?.is_future && (
                                    <Badge tone="slate">Tanggal Pertemuan Mendatang</Badge>
                                )}
                            </div>
                            <p className="text-xs text-slate-500">
                                {meeting?.class_name || '-'} &bull; Hari {meeting?.schedule_day || '-'} &bull; Tanggal {meeting?.meeting_date || '-'} &bull; Pertemuan ke-{meetingNumber}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Input
                            type="date"
                            size="sm"
                            value={meetingDate}
                            onChange={(e) => setMeetingDate(e.target.value)}
                            className="h-8 text-xs w-40"
                            title="Tanggal Pertemuan"
                        />
                        <Button variant="secondary" size="sm" leftIcon={CheckCheck} onClick={handleMarkAllPresent} disabled={!meeting}>
                            Tandai Semua Hadir
                        </Button>
                        <Button
                            variant="danger"
                            size="sm"
                            leftIcon={RotateCcw}
                            onClick={() => setShowResetModal(true)}
                            disabled={!meeting}
                        >
                            Reset Absensi
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={RefreshCw}
                            onClick={handleSyncFromGate}
                            disabled={!meeting}
                            title="Tarik data absensi gerbang sesuai tanggal pertemuan"
                        >
                            {meetingDate ? `Ambil Data Tap Gerbang (${meetingDate})` : 'Ambil Data Tap Gerbang'}
                        </Button>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                    <p>
                        <strong>Sinkronisasi Otomatis:</strong> Tap gerbang &rarr; <em>Hadir</em>, Piket/E-Perizinan &rarr; <em>Hadir / Izin</em>, <strong>belum tap &rarr; Otomatis Alpa</strong>.
                    </p>
                    <span className="font-mono text-emerald-700 font-semibold shrink-0">{syncTime}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="HADIR (KELAS)" value={stats.hadir} unit="Siswa" subtitle="Tercatat hadir di kelas" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT GERBANG" value={stats.lateGate} unit="Siswa" subtitle="Tap melewati 07:00 WIB" color="orange" icon={Clock} />
                <StatCard title="SAKIT / IZIN RESMI" value={stats.excused} unit="Siswa" subtitle="Sinkron dari E-Perizinan" color="purple" icon={FileCheck} />
                <StatCard title="ALPA (BELUM TAP)" value={stats.absent} unit="Siswa" subtitle="Tidak ada tap gerbang" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title={`Daftar Hadir Siswa — Pertemuan ke-${meetingNumber}`}
                subtitle="Gunakan tombol cepat H / I / S / A atau pilih label siswa di sebelah kanan."
                countLabel="Siswa"
                searchPlaceholder="Cari nama atau NISN..."
                data={filteredStudents}
                columns={columns}
                loading={isLoading && !meeting}
                exportFilename={`absensi-${code}-p${meetingNumber}.csv`}
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'HADIR', label: 'Hadir' },
                                { value: 'IZIN', label: 'Izin' },
                                { value: 'SAKIT', label: 'Sakit' },
                                { value: 'ALPA', label: 'Alpa' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Label:"
                            size="sm"
                            value={labelFilter}
                            onChange={(e) => setLabelFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Label' },
                                { value: 'has_any', label: 'Sudah Punya Label' },
                                { value: 'none', label: 'Belum Punya Label' },
                                ...availableLabels.map((lbl) => ({
                                    value: String(lbl.id),
                                    label: `${lbl.name} (${getLabelTemplate(lbl.severity).shortLabel})`,
                                })),
                            ]}
                        />
                    </div>
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setLabelFilter('all');
                }}
            />

            {/* Monitoring Label Pertemuan Ini */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            <Tag className="w-4 h-4 text-emerald-700" />
                            Monitoring Label Siswa — Pertemuan ke-{meetingNumber}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Label bersifat privat untuk Anda dan jadwal mapel ini saja (tidak masuk data pelanggaran atau guru lain).
                        </p>
                    </div>
                    <Link
                        href={`/presensi/mapel/${encodeURIComponent(code)}${scheduleQuery}`}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline shrink-0"
                    >
                        Lihat Monitoring Lintas Pertemuan &rarr;
                    </Link>
                </div>

                {meetingLabelSummary.length === 0 ? (
                    <p className="text-xs text-slate-500">
                        Belum ada siswa yang diberi label pada pertemuan ke-{meetingNumber}. Klik tombol <strong>+ Pilih / Buat Label</strong> pada kolom label di tabel absensi untuk menandai siswa.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {meetingLabelSummary.map((item) => {
                            const tpl = getLabelTemplate(item.severity);
                            return (
                                <div key={item.id} className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <Badge tone={tpl.tone} dot className={tpl.badgeClass}>
                                            {item.name}
                                        </Badge>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            {item.students.length} siswa &bull; {tpl.badgeClass}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {item.students.map((st) => (
                                            <span
                                                key={st.person_id}
                                                className="inline-block px-2 py-0.5 rounded-sm bg-white border border-slate-200 text-[11px] text-slate-700"
                                            >
                                                {st.student_name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-600">Template Warna Badge:</span>
                    {LABEL_TEMPLATE_OPTIONS.map((tpl) => (
                        <Badge key={tpl.key} tone={tpl.tone} dot className={tpl.badgeClass}>
                            {tpl.label} ({tpl.badgeClass})
                        </Badge>
                    ))}
                </div>
            </div>

            {/* Jurnal Pertemuan KBM Card */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-slate-900 text-sm md:text-base">Jurnal Pertemuan Mata Pelajaran</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Catat pokok bahasan materi ajar dan simpan validasi kehadiran pertemuan ke-{meetingNumber}.
                        </p>
                    </div>
                    <Badge tone="blue">RTM Ke-{meetingNumber} / 16</Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Materi / Pokok Bahasan KBM" required value={materi} onChange={(e) => setMateri(e.target.value)} />
                    <Textarea label="Catatan & Refleksi Pertemuan" rows={2} value={reflection} onChange={(e) => setReflection(e.target.value)} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                        Ringkasan saat ini: <strong className="text-emerald-700">{stats.hadir} Hadir</strong>,{' '}
                        <strong className="text-blue-700">{stats.excused} Izin/Sakit</strong>,{' '}
                        <strong className="text-rose-700">{stats.absent} Alpa</strong>.
                    </p>
                    <Button variant="primary" size="md" leftIcon={Save} disabled={!meeting || saving} onClick={() => handleSave(true)}>
                        {saving ? 'Menyimpan...' : 'Simpan Jurnal & Validasi Kehadiran'}
                    </Button>
                </div>
            </div>

            <Modal
                open={showResetModal}
                onClose={() => setShowResetModal(false)}
                title={`Reset Absensi Pertemuan ke-${meetingNumber}?`}
                maxWidth="max-w-md"
            >
                <div className="space-y-3 text-xs">
                    <p className="text-slate-600">
                        Seluruh status kehadiran siswa pada <strong>{code} — Pertemuan ke-{meetingNumber}</strong> akan dikosongkan. Setelah itu Anda dapat memilih ulang status H/I/S/A atau menekan tombol <strong>Ambil Data Tap Gerbang</strong>.
                    </p>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowResetModal(false)}>Batal</Button>
                        <Button variant="danger" size="sm" loading={resetting} onClick={handleResetMeetingAttendance}>
                            Ya, Reset Absensi
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Dropdown / Popover Multi-Label & Buat Label Baru */}
            {labelPopover && activePopoverStudent && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setLabelPopover(null)}
                    />
                    <div
                        style={{ top: `${labelPopover.top}px`, left: `${labelPopover.left}px`, width: '340px' }}
                        className="fixed z-50 bg-white rounded-sm border border-slate-200 shadow-xl p-3.5 space-y-3"
                    >
                        <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
                            <div>
                                <div className="text-xs font-bold text-slate-900">Label Siswa — {activePopoverStudent.student_name}</div>
                                <div className="text-[11px] text-slate-500">Pilih lebih dari satu label atau buat label baru</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLabelPopover(null)}
                                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                            {availableLabels.length === 0 ? (
                                <p className="text-[11px] text-slate-400 italic py-2">
                                    Belum ada label tersimpan untuk mapel ini. Buat label baru di bawah.
                                </p>
                            ) : (
                                availableLabels.map((lbl) => {
                                    const tpl = getLabelTemplate(lbl.severity);
                                    const checked = (activePopoverStudent.label_ids || (activePopoverStudent.labels || []).map((l) => l.id)).includes(lbl.id);
                                    return (
                                        <div
                                            key={lbl.id}
                                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm border text-xs ${
                                                checked ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50/50 border-slate-200/80'
                                            }`}
                                        >
                                            <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    disabled={togglingLabelKey === `${activePopoverStudent.person_id}-${lbl.id}`}
                                                    onChange={() => handleToggleStudentLabel(activePopoverStudent, lbl)}
                                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                                />
                                                <Badge tone={tpl.tone} dot className={`${tpl.badgeClass} truncate`}>
                                                    {lbl.name}
                                                </Badge>
                                                <span className="text-[10px] text-slate-400 shrink-0">{tpl.shortLabel}</span>
                                            </label>
                                            <button
                                                type="button"
                                                title={`Hapus permanen label "${lbl.name}"`}
                                                onClick={() => handleDeleteMasterLabel(lbl)}
                                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <form onSubmit={handleCreateAndAttachLabel} className="pt-2.5 border-t border-slate-100 space-y-2.5">
                            <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                                <Plus className="w-3.5 h-3.5 text-emerald-700" />
                                Buat Label Baru (Privat Guru & Mapel Ini)
                            </div>
                            <Input
                                value={newLabelName}
                                onChange={(e) => setNewLabelName(e.target.value)}
                                placeholder="Contoh: Sering Telat / Tidak Bawa Buku"
                                className="text-xs h-8"
                                maxLength={80}
                            />
                            <div className="space-y-1">
                                <div className="text-[11px] font-medium text-slate-600">Pilih Template Warna Badge:</div>
                                <div className="grid grid-cols-2 gap-1.5">
                                    {LABEL_TEMPLATE_OPTIONS.map((tpl) => {
                                        const selected = newLabelSeverity === tpl.key;
                                        return (
                                            <button
                                                key={tpl.key}
                                                type="button"
                                                onClick={() => setNewLabelSeverity(tpl.key)}
                                                className={`flex items-center gap-1.5 px-2 py-1 rounded-sm border text-[11px] font-medium text-left transition-colors cursor-pointer ${
                                                    selected
                                                        ? tpl.buttonSelectedClass
                                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                <span className={`w-2 h-2 rounded-full shrink-0 ${tpl.dotClass}`} />
                                                <span className="truncate">{tpl.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                                    <span>Preview kelas badge:</span>
                                    <Badge
                                        tone={getLabelTemplate(newLabelSeverity).tone}
                                        dot
                                        className={getLabelTemplate(newLabelSeverity).badgeClass}
                                    >
                                        {newLabelName.trim() || 'Nama Label'} &bull; {getLabelTemplate(newLabelSeverity).badgeClass}
                                    </Badge>
                                </div>
                            </div>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                className="w-full"
                                disabled={!newLabelName.trim() || savingLabel}
                            >
                                {savingLabel ? 'Membuat...' : 'Buat & Pasang ke Siswa Ini'}
                            </Button>
                        </form>
                    </div>
                </>
            )}
        </AppLayout>
    );
}
