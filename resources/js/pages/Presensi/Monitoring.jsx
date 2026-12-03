import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, FileCheck, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import {
    invalidateDailyAttendanceCache,
    setDailyAttendanceDetailCache,
    setDailyAttendancePageCache,
} from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiMonitoring() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.dailyAttendanceCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.dailyAttendanceCache?.details || {});
    const summary = useSelector((state) => state.attendance?.dailyAttendanceCache?.summaryByScope?.all || {});
    const personOptions = useSelector((state) => state.attendance?.dailyAttendanceCache?.personOptions || []);

    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [showInputModal, setShowInputModal] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        person_id: '',
        attendance_date: new Date().toISOString().slice(0, 10),
        attendance_status: 'PRESENT',
        notes: '',
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(
        () => `MON|${date}|${campusFilter}|${statusFilter}|${page}|${perPage}|${searchQuery}`,
        [date, campusFilter, statusFilter, page, perPage, searchQuery],
    );
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchDaily = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                date,
                person_type: 'all',
                campus: campusFilter,
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/harian/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat monitoring presensi.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDailyAttendancePageCache({
                    cacheKey,
                    scope: 'all',
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    personOptions: json.person_options || [],
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, date, campusFilter, statusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchDaily(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchDaily]);

    const handleSaveManual = (e) => {
        e.preventDefault();
        if (!form.person_id) {
            toast.error('Nama siswa atau guru wajib dipilih.');
            return;
        }
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/harian', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    person_id: Number(form.person_id),
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan presensi.');
                return;
            }
            toast.success(json.message || 'Presensi manual berhasil disimpan.');
            setShowInputModal(false);
            dispatch(invalidateDailyAttendanceCache());
            fetchDaily(true);
        });
    };

    const handleOpenDetail = async (row) => {
        setSelectedItem(row);
        setDetailModalOpen(true);
        if (detailCache[row.id]) {
            setDetailData(detailCache[row.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/presensi/harian/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan presensi.');
            const json = await res.json();
            dispatch(setDailyAttendanceDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama & Identitas',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.identity_number || '-'} &bull; {row.original.person_type}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kelas / Unit',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-700">{row.original.class_name || '-'}</div>
                        <div className="text-[11px] text-slate-400">Unit SMK {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Tap Masuk / Keluar',
                accessorKey: 'first_check_in_at',
                cell: ({ row }) => (
                    <span className="font-mono text-slate-700">
                        {row.original.first_check_in_at || '-'} / {row.original.last_check_out_at || '-'}
                    </span>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'attendance_status',
                cell: ({ row }) => {
                    const st = row.original.attendance_status;
                    const tone = st === 'LATE' ? 'amber' : st === 'ABSENT' ? 'rose' : 'emerald';
                    return (
                        <Badge tone={tone} dot>
                            {st}
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Catatan',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <button type="button" onClick={() => handleOpenDetail(row.original)} className="text-emerald-700 font-semibold text-xs cursor-pointer">
                        Detail &rarr;
                    </button>
                ),
            },
        ],
        [],
    );

    const comboboxPeople = useMemo(
        () =>
            personOptions.map((p) => ({
                value: String(p.id),
                label: p.full_name,
                description: `${p.person_type} • ${p.unit_placement || '-'}`,
            })),
        [personOptions],
    );

    return (
        <AppLayout title="Monitoring Presensi" breadcrumb={[{ label: 'Presensi Harian & Mapel', href: '/presensi' }, { label: 'Monitoring Harian' }]}>
            <PageHeader
                variant="list"
                icon={ShieldCheck}
                title="Monitoring Presensi Harian Terpadu"
                description="Pemantauan kehadiran siswa, guru, dan staf secara real-time melalui gerbang RFID maupun input manual."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL TERDATA" value={summary.total_records ?? 0} unit="Orang" subtitle={`Tanggal ${date}`} color="blue" icon={ShieldCheck} />
                <StatCard title="HADIR / OTOMATIS" value={summary.present_count ?? 0} unit="Orang" subtitle="Tepat waktu & tugas resmi" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT" value={summary.late_count ?? 0} unit="Orang" subtitle="Melewati batas check-in" color="orange" icon={Clock} />
                <StatCard title="IZIN / SAKIT / ALPA" value={summary.absent_count ?? 0} unit="Orang" subtitle="Perlu konfirmasi" color="purple" icon={FileCheck} />
            </div>

            <DataTable
                title="Log Monitoring Kehadiran Harian"
                subtitle="Rekap kehadiran harian siswa, guru, dan staf."
                searchPlaceholder="Cari nama atau nomor identitas..."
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
                preferenceKey="presensi_monitoring_columns"
                persistColumns
                exportFilename="monitoring-presensi-harian.csv"
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Input
                            type="date"
                            value={date}
                            onChange={(e) => {
                                setDate(e.target.value);
                                setPage(1);
                            }}
                            className="w-36"
                        />
                        <Select
                            inlinePrefix="Kampus:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => {
                                setCampusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua' },
                                { value: 'PRESENT', label: 'PRESENT' },
                                { value: 'LATE', label: 'LATE' },
                                { value: 'AUTO', label: 'AUTO' },
                                { value: 'SICK', label: 'SICK' },
                                { value: 'LEAVE', label: 'LEAVE' },
                                { value: 'ABSENT', label: 'ABSENT' },
                            ]}
                        />
                    </div>
                )}
                actions={(
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={Plus}
                        onClick={() => {
                            setForm({
                                person_id: personOptions[0]?.id ? String(personOptions[0].id) : '',
                                attendance_date: date,
                                attendance_status: 'PRESENT',
                                notes: '',
                            });
                            setShowInputModal(true);
                        }}
                    >
                        Input Manual
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={showInputModal} onClose={() => setShowInputModal(false)} title="Input Presensi Manual">
                <form onSubmit={handleSaveManual} className="space-y-3.5">
                    <Combobox
                        label="Pilih Civitas"
                        value={form.person_id}
                        onChange={(val) => setForm((f) => ({ ...f, person_id: val }))}
                        options={comboboxPeople}
                    />
                    <Select
                        label="Status Kehadiran"
                        value={form.attendance_status}
                        onChange={(e) => setForm((f) => ({ ...f, attendance_status: e.target.value }))}
                        options={[
                            { value: 'PRESENT', label: 'Hadir (Manual)' },
                            { value: 'LATE', label: 'Terlambat' },
                            { value: 'SICK', label: 'Sakit' },
                            { value: 'LEAVE', label: 'Izin' },
                            { value: 'OFFICIAL_DUTY', label: 'Tugas Dinas' },
                            { value: 'ABSENT', label: 'Alpa' },
                        ]}
                    />
                    <Textarea label="Catatan" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setShowInputModal(false)}>Batal</Button>
                        <Button type="submit">Simpan Presensi</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title="Catatan Kehadiran">
                {selectedItem && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div><strong className="text-slate-800">Nama:</strong> {selectedItem.full_name}</div>
                        <div><strong className="text-slate-800">Status:</strong> {selectedItem.attendance_status}</div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Keterangan:</strong>
                            {isLoadingDetail ? (
                                <div className="h-14 animate-pulse rounded-sm bg-slate-100" />
                            ) : (
                                <p className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan tambahan.'}</p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
