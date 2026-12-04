import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, Eye, FileBarChart2, FileSpreadsheet, FileText, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select, Textarea } from '../../components/ui';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { invalidateBkFollowUpCache, setBkFollowUpDetailCache, setBkFollowUpPageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiRekapBk() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.bkFollowUpCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.bkFollowUpCache?.details || {});
    const summary = useSelector((state) => state.attendance?.bkFollowUpCache?.summary || {});
    const studentOptions = useSelector((state) => state.attendance?.bkFollowUpCache?.studentOptions || []);

    const [riskFilter, setRiskFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);
    const [autoTriage, setAutoTriage] = useState([]);

    const [form, setForm] = useState({
        student_person_id: '',
        risk_level: 'WARNING',
        action_type: 'Konseling Individu',
        alpha_count: 0,
        consecutive_alpha: 0,
        late_count: 0,
        notes: '',
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `${riskFilter}|${page}|${perPage}|${searchQuery}`, [riskFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRecords = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                risk_level: riskFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/rekap/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat rekap presensi BK.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            setAutoTriage(json.auto_triage || []);
            dispatch(
                setBkFollowUpPageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                    studentOptions: json.student_options || [],
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, riskFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchRecords(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRecords]);

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/rekap', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    student_person_id: Number(form.student_person_id),
                    alpha_count: Number(form.alpha_count),
                    consecutive_alpha: Number(form.consecutive_alpha),
                    late_count: Number(form.late_count),
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mencatat tindak lanjut BK.');
                return;
            }
            toast.success(json.message || 'Tindak lanjut BK dicatat.');
            setModalOpen(false);
            dispatch(invalidateBkFollowUpCache({ summary: json.summary }));
            fetchRecords(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/rekap/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus catatan.');
                return;
            }
            toast.info(json.message || 'Catatan dihapus.');
            dispatch(invalidateBkFollowUpCache({ summary: json.summary }));
            fetchRecords(true);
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
            const res = await fetch(`/presensi/rekap/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan BK.');
            const json = await res.json();
            dispatch(setBkFollowUpDetailCache({ id: row.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const exportBkToExcel = () => {
        exportGenericTableToExcel({
            fileName: 'rekap-presensi-bk',
            title: 'Rekap Presensi & Tindak Lanjut Guru BK',
            columns: ['Siswa', 'Kelas', 'Risiko', 'Tindak Lanjut', 'Alpa', 'Terlambat'],
            rows: items.map((r) => [r.student_name, r.class_name, r.risk_level, r.action_type, r.alpha_count, r.late_count]),
        });
    };

    const exportBkToPdf = () => {
        exportGenericTableToPdf({
            fileName: 'rekap-presensi-bk',
            title: 'Rekap Presensi & Tindak Lanjut Guru BK',
            columns: ['Siswa', 'Kelas', 'Risiko', 'Tindak Lanjut', 'Alpa', 'Terlambat'],
            rows: items.map((r) => [r.student_name, r.class_name, r.risk_level, r.action_type, r.alpha_count, r.late_count]),
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Siswa',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.class_name || '-'} &bull; {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Risiko',
                accessorKey: 'risk_level',
                cell: ({ getValue }) => {
                    const tone = getValue() === 'CRITICAL' ? 'rose' : getValue() === 'WARNING' ? 'amber' : 'emerald';
                    return <Badge tone={tone} dot>{getValue()}</Badge>;
                },
            },
            { header: 'Tindak Lanjut', accessorKey: 'action_type' },
            {
                header: 'Alpa / Telat',
                accessorKey: 'alpha_count',
                cell: ({ row }) => <span className="text-xs text-slate-600">{row.original.alpha_count} alpa &bull; {row.original.late_count} telat</span>,
            },
            { header: 'Waktu', accessorKey: 'followed_up_at', cell: ({ getValue }) => <span className="text-xs text-slate-500">{getValue()}</span> },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => handleOpenDetail(row.original)}>Catatan</Button>
                        <Button variant="ghost" size="xs" leftIcon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(row.original)}>Hapus</Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const comboboxStudents = useMemo(
        () =>
            studentOptions.map((s) => ({
                value: String(s.id),
                label: s.full_name,
                description: `Unit SMK ${s.unit_placement || '-'}`,
            })),
        [studentOptions],
    );

    return (
        <AppLayout title="Rekap Presensi & BK" breadcrumb={[{ label: 'Presensi Harian & Mapel', href: '/presensi' }, { label: 'Rekap BK' }]}>
            <PageHeader
                variant="list"
                icon={FileBarChart2}
                title="Rekap Presensi Terpadu & Tindak Lanjut Guru BK"
                description="Pemantauan kedisiplinan kehadiran siswa per unit (PPLG • Unit SMK Putra & TBS • Unit SMK Putri)."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL TINDAK LANJUT" value={summary.total_follow_ups ?? 0} unit="Kasus" subtitle="Tercatat di BK" color="blue" icon={FileBarChart2} />
                <StatCard title="RISIKO KRITIS" value={summary.critical_count ?? 0} unit="Siswa" subtitle="Perlu panggilan wali" color="orange" icon={ShieldAlert} />
                <StatCard title="PERINGATAN (WARNING)" value={summary.warning_count ?? 0} unit="Siswa" subtitle="Dalam pembinaan BK" color="purple" icon={AlertTriangle} />
                <StatCard title="UNIT TERPANTAU" value="2 Unit" subtitle="PPLG • Unit SMK Putra & TBS • Unit SMK Putri" color="emerald" icon={FileBarChart2} />
            </div>

            {autoTriage.length > 0 ? (
                <div className="bg-white rounded-sm border border-amber-200/90 p-4 shadow-2xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                                Deteksi Otomatis Siswa Perlu Tindak Lanjut BK ({autoTriage.length})
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Dihitung otomatis dari catatan Alpa dan Terlambat. Klik Tindak Lanjuti tanpa perlu input ulang angka.
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {autoTriage.map((st) => (
                            <div key={st.id} className="flex items-center justify-between gap-2 rounded-sm border border-slate-200 bg-slate-50/70 px-3 py-2">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-xs text-slate-900 truncate">{st.full_name}</span>
                                        <Badge tone={st.suggested_risk === 'CRITICAL' ? 'rose' : 'amber'}>{st.suggested_risk}</Badge>
                                    </div>
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {st.class_name} • Alpa {st.alpha_count}x • Telat {st.late_count}x
                                    </p>
                                </div>
                                <Button
                                    variant="primary"
                                    size="xs"
                                    onClick={() => {
                                        setForm({
                                            student_person_id: String(st.id),
                                            risk_level: st.suggested_risk || 'WARNING',
                                            action_type: st.suggested_risk === 'CRITICAL' ? 'Panggilan Orang Tua / Wali' : 'Konseling Individu',
                                            alpha_count: st.alpha_count ?? 0,
                                            consecutive_alpha: st.alpha_count ?? 0,
                                            late_count: st.late_count ?? 0,
                                            notes: '',
                                        });
                                        setModalOpen(true);
                                    }}
                                >
                                    Tindak Lanjuti
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            <DataTable
                title="Rekap Triage & Tindak Lanjut Guru BK"
                subtitle="Daftar siswa dengan catatan alpa atau keterlambatan yang ditangani Guru BK."
                searchPlaceholder="Cari nama siswa atau kelas..."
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
                preferenceKey="presensi_rekap_bk_columns"
                persistColumns
                filters={(
                    <Select
                        inlinePrefix="Risiko:"
                        size="sm"
                        value={riskFilter}
                        onChange={(e) => {
                            setRiskFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Tingkat' },
                            { value: 'CRITICAL', label: 'CRITICAL' },
                            { value: 'WARNING', label: 'WARNING' },
                            { value: 'SAFE', label: 'SAFE' },
                        ]}
                    />
                )}
                actions={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" leftIcon={FileSpreadsheet} onClick={exportBkToExcel}>
                            Ekspor Excel
                        </Button>
                        <Button variant="outline" size="sm" leftIcon={FileText} onClick={exportBkToPdf}>
                            Ekspor PDF
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={Plus}
                            onClick={() => {
                                setForm({
                                    student_person_id: studentOptions[0]?.id ? String(studentOptions[0].id) : '',
                                    risk_level: 'WARNING',
                                    action_type: 'Konseling Individu',
                                    alpha_count: 0,
                                    consecutive_alpha: 0,
                                    late_count: 0,
                                    notes: '',
                                });
                                setModalOpen(true);
                            }}
                        >
                            Catat Tindak Lanjut BK
                        </Button>
                    </div>
                )}
                onResetFilters={() => {
                    setRiskFilter('all');
                    setPage(1);
                }}
            />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Catat Tindak Lanjut Guru BK" maxWidth="max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        value={form.student_person_id}
                        onChange={(val) => {
                            const matched = studentOptions.find((s) => String(s.id) === String(val));
                            setForm((f) => ({
                                ...f,
                                student_person_id: val,
                                risk_level: matched?.suggested_risk || f.risk_level,
                                alpha_count: matched?.alpha_count ?? f.alpha_count,
                                consecutive_alpha: matched?.alpha_count ?? f.consecutive_alpha,
                                late_count: matched?.late_count ?? f.late_count,
                            }));
                        }}
                        options={comboboxStudents}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Tingkat Risiko"
                            value={form.risk_level}
                            onChange={(e) => setForm((f) => ({ ...f, risk_level: e.target.value }))}
                            options={[
                                { value: 'CRITICAL', label: 'CRITICAL' },
                                { value: 'WARNING', label: 'WARNING' },
                                { value: 'SAFE', label: 'SAFE' },
                            ]}
                        />
                        <Select
                            label="Jenis Tindak Lanjut"
                            value={form.action_type}
                            onChange={(e) => setForm((f) => ({ ...f, action_type: e.target.value }))}
                            options={[
                                { value: 'Konseling Individu', label: 'Konseling Individu' },
                                { value: 'Panggilan Orang Tua / Wali', label: 'Panggilan Orang Tua / Wali' },
                                { value: 'Home Visit Terjadwal', label: 'Home Visit Terjadwal' },
                                { value: 'Pembinaan & Kontrak Belajar', label: 'Pembinaan & Kontrak Belajar' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <Input label="Total Alpa" type="number" min="0" value={form.alpha_count} onChange={(e) => setForm((f) => ({ ...f, alpha_count: e.target.value }))} />
                        <Input label="Alpa Beruntun" type="number" min="0" value={form.consecutive_alpha} onChange={(e) => setForm((f) => ({ ...f, consecutive_alpha: e.target.value }))} />
                        <Input label="Total Telat" type="number" min="0" value={form.late_count} onChange={(e) => setForm((f) => ({ ...f, late_count: e.target.value }))} />
                    </div>
                    <Textarea label="Catatan Konseling" rows={3} required value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
                        <Button type="submit">Simpan</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title="Catatan Tindak Lanjut BK">
                {selectedItem && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div><strong className="text-slate-800">Siswa:</strong> {selectedItem.student_name}</div>
                        <div><strong className="text-slate-800">Tindakan:</strong> {selectedItem.action_type}</div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Catatan:</strong>
                            {isLoadingDetail ? (
                                <div className="h-14 animate-pulse rounded-sm bg-slate-100" />
                            ) : (
                                <p className="rounded-sm border border-slate-200 bg-slate-50 p-3 text-slate-700">{detailData?.notes || 'Tidak ada catatan.'}</p>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
