import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, ShieldAlert, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button } from '../../components/ui';
import { setPointLeaderboardPageCache } from '../../store/slices/kesiswaanSlice';

export default function KesiswaanPelanggaranAkumulasi() {
    const dispatch = useDispatch();
    const cachedPages = useSelector((state) => state.kesiswaan?.pointLeaderboardCache?.pages || {});
    const summaryCache = useSelector((state) => state.kesiswaan?.pointLeaderboardCache?.summaryByKind?.PELANGGARAN || {});

    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `PELANGGARAN|${page}|${perPage}|${searchQuery}`, [page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchLeaderboard = useCallback(async () => {
        if (cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                kind: 'PELANGGARAN',
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/kesiswaan/poin/leaderboard?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat akumulasi poin pelanggaran.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setPointLeaderboardPageCache({
                    cacheKey,
                    kind: 'PELANGGARAN',
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchLeaderboard();
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchLeaderboard]);

    const columns = useMemo(
        () => [
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'class_name', cell: ({ getValue }) => getValue() || '-' },
            {
                header: 'Unit SMK',
                accessorKey: 'unit_placement',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue() || '-'}</Badge>,
            },
            { header: 'Jumlah Kasus', accessorKey: 'records_count', cell: ({ getValue }) => <span className="font-semibold">{getValue()} Pelanggaran</span> },
            {
                header: 'Akumulasi Poin',
                accessorKey: 'total_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                header: 'Ambang Eskalasi BK',
                accessorKey: 'total_points',
                id: 'escalation',
                cell: ({ getValue }) => {
                    const pts = Number(getValue());
                    if (pts >= 50) return <Badge tone="rose" dot>SP2 / Pemanggilan Wali</Badge>;
                    if (pts >= 25) return <Badge tone="amber" dot>SP1 / Konseling BK</Badge>;
                    return <Badge tone="slate">Pemantauan Wali Kelas</Badge>;
                },
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Akumulasi Poin Pelanggaran"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Akumulasi Poin Pelanggaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={ShieldAlert}
                title="Akumulasi Poin Pelanggaran Siswa"
                description="Rekapitulasi total poin pelanggaran per siswa serta ambang batas eskalasi pembinaan (SP1, SP2, dan Pemanggilan Wali)."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="SISWA TERDATA POIN (-)" value={summaryCache.total_students ?? 0} unit="Siswa" subtitle="Memiliki catatan pelanggaran" color="blue" icon={Users} />
                <StatCard title="PERLU ESKALASI SP1/SP2" value={summaryCache.sp_count ?? 0} unit="Siswa" subtitle="Akumulasi poin >= 25" color="orange" icon={AlertTriangle} />
                <StatCard title="AKUMULASI TERTINGGI" value={`-${summaryCache.top_points ?? 0}`} unit="Poin" subtitle={summaryCache.top_student_name || 'Belum ada kasus'} color="purple" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Akumulasi Poin Pelanggaran per Siswa"
                subtitle="Diurutkan otomatis dari akumulasi pengurangan poin tertinggi untuk tindak lanjut Guru BK."
                countLabel="Siswa"
                searchPlaceholder="Cari nama siswa atau rombel..."
                data={items}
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
                onResetFilters={() => {
                    setSearchQuery('');
                    setPage(1);
                }}
                preferenceKey="kesiswaan_pelanggaran_akumulasi_columns"
                persistColumns
                exportFilename="akumulasi-poin-pelanggaran.csv"
                actions={(
                    <Link href="/kesiswaan/pelanggaran">
                        <Button variant="secondary" size="sm">
                            Lihat Log Pelanggaran &rarr;
                        </Button>
                    </Link>
                )}
            />
        </AppLayout>
    );
}
