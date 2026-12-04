import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, FileBarChart2, FileSpreadsheet, FileText, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button, Input, Select } from '../../components/ui';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';

export default function PresensiRekapGuru() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStartStr = `${todayStr.slice(0, 8)}01`;

    const [dateFrom, setDateFrom] = useState(monthStartStr);
    const [dateTo, setDateTo] = useState(todayStr);
    const [classFilter, setClassFilter] = useState('all');
    const [campusFilter, setCampusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 10, total: 0 });
    const [summary, setSummary] = useState({});
    const [classOptions, setClassOptions] = useState([]);

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const fetchRecap = useCallback(async () => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                date_from: dateFrom,
                date_to: dateTo,
                class_id: classFilter,
                campus: campusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/rekap/guru/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat rekap absensi guru.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            setItems(json.data || []);
            setMeta(json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 });
            setSummary(json.summary || {});
            if (Array.isArray(json.class_options)) setClassOptions(json.class_options);
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat rekap absensi guru.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [dateFrom, dateTo, classFilter, campusFilter, page, perPage, searchQuery]);

    useEffect(() => {
        fetchRecap();
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRecap]);

    const exportExcel = () => {
        exportGenericTableToExcel({
            fileName: `rekap-absensi-guru-${dateFrom}-sd-${dateTo}`,
            sheetName: 'Rekap Absensi Guru',
            columns: ['NIP', 'Nama Guru', 'Unit', 'Mapel Utama', 'Hadir', 'Terlambat', 'Tugas Luar', 'Sakit/Izin', 'Alpa', 'Kehadiran (%)'],
            rows: items.map((r) => [
                r.identity_number,
                r.full_name,
                r.unit_placement,
                r.main_subject,
                r.present_count,
                r.late_count,
                r.official_duty_count,
                r.sick_leave_count,
                r.absent_count,
                `${r.attendance_pct}%`,
            ]),
        });
    };

    const exportPdf = () => {
        exportGenericTableToPdf({
            fileName: `rekap-absensi-guru-${dateFrom}-sd-${dateTo}`,
            title: `Rekap Absensi Guru (${dateFrom} s/d ${dateTo})`,
            columns: ['Nama Guru', 'Unit', 'Hadir', 'Telat', 'Dinas', 'Sakit/Izin', 'Alpa', 'Hadir %'],
            rows: items.map((r) => [
                r.full_name,
                r.unit_placement,
                r.present_count,
                r.late_count,
                r.official_duty_count,
                r.sick_leave_count,
                r.absent_count,
                `${r.attendance_pct}%`,
            ]),
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Guru & NIP',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.original.identity_number || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Unit & Bidang',
                accessorKey: 'main_subject',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-700">{row.original.main_subject || '-'}</div>
                        <div className="text-[11px] text-slate-400">Unit SMK {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            { header: 'Hadir', accessorKey: 'present_count', cell: ({ getValue }) => <Badge tone="emerald">{getValue()}</Badge> },
            { header: 'Terlambat', accessorKey: 'late_count', cell: ({ getValue }) => <Badge tone="amber">{getValue()}</Badge> },
            { header: 'Tugas Luar', accessorKey: 'official_duty_count', cell: ({ getValue }) => <Badge tone="purple">{getValue()}</Badge> },
            { header: 'Sakit / Izin', accessorKey: 'sick_leave_count', cell: ({ getValue }) => <Badge tone="blue">{getValue()}</Badge> },
            { header: 'Alpa', accessorKey: 'absent_count', cell: ({ getValue }) => <Badge tone="rose">{getValue()}</Badge> },
            {
                header: 'Persentase',
                accessorKey: 'attendance_pct',
                cell: ({ getValue }) => <span className="font-mono text-xs font-bold text-slate-700">{getValue()}%</span>,
            },
        ],
        [],
    );

    return (
        <AppLayout title="Rekap Absensi Guru" breadcrumb={[{ label: 'Rekap Absensi', href: '/presensi/rekap' }, { label: 'Rekap Absensi Guru' }]}>
            <PageHeader
                variant="list"
                icon={FileBarChart2}
                title="Rekapitulasi Absensi Guru"
                description="Akumulasi kehadiran, keterlambatan, tugas luar, sakit/izin, dan alpa guru per rombel/kampus dan rentang tanggal."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL GURU" value={summary.total_teachers ?? 0} unit="Guru" subtitle="Sesuai filter rombel/kampus" color="blue" icon={Briefcase} />
                <StatCard title="TOTAL HADIR" value={summary.present_total ?? 0} unit="Log" subtitle={`${dateFrom} s/d ${dateTo}`} color="emerald" icon={CheckCircle2} />
                <StatCard title="TOTAL TERLAMBAT" value={summary.late_total ?? 0} unit="Log" subtitle="Akumulasi periode" color="orange" icon={Clock} />
                <StatCard title="TOTAL ALPA" value={summary.absent_total ?? 0} unit="Log" subtitle="Tanpa keterangan" color="purple" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Tabel Rekap Absensi Guru"
                subtitle="Filter berdasarkan rombel ajar/perwalian, kampus, dan rentang tanggal untuk meninjau kehadiran guru."
                searchPlaceholder="Cari nama atau NIP guru..."
                data={items}
                columns={columns}
                loading={isLoading}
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
                preferenceKey="presensi_rekap_guru_columns"
                persistColumns
                filters={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            inlinePrefix="Rombel:"
                            size="sm"
                            value={classFilter}
                            onChange={(e) => {
                                setClassFilter(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: 'all', label: 'Semua Rombel' },
                                ...classOptions.map((c) => ({ value: String(c.id), label: c.class_name })),
                            ]}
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
                    </div>
                )}
                actions={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" leftIcon={FileSpreadsheet} onClick={exportExcel}>
                            Ekspor Excel
                        </Button>
                        <Button variant="outline" size="sm" leftIcon={FileText} onClick={exportPdf}>
                            Ekspor PDF
                        </Button>
                    </div>
                )}
                onResetFilters={() => {
                    setDateFrom(monthStartStr);
                    setDateTo(todayStr);
                    setClassFilter('all');
                    setCampusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />
        </AppLayout>
    );
}
