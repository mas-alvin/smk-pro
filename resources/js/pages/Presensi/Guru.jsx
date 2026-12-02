import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { correctTeacherDailyLog } from '../../store/slices/attendanceSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

export default function PresensiGuru() {
    const dispatch = useDispatch();
    const { teacherDailyLogs } = useSelector((state) => state.attendance);
    const { runLocked } = useActionLock();

    const [campusFilter, setCampusFilter] = useState('all');
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [statusValue, setStatusValue] = useState('Hadir (Tap Manual Unit SMK)');
    const [tapValue, setTapValue] = useState('06:45:00 WIB');

    const filteredData = useMemo(
        () => teacherDailyLogs.filter((row) => campusFilter === 'all' || row.campus.includes(campusFilter)),
        [teacherDailyLogs, campusFilter],
    );

    const openEdit = (row) => {
        setSelectedTeacher(row);
        setStatusValue(row.status);
        setTapValue(row.tap === '-' ? '06:45:00 WIB' : row.tap);
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!selectedTeacher) return;
        runLocked(() => {
            dispatch(
                correctTeacherDailyLog({
                    id: selectedTeacher.id,
                    status: sanitizeText(statusValue, { maxLength: 60 }),
                    tap: statusValue.includes('Dinas') ? 'DINAS LUAR' : sanitizeText(tapValue, { maxLength: 30 }),
                }),
            );
            toast.success(`Koreksi presensi ${selectedTeacher.name} (${selectedTeacher.campus}) tersimpan.`);
            setSelectedTeacher(null);
        });
    };

    const stats = useMemo(
        () => ({
            total: teacherDailyLogs.length,
            confirmed: teacherDailyLogs.filter((t) => String(t.status).includes('Hadir')).length,
            pending: teacherDailyLogs.filter((t) => String(t.status).includes('Menunggu')).length,
            duty: teacherDailyLogs.filter((t) => String(t.status).includes('Tugas')).length,
        }),
        [teacherDailyLogs],
    );

    const columns = useMemo(
        () => [
            { header: 'Guru / Staf & NIP', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400 font-mono">{row.original.nip}</div></div> },
            { header: 'Lokasi Tugas', accessorKey: 'campus' },
            { header: 'Jadwal Mengajar', accessorKey: 'schedule' },
            { header: 'Tap Gerbang', accessorKey: 'tap', cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue()}</span> },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={String(getValue()).includes('Menunggu') ? 'amber' : 'emerald'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
            { id: 'actions', header: 'Aksi', meta: { align: 'right' }, enableSorting: false, cell: ({ row }) => <button type="button" onClick={() => openEdit(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">Koreksi &rarr;</button> },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Guru & Staf" breadcrumb={[{ label: 'Presensi Harian & Mapel', href: '/presensi/guru' }, { label: 'Presensi Guru & Staf' }]}>
            <PageHeader variant="list" title="Presensi Guru & Staf Multi-Lokasi" description="Evaluasi kehadiran guru di Unit SMK Putra maupun Unit SMK Putri sebelum membuka & mengisi jurnal mata pelajaran." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENUGASAN HARI INI" value={stats.total} unit="Tugas" subtitle="Putra & Putri digabung" color="blue" icon={Briefcase} />
                <StatCard title="TERKONFIRMASI HADIR" value={stats.confirmed} unit="Tugas" subtitle="Tap RFID sesuai lokasi unit SMK tugas" color="emerald" icon={CheckCircle2} />
                <StatCard title="BELUM TAP (PENDING)" value={stats.pending} unit="Tugas" subtitle="Menunggu jam masuk lokasi" color="orange" icon={Clock} />
                <StatCard title="DINAS / TUGAS LUAR" value={stats.duty} unit="Tugas" subtitle="Disetujui via E-Perizinan" color="purple" icon={FileCheck} />
            </div>

            <DataTable
                title="Kehadiran Guru & Staf per Penugasan Unit SMK"
                subtitle="Guru yang sudah tap gerbang langsung diizinkan mengisi jurnal & menarik absensi siswa."
                searchPlaceholder="Cari nama guru, NIP, mapel..."
                data={filteredData}
                columns={columns}
                exportFilename="presensi-guru-staf.csv"
                filters={(
                    <Select
                        inlinePrefix="Lokasi:"
                        size="sm"
                        value={campusFilter}
                        onChange={(e) => setCampusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Lokasi' },
                            { value: 'Putra', label: 'Unit SMK Putra' },
                            { value: 'Putri', label: 'Unit SMK Putri' },
                        ]}
                    />
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={Boolean(selectedTeacher)} onClose={() => setSelectedTeacher(null)} title="Koreksi Kehadiran Penugasan Guru" subtitle={selectedTeacher ? `${selectedTeacher.name} (${selectedTeacher.campus})` : ''}>
                <form onSubmit={handleSave} className="space-y-3.5">
                    <Select
                        label="Status Kehadiran Baru"
                        value={statusValue}
                        onChange={(e) => setStatusValue(e.target.value)}
                        options={[
                            { value: 'Hadir (Tap Manual Unit SMK)', label: 'Hadir (Tap Manual Unit SMK)' },
                            { value: 'Tugas Dinas Luar', label: 'Tugas Dinas Luar (Bebas Tap Lokasi)' },
                            { value: 'Izin / Sakit', label: 'Izin / Sakit' },
                            { value: 'Menunggu Tap Siang', label: 'Menunggu Tap Lokasi' },
                        ]}
                    />
                    <Input label="Waktu Tap Tercatat" value={tapValue} onChange={(e) => setTapValue(e.target.value)} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setSelectedTeacher(null)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
