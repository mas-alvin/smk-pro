import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { CheckCircle2, Clock, Edit3, FileCheck, Plus, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';

const STUDENT_ATTENDANCE = [
    { id: 'sis-001', name: 'Randi Pangalila Putra', nis: '2024001', className: 'XII RPL 1', campus: 'Putra', residence: 'Reguler / Kos', tapIn: '06:34:12', tapOut: '15:12:04', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: 'sis-002', name: 'Muhammad Ilham', nis: '20260102', className: 'X TKJ 1', campus: 'Putra', residence: 'Reguler', tapIn: '07:12:20', tapOut: '-', status: 'LATE', statusLabel: 'Terlambat 12 Mnt' },
    { id: 'sis-005', name: 'Faris Dimas Hidayatullah', nis: '2024005', className: 'XI TKJ 1', campus: 'Putra', residence: 'Piket Sekolah', tapIn: 'AUTO (07:00)', tapOut: '-', status: 'AUTO', statusLabel: 'Presensi Otomatis' },
    { id: 'sis-004', name: 'Siti Nurhaliza', nis: '20260103', className: 'XI TB 1', campus: 'Putri', residence: 'Reguler', tapIn: '06:41:08', tapOut: '15:08:44', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: 'sis-006', name: 'Aisyah Putri Azzahra', nis: '2024004', className: 'X TB 1', campus: 'Putri', residence: 'Reguler', tapIn: '06:38:15', tapOut: '-', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu' },
    { id: 'sis-007', name: 'Bagus Setiawan', nis: '20260105', className: 'XII TKJ 2', campus: 'Putra', residence: 'Reguler', tapIn: '-', tapOut: '-', status: 'ABSENT', statusLabel: 'Belum Tap / Alpa' },
];

const STATUS_TONE = {
    PRESENT: 'emerald',
    LATE: 'amber',
    AUTO: 'purple',
    ABSENT: 'rose',
};

export default function PresensiSiswa() {
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [correctionStatus, setCorrectionStatus] = useState('Hadir (Tap Manual)');
    const [correctionNote, setCorrectionNote] = useState('');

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
            {
                header: 'Siswa & Rombel',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <Link href={`/civitas/siswa/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                            {row.original.name}
                        </Link>
                        <div className="text-[11px] text-slate-400 font-mono">
                            NIS {row.original.nis} &bull; {row.original.className}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kampus',
                accessorKey: 'campus',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            { header: 'Tap Masuk', accessorKey: 'tapIn', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tapOut', cell: ({ getValue }) => <span className="font-mono text-slate-500">{getValue()}</span> },
            {
                header: 'Status Kehadiran',
                accessorKey: 'statusLabel',
                cell: ({ row }) => (
                    <Badge tone={STATUS_TONE[row.original.status] || 'slate'} dot>
                        {row.original.statusLabel}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="xs"
                        leftIcon={Edit3}
                        onClick={() => setSelectedStudent(row.original)}
                    >
                        Koreksi
                    </Button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Presensi Siswa"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Monitoring Presensi', href: '/presensi' },
                { label: 'Presensi Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Users}
                title="Presensi Siswa Harian"
                description="Evaluasi tap masuk pertama, tap keluar terakhir, aturan batas waktu (06:30–07:30 WIB), serta integrasi presensi otomatis."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="HADIR TEPAT WAKTU" value={518} unit="Siswa" subtitle="Tap sebelum 07:00 WIB" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT (LATE)" value={14} unit="Siswa" subtitle="Tap 07:01 – 07:30 WIB" color="orange" icon={Clock} />
                <StatCard title="IZIN / PIKET OTOMATIS" value={18} unit="Siswa" subtitle="E-Perizinan & Otomatis" color="purple" icon={FileCheck} />
                <StatCard title="BELUM TAP / ALPA" value={6} unit="Siswa" subtitle="Belum ada catatan gerbang" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Daftar Kehadiran Harian Siswa"
                subtitle="Terhubung langsung dengan terminal RFID gerbang, jadwal presensi, dan aturan presensi otomatis."
                countLabel="Siswa"
                searchPlaceholder="Cari nama, NIS, rombel..."
                data={filteredData}
                columns={columns}
                exportFilename="presensi-siswa-harian.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Kampus:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kampus' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                { value: 'PRESENT', label: 'Hadir' },
                                { value: 'LATE', label: 'Terlambat' },
                                { value: 'AUTO', label: 'Otomatis' },
                                { value: 'ABSENT', label: 'Belum Tap' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setSelectedStudent({ name: 'Verifikasi Manual Siswa' })}>
                        + Verifikasi Manual
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setStatusFilter('all');
                }}
            />

            <Modal
                open={Boolean(selectedStudent)}
                onClose={() => setSelectedStudent(null)}
                title="Verifikasi / Koreksi Kehadiran Siswa"
                subtitle={selectedStudent?.name}
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        toast.success(`Koreksi presensi untuk ${selectedStudent?.name} (${correctionStatus}) tersimpan.`);
                        setSelectedStudent(null);
                        setCorrectionNote('');
                    }}
                    className="space-y-3.5"
                >
                    <Select
                        label="Status Kehadiran Baru"
                        value={correctionStatus}
                        onChange={(e) => setCorrectionStatus(e.target.value)}
                        options={[
                            { value: 'Hadir (Tap Manual)', label: 'Hadir (Tap Manual)' },
                            { value: 'Terlambat (Masih dalam batas toleransi)', label: 'Terlambat (Dalam Toleransi)' },
                            { value: 'Izin / Piket Khusus', label: 'Izin / Piket Khusus' },
                            { value: 'Alpa', label: 'Alpa' },
                        ]}
                    />
                    <Input
                        label="Alasan / Keterangan Koreksi"
                        value={correctionNote}
                        onChange={(e) => setCorrectionNote(e.target.value)}
                        placeholder="Contoh: Kartu RFID tertinggal di rumah"
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setSelectedStudent(null)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Koreksi
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
