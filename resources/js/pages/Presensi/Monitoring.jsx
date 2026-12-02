import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { CheckCircle2, Clock, FileCheck, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

export default function PresensiMonitoring() {
    const { monitoringStats: stats, monitoringRecords: records, dormResidents } = useSelector((state) => state.attendance);
    const [campusFilter, setCampusFilter] = useState('all');
    const [domicileFilter, setDomicileFilter] = useState('all');
    const [showInputModal, setShowInputModal] = useState(false);
    const [showDormModal, setShowDormModal] = useState(false);

    const filteredRecords = useMemo(
        () =>
            records.filter((r) => {
                if (campusFilter !== 'all' && r.campus !== campusFilter) return false;
                if (domicileFilter !== 'all' && r.residence_type !== domicileFilter) return false;
                return true;
            }),
        [records, campusFilter, domicileFilter],
    );

    const columns = useMemo(
        () => [
            { header: 'Nama & Identitas', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400">{row.original.id_number} &bull; {row.original.role}</div></div> },
            { header: 'Domisili / Hunian', accessorKey: 'residence_type', cell: ({ row }) => <div><div className="font-medium text-slate-700">{row.original.residence_type}</div><div className="text-[11px] text-slate-400">{row.original.residence_detail}</div></div> },
            { header: 'UID RFID', accessorKey: 'rfid_uid', cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue()}</span> },
            { header: 'Tap Masuk / Keluar', accessorKey: 'tap_in', cell: ({ row }) => <span className="font-mono">{row.original.tap_in} / {row.original.tap_out}</span> },
            { header: 'Terminal Gate', accessorKey: 'gate' },
            {
                header: 'Status',
                accessorKey: 'status_label',
                cell: ({ row }) => (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.original.status === 'PRESENT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : row.original.status === 'LATE' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                        {row.original.status_label}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Monitoring Presensi" breadcrumb={[{ label: 'Monitoring Presensi' }]}>
            <PageHeader variant="list" title="Monitoring Presensi" description="Rekapitulasi kehadiran siswa, guru, dan staf terhubung terminal RFID." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TINGKAT KEHADIRAN" value={stats.attendance_rate ?? '97.2%'} subtitle="Populasi Hari Ini" color="emerald" icon={ShieldCheck} />
                <StatCard title="HADIR TEPAT WAKTU" value={stats.on_time ?? 518} unit="Orang" subtitle="Sebelum Batas Jam Masuk" color="blue" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT" value={stats.late ?? 14} unit="Siswa" subtitle="Lewat Batas Toleransi" color="orange" icon={Clock} />
                <StatCard title="IZIN RESMI & DINAS" value={stats.excused ?? 10} unit="Orang" subtitle="Dispensasi & Tugas Luar" color="purple" icon={FileCheck} />
            </div>

            <DataTable
                title="Log Event Presensi Gerbang"
                subtitle="Perekaman UID kartu dan identifikasi terminal gerbang masuk dan keluar."
                searchPlaceholder="Cari nama, NIS, terminal..."
                data={filteredRecords}
                columns={columns}
                exportFilename="rekap-presensi-harian.csv"
                filters={(
                    <>
                        <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Unit SMK</option>
                            <option value="Putra">Unit SMK Putra</option>
                            <option value="Putri">Unit SMK Putri</option>
                        </select>
                        <select value={domicileFilter} onChange={(e) => setDomicileFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                            <option value="all">Semua Domisili</option>
                            <option value="Anak Kos">Anak Kos</option>
                            <option value="Anak Kos">Anak Kos</option>
                            <option value="Reguler">Reguler</option>
                            <option value="Guru / Staf">Guru / Staf</option>
                        </select>
                    </>
                )}
                actions={(
                    <>
                        <button type="button" onClick={() => setShowDormModal(true)} className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-sm text-xs font-semibold cursor-pointer">
                            Monitoring Reguler &amp; Kos
                        </button>
                        <button type="button" onClick={() => setShowInputModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                            + Input / Koreksi Presensi
                        </button>
                    </>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setDomicileFilter('all');
                }}
            />

            <Modal open={showInputModal} onClose={() => setShowInputModal(false)} title="Input / Koreksi Presensi Manual">
                <div className="space-y-3">
                    <input type="text" placeholder="Ketik nama siswa atau guru..." className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowInputModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowInputModal(false); toast.success('Koreksi presensi tersimpan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Koreksi</button>
                    </div>
                </div>
            </Modal>

            <Modal open={showDormModal} onClose={() => setShowDormModal(false)} title="Monitoring Kehadiran Siswa Reguler & Kos">
                <div className="divide-y divide-slate-100">
                    {dormResidents.map((d) => (
                        <div key={d.id} className="py-2 flex items-center justify-between gap-2">
                            <div>
                                <p className="font-semibold text-slate-800">{d.name}</p>
                                <p className="text-[11px] text-slate-400">{d.location}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">{d.status}</span>
                        </div>
                    ))}
                </div>
            </Modal>
        </AppLayout>
    );
}
