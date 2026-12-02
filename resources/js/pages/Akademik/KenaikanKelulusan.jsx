import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, Award, CheckSquare, GraduationCap, Layers, TrendingUp, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Checkbox, Input, Select, Tabs } from '../../components/ui';
import { graduateStudentsBatch, promoteStudentsToRombel } from '../../store/slices/civitasSlice';
import { sanitizeText, useActionLock } from '../../utils/security';

function inferMajorCode(rombel = '', majorName = '') {
    const src = `${rombel} ${majorName}`.toUpperCase();
    if (src.includes('PPLG')) return 'PPLG';
    if (src.includes('TBS') || src.includes('BUSANA')) return 'TBS';
    if (src.includes('RPL')) return 'RPL';
    if (src.includes('TKJ')) return 'TKJ';
    if (src.includes('DKV')) return 'DKV';
    if (src.includes('AKL') || src.includes('AKUNTANSI')) return 'AKL';
    return 'UMUM';
}

export default function AkademikKenaikanKelulusan() {
    const dispatch = useDispatch();
    const { students, stats } = useSelector((state) => state.civitas);
    const { classes, majors = [] } = useSelector((state) => state.academic);
    const { isLocked, runLocked } = useActionLock();

    const [activeTab, setActiveTab] = useState('promotion'); // promotion | graduation
    const [sourceRombel, setSourceRombel] = useState('all');
    const [targetRombel, setTargetRombel] = useState('XI PPLG 1');
    const [gradMajorFilter, setGradMajorFilter] = useState('all');
    const [gradRombelFilter, setGradRombelFilter] = useState('all');
    const [selectedIds, setSelectedIds] = useState([]);
    const [generationLabel, setGenerationLabel] = useState('Angkatan 2026 (Al-Kautsar)');

    const promotableStudents = useMemo(
        () =>
            students.filter((s) => {
                if (s.status === 'Lulus / Alumni' || s.status === 'Mutasi Keluar') return false;
                if (sourceRombel !== 'all' && s.rombel !== sourceRombel) return false;
                return true;
            }),
        [students, sourceRombel],
    );

    const allGrade12Students = useMemo(
        () =>
            students.filter(
                (s) =>
                    s.status !== 'Lulus / Alumni'
                    && s.status !== 'Mutasi Keluar'
                    && String(s.rombel).toUpperCase().startsWith('XII'),
            ),
        [students],
    );

    const grade12RombelOptions = useMemo(() => {
        const names = allGrade12Students.map((s) => s.rombel);
        return Array.from(new Set(names)).map((name) => ({ value: name, label: name }));
    }, [allGrade12Students]);

    const graduatingCandidates = useMemo(
        () =>
            allGrade12Students.filter((s) => {
                const mCode = inferMajorCode(s.rombel, s.major);
                if (gradMajorFilter !== 'all' && mCode !== gradMajorFilter) return false;
                if (gradRombelFilter !== 'all' && s.rombel !== gradRombelFilter) return false;
                return true;
            }),
        [allGrade12Students, gradMajorFilter, gradRombelFilter],
    );

    const selectedMajorSummary = useMemo(() => {
        const counts = {};
        allGrade12Students
            .filter((s) => selectedIds.includes(s.id))
            .forEach((s) => {
                const code = inferMajorCode(s.rombel, s.major);
                counts[code] = (counts[code] || 0) + 1;
            });
        return Object.entries(counts);
    }, [allGrade12Students, selectedIds]);

    const toggleId = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const handleSelectAll = (list) => {
        const listIds = list.map((s) => s.id);
        const allSelected = listIds.length > 0 && listIds.every((id) => selectedIds.includes(id));
        setSelectedIds(allSelected ? [] : listIds);
    };

    const handleSelectAllGrade12AcrossMajors = () => {
        const allIds = allGrade12Students.map((s) => s.id);
        setGradMajorFilter('all');
        setGradRombelFilter('all');
        setSelectedIds(allIds);
        toast.info(`${allIds.length} kandidat Kelas XII lintas semua jurusan dipilih.`);
    };

    const handlePromote = () => {
        if (selectedIds.length === 0) {
            toast.error('Pilih minimal satu siswa yang akan dinaikkan kelasnya.');
            return;
        }
        runLocked(() => {
            dispatch(
                promoteStudentsToRombel({
                    studentIds: selectedIds,
                    targetRombel: sanitizeText(targetRombel, 50),
                }),
            );
            toast.success(`${selectedIds.length} siswa dipromosikan ke rombel ${targetRombel}.`);
            setSelectedIds([]);
        });
    };

    const handleGraduate = () => {
        if (selectedIds.length === 0) {
            toast.error('Pilih minimal satu siswa tingkat XII yang ditetapkan lulus.');
            return;
        }
        runLocked(() => {
            const safeGen = sanitizeText(generationLabel, 80) || 'Angkatan 2026';
            dispatch(
                graduateStudentsBatch({
                    studentIds: selectedIds,
                    generationLabel: safeGen,
                }),
            );
            toast.success(`${selectedIds.length} siswa lintas jurusan ditetapkan Lulus & tercatat pada arsip Alumni.`);
            setSelectedIds([]);
        });
    };

    const makeColumns = (list) => [
        {
            id: '_pick',
            enableSorting: false,
            header: () => (
                <Checkbox
                    aria-label="Pilih semua siswa"
                    checked={list.length > 0 && list.every((s) => selectedIds.includes(s.id))}
                    onChange={() => handleSelectAll(list)}
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    aria-label={`Pilih ${row.original.name}`}
                    checked={selectedIds.includes(row.original.id)}
                    onChange={() => toggleId(row.original.id)}
                />
            ),
        },
        {
            header: 'Siswa & NISN',
            accessorKey: 'name',
            cell: ({ row }) => (
                <div>
                    <p className="font-semibold text-slate-900">{row.original.name}</p>
                    <p className="text-[11px] font-mono text-slate-400">
                        NISN: {row.original.nisn || '-'}
                    </p>
                </div>
            ),
        },
        {
            header: 'Jurusan / Kompetensi',
            id: 'major_code',
            cell: ({ row }) => {
                const code = inferMajorCode(row.original.rombel, row.original.major);
                return (
                    <div>
                        <Badge tone="blue">{code}</Badge>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[170px]">{row.original.major || code}</p>
                    </div>
                );
            },
        },
        {
            header: 'Rombel Saat Ini',
            accessorKey: 'rombel',
            cell: ({ getValue }) => <Badge tone="emerald">{getValue()}</Badge>,
        },
        {
            header: 'Putra / Putri',
            accessorKey: 'campus',
            cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
        },
        {
            header: 'Status Akademik',
            accessorKey: 'status',
            cell: ({ getValue }) => <Badge tone={getValue() === 'Aktif' ? 'emerald' : 'amber'} dot>{getValue()}</Badge>,
        },
    ];

    const rombelNames = useMemo(
        () => [...new Set([...classes.map((c) => c.name), ...students.map((s) => s.rombel)])],
        [classes, students],
    );

    const majorOptions = useMemo(() => {
        const fromAcademic = majors.map((m) => ({ value: m.code, label: `${m.code} — ${m.name}` }));
        if (fromAcademic.length > 0) return [{ value: 'all', label: 'Semua Jurusan (Lintas Jurusan)' }, ...fromAcademic];
        return [
            { value: 'all', label: 'Semua Jurusan (Lintas Jurusan)' },
            { value: 'RPL', label: 'RPL' },
            { value: 'TKJ', label: 'TKJ' },
            { value: 'TB', label: 'TB' },
            { value: 'DKV', label: 'DKV' },
            { value: 'AKL', label: 'AKL' },
        ];
    }, [majors]);

    const activeStudentsCount = students.filter((s) => s.status !== 'Lulus / Alumni' && s.status !== 'Mutasi Keluar').length;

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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="SISWA AKTIF TERDAFTAR" value={activeStudentsCount} unit="Siswa" subtitle="Siap proses evaluasi akhir tahun" color="blue" icon={Users} />
                <StatCard title="KANDIDAT LULUS (XII)" value={allGrade12Students.length} unit="Siswa" subtitle="Semua jurusan tingkat akhir" color="emerald" icon={GraduationCap} />
                <StatCard title="ROMBEL TERSEDIA" value={rombelNames.length} unit="Rombel" subtitle="Target penempatan kelas baru" color="purple" icon={Layers} />
                <StatCard title="ALUMNI TERDATA" value={stats.alumni_lulus ?? 168} unit="Alumni" subtitle="Tautan tracer study & kelulusan" color="orange" icon={Award} />
            </div>

            <Tabs
                activeTab={activeTab}
                onChange={(tab) => {
                    setActiveTab(tab);
                    setSelectedIds([]);
                }}
                bodyClassName="p-0"
                tabs={[
                    { id: 'promotion', label: 'Kenaikan Kelas (X → XI → XII)', icon: TrendingUp, badge: promotableStudents.length },
                    { id: 'graduation', label: 'Penetapan Kelulusan Lintas Jurusan (XII → Alumni)', icon: GraduationCap, badge: allGrade12Students.length },
                ]}
            >
                {activeTab === 'promotion' ? (
                    <div className="p-4 space-y-4">
                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-sm flex flex-wrap items-end justify-between gap-3">
                            <div className="flex flex-wrap items-end gap-3">
                                <Select
                                    label="Filter Rombel Asal"
                                    size="sm"
                                    value={sourceRombel}
                                    onChange={(e) => {
                                        setSourceRombel(e.target.value);
                                        setSelectedIds([]);
                                    }}
                                    options={[
                                        { value: 'all', label: 'Semua Rombel' },
                                        ...rombelNames.map((r) => ({ value: r, label: r })),
                                    ]}
                                    containerClassName="w-48"
                                />
                                <ArrowRight className="w-4 h-4 text-slate-400 mb-2 hidden sm:block" />
                                <Select
                                    label="Naikkan ke Rombel Tujuan"
                                    size="sm"
                                    value={targetRombel}
                                    onChange={(e) => setTargetRombel(e.target.value)}
                                    options={rombelNames.map((r) => ({ value: r, label: r }))}
                                    containerClassName="w-48"
                                />
                            </div>
                            <Button
                                variant="primary"
                                size="sm"
                                leftIcon={TrendingUp}
                                disabled={isLocked || selectedIds.length === 0}
                                onClick={handlePromote}
                            >
                                Proses Kenaikan ({selectedIds.length} Dipilih)
                            </Button>
                        </div>

                        <DataTable
                            title="Daftar Siswa untuk Kenaikan Kelas"
                            subtitle="Centang siswa yang memenuhi syarat naik kelas lalu klik Proses Kenaikan."
                            countLabel="Siswa"
                            selectable={false}
                            searchPlaceholder="Cari nama siswa atau NISN..."
                            data={promotableStudents}
                            columns={makeColumns(promotableStudents)}
                            exportFilename="kandidat-kenaikan-kelas.csv"
                        />
                    </div>
                ) : (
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
                                            setGradRombelFilter('all');
                                        }}
                                        options={majorOptions}
                                        containerClassName="w-60"
                                    />
                                    <Select
                                        label="Filter Rombel Kelas XII"
                                        size="sm"
                                        value={gradRombelFilter}
                                        onChange={(e) => setGradRombelFilter(e.target.value)}
                                        options={[
                                            { value: 'all', label: 'Semua Rombel Tingkat XII' },
                                            ...grade12RombelOptions,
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
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        leftIcon={CheckSquare}
                                        onClick={handleSelectAllGrade12AcrossMajors}
                                    >
                                        Pilih Semua XII ({allGrade12Students.length})
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        leftIcon={GraduationCap}
                                        disabled={isLocked || selectedIds.length === 0}
                                        onClick={handleGraduate}
                                    >
                                        Tetapkan Lulus ({selectedIds.length} Dipilih)
                                    </Button>
                                </div>
                            </div>

                            {selectedMajorSummary.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                                    <span className="font-semibold text-slate-600">Komposisi Kelulusan Dipilih:</span>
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
                            searchPlaceholder="Cari nama kandidat lulus, NISN, atau jurusan..."
                            data={graduatingCandidates}
                            columns={makeColumns(graduatingCandidates)}
                            exportFilename="kandidat-kelulusan-xii.csv"
                            onResetFilters={() => {
                                setGradMajorFilter('all');
                                setGradRombelFilter('all');
                            }}
                        />
                    </div>
                )}
            </Tabs>
        </AppLayout>
    );
}
