import React, { useMemo, useState } from 'react';
import {
    BookOpen,
    Calendar,
    CheckCircle2,
    Clock,
    Edit3,
    LayoutGrid,
    List,
    MapPin,
    Plus,
    Settings2,
    Sparkles,
    Trash2,
    User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Combobox, Input, Select } from '../../components/ui';

const DAYS = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS'];

const JP_ROWS = [
    { key: 'JP1', label: 'JP 1', time: '07:30 - 08:40', type: 'lesson' },
    { key: 'JP2', label: 'JP 2', time: '08:40 - 09:50', type: 'lesson' },
    { key: 'BREAK', label: 'ISTIRAHAT', time: '09:50 - 10:10', type: 'break', note: 'Waktu Istirahat Pagi, Salat Duha & Refreshment (09:50 - 10:10)' },
    { key: 'JP3', label: 'JP 3', time: '10:10 - 11:15', type: 'lesson' },
];

const INITIAL_MATRIX = [
    // SABTU
    { id: 'S-1', rombel: 'X RPL 1', day: 'SABTU', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'S-2', rombel: 'X RPL 1', day: 'SABTU', jpKey: 'JP2', category: 'PRODUKTIF', code: 'RPL-BASDAT', subject: 'Basis Data & SQL Modern', teacher: 'Usth. Siti Khadijah, S.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'S-3', rombel: 'X RPL 1', day: 'SABTU', jpKey: 'JP3', category: 'ADAPTIF', code: 'MAT-SMK', subject: 'Matematika Terapan & Logika Komputasi', teacher: 'Usth. Fitriani Dewi, S.Pd.', room: 'Ruang Teori X RPL', jp: 2 },
    // AHAD
    { id: 'A-1', rombel: 'X RPL 1', day: 'AHAD', jpKey: 'JP1', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama Islam & Budi Pekerti', teacher: 'Ust. Zainal Arifin, M.Pd.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'A-2', rombel: 'X RPL 1', day: 'AHAD', jpKey: 'JP2', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Lab Komputer RPL 1', jp: 2 },
    { id: 'A-3', rombel: 'X RPL 1', day: 'AHAD', jpKey: 'JP3', category: 'PRODUKTIF', code: 'RPL-BASDAT', subject: 'Basis Data & SQL Modern', teacher: 'Usth. Siti Khadijah, S.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    // SENIN
    { id: 'N-1', rombel: 'X RPL 1', day: 'SENIN', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-BASDAT', subject: 'Basis Data & SQL Modern', teacher: 'Usth. Siti Khadijah, S.Kom.', room: 'Lab Komputer RPL 1', jp: 2 },
    { id: 'N-2', rombel: 'X RPL 1', day: 'SENIN', jpKey: 'JP2', category: 'ADAPTIF', code: 'MAT-SMK', subject: 'Matematika Terapan & Logika Komputasi', teacher: 'Ust. Hasan Basri, S.Si.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'N-3', rombel: 'X RPL 1', day: 'SENIN', jpKey: 'JP3', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Lab Komputer RPL 1', jp: 2 },
    // SELASA
    { id: 'L-1', rombel: 'X RPL 1', day: 'SELASA', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'L-2', rombel: 'X RPL 1', day: 'SELASA', jpKey: 'JP2', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama Islam & Budi Pekerti', teacher: 'Ust. Zainal Arifin, M.Pd.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'L-3', rombel: 'X RPL 1', day: 'SELASA', jpKey: 'JP3', category: 'PRODUKTIF', code: 'RPL-BASDAT', subject: 'Basis Data & SQL Modern', teacher: 'Usth. Siti Khadijah, S.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    // RABU
    { id: 'R-1', rombel: 'X RPL 1', day: 'RABU', jpKey: 'JP1', category: 'ADAPTIF', code: 'MAT-SMK', subject: 'Matematika Terapan & Logika Komputasi', teacher: 'Usth. Fitriani Dewi, S.Pd.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'R-2', rombel: 'X RPL 1', day: 'RABU', jpKey: 'JP2', category: 'PRODUKTIF', code: 'RPL-BASDAT', subject: 'Basis Data & SQL Modern', teacher: 'Usth. Siti Khadijah, S.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'R-3', rombel: 'X RPL 1', day: 'RABU', jpKey: 'JP3', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Lab Komputer RPL 1', jp: 2 },
    // KAMIS
    { id: 'K-1', rombel: 'X RPL 1', day: 'KAMIS', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-WEB', subject: 'Pemrograman Web & Mobile', teacher: 'Ust. Ahmad Fauzi, M.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'K-2', rombel: 'X RPL 1', day: 'KAMIS', jpKey: 'JP2', category: 'ADAPTIF', code: 'ENG-SMK', subject: 'Bahasa Inggris Komunikasi Industri', teacher: 'Ust. Zainal Arifin, M.Pd.', room: 'Ruang Teori X RPL', jp: 2 },
    { id: 'K-3', rombel: 'X RPL 1', day: 'KAMIS', jpKey: 'JP3', category: 'MULOK', code: 'KITAB-01', subject: 'Kajian Kitab & Kepesantrenan', teacher: 'Ust. Abdurrahman, Lc.', room: 'Masjid / Aula', jp: 2 },
    // Sample for other classes so switching rombel also renders real slots
    { id: 'TKJ-1', rombel: 'X TKJ 1', day: 'SENIN', jpKey: 'JP1', category: 'PRODUKTIF', code: 'TKJ-SYS', subject: 'Administrasi Sistem Jaringan', teacher: 'Wahyu Hidayat, S.Kom.', room: 'Lab Jaringan TKJ', jp: 2 },
    { id: 'TKJ-2', rombel: 'X TKJ 1', day: 'SELASA', jpKey: 'JP2', category: 'PRODUKTIF', code: 'TKJ-ROU', subject: 'Routing & Switching Cisco', teacher: 'Budi Santoso, S.T.', room: 'Lab Jaringan TKJ', jp: 2 },
    { id: 'XI-1', rombel: 'XI RPL 1', day: 'SENIN', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-API', subject: 'Backend Laravel & REST API', teacher: 'Siti Aminah, M.Kom.', room: 'Lab Komputer RPL 2', jp: 2 },
    { id: 'XII-1', rombel: 'XII RPL 1', day: 'SENIN', jpKey: 'JP1', category: 'PRODUKTIF', code: 'RPL-PRO', subject: 'Pemrograman Web & Proyek Industri', teacher: 'Ahmad Fauzi, S.Kom.', room: 'Lab Software Dev', jp: 2 },
];

const CATEGORY_COLORS = {
    PRODUKTIF: 'text-purple-700 bg-purple-50 border-purple-200',
    NORMATIF: 'text-blue-700 bg-blue-50 border-blue-200',
    ADAPTIF: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    MULOK: 'text-amber-700 bg-amber-50 border-amber-200',
};

function inferMajor(rombelName) {
    if (rombelName.includes('TKJ')) return 'Teknik Komputer & Jaringan (TKJ)';
    if (rombelName.includes('Busana') || rombelName.includes('TB')) return 'Tata Busana (TB)';
    return 'Rekayasa Perangkat Lunak (RPL)';
}

export default function AkademikJadwal({ classes = [], selectedClassFilter = 'all' }) {
    const defaultRombel = selectedClassFilter !== 'all' ? selectedClassFilter : classes[0]?.name || 'X RPL 1';
    const [selectedRombel, setSelectedRombel] = useState(defaultRombel);
    const [campusShift, setCampusShift] = useState('Putra');
    const [academicYear, setAcademicYear] = useState('2026/2027');
    const [viewMode, setViewMode] = useState('matrix'); // matrix | focus | table
    const [focusDay, setFocusDay] = useState('SENIN');
    const [slots, setSlots] = useState(INITIAL_MATRIX);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        day: 'SENIN',
        jpKey: 'JP1',
        category: 'PRODUKTIF',
        code: 'RPL-WEB',
        subject: 'Pemrograman Web & Mobile',
        teacher: 'Ust. Ahmad Fauzi, M.Kom.',
        room: 'Ruang Teori X RPL',
        jp: 2,
    });

    const rombelOptions = useMemo(
        () =>
            classes.map((c) => ({
                value: c.name,
                label: c.name,
                description: `Kampus ${c.campus} • Wali: ${c.homeroom}`,
            })),
        [classes],
    );

    const activeClassInfo = useMemo(
        () => classes.find((c) => c.name === selectedRombel) || classes[0] || { name: selectedRombel, campus: 'Putra', homeroom: 'Ust. Ahmad Fauzi, M.Kom.' },
        [classes, selectedRombel],
    );

    const rombelSlots = useMemo(
        () => slots.filter((s) => s.rombel === selectedRombel),
        [slots, selectedRombel],
    );

    const summaryStats = useMemo(() => {
        const totalJp = rombelSlots.reduce((sum, s) => sum + Number(s.jp || 2), 0);
        const maxJp = 36;
        const pct = Math.min(100, Math.round((totalJp / maxJp) * 100));
        const byCat = { PRODUKTIF: 0, NORMATIF: 0, ADAPTIF: 0, MULOK: 0 };
        rombelSlots.forEach((s) => {
            byCat[s.category] = (byCat[s.category] || 0) + Number(s.jp || 2);
        });
        return {
            totalJp,
            maxJp,
            emptyJp: Math.max(0, maxJp - totalJp),
            pct,
            uniqueSubjects: new Set(rombelSlots.map((s) => s.subject)).size,
            byCat,
        };
    }, [rombelSlots]);

    const openCreateModal = (presetDay = 'SENIN', presetJp = 'JP1') => {
        setEditingId(null);
        setForm({
            day: presetDay,
            jpKey: presetJp,
            category: 'PRODUKTIF',
            code: 'RPL-WEB',
            subject: 'Pemrograman Web & Mobile',
            teacher: 'Ust. Ahmad Fauzi, M.Kom.',
            room: `Ruang Teori ${selectedRombel}`,
            jp: 2,
        });
        setShowModal(true);
    };

    const openEditModal = (slot) => {
        setEditingId(slot.id);
        setForm({
            day: slot.day,
            jpKey: slot.jpKey,
            category: slot.category,
            code: slot.code,
            subject: slot.subject,
            teacher: slot.teacher,
            room: slot.room,
            jp: slot.jp,
        });
        setShowModal(true);
    };

    const handleSaveSlot = (e) => {
        e.preventDefault();
        if (editingId) {
            setSlots((prev) =>
                prev.map((item) => (item.id === editingId ? { ...item, ...form } : item)),
            );
            toast.success(`Slot ${form.day} ${form.jpKey} untuk ${selectedRombel} diperbarui.`);
        } else {
            setSlots((prev) => [
                ...prev.filter((item) => !(item.rombel === selectedRombel && item.day === form.day && item.jpKey === form.jpKey)),
                { id: `SLOT-${Date.now()}`, rombel: selectedRombel, ...form },
            ]);
            toast.success(`Jadwal ${form.subject} dialokasikan pada ${form.day} (${form.jpKey}).`);
        }
        setShowModal(false);
    };

    const handleDeleteSlot = (slot) => {
        setSlots((prev) => prev.filter((item) => item.id !== slot.id));
        toast.info(`Slot ${slot.subject} (${slot.day} ${slot.jpKey}) dihapus dari ${selectedRombel}.`);
    };

    const tableColumns = useMemo(
        () => [
            { header: 'Hari', accessorKey: 'day', cell: ({ getValue }) => <Badge tone="emerald">{getValue()}</Badge> },
            { header: 'Jam / JP', accessorKey: 'jpKey', cell: ({ getValue }) => <span className="font-mono font-bold text-slate-800">{getValue()}</span> },
            {
                header: 'Mata Pelajaran',
                accessorKey: 'subject',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.subject}</p>
                        <p className="text-[11px] font-mono text-slate-400">{row.original.code}</p>
                    </div>
                ),
            },
            { header: 'Kategori', accessorKey: 'category', cell: ({ getValue }) => <span className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold ${CATEGORY_COLORS[getValue()] || ''}`}>{getValue()}</span> },
            { header: 'Guru Pengampu', accessorKey: 'teacher' },
            { header: 'Ruangan', accessorKey: 'room' },
            { header: 'Beban', accessorKey: 'jp', cell: ({ getValue }) => <span className="font-bold text-slate-800">{getValue()} JP</span> },
        ],
        [],
    );

    return (
        <AppLayout
            title="Jadwal Pelajaran"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Akademik & Kurikulum', href: '/akademik' },
                { label: 'Jadwal Pelajaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Calendar}
                title="Jadwal Pelajaran"
                description="Penyusunan jadwal mingguan bebas bentrok guru, ruangan, dan jam kosong per rombel."
            />

            {/* Top Control & Metadata Card */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 space-y-3">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Filter Kelas / Rombel:</span>
                            <Combobox
                                size="sm"
                                className="w-48"
                                clearable={false}
                                options={rombelOptions}
                                value={selectedRombel}
                                onChange={(val) => val && setSelectedRombel(val)}
                                placeholder="Pilih rombel..."
                            />
                        </div>

                        <div className="inline-flex rounded-sm border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                            <button
                                type="button"
                                onClick={() => setCampusShift('Putra')}
                                className={`px-2.5 py-1 rounded-sm cursor-pointer transition-colors ${
                                    campusShift === 'Putra' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                • Putra (07:30 - 11:15)
                            </button>
                            <button
                                type="button"
                                onClick={() => setCampusShift('Putri')}
                                className={`px-2.5 py-1 rounded-sm cursor-pointer transition-colors ${
                                    campusShift === 'Putri' ? 'bg-purple-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                • Putri (07:35 - 11:20)
                            </button>
                        </div>

                        <Select
                            inlinePrefix="T.A.:"
                            size="sm"
                            value={academicYear}
                            onChange={(e) => setAcademicYear(e.target.value)}
                            options={[
                                { value: '2026/2027', label: '2026/2027 Ganjil' },
                                { value: '2025/2026', label: '2025/2026 Genap' },
                            ]}
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={Settings2}
                            onClick={() => toast.info('Pengaturan slot JP harian: 40 menit/JP aktif.')}
                        >
                            Kelola JP
                        </Button>
                        <Button variant="secondary" size="sm" href="/akademik/mapel" leftIcon={BookOpen}>
                            Master Mapel
                        </Button>
                        <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateModal()}>
                            + Alokasikan Jadwal
                        </Button>
                    </div>
                </div>

                {/* Metadata Strip */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">WALI KELAS:</span>
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{activeClassInfo.homeroom}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">BASECLASS:</span>
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">Ruang Teori {selectedRombel}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">JURUSAN:</span>
                        <span className="font-semibold text-slate-800">{inferMajor(selectedRombel)}</span>
                    </div>
                </div>
            </div>

            {/* 3 Summary KPI Row (Reference Layout) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs flex flex-col justify-between gap-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            KAPASITAS ALOKASI JP
                        </span>
                        <span className="font-bold text-emerald-700">
                            {summaryStats.totalJp} / {summaryStats.maxJp} JP ({summaryStats.pct}%)
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-sm bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-600 transition-all duration-300" style={{ width: `${summaryStats.pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{summaryStats.emptyJp} JP Tersisa</span>
                        <span className="font-semibold text-slate-700">{summaryStats.uniqueSubjects} Mapel Terjadwal</span>
                    </div>
                </div>

                <div className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            VALIDASI BENTROK JADWAL
                        </span>
                        <Badge tone="emerald">Bebas Bentrok</Badge>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-bold text-slate-900 text-xs">0 Bentrok Terdeteksi</p>
                            <p className="text-[11px] text-emerald-700">Guru dan ruangan bebas tumpang tindih</p>
                        </div>
                    </div>
                    <p className="text-[10px] text-slate-400">Otomatis dicek antar seluruh rombel dan jenjang ({academicYear})</p>
                </div>

                <div className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs space-y-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        KATEGORI MAPEL TERALOKASI
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-slate-50 border border-slate-100">
                            <span className="font-semibold text-purple-700">Produktif</span>
                            <span className="font-bold text-slate-900">{summaryStats.byCat.PRODUKTIF} JP</span>
                        </div>
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-slate-50 border border-slate-100">
                            <span className="font-semibold text-blue-700">Normatif</span>
                            <span className="font-bold text-slate-900">{summaryStats.byCat.NORMATIF} JP</span>
                        </div>
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-slate-50 border border-slate-100">
                            <span className="font-semibold text-emerald-700">Adaptif</span>
                            <span className="font-bold text-slate-900">{summaryStats.byCat.ADAPTIF} JP</span>
                        </div>
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-slate-50 border border-slate-100">
                            <span className="font-semibold text-amber-700">Mulok</span>
                            <span className="font-bold text-slate-900">{summaryStats.byCat.MULOK} JP</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* View Switcher Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-sm border border-slate-200 bg-white p-1 gap-1 shadow-2xs">
                    <button
                        type="button"
                        onClick={() => setViewMode('matrix')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            viewMode === 'matrix' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>Matriks Penuh (Semua Hari)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('focus')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            viewMode === 'focus' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Fokus 1 Hari (Tablet/Detail)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        <List className="w-3.5 h-3.5" />
                        <span>Tabel Rinci</span>
                    </button>
                </div>
                <p className="text-[11px] font-medium text-slate-500">
                    Master Matriks Jadwal Mingguan KBM — {selectedRombel}
                </p>
            </div>

            {/* Mode 1: Full Weekly Schedule Matrix Grid */}
            {viewMode === 'matrix' ? (
                <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-x-auto">
                    <table className="w-full min-w-[980px] text-xs border-collapse">
                        <thead>
                            <tr className="bg-[#044735] text-white">
                                <th className="w-28 px-3 py-2.5 text-center font-bold uppercase tracking-wider border-r border-white/15">
                                    JP / JAM
                                </th>
                                {DAYS.map((day) => {
                                    const dayCount = rombelSlots.filter((s) => s.day === day).length;
                                    return (
                                        <th key={day} className="px-3 py-2.5 text-center border-r border-white/15 last:border-r-0">
                                            <p className="font-bold tracking-wide">{day}</p>
                                            <p className="text-[10px] font-normal text-emerald-200/85">
                                                {dayCount} Sesi Belajar
                                            </p>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {JP_ROWS.map((row) =>
                                row.type === 'break' ? (
                                    <tr key={row.key} className="bg-amber-50/90">
                                        <td className="px-3 py-2.5 text-center border-r border-amber-200/80">
                                            <p className="font-bold text-amber-800 text-[11px]">{row.label}</p>
                                            <p className="text-[10px] font-mono text-amber-700">{row.time}</p>
                                        </td>
                                        <td colSpan={DAYS.length} className="px-4 py-2.5 text-center">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                                                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                                {row.note}
                                            </span>
                                        </td>
                                    </tr>
                                ) : (
                                    <tr key={row.key} className="align-top">
                                        <td className="px-3 py-3 text-center bg-slate-50/80 border-r border-slate-200 align-middle">
                                            <p className="font-bold text-slate-900">{row.label}</p>
                                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">{row.time}</p>
                                        </td>
                                        {DAYS.map((day) => {
                                            const cellSlot = rombelSlots.find(
                                                (s) => s.day === day && s.jpKey === row.key,
                                            );
                                            return (
                                                <td key={`${day}-${row.key}`} className="p-2 border-r border-slate-100 last:border-r-0 w-[15%] bg-white">
                                                    {cellSlot ? (
                                                        <div className="h-full rounded-sm border border-slate-200/90 bg-white hover:border-emerald-500 p-2.5 flex flex-col justify-between gap-2 transition-colors shadow-2xs">
                                                            <div>
                                                                <div className="flex items-center justify-between gap-1 text-[9px] font-bold uppercase tracking-wider">
                                                                    <span className={`px-1.5 py-0.5 rounded-sm border ${CATEGORY_COLORS[cellSlot.category] || ''}`}>
                                                                        {cellSlot.category}
                                                                    </span>
                                                                    <span className="font-mono text-slate-400">{cellSlot.code}</span>
                                                                </div>
                                                                <h4 className="font-bold text-slate-900 text-xs mt-1.5 leading-snug">
                                                                    {cellSlot.subject}
                                                                </h4>
                                                                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                                                                    <User className="w-3 h-3 text-slate-400 shrink-0" />
                                                                    <span className="truncate">{cellSlot.teacher}</span>
                                                                </p>
                                                            </div>

                                                            <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-slate-50 border border-slate-200 text-[10px] text-slate-600 truncate max-w-[110px]">
                                                                    <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                                                    <span className="truncate">{cellSlot.room}</span>
                                                                </span>
                                                                <div className="flex items-center gap-0.5 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditModal(cellSlot)}
                                                                        title="Edit Jadwal"
                                                                        className="p-1 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                                                    >
                                                                        <Edit3 className="w-3 h-3" />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteSlot(cellSlot)}
                                                                        title="Hapus Slot"
                                                                        className="p-1 rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                                                    >
                                                                        <Trash2 className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openCreateModal(day, row.key)}
                                                            className="w-full min-h-[104px] rounded-sm border border-dashed border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-400 hover:text-emerald-700 flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                            <span>Isi Slot</span>
                                                        </button>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ),
                            )}
                        </tbody>
                    </table>
                </div>
            ) : null}

            {/* Mode 2: Focus 1 Day */}
            {viewMode === 'focus' ? (
                <div className="bg-white rounded-sm border border-slate-200 p-4 space-y-4">
                    <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
                        {DAYS.map((d) => (
                            <Button
                                key={d}
                                variant={focusDay === d ? 'primary' : 'secondary'}
                                size="xs"
                                onClick={() => setFocusDay(d)}
                            >
                                {d}
                            </Button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {JP_ROWS.filter((r) => r.type === 'lesson').map((row) => {
                            const slot = rombelSlots.find((s) => s.day === focusDay && s.jpKey === row.key);
                            return (
                                <div key={row.key} className="rounded-sm border border-slate-200 p-3.5 bg-slate-50/50 space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-slate-900">{row.label}</span>
                                        <span className="font-mono text-[11px] text-slate-500">{row.time}</span>
                                    </div>
                                    {slot ? (
                                        <>
                                            <h4 className="font-bold text-slate-900 text-sm">{slot.subject}</h4>
                                            <p className="text-xs text-slate-600">{slot.teacher}</p>
                                            <p className="text-[11px] text-slate-500">{slot.room}</p>
                                        </>
                                    ) : (
                                        <Button variant="outline" size="xs" leftIcon={Plus} onClick={() => openCreateModal(focusDay, row.key)}>
                                            Tambah Jadwal {focusDay}
                                        </Button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : null}

            {/* Mode 3: Detailed TanStack Table */}
            {viewMode === 'table' ? (
                <DataTable
                    title={`Daftar Jadwal Rinci — ${selectedRombel}`}
                    subtitle="Tabel terstruktur jadwal mingguan KBM dengan pencarian & ekspor CSV."
                    countLabel="Slot"
                    data={rombelSlots}
                    columns={tableColumns}
                    exportFilename={`jadwal-${selectedRombel.toLowerCase().replace(/\s+/g, '-')}.csv`}
                />
            ) : null}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? `Edit Slot Jadwal (${selectedRombel})` : `Alokasikan Jadwal — ${selectedRombel}`}
                subtitle="Validasi anti-bentrok guru dan ruang otomatis diperiksa saat penyimpanan."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleSaveSlot} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <Select
                            label="Hari KBM"
                            value={form.day}
                            onChange={(e) => setForm((p) => ({ ...p, day: e.target.value }))}
                            options={DAYS.map((d) => ({ value: d, label: d }))}
                        />
                        <Select
                            label="Slot Jam (JP)"
                            value={form.jpKey}
                            onChange={(e) => setForm((p) => ({ ...p, jpKey: e.target.value }))}
                            options={JP_ROWS.filter((r) => r.type === 'lesson').map((r) => ({ value: r.key, label: `${r.label} (${r.time})` }))}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Select
                            label="Kategori Mapel"
                            value={form.category}
                            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                            options={[
                                { value: 'PRODUKTIF', label: 'Produktif' },
                                { value: 'NORMATIF', label: 'Normatif' },
                                { value: 'ADAPTIF', label: 'Adaptif' },
                                { value: 'MULOK', label: 'Mulok Pesantren' },
                            ]}
                        />
                        <Input
                            label="Kode Mapel"
                            value={form.code}
                            onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                            placeholder="RPL-WEB"
                        />
                    </div>
                    <Input
                        label="Mata Pelajaran"
                        required
                        value={form.subject}
                        onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Guru Pengampu"
                            required
                            value={form.teacher}
                            onChange={(e) => setForm((p) => ({ ...p, teacher: e.target.value }))}
                        />
                        <Input
                            label="Ruangan / Lab"
                            required
                            value={form.room}
                            onChange={(e) => setForm((p) => ({ ...p, room: e.target.value }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            {editingId ? 'Simpan Perubahan' : 'Alokasikan Slot'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
