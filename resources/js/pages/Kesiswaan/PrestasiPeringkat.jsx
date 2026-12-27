import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, CheckCircle2, Star, Trophy } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button } from '../../components/ui';
import { setPointLeaderboardPageCache } from '../../store/slices/kesiswaanSlice';
import { clampNumber } from '../../utils/security';

export default function KesiswaanPrestasiPeringkat() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.pointLeaderboardCache || {});
    const pagesCache = cache.pages || {};
    const summary = cache.summaries?.PRESTASI || null;

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const listSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `PRESTASI|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
    const currentPageEntry = pagesCache[cacheKey] || null;
    const rows = currentPageEntry?.items || [];
    const meta = currentPageEntry?.meta || {
        current_page: page,
        per_page: perPage,
        total: 0,
        last_page: 1,
        from: null,
        to: null,
    };

    useEffect(() => {
        if (currentPageEntry) {
            setIsTableLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++listSeqRef.current;
        setIsTableLoading(true);

        const params = new URLSearchParams({
            kind: 'PRESTASI',
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/kesiswaan/poin/leaderboard?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat peringkat poin.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setPointLeaderboardPageCache({
                        cacheKey,
                        kind: 'PRESTASI',
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat klasemen prestasi.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const columns = useMemo(
        () => [
            {
                header: 'Peringkat',
                accessorKey: 'rank',
                cell: ({ getValue }) => (
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-sm text-xs font-bold ${
                        getValue() === 1 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-100 text-slate-700'
                    }`}>
                        #{getValue()}
                    </span>
                ),
            },
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'class_name' },
            { header: 'Unit SMK', accessorKey: 'unit_placement', cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge> },
            { header: 'Jumlah Prestasi', accessorKey: 'records_count', cell: ({ getValue }) => <span className="font-semibold">{getValue()} Sertifikat</span> },
            {
                header: 'Total Poin Prestasi',
                accessorKey: 'total_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>,
            },
        ],
        [],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Peringkat Poin Siswa"
            breadcrumb={[
                { label: 'Manajemen Prestasi', href: '/kesiswaan/prestasi' },
                { label: 'Peringkat Poin Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Star}
                title="Peringkat Akumulasi Poin Prestasi Siswa"
                description="Rekap klasemen poin apresiasi per siswa sebagai dasar pertimbangan beasiswa, siswa teladan, dan rapor sikap."
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[1, 2, 3].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-28 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-36 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard title="PERINGKAT #1 SAAT INI" value={`+${summary?.top_points ?? 0}`} unit="Poin" subtitle={summary?.top_student_name || '-'} color="emerald" icon={Trophy} />
                    <StatCard title="SISWA MASUK KLASEMEN" value={summary?.total_students ?? 0} unit="Siswa" subtitle="Memiliki catatan prestasi aktif" color="blue" icon={Award} />
                    <StatCard title="STATUS VALIDASI" value="Terverifikasi" subtitle="Sinkron langsung dengan riwayat" color="purple" icon={CheckCircle2} />
                </div>
            )}

            <DataTable
                title="Klasemen Poin Prestasi Siswa"
                subtitle="Diurutkan otomatis berdasarkan akumulasi poin apresiasi tertinggi."
                countLabel="Siswa"
                loading={isTableLoading && !currentPageEntry}
                skeletonRows={perPage}
                serverSide
                serverMeta={meta}
                pageSize={perPage}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                    setPerPage(clampNumber(nextSize, 10, 200, 10));
                    setPage(1);
                }}
                searchValue={searchInput}
                onSearchChange={setSearchInput}
                searchPlaceholder="Cari nama siswa atau rombel..."
                preferenceKey="kesiswaan_prestasi_peringkat"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="peringkat-poin-prestasi.csv"
                actions={(
                    <Button href="/kesiswaan/prestasi" variant="secondary" size="sm">
                        Lihat Riwayat Prestasi &rarr;
                    </Button>
                )}
            />
        </AppLayout>
    );
}
