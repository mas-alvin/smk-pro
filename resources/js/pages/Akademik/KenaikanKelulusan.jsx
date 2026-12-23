import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    ArrowRight,
    Award,
    CheckSquare,
    Eye,
    GraduationCap,
    History,
    Layers,
    TrendingUp,
    Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Modal from '../../components/common/Modal';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Checkbox, Input, Select, Tabs, Textarea } from '../../components/ui';
import {
    patchPromotionGraduationAfterMutation,
    setPromotionCandidatesPageCache,
    setPromotionHistoryDetailCache,
    setPromotionHistoryPageCache,
} from '../../store/slices/academicSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function formatDateTimeId(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return String(isoString);
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export default function AkademikKenaikanKelulusan() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.academic.promotionGraduationCache || {});
    const candidatesPages = cache.candidatesPages || {};
    const historyPages = cache.historyPages || {};
    const historyDetails = cache.historyDetails || {};
    const summary = cache.summary;
    const classOptions = cache.classOptions || [];
    const majorOptionsRaw = cache.majorOptions || [];
    const grade12Ids = cache.grade12Ids || [];
    const { isLocked, runLocked } = useActionLock();

    const [activeTab, setActiveTab] = useState('promotion'); // promotion | graduation | history
    const [sourceClassId, setSourceClassId] = useState('all');
    const [targetClassId, setTargetClassId] = useState('');
    const [promotionNotes, setPromotionNotes] = useState('');

    const [gradMajorFilter, setGradMajorFilter] = useState('all');
    const [gradClassFilter, setGradClassFilter] = useState('all');
    const [generationLabel, setGenerationLabel] = useState('Angkatan 2026 (Al-Kautsar)');
    const [graduationNotes, setGraduationNotes] = useState('');

    const [selectedIds, setSelectedIds] = useState([]);
    const [selectAllGrade12Mode, setSelectAllGrade12Mode] = useState(false);

    const [candidatePage, setCandidatePage] = useState(1);
    const [candidatePerPage, setCandidatePerPage] = useState(10);
    const [candidateSearchInput, setCandidateSearchInput] = useState('');
    const [debouncedCandidateSearch, setDebouncedCandidateSearch] = useState('');
    const [isCandidatesLoading, setIsCandidatesLoading] = useState(false);

    const [historyType, setHistoryType] = useState('promotion'); // promotion | graduation
    const [historyPage, setHistoryPage] = useState(1);
    const [historyPerPage, setHistoryPerPage] = useState(10);
    const [historySearchInput, setHistorySearchInput] = useState('');
    const [debouncedHistorySearch, setDebouncedHistorySearch] = useState('');
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [detailRecord, setDetailRecord] = useState(null);
    const [detailExtra, setDetailExtra] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);

    const candidatesSeqRef = useRef(0);
    const historySeqRef = useRef(0);
    const detailSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedCandidateSearch(candidateSearchInput.trim());
            setCandidatePage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [candidateSearchInput]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedHistorySearch(historySearchInput.trim());
            setHistoryPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [historySearchInput]);

    useEffect(() => {
        if (!targetClassId && classOptions.length > 0) {
            const preferred = classOptions.find((c) => c.grade_level === 'XI') || classOptions[0];
            if (preferred) {
                setTargetClassId(String(preferred.id));
            }
        }
    }, [classOptions, targetClassId]);

    const candidatesCacheKey = useMemo(() => {
        if (activeTab === 'graduation') {
            return `grad|${gradMajorFilter}|${gradClassFilter}|${debouncedCandidateSearch.toLowerCase()}|p${candidatePage}|n${candidatePerPage}`;
        }
        return `prom|${sourceClassId}|${debouncedCandidateSearch.toLowerCase()}|p${candidatePage}|n${candidatePerPage}`;
    }, [activeTab, gradMajorFilter, gradClassFilter, sourceClassId, debouncedCandidateSearch, candidatePage, candidatePerPage]);

    const currentCandidateEntry = candidatesPages[candidatesCacheKey] || null;
    const candidateRows = currentCandidateEntry?.items || [];
    const candidateMeta = currentCandidateEntry?.meta || {
        current_page: candidatePage,
        per_page: candidatePerPage,
        total: 0,
        last_page: 1,
        from: null,
        to: null,
    };

    const historyCacheKey = `${historyType}|${debouncedHistorySearch.toLowerCase()}|p${historyPage}|n${historyPerPage}`;
    const currentHistoryEntry = historyPages[historyCacheKey] || null;
    const historyRows = currentHistoryEntry?.items || [];
    const historyMeta = currentHistoryEntry?.meta || {
        current_page: historyPage,
        per_page: historyPerPage,
        total: 0,
        last_page: 1,
        from: null,
        to: null,
    };

    useEffect(() => {
        if (activeTab === 'history') return;
        if (currentCandidateEntry) {
            setIsCandidatesLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++candidatesSeqRef.current;
        setIsCandidatesLoading(true);

        const params = new URLSearchParams({
            tab: activeTab === 'graduation' ? 'graduation' : 'promotion',
            page: String(candidatePage),
            per_page: String(clampNumber(candidatePerPage, 10, 200, 10)),
        });

        if (activeTab === 'promotion' && sourceClassId !== 'all') {
            params.set('from_class_id', sourceClassId);
        }
        if (activeTab === 'graduation') {
            if (gradMajorFilter !== 'all') params.set('major_id', gradMajorFilter);
            if (gradClassFilter !== 'all') params.set('grade12_class_id', gradClassFilter);
        }
        if (debouncedCandidateSearch) {
            params.set('search', debouncedCandidateSearch);
        }

        fetch(`/akademik/kenaikan/candidates?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar siswa.');
                return res.json();
            })
            .then((json) => {
                if (seq !== candidatesSeqRef.current) return;
                dispatch(
                    setPromotionCandidatesPageCache({
                        cacheKey: candidatesCacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        classOptions: json.class_options,
                        majorOptions: json.major_options,
                        grade12Ids: json.grade12_ids,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat daftar kandidat.');
            })
            .finally(() => {
                if (seq === candidatesSeqRef.current) {
                    setIsCandidatesLoading(false);
                }
            });

        return () => controller.abort();
    }, [
        activeTab,
        candidatePage,
        candidatePerPage,
        sourceClassId,
        gradMajorFilter,
        gradClassFilter,
        debouncedCandidateSearch,
        candidatesCacheKey,
        currentCandidateEntry,
        dispatch,
    ]);

    useEffect(() => {
        if (activeTab !== 'history') return;
        if (currentHistoryEntry) {
            setIsHistoryLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++historySeqRef.current;
        setIsHistoryLoading(true);

        const params = new URLSearchParams({
            type: historyType,
            page: String(historyPage),
            per_page: String(clampNumber(historyPerPage, 10, 200, 10)),
        });
        if (debouncedHistorySearch) {
            params.set('search', debouncedHistorySearch);
        }

        fetch(`/akademik/kenaikan/history?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat riwayat kenaikan dan kelulusan.');
                return res.json();
            })
            .then((json) => {
                if (seq !== historySeqRef.current) return;
                dispatch(
                    setPromotionHistoryPageCache({
                        cacheKey: historyCacheKey,
                        items: json.data || [],
                        meta: json.meta,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat riwayat proses.');
            })
            .finally(() => {
                if (seq === historySeqRef.current) {
                    setIsHistoryLoading(false);
                }
            });

        return () => controller.abort();
    }, [
        activeTab,
        historyType,
        historyPage,
        historyPerPage,
        debouncedHistorySearch,
        historyCacheKey,
        currentHistoryEntry,
        dispatch,
    ]);

    const grade12ClassOptions = useMemo(
        () => classOptions.filter((c) => c.grade_level === 'XII' && (gradMajorFilter === 'all' || String(c.major_id) === String(gradMajorFilter))),
        [classOptions, gradMajorFilter],
    );

    const majorOptions = useMemo(() => {
        const list = majorOptionsRaw.map((m) => ({
            value: String(m.id),
            label: `${m.code} — ${m.name}`,
        }));
        return [{ value: 'all', label: 'Semua Jurusan (Lintas Jurusan)' }, ...list];
    }, [majorOptionsRaw]);

    const selectedMajorSummary = useMemo(() => {
        if (candidateRows.length === 0 || selectedIds.length === 0) return [];
        const counts = {};
        candidateRows
            .filter((s) => selectedIds.includes(s.id))
            .forEach((s) => {
                const code = s.major_code || 'UMUM';
                counts[code] = (counts[code] || 0) + 1;
            });
        return Object.entries(counts);
    }, [candidateRows, selectedIds]);

    const toggleId = (id) => {
        setSelectAllGrade12Mode(false);
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const handleSelectAllOnPage = (rows) => {
        setSelectAllGrade12Mode(false);
        const pageIds = rows.map((s) => s.id);
        const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
        if (allSelected) {
            setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
        } else {
            setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
        }
    };

    const handleSelectAllGrade12AcrossMajors = () => {
        setGradMajorFilter('all');
        setGradClassFilter('all');
        setSelectAllGrade12Mode(true);
        setSelectedIds(grade12Ids);
        const count = summary?.grade12_candidates ?? grade12Ids.length;
        toast.info(`${count} kandidat Kelas XII lintas semua jurusan dipilih.`);
    };

    const handlePromote = () => {
        if (selectedIds.length === 0) {
            toast.error('Pilih minimal satu siswa yang akan dinaikkan kelasnya.');
            return;
        }
        if (!targetClassId) {
            toast.error('Pilih rombel tujuan kenaikan kelas.');
            return;
        }

        runLocked(async () => {
            try {
                const res = await fetch('/akademik/kenaikan/promote', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        person_ids: selectedIds,
                        to_class_id: Number(targetClassId),
                        notes: sanitizeText(promotionNotes, 500) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal memproses kenaikan kelas.');
                }

                dispatch(patchPromotionGraduationAfterMutation({ summary: json.summary }));
                setSelectedIds([]);
                setPromotionNotes('');
                toast.success(json.message);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat memproses kenaikan kelas.');
            }
        });
    };

    const handleGraduate = () => {
        if (!selectAllGrade12Mode && selectedIds.length === 0) {
            toast.error('Pilih minimal satu siswa tingkat XII yang ditetapkan lulus.');
            return;
        }

        const safeGen = sanitizeText(generationLabel, 100) || 'Angkatan 2026';

        runLocked(async () => {
            try {
                const res = await fetch('/akademik/kenaikan/graduate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        select_all_grade12: selectAllGrade12Mode,
                        person_ids: selectAllGrade12Mode ? [] : selectedIds,
                        generation_label: safeGen,
                        notes: sanitizeText(graduationNotes, 500) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menetapkan kelulusan.');
                }

                dispatch(patchPromotionGraduationAfterMutation({ summary: json.summary }));
                setSelectedIds([]);
                setSelectAllGrade12Mode(false);
                setGraduationNotes('');
                toast.success(json.message);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menetapkan kelulusan.');
            }
        });
    };

    const openHistoryDetail = async (row) => {
        const cacheKey = `${historyType}:${row.id}`;
        setDetailRecord(row);
        setDetailModalOpen(true);

        if (Object.hasOwn(historyDetails, cacheKey)) {
            setDetailExtra(historyDetails[cacheKey]);
            setIsDetailLoading(false);
            return;
        }

        const seq = ++detailSeqRef.current;
        setDetailExtra(null);
        setIsDetailLoading(true);

        try {
            const res = await fetch(`/akademik/kenaikan/history/${row.id}?type=${historyType}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat detail riwayat.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            dispatch(setPromotionHistoryDetailCache({ cacheKey, detail: json.data }));
            setDetailExtra(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsDetailLoading(false);
            }
        }
    };

    const candidateColumns = useMemo(
        () => [
            {
                id: '_pick',
                enableSorting: false,
                header: () => (
                    <Checkbox
                        aria-label="Pilih semua siswa pada halaman ini"
                        checked={candidateRows.length > 0 && candidateRows.every((s) => selectedIds.includes(s.id))}
                        onChange={() => handleSelectAllOnPage(candidateRows)}
                    />
                ),
                cell: ({ row }) => (
                    <Checkbox
                        aria-label={`Pilih ${row.original.full_name}`}
                        checked={selectAllGrade12Mode || selectedIds.includes(row.original.id)}
                        onChange={() => toggleId(row.original.id)}
                    />
                ),
            },
            {
                header: 'Siswa & NISN',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.full_name}</p>
                        <p className="text-[11px] font-mono text-slate-400">
                            NISN: {row.original.identity_number || '-'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Jurusan / Kompetensi',
                accessorKey: 'major_code',
                cell: ({ row }) => (
                    <div>
                        <Badge tone="blue">{row.original.major_code || '-'}</Badge>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[180px]">{row.original.major_name || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Rombel Saat Ini',
                accessorKey: 'class_name',
                cell: ({ getValue }) => <Badge tone="emerald">{getValue() || '-'}</Badge>,
            },
            {
                header: 'Unit Kampus',
                accessorKey: 'unit_placement',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue() || '-'}</Badge>,
            },
            {
                header: 'Status Akademik',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'ACTIVE' ? 'emerald' : 'amber'} dot>
                        {getValue() === 'ACTIVE' ? 'Aktif' : getValue()}
                    </Badge>
                ),
            },
        ],
        [candidateRows, selectedIds, selectAllGrade12Mode],
    );

    const historyColumns = useMemo(() => {
        if (historyType === 'graduation') {
            return [
                {
                    header: 'Label Angkatan',
                    accessorKey: 'generation_label',
                    cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span>,
                },
                {
                    header: 'Jumlah Lulus',
                    accessorKey: 'total_graduated',
                    cell: ({ getValue }) => <Badge tone="emerald">{getValue()} Siswa</Badge>,
                },
                {
                    header: 'Ditetapkan Oleh',
                    accessorKey: 'decided_by_name',
                    cell: ({ getValue }) => <span className="text-slate-700">{getValue() || '-'}</span>,
                },
                {
                    header: 'Tanggal Penetapan',
                    accessorKey: 'graduated_at',
                    cell: ({ getValue }) => <span className="text-slate-600 text-xs">{formatDateTimeId(getValue())}</span>,
                },
                {
                    id: '_actions',
                    header: 'Aksi',
                    enableSorting: false,
                    cell: ({ row }) => (
                        <Button
                            size="xs"
                            variant="secondary"
                            leftIcon={Eye}
                            onClick={() => openHistoryDetail(row.original)}
                        >
                            Detail
                        </Button>
                    ),
                },
            ];
        }

        return [
            {
                header: 'Rombel Asal',
                accessorKey: 'from_class_name',
                cell: ({ getValue }) => <Badge tone="slate">{getValue() || '-'}</Badge>,
            },
            {
                header: 'Rombel Tujuan',
                accessorKey: 'to_class_name',
                cell: ({ getValue }) => <Badge tone="emerald">{getValue() || '-'}</Badge>,
            },
            {
                header: 'Jumlah Siswa',
                accessorKey: 'promoted_count',
                cell: ({ getValue }) => <Badge tone="blue">{getValue()} Siswa</Badge>,
            },
            {
                header: 'Diproses Oleh',
                accessorKey: 'executed_by_name',
                cell: ({ getValue }) => <span className="text-slate-700">{getValue() || '-'}</span>,
            },
            {
                header: 'Waktu Proses',
                accessorKey: 'executed_at',
                cell: ({ getValue }) => <span className="text-slate-600 text-xs">{formatDateTimeId(getValue())}</span>,
            },
            {
                id: '_actions',
                header: 'Aksi',
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        size="xs"
                        variant="secondary"
                        leftIcon={Eye}
                        onClick={() => openHistoryDetail(row.original)}
                    >
                        Detail
                    </Button>
                ),
            },
        ];
    }, [historyType, historyDetails]);

    const effectiveGraduateCount = selectAllGrade12Mode
        ? (summary?.grade12_candidates ?? grade12Ids.length)
        : selectedIds.length;

    const showKpiSkeleton = isCandidatesLoading && !summary;

    return (
        <AppLayout
            title="Kenaikan & Kelulusan"
            breadcrumb={[{ label: 'Kenaikan & Kelulusan' }]}
        >
            <PageHeader
                variant="list"
                icon={GraduationCap}
                title="Manajemen Kenaikan Kelas & Kelulusan"
                description="Proses kenaikan tingkat rombel (X ke XI, XI ke XII) serta penetapan kelulusan Kelas XII secara serentak lintas semua jurusan."
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-32 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-40 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="SISWA AKTIF TERDAFTAR"
                        value={summary?.active_students ?? 0}
                        unit="Siswa"
                        subtitle="Siap proses evaluasi akhir tahun"
                        color="blue"
                        icon={Users}
                    />
                    <StatCard
                        title="KANDIDAT LULUS (XII)"
                        value={summary?.grade12_candidates ?? 0}
                        unit="Siswa"
                        subtitle="Semua jurusan tingkat akhir"
                        color="emerald"
                        icon={GraduationCap}
                    />
                    <StatCard
                        title="ROMBEL TERSEDIA"
                        value={summary?.available_classes_count ?? classOptions.length}
                        unit="Rombel"
                        subtitle="Target penempatan kelas baru"
                        color="purple"
                        icon={Layers}
                    />
                    <StatCard
                        title="ALUMNI TERDATA"
                        value={summary?.alumni_count ?? 0}
                        unit="Alumni"
                        subtitle="Tautan tracer study & kelulusan"
                        color="orange"
                        icon={Award}
                    />
                </div>
            )}

            <Tabs
                activeTab={activeTab}
                onChange={(tab) => {
                    setActiveTab(tab);
                    setSelectedIds([]);
                    setSelectAllGrade12Mode(false);
                    setCandidatePage(1);
                }}
                bodyClassName="p-0"
                tabs={[
                    {
                        id: 'promotion',
                        label: 'Kenaikan Kelas (X → XI → XII)',
                        icon: TrendingUp,
                        badge: summary?.active_students ?? 0,
                    },
                    {
                        id: 'graduation',
                        label: 'Penetapan Kelulusan Lintas Jurusan (XII → Alumni)',
                        icon: GraduationCap,
                        badge: summary?.grade12_candidates ?? 0,
                    },
                    {
                        id: 'history',
                        label: 'Riwayat Proses',
                        icon: History,
                    },
                ]}
            >
                {activeTab === 'promotion' ? (
                    <div className="p-4 space-y-4">
                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-sm space-y-3">
                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div className="flex flex-wrap items-end gap-3">
                                    <Select
                                        label="Filter Rombel Asal"
                                        size="sm"
                                        value={sourceClassId}
                                        onChange={(e) => {
                                            setSourceClassId(e.target.value);
                                            setSelectedIds([]);
                                            setCandidatePage(1);
                                        }}
                                        options={[
                                            { value: 'all', label: 'Semua Rombel' },
                                            ...classOptions.map((c) => ({ value: String(c.id), label: c.class_name })),
                                        ]}
                                        containerClassName="w-48"
                                    />
                                    <ArrowRight className="w-4 h-4 text-slate-400 mb-2 hidden sm:block" />
                                    <Select
                                        label="Naikkan ke Rombel Tujuan"
                                        size="sm"
                                        value={targetClassId}
                                        onChange={(e) => setTargetClassId(e.target.value)}
                                        options={classOptions.map((c) => ({ value: String(c.id), label: c.class_name }))}
                                        containerClassName="w-48"
                                    />
                                    <Input
                                        label="Catatan Berita Acara (Opsional)"
                                        size="sm"
                                        value={promotionNotes}
                                        onChange={(e) => setPromotionNotes(e.target.value)}
                                        placeholder="Misal: Rapat Kenaikan Semester Genap"
                                        containerClassName="w-64"
                                    />
                                </div>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    leftIcon={TrendingUp}
                                    loading={isLocked}
                                    disabled={isLocked || selectedIds.length === 0}
                                    onClick={handlePromote}
                                >
                                    Proses Kenaikan ({selectedIds.length} Dipilih)
                                </Button>
                            </div>
                        </div>

                        <DataTable
                            title="Daftar Siswa untuk Kenaikan Kelas"
                            subtitle="Centang siswa yang memenuhi syarat naik kelas lalu klik Proses Kenaikan."
                            countLabel="Siswa"
                            selectable={false}
                            loading={isCandidatesLoading && !currentCandidateEntry}
                            skeletonRows={candidatePerPage}
                            serverSide
                            serverMeta={candidateMeta}
                            pageSize={candidatePerPage}
                            onPageChange={(nextPage) => setCandidatePage(nextPage)}
                            onPageSizeChange={(nextSize) => {
                                setCandidatePerPage(clampNumber(nextSize, 10, 200, 10));
                                setCandidatePage(1);
                            }}
                            searchValue={candidateSearchInput}
                            onSearchChange={setCandidateSearchInput}
                            searchPlaceholder="Cari nama siswa atau NISN..."
                            preferenceKey="akademik_kenaikan_promosi"
                            persistColumns
                            data={candidateRows}
                            columns={candidateColumns}
                            exportFilename="kandidat-kenaikan-kelas.csv"
                            onResetFilters={() => {
                                setSourceClassId('all');
                                setCandidateSearchInput('');
                                setCandidatePage(1);
                            }}
                        />
                    </div>
                ) : activeTab === 'graduation' ? (
                    <div className="p-4 space-y-4">
                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-sm space-y-3">
                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div className="flex flex-wrap items-end gap-3">
                                    <Select
                                        label="Filter Jurusan Kelas XII"
                                        size="sm"
                                        value={gradMajorFilter}
                                        onChange={(e) => {
                                            setGradMajorFilter(e.target.value);
                                            setGradClassFilter('all');
                                            setSelectAllGrade12Mode(false);
                                            setCandidatePage(1);
                                        }}
                                        options={majorOptions}
                                        containerClassName="w-60"
                                    />
                                    <Select
                                        label="Filter Rombel Kelas XII"
                                        size="sm"
                                        value={gradClassFilter}
                                        onChange={(e) => {
                                            setGradClassFilter(e.target.value);
                                            setSelectAllGrade12Mode(false);
                                            setCandidatePage(1);
                                        }}
                                        options={[
                                            { value: 'all', label: 'Semua Rombel Tingkat XII' },
                                            ...grade12ClassOptions.map((c) => ({ value: String(c.id), label: c.class_name })),
                                        ]}
                                        containerClassName="w-52"
                                    />
                                    <Input
                                        label="Label Angkatan Kelulusan"
                                        size="sm"
                                        value={generationLabel}
                                        onChange={(e) => setGenerationLabel(e.target.value)}
                                        containerClassName="w-56"
                                    />
                                    <Input
                                        label="Nomor SK / Catatan (Opsional)"
                                        size="sm"
                                        value={graduationNotes}
                                        onChange={(e) => setGraduationNotes(e.target.value)}
                                        placeholder="Misal: SK Kelulusan Kepala Sekolah"
                                        containerClassName="w-56"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        leftIcon={CheckSquare}
                                        onClick={handleSelectAllGrade12AcrossMajors}
                                    >
                                        Pilih Semua XII ({summary?.grade12_candidates ?? grade12Ids.length})
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        leftIcon={GraduationCap}
                                        loading={isLocked}
                                        disabled={isLocked || effectiveGraduateCount === 0}
                                        onClick={handleGraduate}
                                    >
                                        Tetapkan Lulus ({effectiveGraduateCount} Dipilih)
                                    </Button>
                                </div>
                            </div>

                            {selectedMajorSummary.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                                    <span className="font-semibold text-slate-600">Komposisi Kelulusan Halaman Ini:</span>
                                    {selectedMajorSummary.map(([code, count]) => (
                                        <Badge key={code} tone="emerald">
                                            {code}: {count} Siswa
                                        </Badge>
                                    ))}
                                </div>
                            ) : null}
                        </div>

                        <DataTable
                            title="Kandidat Kelulusan Tingkat XII (Semua Jurusan)"
                            subtitle="Anda dapat memfilter satu jurusan, mencentang beberapa rombel berbeda jurusan, atau klik Pilih Semua XII untuk meluluskan serentak."
                            countLabel="Kandidat"
                            selectable={false}
                            loading={isCandidatesLoading && !currentCandidateEntry}
                            skeletonRows={candidatePerPage}
                            serverSide
                            serverMeta={candidateMeta}
                            pageSize={candidatePerPage}
                            onPageChange={(nextPage) => setCandidatePage(nextPage)}
                            onPageSizeChange={(nextSize) => {
                                setCandidatePerPage(clampNumber(nextSize, 10, 200, 10));
                                setCandidatePage(1);
                            }}
                            searchValue={candidateSearchInput}
                            onSearchChange={setCandidateSearchInput}
                            searchPlaceholder="Cari nama kandidat lulus, NISN, atau jurusan..."
                            preferenceKey="akademik_kenaikan_kelulusan"
                            persistColumns
                            data={candidateRows}
                            columns={candidateColumns}
                            exportFilename="kandidat-kelulusan-xii.csv"
                            onResetFilters={() => {
                                setGradMajorFilter('all');
                                setGradClassFilter('all');
                                setCandidateSearchInput('');
                                setCandidatePage(1);
                            }}
                        />
                    </div>
                ) : (
                    <div className="p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-sm p-3">
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant={historyType === 'promotion' ? 'primary' : 'secondary'}
                                    leftIcon={TrendingUp}
                                    onClick={() => {
                                        setHistoryType('promotion');
                                        setHistoryPage(1);
                                    }}
                                >
                                    Riwayat Kenaikan Kelas
                                </Button>
                                <Button
                                    size="sm"
                                    variant={historyType === 'graduation' ? 'primary' : 'secondary'}
                                    leftIcon={GraduationCap}
                                    onClick={() => {
                                        setHistoryType('graduation');
                                        setHistoryPage(1);
                                    }}
                                >
                                    Riwayat Angkatan Lulus
                                </Button>
                            </div>
                        </div>

                        <DataTable
                            title={historyType === 'graduation' ? 'Riwayat Penetapan Kelulusan' : 'Riwayat Proses Kenaikan Rombel'}
                            subtitle="Catatan eksekusi kenaikan kelas dan penetapan angkatan alumni yang telah disahkan."
                            countLabel="Catatan"
                            selectable={false}
                            loading={isHistoryLoading}
                            skeletonRows={historyPerPage}
                            serverSide
                            serverMeta={historyMeta}
                            pageSize={historyPerPage}
                            onPageChange={(nextPage) => setHistoryPage(nextPage)}
                            onPageSizeChange={(nextSize) => {
                                setHistoryPerPage(clampNumber(nextSize, 10, 200, 10));
                                setHistoryPage(1);
                            }}
                            searchValue={historySearchInput}
                            onSearchChange={setHistorySearchInput}
                            searchPlaceholder={historyType === 'graduation' ? 'Cari label angkatan atau pengesah...' : 'Cari nama rombel atau pelaksana...'}
                            preferenceKey="akademik_kenaikan_riwayat"
                            persistColumns
                            data={historyRows}
                            columns={historyColumns}
                        />
                    </div>
                )}
            </Tabs>

            <Modal
                open={detailModalOpen}
                onClose={() => setDetailModalOpen(false)}
                title={
                    historyType === 'graduation'
                        ? `Detail Angkatan: ${detailRecord?.generation_label || '-'}`
                        : 'Detail Berita Acara Kenaikan Kelas'
                }
                size="lg"
            >
                {isDetailLoading ? (
                    <div className="space-y-3 animate-pulse py-2">
                        <div className="h-4 w-48 bg-slate-200 rounded-sm" />
                        <div className="h-16 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {detailRecord && historyType === 'promotion' ? (
                            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-sm p-3">
                                <div>
                                    <p className="text-slate-500">Rombel Asal → Tujuan</p>
                                    <p className="font-semibold text-slate-900 mt-0.5">
                                        {detailRecord.from_class_name} → {detailRecord.to_class_name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Jumlah Siswa Dipromosikan</p>
                                    <p className="font-semibold text-emerald-700 mt-0.5">{detailRecord.promoted_count} Siswa</p>
                                </div>
                            </div>
                        ) : null}

                        <div>
                            <Textarea
                                label="Catatan / Berita Acara"
                                readOnly
                                rows={2}
                                value={detailExtra?.notes || 'Tidak ada catatan tambahan.'}
                            />
                        </div>

                        {historyType === 'graduation' && Array.isArray(detailExtra?.students) ? (
                            <div className="border border-slate-200 rounded-sm overflow-hidden">
                                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                                    Daftar Siswa Lulus ({detailExtra.students.length} Siswa)
                                </div>
                                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                                    {detailExtra.students.map((st) => (
                                        <div key={st.person_id} className="px-3 py-2 flex items-center justify-between text-xs">
                                            <div>
                                                <p className="font-medium text-slate-800">{st.full_name}</p>
                                                <p className="text-[11px] font-mono text-slate-400">NISN: {st.identity_number}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge tone="slate">{st.last_class_name || '-'}</Badge>
                                                <Badge tone="blue">{st.career_status || 'BELUM_TERDATA'}</Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailModalOpen(false)}>
                                Tutup
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
