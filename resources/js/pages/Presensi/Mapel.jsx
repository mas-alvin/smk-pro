import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, BarChart3, BookOpen, Calendar, CheckCircle2, Clock, Radio, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Select } from '../../components/ui';
import { setLessonSchedulePageCache } from '../../store/slices/attendanceSlice';

export default function PresensiMapel() {
    const dispatch = useDispatch();
    const { auth } = usePage().props;
    const cachedPages = useSelector((state) => state.attendance?.lessonScheduleCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.lessonScheduleCache?.summary || {});
    const scope = useSelector((state) => state.attendance?.lessonScheduleCache?.scope || null);

    const [campusFilter, setCampusFilter] = useState('all');
    const [majorFilter, setMajorFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(
        () => `MAPEL|${auth?.user?.id || 'guest'}|${campusFilter}|${majorFilter}|${page}|${perPage}|${searchQuery}`,
        [auth?.user?.id, campusFilter, majorFilter, page, perPage, searchQuery],
    );
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchSchedules = useCallback(async () => {
        if (cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                campus: campusFilter,
                major: majorFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/mapel/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat jadwal jurnal mapel.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setLessonSchedulePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    scope: json.scope ?? null,
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, campusFilter, majorFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchSchedules();
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchSchedules]);

    const filteredData = useMemo(
        () =>
            items.filter((s) => {
                if (majorFilter !== 'all' && s.major_code !== majorFilter) return false;
                return true;
            }),
        [items, majorFilter],
    );

    const columns = useMemo(
        () => [
            {
                header: 'Mata Pelajaran',
                accessorKey: 'subject_name',
                cell: ({ row }) => (
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-200">
                                {row.original.subject_code}
                            </span>
                            <Link
                                href={`/presensi/mapel/${row.original.subject_code}?schedule_id=${row.original.id}`}
                                className="font-bold text-slate-900 hover:text-emerald-700 transition-colors"
                            >
                                {row.original.subject_name}
                            </Link>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{row.original.category}</p>
                    </div>
                ),
            },
            {
                header: 'Kelas / Rombel',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <Badge tone="emerald" className="rounded-sm">{row.original.class_name || '-'}</Badge>
                        <p className="text-[10px] text-slate-400 mt-1">Unit SMK {row.original.campus_unit || '-'}</p>
                    </div>
                ),
            },
            {
                header: 'Guru & Jadwal',
                accessorKey: 'teacher_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-800">{row.original.teacher_name}</p>
                        <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 mt-0.5">
                            <Radio className="w-3 h-3" />
                            <span>{row.original.day_name} • {row.original.time_range}</span>
                        </p>
                    </div>
                ),
            },
            {
                header: 'Realisasi Tatap Muka',
                accessorKey: 'meetings_count',
                cell: ({ row }) => {
                    const realized = row.original.meetings_count ?? 0;
                    const pct = Math.round((realized / 16) * 100);
                    return (
                        <div className="min-w-[140px]">
                            <div className="flex justify-between text-[11px] font-semibold mb-1">
                                <span className="text-slate-700">{realized} / 16 RTM</span>
                                <span className="text-emerald-700">{pct}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.max(pct, 2)}%` }} />
                            </div>
                        </div>
                    );
                },
            },
            {
                header: 'Peserta',
                accessorKey: 'students_count',
                cell: ({ getValue }) => <span className="font-semibold text-slate-700">{getValue() ?? 0} Siswa</span>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <Button
                            variant="outline"
                            size="xs"
                            href={`/presensi/mapel/${row.original.subject_code}?schedule_id=${row.original.id}`}
                        >
                            Matriks P1–P16
                        </Button>
                        <Button
                            variant="primary"
                            size="xs"
                            rightIcon={ArrowRight}
                            href={`/presensi/mapel/${row.original.subject_code}/pertemuan/${Math.max(1, row.original.meetings_count || 1)}?schedule_id=${row.original.id}`}
                        >
                            Jurnal
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const avgPct = summary.total_schedules > 0 && summary.total_meetings > 0
        ? `${Math.round((summary.total_meetings / (summary.total_schedules * 16)) * 100)}%`
        : '0%';

    return (
        <AppLayout
            title="Absensi & Jurnal Mapel"
            breadcrumb={[
                { label: 'Presensi Harian & Mapel', href: '/presensi/mapel' },
                { label: 'Absensi & Jurnal Mapel' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={BookOpen}
                title="Absensi & Jurnal Mata Pelajaran"
                description="Alur presensi mapel 3 langkah: pilih mata pelajaran, buka matriks 16 rencana tatap muka (P1–P16), lalu sinkronkan data tap gerbang siswa."
            />

            {/* 3-Step Workflow Banner */}
            <div className="bg-white rounded-sm border border-slate-200/90 p-3.5 shadow-2xs grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-emerald-50/70 border border-emerald-200/70">
                    <span className="w-6 h-6 rounded-sm bg-[#044735] text-white font-bold flex items-center justify-center shrink-0">1</span>
                    <div>
                        <p className="font-bold text-slate-900">Pilih Mata Pelajaran</p>
                        <p className="text-[11px] text-slate-600">Pantau progress RTM &amp; status tap guru pengampu</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-slate-50 border border-slate-200/70">
                    <span className="w-6 h-6 rounded-sm bg-slate-700 text-white font-bold flex items-center justify-center shrink-0">2</span>
                    <div>
                        <p className="font-bold text-slate-900">Buka Matriks Pertemuan (P1–P16)</p>
                        <p className="text-[11px] text-slate-600">Lihat rekap hadir per pertemuan &amp; histori sesi</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-sm bg-slate-50 border border-slate-200/70">
                    <span className="w-6 h-6 rounded-sm bg-slate-700 text-white font-bold flex items-center justify-center shrink-0">3</span>
                    <div>
                        <p className="font-bold text-slate-900">Tarik Tap Gerbang &amp; Isi Jurnal</p>
                        <p className="text-[11px] text-slate-600">Otomatis validasi hadir, terlambat, izin, &amp; alpa</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="MATA PELAJARAN AKTIF" value={summary.total_schedules ?? 0} unit="Jadwal" subtitle="Tahun Ajaran Aktif" color="blue" icon={BookOpen} />
                <StatCard title="RATA-RATA REALISASI TM" value={avgPct} subtitle="Target 16 Tatap Muka / Semester" color="emerald" icon={BarChart3} />
                <StatCard title="PERTEMUAN TERBUKA" value={summary.total_meetings ?? 0} unit="Sesi" subtitle="Tercatat dalam jurnal" color="purple" icon={Clock} />
                <StatCard title="JURNAL DIFINALISASI" value={summary.finalized_meetings ?? 0} unit="Sesi" subtitle="Terverifikasi pengampu" color="orange" icon={CheckCircle2} />
            </div>

            {scope?.mode === 'TEACHER_OWN' && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        <div>
                            <span className="font-bold">Mode Jadwal Guru Pengampu</span>
                            <span className="mx-1.5 text-emerald-500">•</span>
                            <span>
                                Menampilkan seluruh mata pelajaran &amp; jadwal mengajar yang diampu oleh{' '}
                                <strong>{scope.teacher_name || auth?.user?.name}</strong> (semua hari).
                            </span>
                        </div>
                    </div>
                    <Badge variant="success" size="sm">
                        Jadwal Saya
                    </Badge>
                </div>
            )}

            <DataTable
                title="Daftar Mata Pelajaran & Realisasi Pertemuan"
                subtitle={
                    scope?.mode === 'TEACHER_OWN'
                        ? 'Menampilkan seluruh jadwal mata pelajaran yang Anda ampu pada semua hari. Klik Matriks P1–P16 atau langsung masuk ke Jurnal Pertemuan.'
                        : 'Klik Matriks P1–P16 atau langsung masuk ke Jurnal Pertemuan terakhir.'
                }
                emptyText={
                    scope?.mode === 'TEACHER_OWN'
                        ? 'Belum ada jadwal mengajar yang ditugaskan untuk Anda.'
                        : 'Tidak ada jadwal mata pelajaran ditemukan.'
                }
                countLabel="Jadwal"
                searchPlaceholder="Cari kode, mapel, guru, kelas..."
                data={filteredData}
                columns={columns}
                loading={isLoading && !activePageData}
                serverSide
                serverMeta={{
                    currentPage: meta.current_page,
                    lastPage: meta.last_page,
                    perPage: meta.per_page,
                    total: meta.total,
                    searchValue: searchQuery,
                    onSearchChange: (val) => {
                        setSearchQuery(val);
                        setPage(1);
                    },
                    onPageChange: (next) => setPage(next),
                    onPerPageChange: (nextSize) => {
                        setPerPage(nextSize);
                        setPage(1);
                    },
                }}
                preferenceKey="presensi_mapel_columns"
                persistColumns
                exportFilename="absensi-jurnal-mapel.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Unit SMK:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => {
                                setCampusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua Unit' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Jurusan:"
                            size="sm"
                            value={majorFilter}
                            onChange={(e) => {
                                setMajorFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua Jurusan' },
                                { value: 'PPLG', label: 'PPLG' },
                                { value: 'TBS', label: 'Tata Busana (TBS)' },
                                { value: 'Umum', label: 'Muatan Nasional' },
                            ]}
                        />
                    </>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setMajorFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />
        </AppLayout>
    );
}
