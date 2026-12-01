import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Plus, RefreshCw, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Switch } from '../../components/ui';
import { addAutoRule, toggleAutoRuleStatus } from '../../store/slices/attendanceSlice';

const ALL_DAYS = [
    { value: 'Senin', label: 'Senin' },
    { value: 'Selasa', label: 'Selasa' },
    { value: 'Rabu', label: 'Rabu' },
    { value: 'Kamis', label: 'Kamis' },
    { value: 'Jumat', label: 'Jumat' },
    { value: 'Sabtu', label: 'Sabtu' },
    { value: 'Minggu', label: 'Minggu' },
];

const STUDENT_OPTIONS = [
    { value: 'Randi Pangalila Putra', label: 'Randi Pangalila Putra', description: 'NIS 2011027 • XII RPL 1' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'NIS 2011028 • XI TKJ 2' },
    { value: 'Muhammad Zaky Al-Faruq', label: 'Muhammad Zaky Al-Faruq', description: 'NIS 2011029 • XI RPL 1' },
    { value: 'Faris Dimas Hidayatullah', label: 'Faris Dimas Hidayatullah', description: 'NIS 2011035 • XI TKJ 1' },
    { value: 'Aisyah Nurul Izzah', label: 'Aisyah Nurul Izzah', description: 'NIS 2011030 • X TB 1' },
];

export default function PresensiOtomatis() {
    const dispatch = useDispatch();
    const rules = useSelector((state) => state.attendance.autoRules);

    const [dayFilter, setDayFilter] = useState('all');
    const [periodFilter, setPeriodFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const [form, setForm] = useState({
        student_name: 'Faris Dimas Hidayatullah',
        activity: 'Piket Dapur Pesantren',
        status_effect: 'Hadir Otomatis (Bebas Telat Pagi)',
        days: ['Senin'],
        start_date: '2026-12-01',
        end_date: '2026-12-31',
    });

    const filteredRules = useMemo(
        () =>
            rules.filter((r) => {
                if (dayFilter !== 'all' && !r.days.includes(dayFilter)) return false;
                if (periodFilter === 'FOREVER' && !r.is_forever) return false;
                if (periodFilter === 'RANGE' && r.is_forever) return false;
                return true;
            }),
        [rules, dayFilter, periodFilter],
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.student_name.trim()) {
            toast.warning('Pilih siswa terlebih dahulu.');
            return;
        }
        if (!form.days.length) {
            toast.warning('Pilih minimal satu hari berlaku.');
            return;
        }
        const isForever = !form.start_date && !form.end_date;
        dispatch(
            addAutoRule({
                id: `AUTO-${Date.now()}`,
                student_name: form.student_name.trim(),
                student_meta: 'Terjadwal Khusus',
                activity: form.activity,
                days: form.days,
                start_date: form.start_date,
                end_date: form.end_date,
                is_forever: isForever,
                status_effect: form.status_effect,
                active: true,
            }),
        );
        toast.success(`Aturan presensi otomatis untuk ${form.student_name} disimpan.`);
        setShowModal(false);
    };

    const columns = useMemo(
        () => [
            {
                header: 'Siswa & Rombel',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.student_meta}</div>
                    </div>
                ),
            },
            {
                header: 'Kejadian / Tugas Khusus',
                accessorKey: 'activity',
                cell: ({ getValue }) => <span className="font-medium text-slate-700">{getValue()}</span>,
            },
            {
                header: 'Hari Berlaku',
                accessorKey: 'days',
                cell: ({ getValue }) => (
                    <div className="flex flex-wrap gap-1">
                        {getValue().map((d) => (
                            <Badge key={d} tone="slate" className="rounded-sm">
                                {d}
                            </Badge>
                        ))}
                    </div>
                ),
            },
            {
                header: 'Rentang Tanggal',
                accessorKey: 'is_forever',
                cell: ({ row }) =>
                    row.original.is_forever ? (
                        <Badge tone="purple" dot>
                            Terus-Menerus (Tanpa Batas)
                        </Badge>
                    ) : (
                        <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {row.original.start_date} &rarr; {row.original.end_date}
                        </span>
                    ),
            },
            {
                header: 'Perlakuan Presensi',
                accessorKey: 'status_effect',
                cell: ({ getValue }) => (
                    <Badge tone="emerald" dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Aktif',
                accessorKey: 'active',
                meta: { align: 'right' },
                cell: ({ row }) => (
                    <div className="flex justify-end">
                        <Switch
                            checked={row.original.active}
                            onChange={() => {
                                dispatch(toggleAutoRuleStatus(row.original.id));
                                toast.info(`Status presensi otomatis ${row.original.student_name} diperbarui.`);
                            }}
                        />
                    </div>
                ),
            },
        ],
        [dispatch],
    );

    const foreverCount = rules.filter((r) => r.is_forever).length;

    return (
        <AppLayout
            title="Presensi Otomatis"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Monitoring Presensi', href: '/presensi' },
                { label: 'Presensi Otomatis' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={RefreshCw}
                title="Presensi Otomatis (Jadwal Khusus)"
                description="Atur pengecualian presensi otomatis bagi siswa dengan tugas khusus pesantren (seperti piket dapur) pada hari dan rentang tanggal tertentu — kosongkan tanggal agar berlaku terus-menerus."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="ATURAN OTOMATIS AKTIF" value={rules.filter((r) => r.active).length} unit="Aturan" subtitle="Berlaku untuk jadwal piket" color="emerald" icon={CheckCircle2} />
                <StatCard title="SISWA TERJADWAL KHUSUS" value={rules.length} unit="Siswa" subtitle="Piket Dapur, Masjid, Keamanan" color="blue" icon={Users} />
                <StatCard title="BERLAKU TERUS-MENERUS" value={foreverCount} unit="Aturan" subtitle="Tanpa batas tanggal akhir" color="purple" icon={RefreshCw} />
                <StatCard title="TERCATAT OTOMATIS HARI INI" value={5} unit="Presensi" subtitle="Bebas penalti terlambat" color="orange" icon={Clock} />
            </div>

            <DataTable
                title="Daftar Aturan Presensi Otomatis Siswa"
                subtitle="Siswa terdaftar otomatis tercetak Hadir pada hari terpilih meski belum tap gerbang tepat waktu."
                countLabel="Aturan"
                searchPlaceholder="Cari nama siswa, piket..."
                data={filteredRules}
                columns={columns}
                exportFilename="presensi-otomatis-piket.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Hari:"
                            size="sm"
                            value={dayFilter}
                            onChange={(e) => setDayFilter(e.target.value)}
                            options={[{ value: 'all', label: 'Semua Hari' }, ...ALL_DAYS]}
                        />
                        <Select
                            inlinePrefix="Periode:"
                            size="sm"
                            value={periodFilter}
                            onChange={(e) => setPeriodFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Masa' },
                                { value: 'FOREVER', label: 'Terus-Menerus' },
                                { value: 'RANGE', label: 'Rentang Tanggal' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        + Tambah Presensi Otomatis
                    </Button>
                )}
                onResetFilters={() => {
                    setDayFilter('all');
                    setPeriodFilter('all');
                }}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Tambah Presensi Otomatis Siswa"
                subtitle="Kosongkan tanggal mulai & selesai agar berlaku terus-menerus."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={STUDENT_OPTIONS}
                        value={form.student_name}
                        onChange={(val) => setForm((p) => ({ ...p, student_name: val }))}
                        placeholder="Cari nama atau NIS siswa..."
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kejadian / Alasan Khusus"
                            value={form.activity}
                            onChange={(e) => setForm((p) => ({ ...p, activity: e.target.value }))}
                            options={[
                                { value: 'Piket Dapur Pesantren', label: 'Piket Dapur Pesantren' },
                                { value: 'Piket Kebersihan Pondok / Masjid', label: 'Piket Kebersihan Pondok / Masjid' },
                                { value: 'Piket Keamanan / Penerima Tamu', label: 'Piket Keamanan / Penerima Tamu' },
                                { value: 'Petugas Upacara / OSIS', label: 'Petugas Upacara / OSIS' },
                            ]}
                        />
                        <Select
                            label="Perlakuan Status"
                            value={form.status_effect}
                            onChange={(e) => setForm((p) => ({ ...p, status_effect: e.target.value }))}
                            options={[
                                { value: 'Hadir Otomatis (Bebas Telat Pagi)', label: 'Hadir Otomatis (Bebas Telat Pagi)' },
                                { value: 'Dispensasi Piket Pesantren (06:30–08:00)', label: 'Dispensasi Piket Pesantren (06:30–08:00)' },
                            ]}
                        />
                    </div>

                    <Combobox
                        label="Pilih Hari Berlaku"
                        required
                        multiple
                        options={ALL_DAYS}
                        value={form.days}
                        onChange={(vals) => setForm((p) => ({ ...p, days: vals }))}
                        placeholder="Pilih satu atau beberapa hari..."
                    />

                    <div className="p-3 rounded-sm bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-700">Rentang Tanggal (Opsional)</span>
                            <Button
                                variant="ghost"
                                size="xs"
                                className="text-purple-700 hover:text-purple-900"
                                onClick={() => setForm((p) => ({ ...p, start_date: '', end_date: '' }))}
                            >
                                Kosongkan (Berlaku Terus-Menerus)
                            </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                type="date"
                                value={form.start_date}
                                onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                            />
                            <Input
                                type="date"
                                value={form.end_date}
                                onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
                            />
                        </div>
                        <p className={`text-[11px] font-semibold ${!form.start_date && !form.end_date ? 'text-purple-700' : 'text-emerald-700'}`}>
                            {!form.start_date && !form.end_date
                                ? 'Mode Aktif: Berlaku Terus-Menerus setiap hari terpilih tanpa tanggal berakhir.'
                                : 'Mode Aktif: Berlaku pada rentang tanggal yang ditentukan.'}
                        </p>
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Aturan Otomatis
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
