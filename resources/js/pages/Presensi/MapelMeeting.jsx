import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, FileCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';

const INITIAL_STUDENTS = [
    { nis: '2024001', name: 'Randi Pangalila Putra', gateLog: 'Tap Masuk 06:34:12 WIB', gateStatus: 'PRESENT', status: 'PRESENT', note: '' },
    { nis: '2024005', name: 'Faris Dimas Hidayatullah', gateLog: 'Otomatis (Piket Dapur)', gateStatus: 'PRESENT', status: 'PRESENT', note: 'Presensi Otomatis Piket Dapur' },
    { nis: '20260102', name: 'Muhammad Ilham', gateLog: 'Tap Masuk 07:12:20 WIB', gateStatus: 'LATE', status: 'LATE', note: 'Terlambat tap gerbang 12 menit' },
    { nis: '2024003', name: 'Muhammad Zaky Al-Faruq', gateLog: 'E-Perizinan (Lomba LKS)', gateStatus: 'LEAVE', status: 'LEAVE', note: 'Delegasi LKS Provinsi' },
    { nis: '20260105', name: 'Bagus Setiawan', gateLog: 'Belum Tap Gerbang', gateStatus: 'ABSENT', status: 'ABSENT', note: 'Otomatis Alpa (belum tap gerbang)' },
];

export default function PresensiMapelMeeting({ code = 'MKB-RPL-01', meetingNumber = 12 }) {
    const [students, setStudents] = useState(INITIAL_STUDENTS);
    const [statusFilter, setStatusFilter] = useState('all');
    const [syncTime, setSyncTime] = useState('Sinkron gerbang: Aktif');
    const [materi, setMateri] = useState('Implementasi REST API & Token Authentication');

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

    const filteredStudents = useMemo(
        () => students.filter((s) => statusFilter === 'all' || s.status === statusFilter),
        [students, statusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Siswa & NIS', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400 font-mono">NIS {row.original.nis}</div></div> },
            { header: 'Riwayat Tap Gerbang', accessorKey: 'gateLog', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            {
                header: 'Status Mapel',
                accessorKey: 'status',
                cell: ({ row }) => (
                    <select
                        value={row.original.status}
                        onChange={(e) => {
                            const nextVal = e.target.value;
                            setStudents((prev) => prev.map((s) => (s.nis === row.original.nis ? { ...s, status: nextVal } : s)));
                        }}
                        className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-semibold"
                    >
                        <option value="PRESENT">Hadir</option>
                        <option value="LATE">Terlambat</option>
                        <option value="SICK">Sakit</option>
                        <option value="LEAVE">Izin</option>
                        <option value="ABSENT">Alpa</option>
                    </select>
                ),
            },
            {
                header: 'Keterangan',
                accessorKey: 'note',
                cell: ({ row }) => (
                    <input
                        type="text"
                        value={row.original.note}
                        placeholder="Beri keterangan..."
                        onChange={(e) => {
                            const nextNote = e.target.value;
                            setStudents((prev) => prev.map((s) => (s.nis === row.original.nis ? { ...s, note: nextNote } : s)));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs"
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
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Absensi & Jurnal Mapel', href: '/presensi/mapel' },
                { label: code, href: `/presensi/mapel/${code}` },
                { label: `Pertemuan ke-${meetingNumber}` },
            ]}
        >
            <PageHeader variant="detail" backHref={`/presensi/mapel/${code}`} backTooltip="Kembali ke matriks pertemuan" title={`Pertemuan ke-${meetingNumber} • ${code}`} description="Validasi kehadiran siswa berdasarkan riwayat tap gerbang hari ini. Siswa yang belum tap otomatis terisi Alpa sampai diubah guru." />

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">AF</div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="font-bold text-slate-900 text-sm">Ahmad Fauzi, S.Kom</h2>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Guru Sudah Tap Gerbang &bull; 06:38:10 WIB
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">XII RPL 1 (Lab Komputer RPL 1) &bull; GATE-PUTRA-01 &bull; Pertemuan ke-{meetingNumber}</p>
                        </div>
                    </div>

                    <button type="button" onClick={handleSyncFromGate} className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-2xs cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Ambil Data Tap Gerbang Hari Ini</span>
                    </button>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                    <p><strong>Sinkronisasi Otomatis:</strong> Tap gerbang → <em>Hadir / Terlambat</em>, Piket/E-Perizinan → <em>Hadir/Izin</em>, <strong>belum tap → otomatis Alpa</strong>.</p>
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
                subtitle="Ubah status atau isi keterangan jika siswa izin di jam pelajaran."
                searchPlaceholder="Cari nama atau NIS..."
                data={filteredStudents}
                columns={columns}
                exportFilename={`absensi-${code}-p${meetingNumber}.csv`}
                filters={(
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Status</option>
                        <option value="PRESENT">Hadir</option>
                        <option value="LATE">Terlambat</option>
                        <option value="LEAVE">Izin / Sakit</option>
                        <option value="ABSENT">Alpa</option>
                    </select>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
                <div>
                    <h3 className="font-bold text-slate-800 text-sm md:text-base">Jurnal Pertemuan Mata Pelajaran</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Catat materi ajar dan simpan validasi kehadiran pertemuan ke-{meetingNumber}.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Materi Pembelajaran</label>
                        <input type="text" value={materi} onChange={(e) => setMateri(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                    <div>
                        <label className="block font-semibold text-slate-700 mb-1">Catatan Pertemuan</label>
                        <input type="text" defaultValue="Praktikum berjalan kondusif di Lab RPL 1" className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2" />
                    </div>
                </div>
                <div className="flex justify-end">
                    <button type="button" onClick={() => toast.success(`Jurnal & absensi pertemuan ke-${meetingNumber} tersimpan (${stats.present} Hadir, ${stats.late} Terlambat, ${stats.absent} Alpa).`)} className="px-4 py-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                        Simpan Jurnal &amp; Validasi Kehadiran
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
