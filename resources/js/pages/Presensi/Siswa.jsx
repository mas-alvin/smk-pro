import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Edit3, FileCheck, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import { invalidateDailyAttendanceCache, setDailyAttendancePageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

const STATUS_TONE = {
    PRESENT: 'emerald',
    LATE: 'amber',
    AUTO: 'purple',
    LEAVE: 'blue',
    SICK: 'blue',
    OFFICIAL_DUTY: 'purple',
    ABSENT: 'rose',
};

export default function PresensiSiswa() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.dailyAttendanceCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.dailyAttendanceCache?.summaryByScope?.STUDENT || {});

    const todayStr = new Date().toISOString().slice(0, 10);
    const [dateFrom, setDateFrom] = useState(todayStr);
    const [dateTo, setDateTo] = useState(todayStr);
    const [campusFilter, setCampusFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [correctionStatus, setCorrectionStatus] = useState('PRESENT');
    const [correctionNote, setCorrectionNote] = useState('');

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(
        () => `SISWA|${dateFrom}|${dateTo}|${campusFilter}|${statusFilter}|${page}|${perPage}|${searchQuery}`,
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
                person_type: 'STUDENT',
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
            if (!res.ok) throw new Error('Gagal memuat presensi siswa.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setDailyAttendancePageCache({
                    cacheKey,
                    scope: 'STUDENT',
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

    const handleSaveCorrection = (e) => {
        e.preventDefault();
        if (!selectedStudent) return;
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
                    person_id: selectedStudent.person_id,
                    attendance_date: selectedStudent.attendance_date || dateTo,
                    attendance_status: correctionStatus,
                    notes: correctionNote,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan koreksi.');
                return;
            }
            toast.success(`Koreksi presensi untuk ${selectedStudent.full_name} tersimpan.`);
            setSelectedStudent(null);
            setCorrectionNote('');
            dispatch(invalidateDailyAttendanceCache());
            fetchDaily(true);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Siswa & NISN',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.original.identity_number || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Rombel & Kampus',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-700">{row.original.class_name || '-'}</div>
                        <div className="text-[11px] text-slate-400">Unit SMK {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            { header: 'Tanggal', accessorKey: 'attendance_date', cell: ({ getValue }) => <span className="font-mono text-xs text-slate-600">{getValue() || '-'}</span> },
            { header: 'Tap Masuk', accessorKey: 'first_check_in_at', cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue() || '-'}</span> },
            { header: 'Tap Pulang', accessorKey: 'last_check_out_at', cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue() || '-'}</span> },
            {
                header: 'Status Kehadiran',
                accessorKey: 'attendance_status',
                cell: ({ getValue }) => (
                    <Badge tone={STATUS_TONE[getValue()] || 'slate'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="xs"
                        leftIcon={Edit3}
                        onClick={() => {
                            setSelectedStudent(row.original);
                            setCorrectionStatus(row.original.attendance_status || 'PRESENT');
                            setCorrectionNote(row.original.notes || '');
                        }}
                    >
                        Koreksi
                    </Button>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Harian Siswa" breadcrumb={[{ label: 'Presensi Harian & Mapel', href: '/presensi/siswa' }, { label: 'Presensi Siswa' }]}>
            <PageHeader variant="list" title="Presensi Harian Siswa" description="Rekapitulasi harian kehadiran siswa dari tap gerbang RFID, perizinan, dan presensi otomatis." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL SISWA TERDATA" value={summary.total_records ?? 0} unit="Siswa" subtitle={dateFrom === dateTo ? `Tanggal ${dateFrom}` : `${dateFrom} s/d ${dateTo}`} color="blue" icon={FileCheck} />
                <StatCard title="HADIR / OTOMATIS" value={summary.present_count ?? 0} unit="Siswa" subtitle="Tepat waktu & tugas resmi" color="emerald" icon={CheckCircle2} />
                <StatCard title="TERLAMBAT" value={summary.late_count ?? 0} unit="Siswa" subtitle="Melewati batas jam masuk" color="orange" icon={Clock} />
                <StatCard title="IZIN / SAKIT / ALPA" value={summary.absent_count ?? 0} unit="Siswa" subtitle="Memerlukan konfirmasi" color="purple" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Log Kehadiran Harian Siswa"
                subtitle="Klik Koreksi untuk mengubah status kehadiran siswa."
                searchPlaceholder="Cari nama atau NISN siswa..."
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
                preferenceKey="presensi_siswa_columns"
                persistColumns
                exportFilename="presensi-harian-siswa.csv"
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
                                { value: 'AUTO', label: 'AUTO' },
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

            <Modal open={Boolean(selectedStudent)} onClose={() => setSelectedStudent(null)} title={`Koreksi Presensi: ${selectedStudent?.full_name || ''}`}>
                <form onSubmit={handleSaveCorrection} className="space-y-3.5">
                    <Select
                        label="Status Kehadiran Baru"
                        value={correctionStatus}
                        onChange={(e) => setCorrectionStatus(e.target.value)}
                        options={[
                            { value: 'PRESENT', label: 'Hadir (Tap Manual)' },
                            { value: 'LATE', label: 'Terlambat' },
                            { value: 'SICK', label: 'Sakit' },
                            { value: 'LEAVE', label: 'Izin' },
                            { value: 'AUTO', label: 'Piket / Otomatis' },
                            { value: 'ABSENT', label: 'Alpa' },
                        ]}
                    />
                    <Textarea label="Alasan Koreksi" rows={2} value={correctionNote} onChange={(e) => setCorrectionNote(e.target.value)} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setSelectedStudent(null)}>Batal</Button>
                        <Button type="submit">Simpan Koreksi</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
