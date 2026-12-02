import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Edit3, FileCheck, Plus, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../components/ui';
import { correctStudentDailyLog } from '../../store/slices/attendanceSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

const STATUS_TONE = {
    PRESENT: 'emerald',
    LATE: 'amber',
    AUTO: 'purple',
    LEAVE: 'blue',
    ABSENT: 'rose',
};

const CORRECTION_MAP = {
    PRESENT: { label: 'Hadir (Tap Manual)' },
    LATE: { label: 'Terlambat (Dalam Toleransi)' },
    AUTO: { label: 'Izin / Piket Khusus' },
    ABSENT: { label: 'Alpa' },
};

export default function PresensiSiswa() {
    const dispatch = useDispatch();
    const { studentDailyLogs } = useSelector((state) => state.attendance);
    const { runLocked } = useActionLock();

    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [correctionStatus, setCorrectionStatus] = useState('PRESENT');
    const [correctionNote, setCorrectionNote] = useState('');

    const filteredData = useMemo(
        () =>
            studentDailyLogs.filter((row) => {
                if (campusFilter !== 'all' && row.campus !== campusFilter) return false;
                if (statusFilter !== 'all' && row.status !== statusFilter) return false;
                return true;
            }),
        [studentDailyLogs, campusFilter, statusFilter],
    );

    const openCorrection = (student) => {
        setSelectedStudent(student);
        setCorrectionStatus(student.status || 'PRESENT');
        setCorrectionNote(student.note || '');
    };

    const handleSaveCorrection = (e) => {
        e.preventDefault();
        if (!selectedStudent) return;
        runLocked(() => {
            const safeNote = sanitizeText(correctionNote, { maxLength: 200 });
            const nextLabel = CORRECTION_MAP[correctionStatus]?.label || 'Hadir (Tap Manual)';
            const nowTime = new Date().toTimeString().slice(0, 8);
            dispatch(
                correctStudentDailyLog({
                    id: selectedStudent.id,
                    status: correctionStatus,
                    statusLabel: nextLabel,
                    note: safeNote,
                    tapIn: correctionStatus === 'PRESENT' && selectedStudent.tapIn === '-' ? `${nowTime}` : selectedStudent.tapIn,
                }),
            );
            toast.success(`Koreksi presensi untuk ${selectedStudent.name} (${nextLabel}) tersimpan.`);
            setSelectedStudent(null);
            setCorrectionNote('');
        });
    };

    const counts = useMemo(
        () => ({
            present: studentDailyLogs.filter((s) => s.status === 'PRESENT').length,
            late: studentDailyLogs.filter((s) => s.status === 'LATE').length,
            excused: studentDailyLogs.filter((s) => s.status === 'AUTO' || s.status === 'LEAVE').length,
            absent: studentDailyLogs.filter((s) => s.status === 'ABSENT').length,
        }),
        [studentDailyLogs],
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
                            NISN {row.original.nisn} &bull; {row.original.className}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'campus',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            { header: 'Tap Masuk', accessorKey: 'tapIn', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tapOut', cell: ({ getValue }) => <span className="font-mono text-slate-500">{getValue()}</span> },
            {
                header: 'Status Kehadiran',
                accessorKey: 'statusLabel',
                cell: ({ row }) => (
                    <div>
                        <Badge tone={STATUS_TONE[row.original.status] || 'slate'} dot>
                            {row.original.statusLabel}
                        </Badge>
                        {row.original.note ? <p className="text-[10px] text-slate-400 mt-0.5">{row.original.note}</p> : null}
                    </div>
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
                        onClick={() => openCorrection(row.original)}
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
                { label: 'Presensi Harian & Mapel', href: '/presensi/siswa' },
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
                <StatCard title="HADIR TEPAT WAKTU" value={counts.present} unit="Siswa" subtitle="Tap sebelum 07:00 WIB" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT (LATE)" value={counts.late} unit="Siswa" subtitle="Tap 07:01 – 07:30 WIB" color="orange" icon={Clock} />
                <StatCard title="IZIN / PIKET OTOMATIS" value={counts.excused} unit="Siswa" subtitle="E-Perizinan & Otomatis" color="purple" icon={FileCheck} />
                <StatCard title="BELUM TAP / ALPA" value={counts.absent} unit="Siswa" subtitle="Belum ada catatan gerbang" color="rose" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Daftar Kehadiran Harian Siswa"
                subtitle="Terhubung langsung dengan terminal RFID gerbang, jadwal presensi, dan aturan presensi otomatis."
                countLabel="Siswa"
                searchPlaceholder="Cari nama, NISN, rombel..."
                data={filteredData}
                columns={columns}
                exportFilename="presensi-siswa-harian.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Unit' },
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
                                { value: 'LEAVE', label: 'Izin / Sakit' },
                                { value: 'ABSENT', label: 'Belum Tap' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={Plus}
                        onClick={() => openCorrection(studentDailyLogs[0] || { id: 'sis-001', name: 'Randi Pangalila Putra' })}
                    >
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
                <form onSubmit={handleSaveCorrection} className="space-y-3.5">
                    <Combobox
                        label="Siswa"
                        value={selectedStudent?.name || ''}
                        onChange={(val) => {
                            const found = studentDailyLogs.find((s) => s.name === val);
                            if (found) setSelectedStudent(found);
                        }}
                        options={studentDailyLogs.map((s) => ({
                            value: s.name,
                            label: s.name,
                            description: `${s.className} • NISN ${s.nisn}`,
                        }))}
                    />
                    <Select
                        label="Status Kehadiran Baru"
                        value={correctionStatus}
                        onChange={(e) => setCorrectionStatus(e.target.value)}
                        options={[
                            { value: 'PRESENT', label: 'Hadir (Tap Manual)' },
                            { value: 'LATE', label: 'Terlambat (Dalam Toleransi)' },
                            { value: 'AUTO', label: 'Izin / Piket Khusus' },
                            { value: 'ABSENT', label: 'Alpa' },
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
