import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { invalidateDailyAttendanceCache, setDailyAttendancePageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiGuru() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.dailyAttendanceCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.dailyAttendanceCache?.summaryByScope?.TEACHER || {});

    const todayStr = new Date().toISOString().slice(0, 10);
    const [dateFrom, setDateFrom] = useState(todayStr);
    const [dateTo, setDateTo] = useState(todayStr);
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [statusValue, setStatusValue] = useState('PRESENT');
    const [noteValue, setNoteValue] = useState('');

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(
        () => `GURU|${dateFrom}|${dateTo}|${campusFilter}|${statusFilter}|${page}|${perPage}|${searchQuery}`,
        [dateFrom, dateTo, campusFilter, statusFilter, page, perPage, searchQuery],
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
                date_from: dateFrom,
                date_to: dateTo,
                person_type: 'TEACHER',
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
            if (!res.ok) throw new Error('Gagal memuat presensi guru.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDailyAttendancePageCache({
                    cacheKey,
                    scope: 'TEACHER',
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
    }, [cacheKey, cachedPages, dateFrom, dateTo, campusFilter, statusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchDaily(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchDaily]);

    const handleSave = (e) => {
        e.preventDefault();
        if (!selectedTeacher) return;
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
                    person_id: selectedTeacher.person_id,
                    attendance_date: selectedTeacher.attendance_date || dateTo,
                    attendance_status: statusValue,
                    notes: noteValue,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan koreksi.');
                return;
            }
            toast.success(`Koreksi presensi ${selectedTeacher.full_name} tersimpan.`);
            setSelectedTeacher(null);
            dispatch(invalidateDailyAttendanceCache());
            fetchDaily(true);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Guru / Staf & NIP',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{row.original.identity_number || '-'}</div>
                    </div>
                ),
            },
            { header: 'Tanggal', accessorKey: 'attendance_date', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-600">{getValue() || '-'}</span> },
            { header: 'Lokasi Tugas', accessorKey: 'unit_placement', cell: ({ getValue }) => `Unit SMK ${getValue() || '-'}` },
            { header: 'Tap Masuk', accessorKey: 'first_check_in_at', cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue() || '-'}</span> },
            { header: 'Tap Pulang', accessorKey: 'last_check_out_at', cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue() || '-'}</span> },
            {
                header: 'Status',
                accessorKey: 'attendance_status',
                cell: ({ getValue }) => {
                    const st = getValue();
                    const tone = st === 'LATE' ? 'amber' : st === 'ABSENT' ? 'rose' : st === 'SICK' || st === 'LEAVE' ? 'blue' : 'emerald';
                    return <Badge tone={tone} dot>{st}</Badge>;
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedTeacher(row.original);
                            setStatusValue(row.original.attendance_status || 'PRESENT');
                            setNoteValue(row.original.notes || '');
                        }}
                        className="text-emerald-700 font-semibold text-xs cursor-pointer"
                    >
                        Koreksi &rarr;
                    </button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Guru & Staf" breadcrumb={[{ label: 'Presensi Harian & Mapel', href: '/presensi/guru' }, { label: 'Presensi Guru & Staf' }]}>
            <PageHeader variant="list" title="Presensi Guru & Staf Multi-Lokasi" description="Evaluasi kehadiran guru di Unit SMK Putra maupun Unit SMK Putri sebelum membuka & mengisi jurnal mata pelajaran." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PENUGASAN HARI INI" value={summary.total_records ?? 0} unit="Guru" subtitle="Putra & Putri digabung" color="blue" icon={Briefcase} />
                <StatCard title="TERKONFIRMASI HADIR" value={summary.present_count ?? 0} unit="Guru" subtitle="Tap RFID sesuai lokasi unit SMK tugas" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT" value={summary.late_count ?? 0} unit="Guru" subtitle="Melewati batas check-in" color="orange" icon={Clock} />
                <StatCard title="IZIN / TUGAS LUAR" value={summary.absent_count ?? 0} unit="Guru" subtitle="Disetujui via E-Perizinan" color="purple" icon={FileCheck} />
            </div>

            <DataTable
                title="Log Kehadiran Harian Guru"
                subtitle="Pantau kehadiran pengampu sebelum membuka jurnal."
                searchPlaceholder="Cari nama atau NIP guru..."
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
                preferenceKey="presensi_guru_columns"
                persistColumns
                exportFilename="presensi-guru-staf.csv"
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Input
                            type="date"
                            inlinePrefix="Dari:"
                            value={dateFrom}
                            onChange={(e) => {
                                const val = e.target.value;
                                setDateFrom(val);
                                if (val > dateTo) setDateTo(val);
                                setPage(1);
                            }}
                            className="w-40"
                        />
                        <Input
                            type="date"
                            inlinePrefix="S/d:"
                            value={dateTo}
                            onChange={(e) => {
                                const val = e.target.value;
                                setDateTo(val);
                                if (val < dateFrom) setDateFrom(val);
                                setPage(1);
                            }}
                            className="w-40"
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
                                { value: 'SICK', label: 'SICK (Sakit)' },
                                { value: 'LEAVE', label: 'LEAVE (Izin)' },
                                { value: 'OFFICIAL_DUTY', label: 'OFFICIAL_DUTY' },
                                { value: 'ABSENT', label: 'ABSENT (Alpa)' },
                            ]}
                        />
                    </div>
                )}
                onResetFilters={() => {
                    setDateFrom(todayStr);
                    setDateTo(todayStr);
                    setCampusFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={Boolean(selectedTeacher)} onClose={() => setSelectedTeacher(null)} title={`Koreksi Presensi: ${selectedTeacher?.full_name || ''}`}>
                <form onSubmit={handleSave} className="space-y-3.5">
                    <Select
                        label="Status Kehadiran"
                        value={statusValue}
                        onChange={(e) => setStatusValue(e.target.value)}
                        options={[
                            { value: 'PRESENT', label: 'Hadir (Manual)' },
                            { value: 'LATE', label: 'Terlambat' },
                            { value: 'OFFICIAL_DUTY', label: 'Tugas Luar / Dinas' },
                            { value: 'LEAVE', label: 'Izin' },
                            { value: 'SICK', label: 'Sakit' },
                            { value: 'ABSENT', label: 'Alpa' },
                        ]}
                    />
                    <Textarea label="Catatan Koreksi" rows={2} value={noteValue} onChange={(e) => setNoteValue(e.target.value)} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setSelectedTeacher(null)}>Batal</Button>
                        <Button type="submit">Simpan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
