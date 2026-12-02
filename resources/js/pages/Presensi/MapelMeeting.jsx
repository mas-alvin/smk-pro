import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { BookOpen, CheckCheck, CheckCircle2, Clock, FileCheck, RefreshCw, Save, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';

const INITIAL_STUDENTS = [
    { id: 'sis-001', nis: '0081234567', name: 'Randi Pangalila Putra', gateLog: 'Tap Masuk 06:34:12 WIB', gateStatus: 'PRESENT', status: 'PRESENT', note: '' },
    { id: 'sis-005', nis: '0081234571', name: 'Faris Dimas Hidayatullah', gateLog: 'Otomatis (Piket Lab & Bengkel)', gateStatus: 'PRESENT', status: 'PRESENT', note: 'Presensi Otomatis Piket Lab Pagi' },
    { id: 'sis-002', nis: '0081234568', name: 'Muhammad Ilham', gateLog: 'Tap Masuk 07:12:20 WIB', gateStatus: 'LATE', status: 'LATE', note: 'Terlambat tap gerbang 12 menit' },
    { id: 'sis-003', nis: '0081234569', name: 'Muhammad Zaky Al-Faruq', gateLog: 'E-Perizinan (Lomba LKS)', gateStatus: 'LEAVE', status: 'LEAVE', note: 'Delegasi LKS Provinsi' },
    { id: 'sis-008', nis: '0081234574', name: 'Bagus Setiawan', gateLog: 'Belum Tap Gerbang', gateStatus: 'ABSENT', status: 'ABSENT', note: 'Otomatis Alpa (belum tap gerbang)' },
];

const QUICK_STATUS_BUTTONS = [
    { code: 'PRESENT', short: 'H', label: 'Hadir', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
    { code: 'LATE', short: 'T', label: 'Terlambat', activeCls: 'bg-amber-500 text-white border-amber-500' },
    { code: 'SICK', short: 'S', label: 'Sakit', activeCls: 'bg-sky-600 text-white border-sky-600' },
    { code: 'LEAVE', short: 'I', label: 'Izin', activeCls: 'bg-blue-600 text-white border-blue-600' },
    { code: 'ABSENT', short: 'A', label: 'Alpa', activeCls: 'bg-rose-600 text-white border-rose-600' },
];

export default function PresensiMapelMeeting({ code = 'MKB-RPL-01', meetingNumber = 12 }) {
    const [students, setStudents] = useState(INITIAL_STUDENTS);
    const [statusFilter, setStatusFilter] = useState('all');
    const [syncTime, setSyncTime] = useState('Sinkron gerbang: Aktif');
    const [materi, setMateri] = useState('Implementasi REST API & Token Authentication');
    const [reflection, setReflection] = useState('Praktikum berjalan kondusif di Lab RPL 1; 95% siswa berhasil uji endpoint.');

    const stats = useMemo(
        () => ({
            present: students.filter((s) => s.status === 'PRESENT').length,
            late: students.filter((s) => s.status === 'LATE').length,
            excused: students.filter((s) => s.status === 'SICK' || s.status === 'LEAVE').length,
            absent: students.filter((s) => s.status === 'ABSENT').length,
        }),
        [students],
    );

    const handleSyncFromGate = () => {
        setStudents((prev) =>
            prev.map((stu) => ({
                ...stu,
                status: stu.gateStatus,
                note: stu.gateStatus === 'ABSENT' && !stu.note ? 'Belum ada tap gerbang (Otomatis Alpa)' : stu.note,
            })),
        );
        const nowStr = new Date().toTimeString().slice(0, 8);
        setSyncTime(`Sinkron gerbang: ${nowStr} WIB`);
        toast.success(`Berhasil menarik ${students.length} status kehadiran siswa dari tap gerbang hari ini.`);
    };

    const handleMarkAllPresent = () => {
        setStudents((prev) => prev.map((stu) => ({ ...stu, status: 'PRESENT' })));
        toast.info('Seluruh daftar siswa ditandai Hadir. Jangan lupa simpan jurnal.');
    };

    const filteredStudents = useMemo(
        () => students.filter((s) => statusFilter === 'all' || s.status === statusFilter),
        [students, statusFilter],
    );

    const columns = useMemo(
        () => [
            {
                header: 'Identitas Siswa',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <Link href={`/civitas/siswa/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                            {row.original.name}
                        </Link>
                        <div className="text-[11px] text-slate-400 font-mono">NISN {row.original.nis}</div>
                    </div>
                ),
            },
            {
                header: 'Riwayat Tap Gerbang',
                accessorKey: 'gateLog',
                cell: ({ row }) => (
                    <Badge
                        tone={
                            row.original.gateStatus === 'PRESENT'
                                ? 'emerald'
                                : row.original.gateStatus === 'LATE'
                                  ? 'amber'
                                  : row.original.gateStatus === 'LEAVE'
                                    ? 'blue'
                                    : 'rose'
                        }
                        dot
                    >
                        {row.original.gateLog}
                    </Badge>
                ),
            },
            {
                header: 'Status Mapel (1-Klik)',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-sm border border-slate-200">
                        {QUICK_STATUS_BUTTONS.map((opt) => {
                            const active = row.original.status === opt.code;
                            return (
                                <button
                                    key={opt.code}
                                    type="button"
                                    title={opt.label}
                                    onClick={() =>
                                        setStudents((prev) =>
                                            prev.map((s) => (s.nis === row.original.nis ? { ...s, status: opt.code } : s)),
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
                accessorKey: 'note',
                cell: ({ row }) => (
                    <Input
                        size="sm"
                        value={row.original.note}
                        placeholder="Beri keterangan..."
                        onChange={(e) => {
                            const nextNote = e.target.value;
                            setStudents((prev) =>
                                prev.map((s) => (s.nis === row.original.nis ? { ...s, note: nextNote } : s)),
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
                { label: code, href: `/presensi/mapel/${code}` },
                { label: `Pertemuan ke-${meetingNumber}` },
            ]}
        >
            <PageHeader
                variant="detail"
                icon={BookOpen}
                backHref={`/presensi/mapel/${code}`}
                backTooltip="Kembali ke matriks pertemuan"
                title={`Pertemuan ke-${meetingNumber} • ${code}`}
                description="Validasi kehadiran siswa 1-klik berdasarkan tap gerbang hari ini. Siswa yang belum tap otomatis Alpa sampai disesuaikan guru."
            />

            {/* Teacher Gate Info & Sync Controls Card */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">AF</div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="font-bold text-slate-900 text-sm">Ahmad Fauzi, S.Kom</h2>
                                <Badge tone="emerald" dot>Guru Sudah Tap Gerbang • 06:38:10 WIB</Badge>
                            </div>
                            <p className="text-xs text-slate-500">
                                XII RPL 1 (Lab Komputer RPL 1) &bull; GATE-PUTRA-01 &bull; Pertemuan ke-{meetingNumber}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" leftIcon={CheckCheck} onClick={handleMarkAllPresent}>
                            Tandai Semua Hadir
                        </Button>
                        <Button variant="primary" size="sm" leftIcon={RefreshCw} onClick={handleSyncFromGate}>
                            Ambil Data Tap Gerbang Hari Ini
                        </Button>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                    <p>
                        <strong>Sinkronisasi Otomatis:</strong> Tap gerbang &rarr; <em>Hadir / Terlambat</em>, Piket/E-Perizinan &rarr; <em>Hadir / Izin</em>, <strong>belum tap &rarr; Otomatis Alpa</strong>.
                    </p>
                    <span className="font-mono text-emerald-700 font-semibold shrink-0">{syncTime}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="HADIR (TAP GERBANG)" value={stats.present} unit="Siswa" subtitle="Tercatat hadir di kelas" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT MASUK" value={stats.late} unit="Siswa" subtitle="Tap melewati 07:00 WIB" color="orange" icon={Clock} />
                <StatCard title="SAKIT / IZIN RESMI" value={stats.excused} unit="Siswa" subtitle="Sinkron dari E-Perizinan" color="purple" icon={FileCheck} />
                <StatCard title="OTOMATIS ALPA (BELUM TAP)" value={stats.absent} unit="Siswa" subtitle="Tidak ada tap gerbang" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title={`Daftar Hadir Siswa — Pertemuan ke-${meetingNumber}`}
                subtitle="Gunakan tombol cepat H / T / S / I / A atau ubah catatan di sebelah kanan."
                countLabel="Siswa"
                searchPlaceholder="Cari nama atau NISN..."
                data={filteredStudents}
                columns={columns}
                exportFilename={`absensi-${code}-p${meetingNumber}.csv`}
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'PRESENT', label: 'Hadir' },
                            { value: 'LATE', label: 'Terlambat' },
                            { value: 'LEAVE', label: 'Izin' },
                            { value: 'SICK', label: 'Sakit' },
                            { value: 'ABSENT', label: 'Alpa' },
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
                    <Input
                        label="Materi / Pokok Bahasan KBM"
                        required
                        value={materi}
                        onChange={(e) => setMateri(e.target.value)}
                    />
                    <Textarea
                        label="Catatan & Refleksi Pertemuan"
                        rows={2}
                        value={reflection}
                        onChange={(e) => setReflection(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                        Ringkasan saat ini: <strong className="text-emerald-700">{stats.present} Hadir</strong>,{' '}
                        <strong className="text-amber-700">{stats.late} Telat</strong>,{' '}
                        <strong className="text-blue-700">{stats.excused} Izin/Sakit</strong>,{' '}
                        <strong className="text-rose-700">{stats.absent} Alpa</strong>.
                    </p>
                    <Button
                        variant="primary"
                        size="md"
                        leftIcon={Save}
                        onClick={() =>
                            toast.success(
                                `Jurnal & absensi pertemuan ke-${meetingNumber} tersimpan (${stats.present} Hadir, ${stats.late} Telat, ${stats.absent} Alpa).`,
                            )
                        }
                    >
                        Simpan Jurnal &amp; Validasi Kehadiran
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
