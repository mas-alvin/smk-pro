import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, FileCheck, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

const STUDENT_ATTENDANCE = [
    { id: '1', name: 'Randi Pangalila Putra', nis: '2024001', className: 'XII RPL 1', campus: 'Putra', residence: 'Anak Kos', tapIn: '06:34:12', tapOut: '15:12:04', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: '2', name: 'Muhammad Ilham', nis: '20260102', className: 'X TKJ 1', campus: 'Putra', residence: 'Reguler', tapIn: '07:12:20', tapOut: '-', status: 'LATE', statusLabel: 'Terlambat 12 Mnt' },
    { id: '3', name: 'Faris Dimas Hidayatullah', nis: '2024005', className: 'XI TKJ 1', campus: 'Putra', residence: 'Anak Kos', tapIn: 'AUTO (07:00)', tapOut: '-', status: 'AUTO', statusLabel: 'Presensi Otomatis (Piket Dapur)' },
    { id: '4', name: 'Siti Nurhaliza', nis: '20260103', className: 'XI TB 1', campus: 'Putri', residence: 'Anak Kos', tapIn: '06:41:08', tapOut: '15:08:44', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: '5', name: 'Aisyah Putri Azzahra', nis: '2024004', className: 'X TB 1', campus: 'Putri', residence: 'Anak Kos', tapIn: '06:38:15', tapOut: '-', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: '6', name: 'Bagus Setiawan', nis: '20260105', className: 'XII TKJ 2', campus: 'Putra', residence: 'Reguler', tapIn: '-', tapOut: '-', status: 'ABSENT', statusLabel: 'Belum Tap / Alpa' },
];

export default function PresensiSiswa() {
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedStudent, setSelectedStudent] = useState(null);

    const filteredData = useMemo(
        () =>
            STUDENT_ATTENDANCE.filter((row) => {
                if (campusFilter !== 'all' && row.campus !== campusFilter) return false;
                if (statusFilter !== 'all' && row.status !== statusFilter) return false;
                return true;
            }),
        [campusFilter, statusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Siswa & Rombel', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400 font-mono">NIS {row.original.nis} &bull; {row.original.className}</div></div> },
            { header: 'Kampus & Domisili', accessorKey: 'campus', cell: ({ row }) => <span>{row.original.campus} &bull; {row.original.residence}</span> },
            { header: 'Tap Masuk', accessorKey: 'tapIn', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tapOut', cell: ({ getValue }) => <span className="font-mono text-slate-500">{getValue()}</span> },
            {
                header: 'Status',
                accessorKey: 'statusLabel',
                cell: ({ row }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.original.status === 'PRESENT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : row.original.status === 'LATE' ? 'bg-amber-50 text-amber-800 border-amber-200' : row.original.status === 'AUTO' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {row.original.statusLabel}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <button type="button" onClick={() => setSelectedStudent(row.original)} className="text-emerald-700 hover:text-emerald-900 font-semibold text-xs cursor-pointer">
                        Koreksi →
                    </button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Siswa" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Presensi Siswa' }]}>
            <PageHeader variant="list" title="Presensi Siswa" description="Evaluasi tap masuk pertama, tap keluar terakhir, aturan batas waktu (06:30–07:30 WIB), serta integrasi presensi otomatis." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="HADIR TEPAT WAKTU" value={518} unit="Siswa" subtitle="Tap sebelum 07:00 WIB" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT (LATE)" value={14} unit="Siswa" subtitle="Tap 07:01 – 07:30 WIB" color="orange" icon={Clock} />
                <StatCard title="IZIN / PIKET OTOMATIS" value={18} unit="Siswa" subtitle="E-Perizinan & Otomatis" color="purple" icon={FileCheck} />
                <StatCard title="BELUM TAP / ALPA" value={6} unit="Siswa" subtitle="Belum ada catatan gerbang" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Daftar Kehadiran Harian Siswa"
                subtitle="Terhubung langsung dengan terminal RFID gerbang, jadwal presensi, dan aturan presensi otomatis."
                searchPlaceholder="Cari nama, NIS, rombel..."
                data={filteredData}
                columns={columns}
                exportFilename="presensi-siswa-harian.csv"
                filters={(
                    <>
                        <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Kampus</option>
                            <option value="Putra">Kampus Putra</option>
                            <option value="Putri">Kampus Putri</option>
                        </select>
                        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Status</option>
                            <option value="PRESENT">Hadir</option>
                            <option value="LATE">Terlambat</option>
                            <option value="AUTO">Otomatis</option>
                            <option value="ABSENT">Belum Tap</option>
                        </select>
                    </>
                )}
                actions={(
                    <button type="button" onClick={() => setSelectedStudent({ name: 'Siswa Baru' })} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Verifikasi Manual
                    </button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setStatusFilter('all');
                }}
            />

            <Modal open={Boolean(selectedStudent)} onClose={() => setSelectedStudent(null)} title="Verifikasi / Koreksi Kehadiran Siswa" subtitle={selectedStudent?.name}>
                <div className="space-y-3">
                    <select className="w-full border border-slate-200 rounded-sm px-3 py-2">
                        <option>Hadir (Tap Manual)</option>
                        <option>Terlambat (Masih dalam batas toleransi)</option>
                        <option>Izin / Piket Khusus</option>
                        <option>Alpa</option>
                    </select>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setSelectedStudent(null)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setSelectedStudent(null); toast.success('Koreksi presensi siswa tersimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Koreksi</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
