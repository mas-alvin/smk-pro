import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Briefcase,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Clock,
    FileCheck,
    List,
    Plus,
    Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../components/ui';
import { addCalendarEvent, removeCalendarEvent } from '../../store/slices/academicSlice';

const CATEGORY_TONES = {
    PKL: 'emerald',
    EXAM: 'purple',
    HOLIDAY: 'rose',
    EVENT: 'blue',
};

const CATEGORY_PILL_STYLES = {
    PKL: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    EXAM: 'bg-purple-50 text-purple-700 border-purple-200',
    HOLIDAY: 'bg-rose-50 text-rose-700 border-rose-200',
    EVENT: 'bg-blue-50 text-blue-700 border-blue-200',
};

const ALL_MAJORS = [
    { value: 'RPL', label: 'Jurusan RPL', description: 'Rekayasa Perangkat Lunak' },
    { value: 'TKJ', label: 'Jurusan TKJ', description: 'Teknik Komputer & Jaringan' },
    { value: 'TB', label: 'Jurusan TB', description: 'Tata Busana' },
];

const ALL_ROMBELS = [
    { value: 'X RPL 1', label: 'X RPL 1' },
    { value: 'XI RPL 1', label: 'XI RPL 1' },
    { value: 'XII RPL 1', label: 'XII RPL 1' },
    { value: 'XI TKJ 2', label: 'XI TKJ 2' },
    { value: 'XI TB 1', label: 'XI TB 1' },
    { value: 'XII TB 1', label: 'XII TB 1' },
];

const MONTH_NAMES = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function toIsoDate(year, monthIndex, day) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
}

export default function AkademikKalender() {
    const dispatch = useDispatch();
    const events = useSelector((state) => state.academic.calendarEvents);

    const [viewTab, setViewTab] = useState('calendar'); // calendar | table
    const [viewYear, setViewYear] = useState(2026);
    const [viewMonth, setViewMonth] = useState(11); // December 2026 (0-indexed)
    const [selectedDate, setSelectedDate] = useState('2026-12-07');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [scopeFilter, setScopeFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);

    const [form, setForm] = useState({
        title: '',
        category: 'PKL',
        impact: 'Bebas Tap Gerbang (Otomatis PKL/Magang)',
        start_date: '2026-12-07',
        end_date: '2027-02-28',
        scope_type: 'ALL',
        majors: ['RPL'],
        grade_level: 'Kelas XII',
        rombels: ['XII RPL 1'],
    });

    const filteredEvents = useMemo(
        () =>
            events.filter((ev) => {
                if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
                if (scopeFilter !== 'all' && ev.scope_type !== scopeFilter) return false;
                return true;
            }),
        [events, categoryFilter, scopeFilter],
    );

    const calendarCells = useMemo(() => {
        const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
        const startWeekday = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

        const cells = [];

        for (let i = startWeekday - 1; i >= 0; i -= 1) {
            const d = prevMonthDays - i;
            const m = viewMonth === 0 ? 11 : viewMonth - 1;
            const y = viewMonth === 0 ? viewYear - 1 : viewYear;
            cells.push({ dateStr: toIsoDate(y, m, d), day: d, currentMonth: false });
        }

        for (let d = 1; d <= daysInMonth; d += 1) {
            cells.push({ dateStr: toIsoDate(viewYear, viewMonth, d), day: d, currentMonth: true });
        }

        const remaining = 42 - cells.length;
        for (let d = 1; d <= remaining; d += 1) {
            const m = viewMonth === 11 ? 0 : viewMonth + 1;
            const y = viewMonth === 11 ? viewYear + 1 : viewYear;
            cells.push({ dateStr: toIsoDate(y, m, d), day: d, currentMonth: false });
        }

        return cells;
    }, [viewYear, viewMonth]);

    const getEventsForDate = (dateStr) =>
        filteredEvents.filter((ev) => ev.start_date <= dateStr && dateStr <= ev.end_date);

    const selectedDateEvents = useMemo(
        () => getEventsForDate(selectedDate),
        [filteredEvents, selectedDate],
    );

    const changeMonth = (delta) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    };

    const openModalForDate = (dateStr) => {
        setForm((prev) => ({
            ...prev,
            start_date: dateStr,
            end_date: dateStr,
        }));
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        let targetLabel = 'Semua Kelas & Jurusan';
        if (form.scope_type === 'JURUSAN') {
            targetLabel = form.majors.length ? `Jurusan: ${form.majors.join(', ')}` : 'Jurusan Tertentu';
        } else if (form.scope_type === 'TINGKAT') {
            targetLabel = `Seluruh ${form.grade_level}`;
        } else if (form.scope_type === 'ROMBEL') {
            targetLabel = form.rombels.length ? `Rombel: ${form.rombels.join(', ')}` : 'Rombel Pilihan';
        }

        const catLabelMap = {
            PKL: 'PKL / Magang',
            EXAM: 'Ujian / Asesmen',
            HOLIDAY: 'Libur Sekolah',
            EVENT: 'Kegiatan Sekolah',
        };

        dispatch(
            addCalendarEvent({
                id: `EVT-${Date.now()}`,
                title: form.title.trim() || 'Agenda Akademik Baru',
                start_date: form.start_date,
                end_date: form.end_date || form.start_date,
                category: form.category,
                category_label: catLabelMap[form.category] || 'Kegiatan Sekolah',
                scope_type: form.scope_type,
                target_label: targetLabel,
                impact: form.impact,
            }),
        );

        toast.success(`Agenda "${form.title}" berhasil ditambahkan ke kalender akademik.`);
        setShowModal(false);
        setForm((prev) => ({ ...prev, title: '' }));
    };

    const columns = useMemo(
        () => [
            {
                header: 'Rentang Tanggal',
                accessorKey: 'start_date',
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-800">{row.original.start_date}</span>
                        <span className="text-slate-400 mx-1">&rarr;</span>
                        <span className="font-mono font-bold text-slate-800">{row.original.end_date}</span>
                    </div>
                ),
            },
            {
                header: 'Nama Event / Agenda',
                accessorKey: 'title',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.impact}</p>
                    </div>
                ),
            },
            {
                header: 'Kategori',
                accessorKey: 'category_label',
                cell: ({ row }) => (
                    <Badge tone={CATEGORY_TONES[row.original.category] || 'slate'}>
                        {row.original.category_label}
                    </Badge>
                ),
            },
            {
                header: 'Berlaku Untuk (Target)',
                accessorKey: 'target_label',
                cell: ({ row }) => (
                    <Badge tone={row.original.scope_type === 'ALL' ? 'slate' : 'emerald'} dot>
                        {row.original.target_label}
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
                        leftIcon={Trash2}
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => {
                            dispatch(removeCalendarEvent(row.original.id));
                            toast.info(`Agenda "${row.original.title}" dihapus.`);
                        }}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [dispatch],
    );

    const pklCount = events.filter((e) => e.category === 'PKL').length;
    const examCount = events.filter((e) => e.category === 'EXAM').length;

    return (
        <AppLayout
            title="Kalender Akademik"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Akademik & Kurikulum', href: '/akademik' },
                { label: 'Kalender Akademik' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={CalendarIcon}
                title="Kalender Akademik & Penetapan Event Terjadwal"
                description="Visualisasi kalender bulanan untuk kegiatan PKL/Magang, ujian, hari libur, serta penetapan target kelas, jurusan, atau rombel spesifik."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL AGENDA AKTIF" value={events.length} unit="Event" subtitle="Tahun Ajaran 2026/2027" color="blue" icon={CalendarIcon} />
                <StatCard title="AGENDA PKL / MAGANG" value={pklCount} unit="Program" subtitle="Berlaku per Jurusan / Rombel" color="emerald" icon={Briefcase} />
                <StatCard title="UJIAN & ASESMEN" value={examCount} unit="Periode" subtitle="UTS & UAS Semester Ganjil" color="purple" icon={FileCheck} />
                <StatCard title="PENGECUALIAN RFID" value={5} unit="Event" subtitle="Terhubung validasi tap gerbang" color="orange" icon={Clock} />
            </div>

            {/* Tab Switcher: Kalender UI vs Preview Tabel */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-sm border border-slate-200 bg-white p-1 gap-1 shadow-2xs">
                    <button
                        type="button"
                        onClick={() => setViewTab('calendar')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            viewTab === 'calendar' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        <CalendarIcon className="w-3.5 h-3.5" />
                        <span>Kalender UI</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewTab('table')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            viewTab === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        <List className="w-3.5 h-3.5" />
                        <span>Preview Tabel</span>
                    </button>
                </div>

                {viewTab === 'calendar' ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            inlinePrefix="Kategori:"
                            size="sm"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kategori' },
                                { value: 'PKL', label: 'PKL / Magang' },
                                { value: 'EXAM', label: 'Ujian / Asesmen' },
                                { value: 'HOLIDAY', label: 'Libur Sekolah' },
                                { value: 'EVENT', label: 'Kegiatan Sekolah' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Sasaran:"
                            size="sm"
                            value={scopeFilter}
                            onChange={(e) => setScopeFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Sasaran' },
                                { value: 'ALL', label: 'Semua Kelas' },
                                { value: 'JURUSAN', label: 'Per Jurusan' },
                                { value: 'TINGKAT', label: 'Per Tingkat' },
                                { value: 'ROMBEL', label: 'Rombel Spesifik' },
                            ]}
                        />
                    </div>
                ) : null}
            </div>

            {/* Tab 1: Interactive Monthly Calendar UI + Day Detail Panel */}
            {viewTab === 'calendar' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                    {/* Calendar Toolbar */}
                    <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Button
                                variant="secondary"
                                size="xs"
                                leftIcon={ChevronLeft}
                                onClick={() => changeMonth(-1)}
                                aria-label="Bulan Sebelumnya"
                            />
                            <h2 className="text-sm font-bold text-slate-900 min-w-[130px] text-center">
                                {MONTH_NAMES[viewMonth]} {viewYear}
                            </h2>
                            <Button
                                variant="secondary"
                                size="xs"
                                rightIcon={ChevronRight}
                                onClick={() => changeMonth(1)}
                                aria-label="Bulan Berikutnya"
                            />
                            <Button
                                variant="outline"
                                size="xs"
                                onClick={() => {
                                    setViewYear(2026);
                                    setViewMonth(11);
                                    setSelectedDate('2026-12-01');
                                }}
                            >
                                Des 2026
                            </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-slate-600 mr-1">
                                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />PKL</span>
                                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" />Ujian</span>
                                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />Kegiatan</span>
                                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Libur</span>
                            </div>
                            <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openModalForDate(selectedDate)}>
                                + Tambah Agenda
                            </Button>
                        </div>
                    </div>

                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {WEEKDAYS.map((wd) => (
                            <div key={wd} className="py-2 border-r border-slate-100 last:border-r-0">
                                {wd}
                            </div>
                        ))}
                    </div>

                    {/* 7x6 Month Grid */}
                    <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                        {calendarCells.map((cell) => {
                            const dayEvents = getEventsForDate(cell.dateStr);
                            const isSelected = cell.dateStr === selectedDate;
                            const isToday = cell.dateStr === '2026-12-01';
                            return (
                                <button
                                    key={cell.dateStr}
                                    type="button"
                                    onClick={() => setSelectedDate(cell.dateStr)}
                                    className={`min-h-[92px] sm:min-h-[104px] p-1.5 text-left flex flex-col justify-start gap-1 transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-emerald-50/60 ring-1 ring-inset ring-emerald-500'
                                            : cell.currentMonth
                                              ? 'bg-white hover:bg-slate-50/80'
                                              : 'bg-slate-50/60 text-slate-400 hover:bg-slate-100/60'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`w-6 h-6 inline-flex items-center justify-center rounded-sm text-xs font-semibold ${
                                                isSelected
                                                    ? 'bg-[#044735] text-white'
                                                    : isToday
                                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                      : cell.currentMonth
                                                        ? 'text-slate-700'
                                                        : 'text-slate-400'
                                            }`}
                                        >
                                            {cell.day}
                                        </span>
                                        {dayEvents.length > 0 ? (
                                            <span className="text-[9px] font-bold text-slate-400">
                                                {dayEvents.length}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="space-y-0.5 w-full overflow-hidden">
                                        {dayEvents.slice(0, 2).map((ev) => (
                                            <div
                                                key={`${cell.dateStr}-${ev.id}`}
                                                title={`${ev.title} (${ev.target_label})`}
                                                className={`px-1.5 py-0.5 rounded-sm border text-[10px] font-semibold truncate ${
                                                    CATEGORY_PILL_STYLES[ev.category] || 'bg-slate-100 text-slate-700 border-slate-200'
                                                }`}
                                            >
                                                {ev.title}
                                            </div>
                                        ))}
                                        {dayEvents.length > 2 ? (
                                            <p className="text-[10px] font-semibold text-slate-500 px-1">
                                                +{dayEvents.length - 2} agenda lagi
                                            </p>
                                        ) : null}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Selected Day Event Inspector */}
                <div className="xl:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Agenda Pada Tanggal
                            </p>
                            <h3 className="font-bold text-slate-900 text-sm font-mono mt-0.5">{selectedDate}</h3>
                        </div>
                        <Button variant="soft-emerald" size="xs" leftIcon={Plus} onClick={() => openModalForDate(selectedDate)}>
                            Tambah
                        </Button>
                    </div>

                    {selectedDateEvents.length === 0 ? (
                        <div className="py-8 text-center space-y-2">
                            <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
                            <p className="text-xs font-semibold text-slate-700">Tidak ada agenda khusus</p>
                            <p className="text-[11px] text-slate-400">Hari aktif KBM normal &amp; wajib tap gerbang RFID.</p>
                        </div>
                    ) : (
                        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
                            {selectedDateEvents.map((ev) => (
                                <div key={ev.id} className="p-3 rounded-sm border border-slate-200 bg-slate-50/50 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <Badge tone={CATEGORY_TONES[ev.category] || 'slate'}>{ev.category_label}</Badge>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                dispatch(removeCalendarEvent(ev.id));
                                                toast.info(`Agenda "${ev.title}" dihapus.`);
                                            }}
                                            title="Hapus Agenda"
                                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <h4 className="font-bold text-slate-900 text-xs leading-snug">{ev.title}</h4>
                                    <p className="text-[11px] font-mono text-slate-500">
                                        {ev.start_date} &rarr; {ev.end_date}
                                    </p>
                                    <div className="pt-1.5 border-t border-slate-200/70 flex flex-col gap-1">
                                        <Badge tone={ev.scope_type === 'ALL' ? 'slate' : 'emerald'} dot>
                                            {ev.target_label}
                                        </Badge>
                                        <p className="text-[11px] text-slate-500">{ev.impact}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            ) : null}

            {/* Tab 2: Preview Tabel Agenda */}
            {viewTab === 'table' ? (
            <DataTable
                title="Agenda & Pengaturan Target Kalender Akademik"
                subtitle="Atur rentang tanggal kegiatan serta cakupan sasaran kelas, jurusan, atau rombel spesifik."
                countLabel="Agenda"
                searchPlaceholder="Cari agenda, jurusan, kelas..."
                data={filteredEvents}
                columns={columns}
                exportFilename="kalender-akademik-smk.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Kategori:"
                            size="sm"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kategori' },
                                { value: 'PKL', label: 'PKL / Magang' },
                                { value: 'EXAM', label: 'Ujian / Asesmen' },
                                { value: 'HOLIDAY', label: 'Libur Sekolah' },
                                { value: 'EVENT', label: 'Kegiatan Sekolah' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Sasaran:"
                            size="sm"
                            value={scopeFilter}
                            onChange={(e) => setScopeFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Sasaran' },
                                { value: 'ALL', label: 'Semua Kelas' },
                                { value: 'JURUSAN', label: 'Per Jurusan' },
                                { value: 'TINGKAT', label: 'Per Tingkat' },
                                { value: 'ROMBEL', label: 'Rombel Spesifik' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        + Tambah Agenda
                    </Button>
                )}
                onResetFilters={() => {
                    setCategoryFilter('all');
                    setScopeFilter('all');
                }}
            />
            ) : null}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Tambah Agenda & Target Kalender Akademik"
                subtitle="Tentukan rentang tanggal serta kelas/jurusan/rombel yang terkena agenda ini."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Input
                        label="Judul Agenda / Event"
                        required
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Magang Industri Gelombang 2"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kategori Event"
                            value={form.category}
                            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                            options={[
                                { value: 'PKL', label: 'PKL / Magang' },
                                { value: 'EXAM', label: 'Ujian / Asesmen' },
                                { value: 'HOLIDAY', label: 'Libur Sekolah / Nasional' },
                                { value: 'EVENT', label: 'Kegiatan Sekolah' },
                            ]}
                        />
                        <Select
                            label="Dampak ke Presensi RFID"
                            value={form.impact}
                            onChange={(e) => setForm((p) => ({ ...p, impact: e.target.value }))}
                            options={[
                                { value: 'Bebas Tap Gerbang (Otomatis PKL/Magang)', label: 'Bebas Tap Gerbang (PKL/Magang)' },
                                { value: 'Libur Sekolah (Bebas Alpa Otomatis)', label: 'Libur (Bebas Alpa Otomatis)' },
                                { value: 'Hari Efektif Ujian (Wajib Tap Pagi)', label: 'Hari Efektif (Tetap Wajib Tap)' },
                            ]}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="Dari Tanggal"
                            type="date"
                            required
                            value={form.start_date}
                            onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                        />
                        <Input
                            label="Sampai Tanggal"
                            type="date"
                            required
                            value={form.end_date}
                            onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
                        />
                    </div>

                    <div className="p-3 rounded-sm bg-slate-50 border border-slate-200 space-y-2.5">
                        <Select
                            label="Terapkan Agenda Pada"
                            value={form.scope_type}
                            onChange={(e) => setForm((p) => ({ ...p, scope_type: e.target.value }))}
                            options={[
                                { value: 'ALL', label: 'Semua Kelas & Semua Jurusan' },
                                { value: 'JURUSAN', label: 'Semua Kelas pada Jurusan Tertentu' },
                                { value: 'TINGKAT', label: 'Tingkat Kelas Tertentu (X / XI / XII)' },
                                { value: 'ROMBEL', label: 'Pilih Satu / Beberapa Rombel Spesifik' },
                            ]}
                        />

                        {form.scope_type === 'JURUSAN' ? (
                            <Combobox
                                label="Pilih Jurusan"
                                multiple
                                options={ALL_MAJORS}
                                value={form.majors}
                                onChange={(vals) => setForm((p) => ({ ...p, majors: vals }))}
                                placeholder="Cari & pilih jurusan..."
                            />
                        ) : null}

                        {form.scope_type === 'TINGKAT' ? (
                            <Select
                                label="Pilih Tingkat"
                                value={form.grade_level}
                                onChange={(e) => setForm((p) => ({ ...p, grade_level: e.target.value }))}
                                options={[
                                    { value: 'Kelas X', label: 'Seluruh Kelas X' },
                                    { value: 'Kelas XI', label: 'Seluruh Kelas XI' },
                                    { value: 'Kelas XII', label: 'Seluruh Kelas XII' },
                                ]}
                            />
                        ) : null}

                        {form.scope_type === 'ROMBEL' ? (
                            <Combobox
                                label="Pilih Rombel Spesifik"
                                multiple
                                options={ALL_ROMBELS}
                                value={form.rombels}
                                onChange={(vals) => setForm((p) => ({ ...p, rombels: vals }))}
                                placeholder="Cari rombel (mis. XII RPL 1)..."
                            />
                        ) : null}
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Agenda
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
