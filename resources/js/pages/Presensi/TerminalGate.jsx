import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Cpu, ScanLine, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge } from '../../components/ui';
import { invalidateGateEventCache, setGateEventPageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiTerminalGate() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.gateEventCache?.pages || {});
    const devices = useSelector((state) => state.attendance?.gateEventCache?.devices || []);
    const summary = useSelector((state) => state.attendance?.gateEventCache?.summary || {});

    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `TERM|${page}|${perPage}|${searchQuery}`, [page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchGate = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/gate/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat terminal gerbang.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setGateEventPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    devices: json.devices || [],
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data terminal.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchGate(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchGate]);

    const handleToggleDevice = (device) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/gate/devices/${device.id}/toggle`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mengubah status terminal.');
                return;
            }
            dispatch(invalidateGateEventCache());
            toast.info(json.message || 'Status terminal diperbarui.');
            fetchGate(true);
        });
    };

    const columns = useMemo(
        () => [
            { header: 'Waktu', accessorKey: 'event_time', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-600">{getValue()}</span> },
            { header: 'Nama', accessorKey: 'full_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Terminal', accessorKey: 'device_name' },
            { header: 'Tipe', accessorKey: 'event_type', cell: ({ getValue }) => <Badge tone="blue">{getValue()}</Badge> },
            {
                header: 'Validasi',
                accessorKey: 'validation_status',
                cell: ({ getValue }) => <Badge tone={getValue() === 'VALID' ? 'emerald' : 'rose'} dot>{getValue()}</Badge>,
            },
        ],
        [],
    );

    return (
        <AppLayout title="Terminal Gerbang" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/timeline' }, { label: 'Terminal Gerbang' }]}>
            <PageHeader variant="list" icon={Cpu} title="Terminal Gerbang & Perangkat RFID" description="Status operasional pembaca RFID gerbang dan log transaksi perangkat." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TERMINAL AKTIF" value={summary.active_devices ?? 0} unit="Unit" subtitle="Online & siap scan" color="blue" icon={Cpu} />
                <StatCard title="TOTAL TAP TERCATAT" value={summary.total_events ?? 0} unit="Tap" subtitle="Seluruh perangkat" color="purple" icon={ScanLine} />
                <StatCard title="TAP VALID" value={summary.valid_events ?? 0} unit="Tap" subtitle="Berhasil terverifikasi" color="emerald" icon={CheckCircle2} />
                <StatCard title="TAP DITOLAK" value={summary.rejected_events ?? 0} unit="Tap" subtitle="Kartu nonaktif / diblokir" color="orange" icon={ShieldAlert} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {devices.map((dev) => (
                    <div key={dev.id} className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between">
                        <div>
                            <div className="font-mono text-[10px] font-bold text-slate-400">{dev.device_code}</div>
                            <div className="font-semibold text-slate-900 text-sm">{dev.location_name}</div>
                            <div className="text-xs text-slate-500">{dev.campus_scope}</div>
                        </div>
                        <button type="button" onClick={() => handleToggleDevice(dev)} className="cursor-pointer">
                            <Badge tone={dev.is_active ? 'emerald' : 'slate'} dot>
                                {dev.is_active ? 'Online' : 'Nonaktif'}
                            </Badge>
                        </button>
                    </div>
                ))}
            </div>

            <DataTable
                title="Log Aktivitas Terminal Gerbang"
                subtitle="Transaksi tap kartu yang masuk melalui terminal gerbang."
                searchPlaceholder="Cari nama atau terminal..."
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
                preferenceKey="presensi_terminal_columns"
                persistColumns
                exportFilename="log-terminal-gate.csv"
            />
        </AppLayout>
    );
}
