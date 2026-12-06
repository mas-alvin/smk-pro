import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { BookOpen, CheckCheck, CheckCircle2, Clock, FileCheck, RefreshCw, Save, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { setLessonMeetingDetailCache } from '../../store/slices/attendanceSlice';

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
    const [statusFilter, setStatusFilter] = useState('all');
    const [syncTime, setSyncTime] = useState('Sinkron gerbang: Aktif');
    const [materi, setMateri] = useState('');
    const [reflection, setReflection] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchDetail = useCallback(async (force = false) => {
        if (!force && cached) {
            setMeeting(cached.meeting);
            setStudents(cached.entries || []);
            setMateri(cached.meeting?.journal_topic || '');
            setReflection(cached.meeting?.learning_objective || '');
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/detail${scheduleQuery}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat data pertemuan.');
            const json = await res.json();
            setMeeting(json.meeting);
            setStudents(json.entries || []);
            setMateri(json.meeting?.journal_topic || '');
            setReflection(json.meeting?.learning_objective || '');
            dispatch(setLessonMeetingDetailCache({ key: detailKey, meeting: json.meeting, entries: json.entries || [] }));
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail pertemuan.');
        } finally {
            setIsLoading(false);
        }
    }, [code, meetingNumber, scheduleQuery, detailKey, cached, dispatch]);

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

    const handleSyncFromGate = () => {
        setStudents((prev) =>
            prev.map((stu) => {
                const mapped =
                    stu.recommended_status === 'PRESENT' || stu.recommended_status === 'LATE' || stu.recommended_status === 'AUTO'
                        ? 'HADIR'
                        : stu.recommended_status === 'SICK'
                          ? 'SAKIT'
                          : stu.recommended_status === 'LEAVE' || stu.recommended_status === 'EXCUSED'
                            ? 'IZIN'
                            : 'ALPA';
                return { ...stu, final_status: mapped };
            }),
        );
        const nowStr = new Date().toTimeString().slice(0, 8);
        setSyncTime(`Sinkron gerbang: ${nowStr} WIB`);
        toast.success(`Berhasil menyinkronkan ${students.length} status kehadiran siswa dari rekomendasi tap gerbang.`);
    };

    const handleMarkAllPresent = () => {
        setStudents((prev) => prev.map((stu) => ({ ...stu, final_status: 'HADIR' })));
        toast.info('Seluruh daftar siswa ditandai Hadir. Jangan lupa simpan jurnal.');
    };

    const handleSave = async (finalize = true) => {
        if (!meeting || saving) return;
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
                    meeting_date: meeting.meeting_date || new Date().toISOString().slice(0, 10),
                    journal_topic: materi || `Pertemuan ke-${meetingNumber}`,
                    learning_objective: reflection || null,
                    entries: students.map((s) => ({
                        person_id: s.person_id,
                        final_status: s.final_status,
                        override_reason: s.override_reason || null,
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

    const filteredStudents = useMemo(
        () => students.filter((s) => statusFilter === 'all' || s.final_status === statusFilter),
        [students, statusFilter],
    );

    const columns = useMemo(
        () => [
            {
                header: 'Identitas Siswa',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <Link href={`/civitas/siswa/${row.original.person_id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                            {row.original.student_name}
                        </Link>
                        <div className="text-[11px] text-slate-400 font-mono">NISN {row.original.identity_number || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Rekomendasi Tap Gerbang',
                accessorKey: 'recommended_status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'PRESENT' ? 'emerald' : getValue() === 'LATE' ? 'amber' : getValue() === 'ABSENT' ? 'rose' : 'blue'}>
                        {getValue()}
                    </Badge>
                ),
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
                header: 'Keterangan',
                accessorKey: 'override_reason',
                cell: ({ row }) => (
                    <Input
                        size="sm"
                        value={row.original.override_reason || ''}
                        placeholder="Beri keterangan..."
                        onChange={(e) => {
                            const nextNote = e.target.value;
                            setStudents((prev) =>
                                prev.map((s) => (s.person_id === row.original.person_id ? { ...s, override_reason: nextNote } : s)),
                            );
                        }}
                        containerClassName="min-w-[180px]"
                    />
                ),
            },
        ],
        [],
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
                            </div>
                            <p className="text-xs text-slate-500">
                                {meeting?.class_name || '-'} &bull; Tanggal {meeting?.meeting_date || '-'} &bull; Pertemuan ke-{meetingNumber}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" leftIcon={CheckCheck} onClick={handleMarkAllPresent} disabled={!meeting}>
                            Tandai Semua Hadir
                        </Button>
                        <Button variant="primary" size="sm" leftIcon={RefreshCw} onClick={handleSyncFromGate} disabled={!meeting}>
                            Ambil Data Tap Gerbang Hari Ini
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
                subtitle="Gunakan tombol cepat H / I / S / A atau ubah catatan di sebelah kanan."
                countLabel="Siswa"
                searchPlaceholder="Cari nama atau NISN..."
                data={filteredStudents}
                columns={columns}
                loading={isLoading && !meeting}
                exportFilename={`absensi-${code}-p${meetingNumber}.csv`}
                filters={(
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
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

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
        </AppLayout>
    );
}
