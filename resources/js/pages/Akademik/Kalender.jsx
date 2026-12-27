import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Briefcase,
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Clock,
    Edit3,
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
import { Badge, Button, Combobox, Input, Select, Tabs, Textarea } from '../../components/ui';
import {
    patchCalendarAfterCreate,
    patchCalendarAfterDelete,
    patchCalendarAfterUpdate,
    setCalendarDetailCache,
    setCalendarMonthCache,
    setCalendarPageCache,
} from '../../store/slices/academicSlice';
import { sanitizeText, useActionLock } from '../../utils/security';
import { usePermission } from '../../hooks/usePermission';

const CATEGORY_TONES = {
    PKL: 'emerald',
    EXAM: 'purple',
    HOLIDAY: 'rose',
    EVENT: 'blue',
};

const CATEGORY_PILL_STYLES = {
    PKL: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
    EXAM: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/80',
    HOLIDAY: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
    EVENT: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80',
};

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

function getJakartaTodayParts(serverToday = null) {
    const iso = serverToday && /^\d{4}-\d{2}-\d{2}$/.test(String(serverToday))
        ? String(serverToday)
        : new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());
    const [y, m, d] = iso.split('-').map(Number);
    return {
        iso,
        year: y,
        monthIndex: m - 1,
        day: d,
    };
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function createEmptyEvent(dateStr = getJakartaTodayParts().iso, majorOptions = []) {
    return {
        title: '',
        event_type: 'PKL',
        affects_attendance: true,
        attendance_impact_label: 'Bebas Tap Gerbang (Otomatis PKL/Magang)',
        start_date: dateStr,
        end_date: dateStr,
        scope_type: 'ALL',
        major_id: majorOptions[0] ? String(majorOptions[0].id) : '',
        grade_level: 'XII',
        class_ids: [],
        custom_min_check_in: '',
        custom_on_time_end: '',
        custom_max_check_in: '',
        custom_min_check_out: '',
        custom_max_check_out: '',
        description: '',
    };
}

function StatCardSkeleton() {
    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs flex overflow-hidden animate-pulse">
            <div className="w-[3px] shrink-0 bg-slate-200" />
            <div className="p-4 flex-1 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-sm bg-slate-200/80 shrink-0" />
                <div className="flex-1 space-y-2">
                    <div className="h-2.5 w-24 bg-slate-200/80 rounded-sm" />
                    <div className="h-5 w-16 bg-slate-200/90 rounded-sm" />
                    <div className="h-2.5 w-32 bg-slate-100 rounded-sm" />
                </div>
            </div>
        </div>
    );
}

export default function AkademikKalender({ serverToday = null }) {
    const dispatch = useDispatch();
    const { can } = usePermission();
    const canCreateAgenda = can('akademik.kalender.create');
    const canEditAgenda = can('akademik.kalender.update');
    const canDeleteAgenda = can('akademik.kalender.delete');
    const pagesCache = useSelector((state) => state.academic.calendarCache?.pages || {});
    const monthsCache = useSelector((state) => state.academic.calendarCache?.months || {});
    const detailsCache = useSelector((state) => state.academic.calendarCache?.details || {});
    const cachedSummary = useSelector((state) => state.academic.calendarCache?.summary || null);
    const majorOptions = useSelector((state) => state.academic.calendarCache?.majorOptions || []);
    const classOptions = useSelector((state) => state.academic.calendarCache?.classOptions || []);
    const { isLocked, runLocked } = useActionLock();

    const todayParts = useMemo(() => getJakartaTodayParts(serverToday), [serverToday]);

    const [viewTab, setViewTab] = useState('calendar');
    const [viewYear, setViewYear] = useState(() => todayParts.year);
    const [viewMonth, setViewMonth] = useState(() => todayParts.monthIndex);
    const [selectedDate, setSelectedDate] = useState(() => todayParts.iso);
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [scopeFilter, setScopeFilter] = useState('ALL');

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isMonthLoading, setIsMonthLoading] = useState(false);
    const [isTableLoading, setIsTableLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(() => createEmptyEvent(todayParts.iso));
    const [deleteTarget, setDeleteTarget] = useState(null);

    const monthSeqRef = useRef(0);
    const tableSeqRef = useRef(0);
    const editSeqRef = useRef(0);
    const editAbortRef = useRef(null);
    const editInFlightRef = useRef(new Map());

    useEffect(() => {
        const cleanSearch = sanitizeText(searchInput, 40);
        if (cleanSearch === debouncedSearch) return undefined;

        const timer = window.setTimeout(() => {
            setDebouncedSearch(cleanSearch);
            setPage(1);
        }, 300);

        return () => window.clearTimeout(timer);
    }, [searchInput, debouncedSearch]);

    const monthKey = useMemo(
        () => `${viewYear}-${viewMonth + 1}|${categoryFilter}|${scopeFilter}`,
        [viewYear, viewMonth, categoryFilter, scopeFilter],
    );
    const currentMonthEntry = monthsCache[monthKey] || null;

    const tableKey = useMemo(
        () => `${categoryFilter}|${scopeFilter}|${debouncedSearch}|${perPage}|${page}`,
        [categoryFilter, scopeFilter, debouncedSearch, perPage, page],
    );
    const currentTableEntry = pagesCache[tableKey] || null;

    // Fetch calendar month view (strictly cached per month + filters)
    useEffect(() => {
        if (viewTab !== 'calendar') return undefined;
        if (currentMonthEntry) {
            setIsMonthLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        const seq = ++monthSeqRef.current;
        setIsMonthLoading(true);

        const params = new URLSearchParams({
            year: String(viewYear),
            month: String(viewMonth + 1),
            event_type: categoryFilter,
            scope_type: scopeFilter,
        });

        fetch(`/akademik/kalender/month?${params.toString()}`, {
            method: 'GET',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) throw new Error('Gagal memuat agenda kalender bulan ini.');
                return response.json();
            })
            .then((payload) => {
                if (monthSeqRef.current !== seq) return;
                dispatch(
                    setCalendarMonthCache({
                        monthKey,
                        items: Array.isArray(payload.data) ? payload.data : [],
                        summary: payload.summary || null,
                        majorOptions: payload.major_options || [],
                        classOptions: payload.class_options || [],
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Gagal memuat kalender akademik.');
            })
            .finally(() => {
                if (monthSeqRef.current === seq) setIsMonthLoading(false);
            });

        return () => controller.abort();
    }, [viewTab, monthKey, currentMonthEntry, viewYear, viewMonth, categoryFilter, scopeFilter, dispatch]);

    // Fetch paginated table view (strictly cached per page + filters)
    useEffect(() => {
        if (viewTab !== 'table') return undefined;
        if (currentTableEntry) {
            setIsTableLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        const seq = ++tableSeqRef.current;
        setIsTableLoading(true);

        const params = new URLSearchParams({
            page: String(page),
            per_page: String(perPage),
            event_type: categoryFilter,
            scope_type: scopeFilter,
            search: debouncedSearch,
        });

        fetch(`/akademik/kalender/records?${params.toString()}`, {
            method: 'GET',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) throw new Error('Gagal memuat daftar agenda kalender.');
                return response.json();
            })
            .then((payload) => {
                if (tableSeqRef.current !== seq) return;
                dispatch(
                    setCalendarPageCache({
                        cacheKey: tableKey,
                        items: Array.isArray(payload.data) ? payload.data : [],
                        meta: payload.meta || {
                            current_page: page,
                            last_page: 1,
                            per_page: perPage,
                            total: 0,
                            from: 0,
                            to: 0,
                        },
                        summary: payload.summary || null,
                        majorOptions: payload.major_options || [],
                        classOptions: payload.class_options || [],
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Gagal memuat daftar agenda kalender.');
            })
            .finally(() => {
                if (tableSeqRef.current === seq) setIsTableLoading(false);
            });

        return () => controller.abort();
    }, [viewTab, tableKey, currentTableEntry, page, perPage, categoryFilter, scopeFilter, debouncedSearch, dispatch]);

    useEffect(() => () => editAbortRef.current?.abort(), []);

    const monthEvents = currentMonthEntry?.items || [];

    const calendarCells = useMemo(() => {
        const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
        const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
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
        monthEvents.filter((ev) => ev.start_date <= dateStr && dateStr <= ev.end_date);

    const selectedDateEvents = useMemo(
        () => getEventsForDate(selectedDate),
        [monthEvents, selectedDate],
    );

    const changeMonth = (delta) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    };

    const closeModal = () => {
        editAbortRef.current?.abort();
        setShowModal(false);
        setIsEditLoading(false);
    };

    const openCreateModal = (dateStr = selectedDate) => {
        editAbortRef.current?.abort();
        setEditingId(null);
        setIsEditLoading(false);
        setForm(createEmptyEvent(dateStr, majorOptions));
        setShowModal(true);
    };

    const openEditModal = async (ev) => {
        const recordKey = String(ev.id);
        setEditingId(ev.id);
        setShowModal(true);

        const baseForm = {
            title: ev.title || '',
            event_type: ev.event_type || 'EVENT',
            affects_attendance: Boolean(ev.affects_attendance),
            attendance_impact_label: ev.attendance_impact_label || 'Hari Efektif Ujian (Wajib Tap Pagi)',
            start_date: ev.start_date || '',
            end_date: ev.end_date || '',
            scope_type: ev.scope_type || 'ALL',
            major_id: ev.major_id ? String(ev.major_id) : majorOptions[0] ? String(majorOptions[0].id) : '',
            grade_level: ev.grade_level || 'XII',
            class_ids: Array.isArray(ev.class_ids) ? ev.class_ids.map(String) : [],
            custom_min_check_in: ev.custom_min_check_in ? String(ev.custom_min_check_in).slice(0, 5) : '',
            custom_on_time_end: ev.custom_on_time_end ? String(ev.custom_on_time_end).slice(0, 5) : '',
            custom_max_check_in: ev.custom_max_check_in ? String(ev.custom_max_check_in).slice(0, 5) : '',
            custom_min_check_out: ev.custom_min_check_out ? String(ev.custom_min_check_out).slice(0, 5) : '',
            custom_max_check_out: ev.custom_max_check_out ? String(ev.custom_max_check_out).slice(0, 5) : '',
        };

        const hasCachedDesc = Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(ev, 'description');
        if (hasCachedDesc) {
            const storedDesc = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : ev.description;
            setForm({ ...baseForm, description: storedDesc || '' });
            setIsEditLoading(false);
            return;
        }

        setForm({ ...baseForm, description: '' });
        setIsEditLoading(true);
        const seq = ++editSeqRef.current;

        try {
            let promise = editInFlightRef.current.get(recordKey);
            if (!promise) {
                editAbortRef.current?.abort();
                const controller = new AbortController();
                editAbortRef.current = controller;

                promise = fetch(`/akademik/kalender/${ev.id}`, {
                    method: 'GET',
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) throw new Error('Gagal memuat deskripsi agenda.');
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedDesc = payload?.data?.description ?? '';
                        dispatch(setCalendarDetailCache({ id: ev.id, description: fetchedDesc }));
                        return fetchedDesc;
                    })
                    .finally(() => {
                        editInFlightRef.current.delete(recordKey);
                    });

                editInFlightRef.current.set(recordKey, promise);
            }

            const descValue = await promise;
            if (editSeqRef.current !== seq) return;
            setForm({ ...baseForm, description: descValue || '' });
        } catch (error) {
            if (error?.name === 'AbortError') return;
            toast.error(error?.message || 'Gagal memuat deskripsi agenda.');
        } finally {
            if (editSeqRef.current === seq) setIsEditLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const title = sanitizeText(form.title, 160);
            if (!title) {
                toast.error('Judul agenda wajib diisi.');
                return;
            }

            const payload = {
                title,
                event_type: form.event_type,
                scope_type: form.scope_type,
                major_id: form.scope_type === 'JURUSAN' && form.major_id ? Number(form.major_id) : null,
                grade_level: form.scope_type === 'TINGKAT' ? form.grade_level : null,
                class_ids: form.scope_type === 'ROMBEL' ? form.class_ids.map(Number) : [],
                start_date: sanitizeText(form.start_date, 20),
                end_date: sanitizeText(form.end_date || form.start_date, 20),
                affects_attendance: form.attendance_impact_label !== 'Hari Efektif Ujian (Wajib Tap Pagi)',
                attendance_impact_label: sanitizeText(form.attendance_impact_label, 160),
                custom_min_check_in: form.event_type === 'EXAM' || form.event_type === 'EVENT' ? (form.custom_min_check_in || null) : null,
                custom_on_time_end: form.event_type === 'EXAM' || form.event_type === 'EVENT' ? (form.custom_on_time_end || null) : null,
                custom_max_check_in: form.event_type === 'EXAM' || form.event_type === 'EVENT' ? (form.custom_max_check_in || null) : null,
                custom_min_check_out: form.event_type === 'EXAM' || form.event_type === 'EVENT' ? (form.custom_min_check_out || null) : null,
                custom_max_check_out: form.event_type === 'EXAM' || form.event_type === 'EVENT' ? (form.custom_max_check_out || null) : null,
                description: sanitizeText(form.description, 1500) || null,
            };

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/kalender/${editingId}` : '/akademik/kalender';
            const method = isEditing ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(payload),
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
                toast.error(firstError || json?.message || 'Gagal menyimpan agenda kalender.');
                return;
            }

            if (isEditing) {
                dispatch(patchCalendarAfterUpdate({ item: json.data, summary: json.summary }));
            } else {
                dispatch(patchCalendarAfterCreate({ item: json.data, summary: json.summary }));
                setPage(1);
            }

            toast.success(json.message || 'Agenda kalender berhasil disimpan.');
            setShowModal(false);
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        runLocked(async () => {
            const response = await fetch(`/akademik/kalender/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal menghapus agenda kalender.');
                return;
            }

            const remainingRows = (currentTableEntry?.items?.length || 1) - 1;
            const nextPage = remainingRows === 0 && page > 1 ? page - 1 : page;
            dispatch(patchCalendarAfterDelete({ deletedId: deleteTarget.id, summary: json.summary }));
            toast.success(json.message || 'Agenda berhasil dihapus.');
            setDeleteTarget(null);
            if (nextPage !== page) setPage(nextPage);
        });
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
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.attendance_impact_label}</p>
                    </div>
                ),
            },
            {
                header: 'Kategori',
                accessorKey: 'category_label',
                cell: ({ row }) => (
                    <Badge tone={CATEGORY_TONES[row.original.event_type] || 'slate'}>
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
                    <div className="inline-flex items-center gap-1">
                        {canEditAgenda && (
                            <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => openEditModal(row.original)}
                                title="Edit Agenda"
                                className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer disabled:opacity-50"
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {canDeleteAgenda && (
                            <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => setDeleteTarget(row.original)}
                                title="Hapus Agenda"
                                className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {!canEditAgenda && !canDeleteAgenda && (
                            <span className="text-[11px] text-slate-400">-</span>
                        )}
                    </div>
                ),
            },
        ],
        [isLocked, detailsCache, majorOptions, canEditAgenda, canDeleteAgenda],
    );

    const tableRows = currentTableEntry?.items || [];
    const tableMeta = currentTableEntry?.meta || {
        current_page: page,
        last_page: 1,
        per_page: perPage,
        total: 0,
        from: 0,
        to: 0,
    };

    const classComboOptions = useMemo(
        () => classOptions.map((c) => ({ value: String(c.id), label: c.class_name, description: c.class_code })),
        [classOptions],
    );

    const showCardSkeleton = (isMonthLoading || isTableLoading) && !cachedSummary;

    return (
        <AppLayout
            title="Kalender Akademik"
            breadcrumb={[{ label: 'Kalender Akademik' }]}
        >
            <PageHeader
                variant="list"
                icon={CalendarIcon}
                title="Kalender Akademik & Penetapan Event Terjadwal"
                description="Visualisasi kalender bulanan untuk kegiatan PKL/Magang, ujian, hari libur, serta penetapan target kelas, jurusan, atau rombel spesifik."
            />

            {showCardSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="TOTAL AGENDA AKTIF"
                        value={cachedSummary?.total_count ?? 0}
                        unit="Event"
                        subtitle={`Tahun Ajaran ${cachedSummary?.active_year_name || '2026/2027'}`}
                        color="blue"
                        icon={CalendarIcon}
                    />
                    <StatCard
                        title="AGENDA PKL / MAGANG"
                        value={cachedSummary?.pkl_count ?? 0}
                        unit="Program"
                        subtitle="Berlaku per Jurusan / Rombel"
                        color="emerald"
                        icon={Briefcase}
                    />
                    <StatCard
                        title="UJIAN & ASESMEN"
                        value={cachedSummary?.exam_count ?? 0}
                        unit="Periode"
                        subtitle="UTS & UAS Semester Berjalan"
                        color="purple"
                        icon={FileCheck}
                    />
                    <StatCard
                        title="PENGECUALIAN RFID"
                        value={cachedSummary?.rfid_exception_count ?? 0}
                        unit="Event"
                        subtitle="Terhubung validasi tap gerbang"
                        color="orange"
                        icon={Clock}
                    />
                </div>
            )}

            <Tabs
                activeTab={viewTab}
                onChange={setViewTab}
                bodyClassName={viewTab === 'calendar' ? 'p-4' : 'p-0'}
                tabs={[
                    { id: 'calendar', label: 'Kalender UI', icon: CalendarIcon },
                    { id: 'table', label: 'Preview Tabel', icon: List, badge: cachedSummary?.total_count ?? tableMeta.total },
                ]}
                actions={
                    viewTab === 'calendar' ? (
                        <div className="flex flex-wrap items-center gap-2 py-1 pr-2">
                            <Select
                                inlinePrefix="Kategori:"
                                size="sm"
                                value={categoryFilter}
                                onChange={(e) => {
                                    setCategoryFilter(e.target.value);
                                    setPage(1);
                                }}
                                options={[
                                    { value: 'ALL', label: 'Semua Kategori' },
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
                                onChange={(e) => {
                                    setScopeFilter(e.target.value);
                                    setPage(1);
                                }}
                                options={[
                                    { value: 'ALL', label: 'Semua Sasaran' },
                                    { value: 'JURUSAN', label: 'Per Jurusan' },
                                    { value: 'TINGKAT', label: 'Per Tingkat' },
                                    { value: 'ROMBEL', label: 'Rombel Spesifik' },
                                ]}
                            />
                        </div>
                    ) : null
                }
            >
                {viewTab === 'calendar' ? (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                        <div className="xl:col-span-8 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <Button variant="secondary" size="xs" leftIcon={ChevronLeft} onClick={() => changeMonth(-1)} aria-label="Bulan Sebelumnya" />
                                    <h2 className="text-sm font-bold text-slate-900 min-w-[130px] text-center">
                                        {MONTH_NAMES[viewMonth]} {viewYear}
                                    </h2>
                                    <Button variant="secondary" size="xs" rightIcon={ChevronRight} onClick={() => changeMonth(1)} aria-label="Bulan Berikutnya" />
                                    <Button
                                        variant="outline"
                                        size="xs"
                                        onClick={() => {
                                            const latest = getJakartaTodayParts(serverToday);
                                            setViewYear(latest.year);
                                            setViewMonth(latest.monthIndex);
                                            setSelectedDate(latest.iso);
                                        }}
                                    >
                                        Hari Ini
                                    </Button>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-slate-600 mr-1">
                                        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />PKL</span>
                                        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" />Ujian</span>
                                        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />Kegiatan</span>
                                        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Libur</span>
                                    </div>
                                    {canCreateAgenda && (
                                        <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateModal(selectedDate)}>
                                            Tambah Agenda
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/90 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                                {WEEKDAYS.map((wd) => (
                                    <div key={wd} className="py-2 border-r border-slate-100 dark:border-slate-800 last:border-r-0">
                                        {wd}
                                    </div>
                                ))}
                            </div>

                            {isMonthLoading && !currentMonthEntry ? (
                                <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800 animate-pulse">
                                    {Array.from({ length: 35 }).map((_, idx) => (
                                        <div key={`cal-sk-${idx}`} className="min-h-[92px] p-2 space-y-2 bg-white dark:bg-slate-900">
                                            <div className="w-5 h-5 rounded-sm bg-slate-200/80 dark:bg-slate-700" />
                                            <div className="h-3.5 w-4/5 rounded-sm bg-slate-100 dark:bg-slate-800" />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
                                    {calendarCells.map((cell) => {
                                        const dayEvents = getEventsForDate(cell.dateStr);
                                        const isSelected = cell.dateStr === selectedDate;
                                        const isToday = cell.dateStr === todayParts.iso;
                                        return (
                                            <button
                                                key={cell.dateStr}
                                                type="button"
                                                onClick={() => setSelectedDate(cell.dateStr)}
                                                className={`min-h-[92px] sm:min-h-[104px] p-1.5 text-left flex flex-col justify-start gap-1 transition-colors cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-emerald-50/60 dark:bg-emerald-950/45 ring-1 ring-inset ring-emerald-500'
                                                        : cell.currentMonth
                                                          ? 'bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/60'
                                                          : 'bg-slate-50/60 dark:bg-slate-950/80 text-slate-400 dark:text-slate-600 hover:bg-slate-100/60 dark:hover:bg-slate-900/80'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span
                                                        className={`w-6 h-6 inline-flex items-center justify-center rounded-sm text-xs font-semibold ${
                                                            isSelected
                                                                ? 'bg-[#044735] dark:bg-emerald-600 text-white'
                                                                : isToday
                                                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700'
                                                                  : cell.currentMonth
                                                                    ? 'text-slate-700 dark:text-slate-200'
                                                                    : 'text-slate-400 dark:text-slate-600'
                                                        }`}
                                                    >
                                                        {cell.day}
                                                    </span>
                                                    {dayEvents.length > 0 ? (
                                                        <span className="text-[9px] font-bold text-slate-400">{dayEvents.length}</span>
                                                    ) : null}
                                                </div>

                                                <div className="space-y-0.5 w-full overflow-hidden">
                                                    {dayEvents.slice(0, 2).map((ev) => (
                                                        <div
                                                            key={`${cell.dateStr}-${ev.id}`}
                                                            title={`${ev.title} (${ev.target_label})`}
                                                            className={`px-1.5 py-0.5 rounded-sm border text-[10px] font-semibold truncate ${
                                                                CATEGORY_PILL_STYLES[ev.event_type] || 'bg-slate-100 text-slate-700 border-slate-200'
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
                            )}
                        </div>

                        <div className="xl:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 space-y-4">
                            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Agenda Pada Tanggal
                                    </p>
                                    <h3 className="font-bold text-slate-900 text-sm font-mono mt-0.5">{selectedDate}</h3>
                                </div>
                                {canCreateAgenda && (
                                    <Button variant="soft-emerald" size="xs" leftIcon={Plus} onClick={() => openCreateModal(selectedDate)}>
                                        Tambah
                                    </Button>
                                )}
                            </div>

                            {isMonthLoading && !currentMonthEntry ? (
                                <div className="space-y-3 animate-pulse">
                                    <div className="h-24 rounded-sm bg-slate-100" />
                                    <div className="h-24 rounded-sm bg-slate-100" />
                                </div>
                            ) : selectedDateEvents.length === 0 ? (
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
                                                <Badge tone={CATEGORY_TONES[ev.event_type] || 'slate'}>{ev.category_label}</Badge>
                                                <div className="inline-flex items-center gap-1">
                                                    {canEditAgenda && (
                                                        <button
                                                            type="button"
                                                            disabled={isLocked}
                                                            onClick={() => openEditModal(ev)}
                                                            title="Edit Agenda"
                                                            className="text-slate-400 hover:text-blue-600 cursor-pointer"
                                                        >
                                                            <Edit3 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                    {canDeleteAgenda && (
                                                        <button
                                                            type="button"
                                                            disabled={isLocked}
                                                            onClick={() => setDeleteTarget(ev)}
                                                            title="Hapus Agenda"
                                                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <h4 className="font-bold text-slate-900 text-xs leading-snug">{ev.title}</h4>
                                            <p className="text-[11px] font-mono text-slate-500">
                                                {ev.start_date} &rarr; {ev.end_date}
                                            </p>
                                            <div className="pt-1.5 border-t border-slate-200/70 flex flex-col gap-1">
                                                <Badge tone={ev.scope_type === 'ALL' ? 'slate' : 'emerald'} dot>
                                                    {ev.target_label}
                                                </Badge>
                                                <p className="text-[11px] text-slate-500">{ev.attendance_impact_label}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ) : null}

                {viewTab === 'table' ? (
                    <DataTable
                        title="Agenda & Pengaturan Target Kalender Akademik"
                        subtitle="Atur rentang tanggal kegiatan serta cakupan sasaran kelas, jurusan, atau rombel spesifik."
                        countLabel="Agenda"
                        searchPlaceholder="Cari agenda atau dampak presensi..."
                        data={tableRows}
                        columns={columns}
                        exportFilename="kalender-akademik-smk.csv"
                        preferenceKey="akademik_kalender"
                        loading={isTableLoading && !currentTableEntry}
                        skeletonRows={perPage}
                        serverSide
                        serverMeta={{
                            currentPage: tableMeta.current_page,
                            lastPage: tableMeta.last_page,
                            perPage: tableMeta.per_page,
                            total: tableMeta.total,
                            from: tableMeta.from,
                            to: tableMeta.to,
                            searchValue: searchInput,
                            onSearchChange: (val) => setSearchInput(val),
                            onPageChange: (nextPage) => setPage(nextPage),
                            onPerPageChange: (nextSize) => {
                                setPerPage(nextSize);
                                setPage(1);
                            },
                        }}
                        filters={(
                            <>
                                <Select
                                    inlinePrefix="Kategori:"
                                    size="sm"
                                    value={categoryFilter}
                                    onChange={(e) => {
                                        setCategoryFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: 'ALL', label: 'Semua Kategori' },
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
                                    onChange={(e) => {
                                        setScopeFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: 'ALL', label: 'Semua Sasaran' },
                                        { value: 'JURUSAN', label: 'Per Jurusan' },
                                        { value: 'TINGKAT', label: 'Per Tingkat' },
                                        { value: 'ROMBEL', label: 'Rombel Spesifik' },
                                    ]}
                                />
                            </>
                        )}
                        actions={canCreateAgenda ? (
                            <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateModal(selectedDate)}>
                                Tambah Agenda
                            </Button>
                        ) : null}
                        onResetFilters={() => {
                            setCategoryFilter('ALL');
                            setScopeFilter('ALL');
                            setSearchInput('');
                            setDebouncedSearch('');
                            setPage(1);
                        }}
                    />
                ) : null}
            </Tabs>

            <Modal
                open={showModal}
                onClose={closeModal}
                title={editingId ? 'Edit Agenda Kalender Akademik' : 'Tambah Agenda & Target Kalender Akademik'}
                subtitle="Tentukan rentang tanggal serta kelas, jurusan, atau rombel yang terkena agenda ini."
                maxWidth="max-w-lg"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="h-9 bg-slate-100 rounded-sm" />
                        <div className="grid grid-cols-2 gap-3">
                            <div className="h-9 bg-slate-100 rounded-sm" />
                            <div className="h-9 bg-slate-100 rounded-sm" />
                        </div>
                        <div className="h-20 bg-slate-200/80 rounded-sm" />
                    </div>
                ) : (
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
                                value={form.event_type}
                                onChange={(e) => setForm((p) => ({ ...p, event_type: e.target.value }))}
                                options={[
                                    { value: 'PKL', label: 'PKL / Magang' },
                                    { value: 'EXAM', label: 'Ujian / Asesmen' },
                                    { value: 'HOLIDAY', label: 'Libur Sekolah / Nasional' },
                                    { value: 'EVENT', label: 'Kegiatan Sekolah' },
                                ]}
                            />
                            <Select
                                label="Dampak ke Presensi RFID"
                                value={form.attendance_impact_label}
                                onChange={(e) => setForm((p) => ({ ...p, attendance_impact_label: e.target.value }))}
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
                                <Select
                                    label="Pilih Jurusan"
                                    value={form.major_id}
                                    onChange={(e) => setForm((p) => ({ ...p, major_id: e.target.value }))}
                                    options={majorOptions.map((m) => ({
                                        value: String(m.id),
                                        label: `${m.code} — ${m.name}`,
                                    }))}
                                />
                            ) : null}

                            {form.scope_type === 'TINGKAT' ? (
                                <Select
                                    label="Pilih Tingkat"
                                    value={form.grade_level}
                                    onChange={(e) => setForm((p) => ({ ...p, grade_level: e.target.value }))}
                                    options={[
                                        { value: 'X', label: 'Seluruh Kelas X' },
                                        { value: 'XI', label: 'Seluruh Kelas XI' },
                                        { value: 'XII', label: 'Seluruh Kelas XII' },
                                    ]}
                                />
                            ) : null}

                            {form.scope_type === 'ROMBEL' ? (
                                <Combobox
                                    label="Pilih Rombel Spesifik"
                                    multiple
                                    options={classComboOptions}
                                    value={form.class_ids}
                                    onChange={(vals) => setForm((p) => ({ ...p, class_ids: vals }))}
                                    placeholder="Cari rombel (mis. XII PPLG 1)..."
                                />
                            ) : null}
                        </div>

                        {(form.event_type === 'EXAM' || form.event_type === 'EVENT') ? (
                            <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                    Aturan Jam Tap Gerbang Khusus (Opsional — kosongkan untuk ikut aturan default)
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                    <Input
                                        type="time"
                                        label="Min Check-In"
                                        value={form.custom_min_check_in}
                                        onChange={(e) => setForm((p) => ({ ...p, custom_min_check_in: e.target.value }))}
                                    />
                                    <Input
                                        type="time"
                                        label="Batas Tepat Waktu"
                                        value={form.custom_on_time_end}
                                        onChange={(e) => setForm((p) => ({ ...p, custom_on_time_end: e.target.value }))}
                                    />
                                    <Input
                                        type="time"
                                        label="Max Check-In"
                                        value={form.custom_max_check_in}
                                        onChange={(e) => setForm((p) => ({ ...p, custom_max_check_in: e.target.value }))}
                                    />
                                    <Input
                                        type="time"
                                        label="Min Check-Out"
                                        value={form.custom_min_check_out}
                                        onChange={(e) => setForm((p) => ({ ...p, custom_min_check_out: e.target.value }))}
                                    />
                                    <Input
                                        type="time"
                                        label="Max Check-Out"
                                        value={form.custom_max_check_out}
                                        onChange={(e) => setForm((p) => ({ ...p, custom_max_check_out: e.target.value }))}
                                    />
                                </div>
                            </div>
                        ) : null}

                        <Textarea
                            label="Keterangan / Catatan Agenda (Opsional)"
                            rows={2}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Detail pelaksanaan agenda atau instruksi khusus..."
                        />

                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeModal}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Simpan Agenda'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Hapus Agenda Kalender"
                subtitle="Tindakan ini menghapus agenda beserta target kelasnya."
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed">
                        Yakin ingin menghapus agenda{' '}
                        <span className="font-bold text-slate-900">{deleteTarget?.title}</span>?
                    </p>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
                            Batal
                        </Button>
                        <Button variant="danger" size="sm" loading={isLocked} onClick={handleConfirmDelete}>
                            Ya, Hapus Agenda
                        </Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
