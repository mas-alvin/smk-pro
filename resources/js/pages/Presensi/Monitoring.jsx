import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, FileCheck, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Button, Combobox, Input, Select } from '../../components/ui';
import { addManualMonitoringRecord } from '../../store/slices/attendanceSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

export default function PresensiMonitoring() {
    const dispatch = useDispatch();
    const { monitoringStats: stats, monitoringRecords: records, dormResidents, terminals } = useSelector((state) => state.attendance);
    const { students = [] } = useSelector((state) => state.civitas || {});
    const { runLocked } = useActionLock();

    const [campusFilter, setCampusFilter] = useState('all');
    const [domicileFilter, setDomicileFilter] = useState('all');
    const [showInputModal, setShowInputModal] = useState(false);
    const [showDormModal, setShowDormModal] = useState(false);
    const [form, setForm] = useState({
        name: students[0]?.name || 'Randi Pangalila Putra',
        status: 'PRESENT',
        gate: terminals[0]?.name || 'Gate Utama Putra #01',
    });

    const filteredRecords = useMemo(
        () =>
            records.filter((r) => {
                if (campusFilter !== 'all' && r.campus !== campusFilter) return false;
                if (domicileFilter !== 'all' && r.residence_type !== domicileFilter) return false;
                return true;
            }),
        [records, campusFilter, domicileFilter],
    );

    const handleSaveManual = (e) => {
        e.preventDefault();
        runLocked(() => {
            const safeName = sanitizeText(form.name, { maxLength: 120 });
            if (!safeName) {
                toast.error('Nama siswa atau guru wajib diisi.');
                return;
            }
            const matched = students.find((s) => s.name === safeName);
            const nowTime = new Date().toTimeString().slice(0, 8);
            const labelMap = {
                PRESENT: 'Hadir Manual (Terkonfirmasi)',
                LATE: 'Terlambat (Koreksi)',
                OFFICIAL_DUTY: 'Tugas Dinas / Izin Resmi',
            };
            dispatch(
                addManualMonitoringRecord({
                    id: `ATT-MAN-${Date.now().toString().slice(-4)}`,
                    name: safeName,
                    id_number: matched?.nisn || '-',
                    role: matched ? `Siswa (${matched.rombel})` : 'Civitas Sekolah',
                    campus: matched?.campus || 'Putra',
                    residence_type: 'Reguler',
                    residence_detail: 'Input Manual Piket',
                    rfid_uid: matched?.rfid_uid || 'MANUAL-POS',
                    tap_in: form.status === 'OFFICIAL_DUTY' ? '-' : nowTime,
                    tap_out: '-',
                    gate: sanitizeText(form.gate, { maxLength: 80 }),
                    status: form.status,
                    status_label: labelMap[form.status] || 'Hadir Manual',
                }),
            );
            toast.success(`Presensi manual untuk "${safeName}" berhasil disimpan.`);
            setShowInputModal(false);
        });
    };

    const columns = useMemo(
        () => [
            { header: 'Nama & Identitas', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] text-slate-400">{row.original.id_number} &bull; {row.original.role}</div></div> },
            { header: 'Domisili / Kategori', accessorKey: 'residence_type', cell: ({ row }) => <div><div className="font-medium text-slate-700">{row.original.residence_type}</div><div className="text-[11px] text-slate-400">{row.original.residence_detail}</div></div> },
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
                searchPlaceholder="Cari nama, NISN, terminal..."
                data={filteredRecords}
                columns={columns}
                exportFilename="rekap-presensi-harian.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Unit SMK' },
                                { value: 'Putra', label: 'Unit SMK Putra' },
                                { value: 'Putri', label: 'Unit SMK Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Kategori:"
                            size="sm"
                            value={domicileFilter}
                            onChange={(e) => setDomicileFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Domisili' },
                                { value: 'Anak Kos', label: 'Anak Kos' },
                                { value: 'Reguler', label: 'Reguler' },
                                { value: 'Guru / Staf', label: 'Guru / Staf' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setShowDormModal(true)}>
                            Monitoring Reguler &amp; Kos
                        </Button>
                        <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowInputModal(true)}>
                            Input / Koreksi Presensi
                        </Button>
                    </div>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setDomicileFilter('all');
                }}
            />

            <Modal open={showInputModal} onClose={() => setShowInputModal(false)} title="Input / Koreksi Presensi Manual">
                <form onSubmit={handleSaveManual} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={students.map((s) => ({ value: s.name, label: s.name, description: `${s.rombel} • Unit SMK ${s.campus}` }))}
                        value={form.name}
                        onChange={(val) => setForm((p) => ({ ...p, name: val }))}
                        placeholder="Ketik nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Status Kehadiran"
                            value={form.status}
                            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                            options={[
                                { value: 'PRESENT', label: 'Hadir Tepat Waktu' },
                                { value: 'LATE', label: 'Terlambat' },
                                { value: 'OFFICIAL_DUTY', label: 'Izin / Tugas Dinas' },
                            ]}
                        />
                        <Input
                            label="Pos / Terminal Pencatatan"
                            value={form.gate}
                            onChange={(e) => setForm((p) => ({ ...p, gate: e.target.value }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowInputModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Koreksi</Button>
                    </div>
                </form>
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
