import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

const TEACHER_LOGS = [
    { id: '1', name: 'Ahmad Fauzi, S.Kom', nip: '198804152015051001 • Kaprog RPL', campus: 'Kampus Putra', schedule: '07:30 – 09:45 WIB (XII RPL 1)', tap: '06:38:10 WIB', status: 'Hadir • Jurnal Aktif' },
    { id: '2', name: 'Ahmad Fauzi, S.Kom', nip: '198804152015051001 • Pembimbing TKJ', campus: 'Kampus Putri', schedule: '13:00 – 14:30 WIB (XI TB 1)', tap: '-', status: 'Menunggu Tap Siang' },
    { id: '3', name: 'Nur Lailatul, S.Pd', nip: '199208152019032003 • B. Inggris', campus: 'Kampus Putri', schedule: '07:30 – 09:00 WIB (X TB 1)', tap: '06:48:30 WIB', status: 'Hadir Tepat Waktu' },
    { id: '4', name: 'Budi Santoso, S.T', nip: '198508192014011002 • Kaprog TKJ', campus: 'Kampus Putra', schedule: '07:30 – 11:00 WIB (XI TKJ 2)', tap: '06:42:05 WIB', status: 'Hadir Tepat Waktu' },
    { id: '5', name: 'Siti Aminah, M.Kom', nip: '199002112016032004 • Wali XI RPL 1', campus: 'Kampus Putra', schedule: '10:00 – 12:15 WIB (XI RPL 1)', tap: 'DINAS LUAR', status: 'Tugas Luar (LKS)' },
];

export default function PresensiGuru() {
    const [campusFilter, setCampusFilter] = useState('all');
    const [selectedTeacher, setSelectedTeacher] = useState(null);

    const filteredData = useMemo(
        () => TEACHER_LOGS.filter((row) => campusFilter === 'all' || row.campus.includes(campusFilter)),
        [campusFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Guru / Staf & NIP', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400 font-mono">{row.original.nip}</div></div> },
            { header: 'Lokasi Tugas', accessorKey: 'campus' },
            { header: 'Jadwal Mengajar', accessorKey: 'schedule' },
            { header: 'Tap Gerbang', accessorKey: 'tap', cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue()}</span> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
            { id: 'actions', header: 'Aksi', meta: { align: 'right' }, enableSorting: false, cell: ({ row }) => <button type="button" onClick={() => setSelectedTeacher(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">Koreksi →</button> },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Guru & Staf" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Presensi Guru & Staf' }]}>
            <PageHeader variant="list" title="Presensi Guru & Staf Multi-Lokasi" description="Evaluasi kehadiran guru di Kampus Putra maupun Kampus Putri sebelum membuka & mengisi jurnal mata pelajaran." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENUGASAN HARI INI" value={34} unit="Tugas" subtitle="Putra & Putri digabung" color="blue" icon={Briefcase} />
                <StatCard title="TERKONFIRMASI HADIR" value={29} unit="Tugas" subtitle="Tap RFID sesuai kampus tugas" color="emerald" icon={CheckCircle2} />
                <StatCard title="BELUM TAP (PENDING)" value={3} unit="Tugas" subtitle="Menunggu jam masuk lokasi" color="orange" icon={Clock} />
                <StatCard title="DINAS / TUGAS LUAR" value={2} unit="Tugas" subtitle="Disetujui via E-Perizinan" color="purple" icon={FileCheck} />
            </div>

            <DataTable
                title="Kehadiran Guru & Staf per Penugasan Kampus"
                subtitle="Guru yang sudah tap gerbang langsung diizinkan mengisi jurnal & menarik absensi siswa."
                searchPlaceholder="Cari nama guru, NIP, mapel..."
                data={filteredData}
                columns={columns}
                exportFilename="presensi-guru-staf.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Lokasi</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                    </select>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={Boolean(selectedTeacher)} onClose={() => setSelectedTeacher(null)} title="Koreksi Kehadiran Penugasan Guru" subtitle={selectedTeacher ? `${selectedTeacher.name} (${selectedTeacher.campus})` : ''}>
                <div className="space-y-3">
                    <select className="w-full border border-slate-200 rounded-sm px-3 py-2">
                        <option>Hadir (Tap Manual Kampus)</option>
                        <option>Tugas Dinas Luar</option>
                        <option>Izin / Sakit</option>
                    </select>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setSelectedTeacher(null)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setSelectedTeacher(null); toast.success('Koreksi presensi guru berhasil disimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Perubahan</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
