import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Lock, LogOut } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { updateScheduleRule } from '../../store/slices/attendanceSlice';

const PROFILE_ROWS = [
    { name: 'Jadwal Reguler KBM Pagi', target: 'Senin–Kamis • Semua Siswa', minIn: '06:30 WIB', onTime: '07:00 WIB', maxIn: '07:30 WIB', outRange: '15:00 – 17:30 WIB', status: 'Aktif' },
    { name: 'Jadwal Hari Jumat', target: 'Jumat • Semua Siswa', minIn: '06:30 WIB', onTime: '07:00 WIB', maxIn: '07:20 WIB', outRange: '11:15 – 14:00 WIB', status: 'Aktif' },
    { name: 'Jadwal Praktik Bengkel / Sabtu', target: 'Sabtu • Siswa Produktif', minIn: '06:45 WIB', onTime: '07:30 WIB', maxIn: '08:00 WIB', outRange: '12:00 – 15:00 WIB', status: 'Aktif' },
    { name: 'Jadwal Guru & Staf', target: 'Senin–Sabtu • Putra & Putri', minIn: '06:00 WIB', onTime: '06:50 WIB', maxIn: '07:15 WIB', outRange: '15:30 – 18:00 WIB', status: 'Aktif' },
    { name: 'Jadwal Malam Asrama & Anak Kos', target: 'Setiap Hari • Penghuni Kos/Asrama', minIn: '18:00 WIB', onTime: '20:45 WIB', maxIn: '21:00 WIB', outRange: '04:30 – 06:30 WIB', status: 'Aktif' },
];

export default function PresensiJadwal() {
    const dispatch = useDispatch();
    const scheduleRule = useSelector((state) => state.attendance.scheduleRule);

    const [simDir, setSimDir] = useState('CHECK_IN');
    const [simTime, setSimTime] = useState('07:15');
    const [showModal, setShowModal] = useState(false);

    const evaluation = useMemo(() => {
        if (simDir === 'CHECK_IN') {
            if (simTime < scheduleRule.minCheckIn) {
                return { cls: 'bg-rose-50 border-rose-200 text-rose-800', title: `DITOLAK READER (${simTime} WIB)`, desc: `Sebelum jam minimal check-in (${scheduleRule.minCheckIn} WIB), siswa belum boleh check-in.` };
            }
            if (simTime <= scheduleRule.onTimeEnd) {
                return { cls: 'bg-emerald-50 border-emerald-200 text-emerald-800', title: `HADIR TEPAT WAKTU (${simTime} WIB)`, desc: `Berada dalam rentang masuk normal (${scheduleRule.minCheckIn} – ${scheduleRule.onTimeEnd} WIB).` };
            }
            if (simTime <= scheduleRule.maxCheckIn) {
                return { cls: 'bg-amber-50 border-amber-200 text-amber-800', title: `DITERIMA STATUS TERLAMBAT (${simTime} WIB)`, desc: `Lewat jam masuk (${scheduleRule.onTimeEnd}) sebelum batas maksimal (${scheduleRule.maxCheckIn} WIB) — status TERLAMBAT.` };
            }
            return { cls: 'bg-rose-50 border-rose-200 text-rose-800', title: `MELEWATI BATAS CHECK-IN (${simTime} WIB)`, desc: `Melewati batas akhir check-in (${scheduleRule.maxCheckIn} WIB).` };
        }
        if (simTime < scheduleRule.minCheckOut) {
            return { cls: 'bg-amber-50 border-amber-200 text-amber-800', title: `PULANG TERLALU AWAL (${simTime} WIB)`, desc: `Sebelum jam minimal check-out (${scheduleRule.minCheckOut} WIB).` };
        }
        if (simTime <= scheduleRule.maxCheckOut) {
            return { cls: 'bg-blue-50 border-blue-200 text-blue-800', title: `CHECK-OUT VALID (${simTime} WIB)`, desc: `Berada dalam rentang pulang (${scheduleRule.minCheckOut} – ${scheduleRule.maxCheckOut} WIB).` };
        }
        return { cls: 'bg-rose-50 border-rose-200 text-rose-800', title: `MELEWATI BATAS MAKSIMAL CHECK-OUT (${simTime} WIB)`, desc: `Melewati batas akhir check-out (${scheduleRule.maxCheckOut} WIB).` };
    }, [simDir, simTime, scheduleRule]);

    const columns = useMemo(
        () => [
            { header: 'Nama Profil Jadwal', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Hari & Sasaran', accessorKey: 'target' },
            { header: 'Min Check-In', accessorKey: 'minIn', cell: ({ getValue }) => <span className="font-mono font-semibold text-blue-700">{getValue()}</span> },
            { header: 'Masuk Normal', accessorKey: 'onTime', cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue()}</span> },
            { header: 'Maks Check-In (Telat)', accessorKey: 'maxIn', cell: ({ getValue }) => <span className="font-mono font-semibold text-amber-700">{getValue()}</span> },
            { header: 'Min / Maks Check-Out', accessorKey: 'outRange', cell: ({ getValue }) => <span className="font-mono">{getValue()}</span> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Jadwal Presensi" breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: 'Monitoring Presensi', href: '/presensi' }, { label: 'Jadwal Presensi' }]}>
            <PageHeader variant="list" title="Jadwal Presensi & Batas Jam Check-In / Check-Out" description="Konfigurasi jam buka check-in minimal (sebelum itu ditolak), batas masuk tepat waktu, batas akhir check-in terlambat, serta jam maksimal check-out." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="MINIMAL BUKA CHECK-IN" value={scheduleRule.minCheckIn} unit="WIB" subtitle="Sebelum jam ini tap ditolak" color="blue" icon={Lock} />
                <StatCard title="JAM MASUK NORMAL" value={scheduleRule.onTimeEnd} unit="WIB" subtitle={`${scheduleRule.minCheckIn} – ${scheduleRule.onTimeEnd} Hadir`} color="emerald" icon={CheckCircle2} />
                <StatCard title="BATAS CHECK-IN TELAT" value={scheduleRule.maxCheckIn} unit="WIB" subtitle={`> ${scheduleRule.onTimeEnd} s.d. ${scheduleRule.maxCheckIn} Terlambat`} color="orange" icon={Clock} />
                <StatCard title="BATAS MAKSIMAL CHECK-OUT" value={scheduleRule.maxCheckOut} unit="WIB" subtitle={`Minimal Pulang ${scheduleRule.minCheckOut} WIB`} color="purple" icon={LogOut} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                            <h3 className="font-bold text-slate-900 text-sm md:text-base">Pengaturan Jendela Waktu Harian (Reguler)</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Ubah batas check-in minimal, terlambat, dan maksimal check-out secara langsung.</p>
                        </div>
                        <button type="button" onClick={() => toast.success('Jadwal presensi harian berhasil diperbarui.')} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer shrink-0">
                            Simpan Perubahan Jam
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Jam Minimal Check-In</label>
                            <input type="time" value={scheduleRule.minCheckIn} onChange={(e) => dispatch(updateScheduleRule({ minCheckIn: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold" />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Jam Masuk Normal</label>
                            <input type="time" value={scheduleRule.onTimeEnd} onChange={(e) => dispatch(updateScheduleRule({ onTimeEnd: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold text-emerald-700" />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Batas Maks Check-In (Telat)</label>
                            <input type="time" value={scheduleRule.maxCheckIn} onChange={(e) => dispatch(updateScheduleRule({ maxCheckIn: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold text-amber-700" />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Jam Minimal Check-Out</label>
                            <input type="time" value={scheduleRule.minCheckOut} onChange={(e) => dispatch(updateScheduleRule({ minCheckOut: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold text-blue-700" />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Batas Maksimal Check-Out</label>
                            <input type="time" value={scheduleRule.maxCheckOut} onChange={(e) => dispatch(updateScheduleRule({ maxCheckOut: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold text-rose-700" />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Batas Malam Asrama/Kos</label>
                            <input type="time" value={scheduleRule.nightCurfew} onChange={(e) => dispatch(updateScheduleRule({ nightCurfew: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-semibold text-purple-700" />
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 space-y-4">
                    <div>
                        <h3 className="font-bold text-slate-900 text-sm md:text-base">Simulasi Uji Aturan Jam Presensi</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Uji bagaimana mesin RFID merespons jam tap siswa.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <select value={simDir} onChange={(e) => setSimDir(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-3 py-2">
                            <option value="CHECK_IN">CHECK_IN (Masuk)</option>
                            <option value="CHECK_OUT">CHECK_OUT (Pulang)</option>
                        </select>
                        <input type="time" value={simTime} onChange={(e) => setSimTime(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 font-mono font-bold" />
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {[
                            { dir: 'CHECK_IN', t: '06:15', label: '06:15 (< Minimal)' },
                            { dir: 'CHECK_IN', t: '06:45', label: '06:45 (Tepat Waktu)' },
                            { dir: 'CHECK_IN', t: '07:15', label: '07:15 (Terlambat)' },
                            { dir: 'CHECK_IN', t: '07:45', label: '07:45 (> Maks In)' },
                            { dir: 'CHECK_OUT', t: '16:00', label: '16:00 (Pulang)' },
                            { dir: 'CHECK_OUT', t: '18:10', label: '18:10 (> Maks Out)' },
                        ].map((p) => (
                            <button key={p.label} type="button" onClick={() => { setSimDir(p.dir); setSimTime(p.t); }} className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono cursor-pointer">
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <div className={`rounded-sm border p-3.5 text-xs ${evaluation.cls}`}>
                        <p className="font-bold">{evaluation.title}</p>
                        <p className="mt-1 opacity-90">{evaluation.desc}</p>
                    </div>
                </div>
            </div>

            <DataTable
                title="Daftar Profil Jadwal Presensi Sekolah"
                subtitle="Pengaturan jam berdasarkan hari dan kategori pengguna."
                searchPlaceholder="Cari nama jadwal, hari..."
                data={PROFILE_ROWS}
                columns={columns}
                exportFilename="jadwal-presensi.csv"
                actions={(
                    <button type="button" onClick={() => setShowModal(true)} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Tambah Profil Jadwal
                    </button>
                )}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Profil Jadwal Presensi">
                <div className="space-y-3">
                    <input type="text" placeholder="Contoh: Jadwal Ujian Praktik XII" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowModal(false); toast.success('Profil jadwal presensi baru ditambahkan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Jadwal</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
