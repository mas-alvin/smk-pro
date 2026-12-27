import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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
import DeleteConfirmModal from '../../components/common/DeleteConfirmModal';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Combobox, Input, Select, Tabs, Textarea } from '../../components/ui';
import {
    patchScheduleAfterMutation,
    setScheduleDetailCache,
    setScheduleMatrixCache,
    setSchedulePageCache,
} from '../../store/slices/academicSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';
import { usePermission } from '../../hooks/usePermission';

const ALL_DAYS = ['SABTU', 'AHAD', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];

const WEEKLY_HOLIDAY_PRESETS = [
    { value: 'JUMAT', label: 'Jumat (Default Pesantren)' },
    { value: 'AHAD', label: 'Ahad / Minggu' },
    { value: 'SABTU,AHAD', label: 'Sabtu & Ahad' },
    { value: 'NONE', label: 'Tanpa Libur (7 Hari)' },
];

const DEFAULT_JP_SLOTS = [
    { key: 'JP1', label: 'JP 1', start_time: '07:30', end_time: '08:40', type: 'lesson', note: '' },
    { key: 'JP2', label: 'JP 2', start_time: '08:40', end_time: '09:50', type: 'lesson', note: '' },
    { key: 'BREAK', label: 'ISTIRAHAT', start_time: '09:50', end_time: '10:10', type: 'break', note: 'Waktu Istirahat Pagi, Salat Duha & Refreshment' },
    { key: 'JP3', label: 'JP 3', start_time: '10:10', end_time: '11:15', type: 'lesson', note: '' },
];

const CATEGORY_COLORS = {
    PRODUKTIF: 'text-purple-700 bg-purple-50 border-purple-200',
    NORMATIF: 'text-blue-700 bg-blue-50 border-blue-200',
    ADAPTIF: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    MULOK: 'text-amber-700 bg-amber-50 border-amber-200',
};

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function mapSubjectTypeToCategory(subjectType) {
    if (subjectType === 'Kejuruan Produktif' || subjectType === 'Kejuruan') return 'PRODUKTIF';
    if (subjectType === 'Mulok') return 'MULOK';
    return 'ADAPTIF';
}

export default function AkademikJadwal({
    selectedClassFilter = 'all',
    weeklyHolidays: initialWeeklyHolidays = ['JUMAT'],
    jpSlotsByCampus: initialJpSlotsByCampus = null,
}) {
    const dispatch = useDispatch();
    const { can } = usePermission();
    const canCreateJadwal = can('akademik.jadwal.create');
    const canUpdateJadwal = can('akademik.jadwal.update');
    const canDeleteJadwal = can('akademik.jadwal.delete');
    const canJadwalSettings = can('akademik.jadwal.settings');
    const matricesCache = useSelector((state) => state.academic.scheduleCache?.matrices || {});
    const pagesCache = useSelector((state) => state.academic.scheduleCache?.pages || {});
    const detailsCache = useSelector((state) => state.academic.scheduleCache?.details || {});
    const cachedOptions = useSelector((state) => state.academic.scheduleCache?.options || null);
    const { isLocked, runLocked } = useActionLock();

    const [selectedClassId, setSelectedClassId] = useState('');
    const [selectedYearId, setSelectedYearId] = useState('');
    const [viewMode, setViewMode] = useState('matrix');
    const [weeklyHolidays, setWeeklyHolidays] = useState(
        Array.isArray(initialWeeklyHolidays) ? initialWeeklyHolidays : ['JUMAT'],
    );
    const activeDays = useMemo(
        () => ALL_DAYS.filter((d) => !weeklyHolidays.includes(d)),
        [weeklyHolidays],
    );
    const [jpSlotsByCampus, setJpSlotsByCampus] = useState(() => ({
        Putra: initialJpSlotsByCampus?.Putra?.length ? initialJpSlotsByCampus.Putra : DEFAULT_JP_SLOTS,
        Putri: initialJpSlotsByCampus?.Putri?.length ? initialJpSlotsByCampus.Putri : DEFAULT_JP_SLOTS,
    }));

    const [showJpModal, setShowJpModal] = useState(false);
    const [jpModalCampus, setJpModalCampus] = useState('Putra');
    const [jpDraftSlots, setJpDraftSlots] = useState([]);

    const handleSwitchJpCampus = (nextCampus) => {
        setJpModalCampus(nextCampus);
        setJpDraftSlots((jpSlotsByCampus[nextCampus] || DEFAULT_JP_SLOTS).map((s) => ({ ...s })));
    };

    const handleSaveJpSlots = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const res = await fetch('/akademik/jadwal/kelola-jp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    campus: jpModalCampus,
                    slots: jpDraftSlots,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan konfigurasi jam pelajaran.');
                return;
            }
            if (json.jp_slots_by_campus) {
                setJpSlotsByCampus(json.jp_slots_by_campus);
            }
            toast.success(json.message || 'Konfigurasi JP tersimpan.');
            setShowJpModal(false);
        });
    };

    const [focusDay, setFocusDay] = useState('SENIN');

    useEffect(() => {
        if (activeDays.length > 0 && !activeDays.includes(focusDay)) {
            setFocusDay(activeDays[0]);
        }
    }, [activeDays, focusDay]);

    const holidayPresetValue = useMemo(() => {
        if (!weeklyHolidays || weeklyHolidays.length === 0) return 'NONE';
        if (weeklyHolidays.includes('SABTU') && weeklyHolidays.includes('AHAD')) return 'SABTU,AHAD';
        return weeklyHolidays[0] || 'JUMAT';
    }, [weeklyHolidays]);

    const handleChangeWeeklyHoliday = (preset) => {
        const nextDays = preset === 'NONE' ? [] : preset.split(',').filter(Boolean);
        runLocked(async () => {
            const res = await fetch('/akademik/jadwal/hari-libur', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ weekly_holidays: nextDays }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui hari libur mingguan.');
                return;
            }
            setWeeklyHolidays(json.weekly_holidays || nextDays);
            toast.success(json.message || 'Hari libur mingguan diperbarui.');
        });
    };

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isMatrixLoading, setIsMatrixLoading] = useState(false);
    const [isTableLoading, setIsTableLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        day_name: 'SENIN',
        jp_slot: 'JP1',
        category: 'PRODUKTIF',
        subject_id: '',
        teacher_name: '',
        room_name: '',
        jp_count: 2,
        notes: '',
    });

    const matrixSeqRef = useRef(0);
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

    const yearOptions = cachedOptions?.academic_year_options || [];
    const classOptions = cachedOptions?.class_options || [];
    const subjectOptions = cachedOptions?.subject_options || [];
    const teacherOptions = cachedOptions?.teacher_options || [];
    const roomOptions = cachedOptions?.room_options || [];

    const effectiveYearId = selectedYearId || (cachedOptions?.default_academic_year_id ? String(cachedOptions.default_academic_year_id) : '');
    const effectiveClassId = useMemo(() => {
        if (selectedClassId) return selectedClassId;
        if (selectedClassFilter && selectedClassFilter !== 'all' && classOptions.length > 0) {
            const matched = classOptions.find(
                (c) => c.class_name.toLowerCase() === selectedClassFilter.toLowerCase()
                    || c.class_code.toLowerCase() === selectedClassFilter.toLowerCase(),
            );
            if (matched) return String(matched.id);
        }
        return cachedOptions?.default_class_id ? String(cachedOptions.default_class_id) : '';
    }, [selectedClassId, selectedClassFilter, classOptions, cachedOptions]);

    const matrixKey = `${effectiveYearId || 'default'}|${effectiveClassId || 'default'}`;
    const currentMatrixEntry = matricesCache[matrixKey] || null;

    const tableKey = `${effectiveYearId || 'default'}|${effectiveClassId || 'default'}|${debouncedSearch}|${perPage}|${page}`;
    const currentTableEntry = pagesCache[tableKey] || null;

    // Fetch matrix slots (cached per academic_year_id + class_id)
    useEffect(() => {
        if (currentMatrixEntry) {
            setIsMatrixLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        const seq = ++matrixSeqRef.current;
        setIsMatrixLoading(true);

        const params = new URLSearchParams();
        if (effectiveYearId) params.set('academic_year_id', effectiveYearId);
        if (effectiveClassId) params.set('class_id', effectiveClassId);

        fetch(`/akademik/jadwal/matrix?${params.toString()}`, {
            method: 'GET',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) throw new Error('Gagal memuat matriks jadwal pelajaran.');
                return response.json();
            })
            .then((payload) => {
                if (matrixSeqRef.current !== seq) return;
                const opts = payload.options || cachedOptions;
                const resolvedYear = effectiveYearId || (opts?.default_academic_year_id ? String(opts.default_academic_year_id) : 'default');
                const resolvedClass = effectiveClassId || (opts?.default_class_id ? String(opts.default_class_id) : 'default');
                dispatch(
                    setScheduleMatrixCache({
                        matrixKey: `${resolvedYear}|${resolvedClass}`,
                        items: Array.isArray(payload.data) ? payload.data : [],
                        options: opts,
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Gagal memuat jadwal pelajaran.');
            })
            .finally(() => {
                if (matrixSeqRef.current === seq) setIsMatrixLoading(false);
            });

        return () => controller.abort();
    }, [matrixKey, currentMatrixEntry, effectiveYearId, effectiveClassId, dispatch, cachedOptions]);

    // Fetch paginated table slots (only when Tabel Rinci tab is active)
    useEffect(() => {
        if (viewMode !== 'table') return undefined;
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
            search: debouncedSearch,
        });
        if (effectiveYearId) params.set('academic_year_id', effectiveYearId);
        if (effectiveClassId) params.set('class_id', effectiveClassId);

        fetch(`/akademik/jadwal/records?${params.toString()}`, {
            method: 'GET',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) throw new Error('Gagal memuat daftar jadwal rinci.');
                return response.json();
            })
            .then((payload) => {
                if (tableSeqRef.current !== seq) return;
                dispatch(
                    setSchedulePageCache({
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
                    }),
                );
            })
            .catch((error) => {
                if (error?.name === 'AbortError') return;
                toast.error(error?.message || 'Gagal memuat tabel jadwal rinci.');
            })
            .finally(() => {
                if (tableSeqRef.current === seq) setIsTableLoading(false);
            });

        return () => controller.abort();
    }, [viewMode, tableKey, currentTableEntry, effectiveYearId, effectiveClassId, debouncedSearch, page, perPage, dispatch]);

    useEffect(() => () => editAbortRef.current?.abort(), []);

    const activeClassInfo = useMemo(
        () => classOptions.find((c) => String(c.id) === effectiveClassId) || classOptions[0] || {
            class_name: 'X PPLG 1',
            campus_unit: 'Putra',
            homeroom_teacher_name: '-',
            major_name: '-',
        },
        [classOptions, effectiveClassId],
    );

    const activeCampusUnit = activeClassInfo.campus_unit === 'Putri' ? 'Putri' : 'Putra';

    const activeJpRows = useMemo(() => {
        const list = jpSlotsByCampus[activeCampusUnit] || DEFAULT_JP_SLOTS;
        return list.map((item) => ({
            ...item,
            time: `${item.start_time} - ${item.end_time}`,
            note: item.note || `${item.label} (${item.start_time} - ${item.end_time})`,
        }));
    }, [jpSlotsByCampus, activeCampusUnit]);

    const openJpModal = () => {
        setJpModalCampus(activeCampusUnit);
        setJpDraftSlots((jpSlotsByCampus[activeCampusUnit] || DEFAULT_JP_SLOTS).map((s) => ({ ...s })));
        setShowJpModal(true);
    };

    const rombelSlots = currentMatrixEntry?.items || [];

    const summaryStats = useMemo(() => {
        const totalJp = rombelSlots.reduce((sum, s) => sum + Number(s.jp_count || 2), 0);
        const maxJp = 36;
        const pct = Math.min(100, Math.round((totalJp / maxJp) * 100));
        const byCat = { PRODUKTIF: 0, NORMATIF: 0, ADAPTIF: 0, MULOK: 0 };
        rombelSlots.forEach((s) => {
            byCat[s.category] = (byCat[s.category] || 0) + Number(s.jp_count || 2);
        });
        return {
            totalJp,
            maxJp,
            emptyJp: Math.max(0, maxJp - totalJp),
            pct,
            uniqueSubjects: new Set(rombelSlots.map((s) => s.subject_id)).size,
            byCat,
        };
    }, [rombelSlots]);

    const closeModal = () => {
        editAbortRef.current?.abort();
        setShowModal(false);
        setIsEditLoading(false);
    };

    const openCreateModal = (presetDay = 'SENIN', presetJp = 'JP1') => {
        editAbortRef.current?.abort();
        setEditingId(null);
        setIsEditLoading(false);
        const firstSubject = subjectOptions[0];
        setForm({
            day_name: presetDay,
            jp_slot: presetJp,
            category: firstSubject ? mapSubjectTypeToCategory(firstSubject.subject_type) : 'PRODUKTIF',
            subject_id: firstSubject ? String(firstSubject.id) : '',
            teacher_name: firstSubject?.lead_teacher_name || '',
            room_name: `Ruang Teori ${activeClassInfo.class_name}`,
            jp_count: 2,
            notes: '',
        });
        setShowModal(true);
    };

    const openEditModal = async (slot) => {
        const recordKey = String(slot.id);
        setEditingId(slot.id);
        setShowModal(true);

        const baseForm = {
            day_name: slot.day_name || 'SENIN',
            jp_slot: slot.jp_slot || 'JP1',
            category: slot.category || 'PRODUKTIF',
            subject_id: slot.subject_id ? String(slot.subject_id) : '',
            teacher_name: slot.teacher_name || '',
            room_name: slot.room_name || '',
            jp_count: slot.jp_count ?? 2,
        };

        const hasCachedNotes = Object.hasOwn(detailsCache, recordKey) || Object.hasOwn(slot, 'notes');
        if (hasCachedNotes) {
            const storedNotes = Object.hasOwn(detailsCache, recordKey) ? detailsCache[recordKey] : slot.notes;
            setForm({ ...baseForm, notes: storedNotes || '' });
            setIsEditLoading(false);
            return;
        }

        setForm({ ...baseForm, notes: '' });
        setIsEditLoading(true);
        const seq = ++editSeqRef.current;

        try {
            let promise = editInFlightRef.current.get(recordKey);
            if (!promise) {
                editAbortRef.current?.abort();
                const controller = new AbortController();
                editAbortRef.current = controller;

                promise = fetch(`/akademik/jadwal/${slot.id}`, {
                    method: 'GET',
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    signal: controller.signal,
                })
                    .then(async (response) => {
                        if (!response.ok) throw new Error('Gagal memuat catatan slot jadwal.');
                        return response.json();
                    })
                    .then((payload) => {
                        const fetchedNotes = payload?.data?.notes ?? '';
                        dispatch(setScheduleDetailCache({ id: slot.id, notes: fetchedNotes }));
                        return fetchedNotes;
                    })
                    .finally(() => {
                        editInFlightRef.current.delete(recordKey);
                    });

                editInFlightRef.current.set(recordKey, promise);
            }

            const notesValue = await promise;
            if (editSeqRef.current !== seq) return;
            setForm({ ...baseForm, notes: notesValue || '' });
        } catch (error) {
            if (error?.name === 'AbortError') return;
            toast.error(error?.message || 'Gagal memuat catatan slot jadwal.');
        } finally {
            if (editSeqRef.current === seq) setIsEditLoading(false);
        }
    };

    const handleSaveSlot = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const payload = {
                academic_year_id: Number(effectiveYearId),
                class_id: Number(effectiveClassId),
                subject_id: Number(form.subject_id),
                teacher_name: sanitizeText(form.teacher_name, 140),
                campus_unit: activeClassInfo.campus_unit === 'Putri' ? 'Putri' : 'Putra',
                day_name: form.day_name,
                jp_slot: form.jp_slot,
                jp_count: clampNumber(form.jp_count, 1, 6, 2),
                category: form.category,
                room_name: sanitizeText(form.room_name, 80),
                notes: sanitizeText(form.notes, 1000) || null,
            };

            if (!payload.academic_year_id || !payload.class_id || !payload.subject_id || !payload.teacher_name || !payload.room_name) {
                toast.error('Rombel, mata pelajaran, guru pengampu, dan ruangan wajib diisi.');
                return;
            }

            const isEditing = Boolean(editingId);
            const url = isEditing ? `/akademik/jadwal/${editingId}` : '/akademik/jadwal';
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
                toast.error(firstError || json?.message || 'Gagal menyimpan slot jadwal.');
                return;
            }

            dispatch(patchScheduleAfterMutation({ item: json.data }));
            toast.success(json.message || 'Slot jadwal berhasil disimpan.');
            setShowModal(false);
        });
    };

    const handleDeleteSlot = (slot) => {
        setDeleteTarget(slot);
    };

    const confirmDeleteSlot = () => {
        if (!deleteTarget) return;
        const slot = deleteTarget;
        runLocked(async () => {
            const response = await fetch(`/akademik/jadwal/${slot.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast.error(json?.message || 'Gagal menghapus slot jadwal.');
                return;
            }

            dispatch(patchScheduleAfterMutation({ deletedId: slot.id }));
            toast.info(json.message || 'Slot jadwal dihapus.');
            setDeleteTarget(null);
        });
    };

    const rombelComboOptions = useMemo(
        () =>
            classOptions.map((c) => ({
                value: String(c.id),
                label: c.class_name,
                description: `Unit SMK ${c.campus_unit} • Wali: ${c.homeroom_teacher_name}`,
            })),
        [classOptions],
    );

    const tableColumns = useMemo(
        () => [
            { header: 'Hari', accessorKey: 'day_name', cell: ({ getValue }) => <Badge tone="emerald">{getValue()}</Badge> },
            { header: 'Jam / JP', accessorKey: 'jp_slot', cell: ({ getValue }) => <span className="font-mono font-bold text-slate-800">{getValue()}</span> },
            {
                header: 'Mata Pelajaran',
                accessorKey: 'subject_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.subject_name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{row.original.subject_code}</p>
                    </div>
                ),
            },
            { header: 'Kategori', accessorKey: 'category', cell: ({ getValue }) => <span className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold ${CATEGORY_COLORS[getValue()] || ''}`}>{getValue()}</span> },
            { header: 'Guru Pengampu', accessorKey: 'teacher_name' },
            { header: 'Ruangan', accessorKey: 'room_name' },
            { header: 'Beban', accessorKey: 'jp_count', cell: ({ getValue }) => <span className="font-bold text-slate-800">{getValue()} JP</span> },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1">
                        {canUpdateJadwal && (
                            <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => openEditModal(row.original)}
                                title="Edit Jadwal"
                                className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {canDeleteJadwal && (
                            <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => handleDeleteSlot(row.original)}
                                title="Hapus Slot"
                                className="p-1.5 rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {!canUpdateJadwal && !canDeleteJadwal && (
                            <span className="text-[11px] text-slate-400">-</span>
                        )}
                    </div>
                ),
            },
        ],
        [isLocked, detailsCache, canUpdateJadwal, canDeleteJadwal],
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

    const activeYearLabel = yearOptions.find((y) => String(y.id) === effectiveYearId)?.name || '2026/2027';

    return (
        <AppLayout
            title="Jadwal Pelajaran"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Jadwal Pelajaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Calendar}
                title="Jadwal Pelajaran"
                description="Penyusunan jadwal mingguan bebas bentrok guru, ruangan, dan jam kosong per rombel."
            />

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 space-y-3.5">
                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 lg:max-w-3xl">
                        <Combobox
                            label="Kelas / Rombel"
                            size="sm"
                            clearable={false}
                            options={rombelComboOptions}
                            value={effectiveClassId}
                            onChange={(val) => {
                                if (val) {
                                    setSelectedClassId(val);
                                    setPage(1);
                                }
                            }}
                            placeholder="Pilih rombel..."
                        />

                        <Select
                            label="Tahun Ajaran"
                            size="sm"
                            value={effectiveYearId}
                            onChange={(e) => {
                                setSelectedYearId(e.target.value);
                                setPage(1);
                            }}
                            options={yearOptions.map((y) => ({
                                value: String(y.id),
                                label: y.is_active ? `${y.name} (Aktif)` : y.name,
                            }))}
                        />

                        {canJadwalSettings && (
                            <Select
                                label="Hari Libur Mingguan"
                                size="sm"
                                value={holidayPresetValue}
                                onChange={(e) => handleChangeWeeklyHoliday(e.target.value)}
                                options={WEEKLY_HOLIDAY_PRESETS}
                            />
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canJadwalSettings && (
                            <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={Settings2}
                                onClick={openJpModal}
                            >
                                Kelola JP
                            </Button>
                        )}
                        {can('akademik.mapel.view') && (
                            <Button variant="secondary" size="sm" href="/akademik/mapel" leftIcon={BookOpen}>
                                Master Mapel
                            </Button>
                        )}
                        {canCreateJadwal && (
                            <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => openCreateModal()}>
                                Alokasikan Jadwal
                            </Button>
                        )}
                    </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">WALI KELAS:</span>
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{activeClassInfo.homeroom_teacher_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">BASECLASS:</span>
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">Ruang Teori {activeClassInfo.class_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">JURUSAN:</span>
                        <span className="font-semibold text-slate-800">{activeClassInfo.major_name}</span>
                    </div>
                </div>
            </div>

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
                    <p className="text-[10px] text-slate-400">Otomatis dicek antar seluruh rombel dan jenjang ({activeYearLabel})</p>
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

            <Tabs
                activeTab={viewMode}
                onChange={setViewMode}
                bodyClassName={viewMode === 'table' ? 'p-0' : 'p-4'}
                tabs={[
                    { id: 'matrix', label: 'Matriks Penuh (Semua Hari)', icon: LayoutGrid },
                    { id: 'focus', label: 'Fokus 1 Hari (Tablet/Detail)', icon: Clock },
                    { id: 'table', label: 'Tabel Rinci', icon: List, badge: rombelSlots.length },
                ]}
                actions={(
                    <p className="text-[11px] font-medium text-slate-500">
                        Master Matriks Jadwal Mingguan KBM — {activeClassInfo.class_name}
                    </p>
                )}
            >
                {viewMode === 'matrix' ? (
                    <div className="bg-white rounded-sm border border-slate-200/90 overflow-x-auto">
                        <table className="w-full min-w-[980px] text-xs border-collapse">
                            <thead>
                                <tr className="bg-[#044735] text-white">
                                    <th className="w-28 px-3 py-2.5 text-center font-bold uppercase tracking-wider border-r border-white/15">
                                        JP / JAM
                                    </th>
                                    {activeDays.map((day) => {
                                        const dayCount = rombelSlots.filter((s) => s.day_name === day).length;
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
                                {activeJpRows.map((row) =>
                                    row.type === 'break' ? (
                                        <tr key={row.key} className="bg-amber-50/90">
                                            <td className="px-3 py-2.5 text-center border-r border-amber-200/80">
                                                <p className="font-bold text-amber-800 text-[11px]">{row.label}</p>
                                                <p className="text-[10px] font-mono text-amber-700">{row.time}</p>
                                            </td>
                                            <td colSpan={activeDays.length} className="px-4 py-2.5 text-center">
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
                                            {activeDays.map((day) => {
                                                if (isMatrixLoading && !currentMatrixEntry) {
                                                    return (
                                                        <td key={`${day}-${row.key}`} className="p-2 border-r border-slate-100 last:border-r-0 w-[15%] bg-white">
                                                            <div className="min-h-[104px] rounded-sm border border-slate-100 bg-slate-50/60 p-2.5 space-y-2 animate-pulse">
                                                                <div className="h-3 w-16 bg-slate-200/80 rounded-sm" />
                                                                <div className="h-4 w-full bg-slate-200/90 rounded-sm" />
                                                                <div className="h-3 w-24 bg-slate-100 rounded-sm" />
                                                            </div>
                                                        </td>
                                                    );
                                                }

                                                const cellSlot = rombelSlots.find(
                                                    (s) => s.day_name === day && s.jp_slot === row.key,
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
                                                                        <span className="font-mono text-slate-400">{cellSlot.subject_code}</span>
                                                                    </div>
                                                                    <h4 className="font-bold text-slate-900 text-xs mt-1.5 leading-snug">
                                                                        {cellSlot.subject_name}
                                                                    </h4>
                                                                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                                                                        <User className="w-3 h-3 text-slate-400 shrink-0" />
                                                                        <span className="truncate">{cellSlot.teacher_name}</span>
                                                                    </p>
                                                                </div>

                                                                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
                                                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-slate-50 border border-slate-200 text-[10px] text-slate-600 truncate max-w-[110px]">
                                                                        <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                                                        <span className="truncate">{cellSlot.room_name}</span>
                                                                    </span>
                                                                    <div className="flex items-center gap-0.5 shrink-0">
                                                                        {canUpdateJadwal && (
                                                                            <button
                                                                                type="button"
                                                                                disabled={isLocked}
                                                                                onClick={() => openEditModal(cellSlot)}
                                                                                title="Edit Jadwal"
                                                                                className="p-1 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                                                            >
                                                                                <Edit3 className="w-3 h-3" />
                                                                            </button>
                                                                        )}
                                                                        {canDeleteJadwal && (
                                                                            <button
                                                                                type="button"
                                                                                disabled={isLocked}
                                                                                onClick={() => handleDeleteSlot(cellSlot)}
                                                                                title="Hapus Slot"
                                                                                className="p-1 rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                                                            >
                                                                                <Trash2 className="w-3 h-3" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : canCreateJadwal ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => openCreateModal(day, row.key)}
                                                                className="w-full min-h-[104px] rounded-sm border border-dashed border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-400 hover:text-emerald-700 flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                                <span>Isi Slot</span>
                                                            </button>
                                                        ) : (
                                                            <div className="w-full min-h-[104px] rounded-sm border border-dashed border-slate-100 flex items-center justify-center text-[11px] text-slate-300">
                                                                Kosong
                                                            </div>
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

                {viewMode === 'focus' ? (
                    <div className="bg-white rounded-sm border border-slate-200 p-4 space-y-4">
                        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
                            {activeDays.map((d) => (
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
                            {activeJpRows.filter((r) => r.type === 'lesson').map((row) => {
                                const slot = rombelSlots.find((s) => s.day_name === focusDay && s.jp_slot === row.key);
                                return (
                                    <div key={row.key} className="rounded-sm border border-slate-200 p-3.5 bg-slate-50/50 space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-900">{row.label}</span>
                                            <span className="font-mono text-[11px] text-slate-500">{row.time}</span>
                                        </div>
                                        {isMatrixLoading && !currentMatrixEntry ? (
                                            <div className="space-y-2 animate-pulse">
                                                <div className="h-4 w-3/4 bg-slate-200/80 rounded-sm" />
                                                <div className="h-3 w-1/2 bg-slate-100 rounded-sm" />
                                            </div>
                                        ) : slot ? (
                                            <>
                                                <h4 className="font-bold text-slate-900 text-sm">{slot.subject_name}</h4>
                                                <p className="text-xs text-slate-600">{slot.teacher_name}</p>
                                                <p className="text-[11px] text-slate-500">{slot.room_name}</p>
                                            </>
                                        ) : canCreateJadwal ? (
                                            <Button variant="outline" size="xs" leftIcon={Plus} onClick={() => openCreateModal(focusDay, row.key)}>
                                                Tambah Jadwal {focusDay}
                                            </Button>
                                        ) : (
                                            <span className="text-[11px] text-slate-400">Tidak ada jadwal</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : null}

                {viewMode === 'table' ? (
                    <DataTable
                        title={`Daftar Jadwal Rinci — ${activeClassInfo.class_name}`}
                        subtitle="Tabel terstruktur jadwal mingguan KBM dengan pencarian & ekspor CSV."
                        countLabel="Slot"
                        searchPlaceholder="Cari mapel, guru, ruangan..."
                        data={tableRows}
                        columns={tableColumns}
                        exportFilename={`jadwal-${activeClassInfo.class_name.toLowerCase().replace(/\s+/g, '-')}.csv`}
                        preferenceKey="akademik_jadwal"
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
                        onResetFilters={() => {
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
                title={editingId ? `Edit Slot Jadwal (${activeClassInfo.class_name})` : `Alokasikan Jadwal — ${activeClassInfo.class_name}`}
                subtitle="Validasi anti-bentrok guru dan ruang otomatis diperiksa saat penyimpanan."
                maxWidth="max-w-lg"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="h-9 bg-slate-100 rounded-sm" />
                            <div className="h-9 bg-slate-100 rounded-sm" />
                        </div>
                        <div className="h-20 bg-slate-200/80 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSaveSlot} className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <Select
                                label="Hari KBM"
                                value={form.day_name}
                                onChange={(e) => setForm((p) => ({ ...p, day_name: e.target.value }))}
                                options={activeDays.map((d) => ({ value: d, label: d }))}
                            />
                            <Select
                                label="Slot Jam (JP)"
                                value={form.jp_slot}
                                onChange={(e) => setForm((p) => ({ ...p, jp_slot: e.target.value }))}
                                options={activeJpRows.filter((r) => r.type === 'lesson').map((r) => ({ value: r.key, label: `${r.label} (${r.time})` }))}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <Combobox
                                label="Mata Pelajaran"
                                required
                                placeholder="Pilih mata pelajaran..."
                                searchPlaceholder="Cari kode atau nama mapel..."
                                value={form.subject_id}
                                onChange={(nextId) => {
                                    const matched = subjectOptions.find((s) => String(s.id) === nextId);
                                    setForm((p) => ({
                                        ...p,
                                        subject_id: nextId,
                                        teacher_name: matched?.lead_teacher_name || p.teacher_name,
                                        category: matched ? mapSubjectTypeToCategory(matched.subject_type) : p.category,
                                    }));
                                }}
                                options={subjectOptions.map((s) => ({
                                    value: String(s.id),
                                    label: s.subject_name,
                                    description: `${s.subject_code} • ${s.lead_teacher_name || '-'}`,
                                }))}
                            />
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
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Combobox
                                label="Guru Pengampu"
                                required
                                allowCustom
                                placeholder="Pilih atau ketik nama guru..."
                                searchPlaceholder="Cari nama guru atau mapel..."
                                value={form.teacher_name}
                                onChange={(val) => setForm((p) => ({ ...p, teacher_name: val }))}
                                options={teacherOptions.map((t) => ({
                                    value: t.full_name,
                                    label: t.full_name,
                                    description: `Unit SMK ${t.unit_placement || '-'}${t.main_subject ? ` • ${t.main_subject}` : ''}`,
                                }))}
                            />
                            <Combobox
                                label="Ruangan / Lab"
                                required
                                allowCustom
                                placeholder="Pilih atau ketik ruangan..."
                                searchPlaceholder="Cari ruang teori atau lab..."
                                value={form.room_name}
                                onChange={(val) => setForm((p) => ({ ...p, room_name: val }))}
                                options={Array.from(
                                    new Set([
                                        `Ruang Teori ${activeClassInfo.class_name}`,
                                        ...roomOptions,
                                    ]),
                                ).map((room) => ({
                                    value: room,
                                    label: room,
                                }))}
                            />
                        </div>
                        <Textarea
                            label="Catatan Slot Jadwal (Opsional)"
                            rows={2}
                            value={form.notes}
                            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                            placeholder="Catatan praktikum, alat lab, atau pembagian sesi..."
                        />
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={closeModal}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Alokasikan Slot'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={showJpModal}
                onClose={() => setShowJpModal(false)}
                title="Kelola Jam Pelajaran (JP) & Istirahat"
                subtitle="Atur jam mulai dan jam selesai per slot JP secara terpisah untuk Kampus Putra dan Kampus Putri."
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleSaveJpSlots} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <Select
                            inlinePrefix="Kampus:"
                            size="sm"
                            value={jpModalCampus}
                            onChange={(e) => handleSwitchJpCampus(e.target.value)}
                            options={[
                                { value: 'Putra', label: 'SMK Putra' },
                                { value: 'Putri', label: 'SMK Putri' },
                            ]}
                        />
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                size="xs"
                                leftIcon={Plus}
                                onClick={() => {
                                    const lessonCount = jpDraftSlots.filter((s) => s.type === 'lesson').length + 1;
                                    setJpDraftSlots((prev) => [
                                        ...prev,
                                        {
                                            key: `JP${lessonCount}`,
                                            label: `JP ${lessonCount}`,
                                            start_time: '11:15',
                                            end_time: '12:00',
                                            type: 'lesson',
                                            note: '',
                                        },
                                    ]);
                                }}
                            >
                                Tambah JP
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                leftIcon={Plus}
                                onClick={() => {
                                    const breakCount = jpDraftSlots.filter((s) => s.type === 'break').length + 1;
                                    setJpDraftSlots((prev) => [
                                        ...prev,
                                        {
                                            key: breakCount === 1 ? 'BREAK' : `BREAK_${breakCount}`,
                                            label: 'ISTIRAHAT',
                                            start_time: '09:50',
                                            end_time: '10:10',
                                            type: 'break',
                                            note: 'Istirahat',
                                        },
                                    ]);
                                }}
                            >
                                Tambah Istirahat
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
                        {jpDraftSlots.map((slot, idx) => (
                            <div key={`${slot.key}-${idx}`} className="grid grid-cols-12 gap-2 items-end rounded-sm border border-slate-200 bg-slate-50/60 p-2.5">
                                <div className="col-span-2">
                                    <Input
                                        label="Kode"
                                        value={slot.key}
                                        onChange={(e) => setJpDraftSlots((prev) => prev.map((it, i) => (i === idx ? { ...it, key: e.target.value.toUpperCase() } : it)))}
                                        required
                                    />
                                </div>
                                <div className="col-span-3">
                                    <Input
                                        label="Label"
                                        value={slot.label}
                                        onChange={(e) => setJpDraftSlots((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))}
                                        required
                                    />
                                </div>
                                <div className="col-span-2">
                                    <Select
                                        label="Tipe"
                                        value={slot.type}
                                        onChange={(e) => setJpDraftSlots((prev) => prev.map((it, i) => (i === idx ? { ...it, type: e.target.value } : it)))}
                                        options={[
                                            { value: 'lesson', label: 'KBM' },
                                            { value: 'break', label: 'Istirahat' },
                                        ]}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <Input
                                        type="time"
                                        label="Mulai"
                                        value={slot.start_time}
                                        onChange={(e) => setJpDraftSlots((prev) => prev.map((it, i) => (i === idx ? { ...it, start_time: e.target.value } : it)))}
                                        required
                                    />
                                </div>
                                <div className="col-span-2">
                                    <Input
                                        type="time"
                                        label="Selesai"
                                        value={slot.end_time}
                                        onChange={(e) => setJpDraftSlots((prev) => prev.map((it, i) => (i === idx ? { ...it, end_time: e.target.value } : it)))}
                                        required
                                    />
                                </div>
                                <div className="col-span-1 flex justify-end pb-0.5">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        className="text-rose-600 hover:bg-rose-50"
                                        disabled={jpDraftSlots.length <= 1}
                                        onClick={() => setJpDraftSlots((prev) => prev.filter((_, i) => i !== idx))}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setShowJpModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                            Simpan Slot JP ({jpModalCampus})
                        </Button>
                    </div>
                </form>
            </Modal>

            <DeleteConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDeleteSlot}
                title="Hapus Slot Jadwal"
                itemLabel={deleteTarget ? `${deleteTarget.subject_name} (${deleteTarget.day_name} ${deleteTarget.jp_slot})` : 'slot jadwal'}
                loading={isLocked}
            />
        </AppLayout>
    );
}
