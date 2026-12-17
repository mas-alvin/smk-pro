import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Calendar, CheckCircle2, Eye, Infinity as InfinityIcon, Plus, Trash2, Users, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Combobox, Input, Select, Textarea } from '../../components/ui';
import { invalidateAutoRuleCache, setAutoRuleDetailCache, setAutoRulePageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

const DAYS_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];

function getJakartaTodayIso() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

export default function PresensiOtomatis() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.autoRuleCache?.pages || {});
    const detailCache = useSelector((state) => state.attendance?.autoRuleCache?.details || {});
    const summary = useSelector((state) => state.attendance?.autoRuleCache?.summary || {});
    const personOptions = useSelector((state) => state.attendance?.autoRuleCache?.personOptions || []);

    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRule, setSelectedRule] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [form, setForm] = useState({
        activity: '',
        days_json: ['Senin', 'Rabu'],
        is_forever: true,
        start_date: getJakartaTodayIso(),
        end_date: getJakartaTodayIso(),
        status_effect: 'AUTO',
        person_ids: [],
        notes: '',
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `${statusFilter}|${page}|${perPage}|${searchQuery}`, [statusFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchRules = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                status: statusFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/otomatis/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat aturan presensi otomatis.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setAutoRulePageCache({
                    cacheKey,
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
    }, [cacheKey, cachedPages, statusFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchRules(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRules]);

    const toggleDay = (day) => {
        setForm((prev) => ({
            ...prev,
            days_json: prev.days_json.includes(day) ? prev.days_json.filter((d) => d !== day) : [...prev.days_json, day],
        }));
    };

    const togglePerson = (id) => {
        setForm((prev) => ({
            ...prev,
            person_ids: prev.person_ids.includes(id) ? prev.person_ids.filter((p) => p !== id) : [...prev.person_ids, id],
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (form.days_json.length === 0 || form.person_ids.length === 0) {
            toast.error('Pilih minimal satu hari berlaku dan satu peserta.');
            return;
        }
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/presensi/otomatis', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify(form),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal membuat aturan presensi otomatis.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan presensi otomatis dibuat.');
            setModalOpen(false);
            fetchRules(true);
        });
    };

    const handleToggleActive = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/otomatis/${row.id}/toggle`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memperbarui status.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.info(json.message || 'Status aturan diperbarui.');
            fetchRules(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/otomatis/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus aturan.');
                return;
            }
            dispatch(invalidateAutoRuleCache({ summary: json.summary }));
            toast.info(json.message || 'Aturan dihapus.');
            fetchRules(true);
        });
    };

    const handleOpenDetail = async (row) => {
        setSelectedRule(row);
        setDetailModalOpen(true);
        if (detailCache[row.id]) {
            setDetailData(detailCache[row.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/presensi/otomatis/${row.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat catatan aturan.');
            const json = await res.json();
            dispatch(setAutoRuleDetailCache({ id: row.id, detail: json.data }));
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
                header: 'Aktivitas / Jadwal Khusus',
                accessorKey: 'activity',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.activity}</div>
                        <div className="text-[11px] text-slate-400">Hari: {(row.original.days_json || []).join(', ')}</div>
                    </div>
                ),
            },
            {
                header: 'Masa Berlaku',
                accessorKey: 'is_forever',
                cell: ({ row }) =>
                    row.original.is_forever ? (
                        <Badge tone="purple">Terus-Menerus (Tanpa Batas)</Badge>
                    ) : (
                        <span className="text-xs text-slate-600">{row.original.start_date} s/d {row.original.end_date}</span>
                    ),
            },
            {
                header: 'Peserta',
                accessorKey: 'participants',
                cell: ({ getValue }) => <span className="font-semibold">{(getValue() || []).length} Orang</span>,
            },
            {
                header: 'Efek Status',
                accessorKey: 'status_effect',
                cell: ({ getValue }) => <Badge tone="blue">{getValue()}</Badge>,
            },
            {
                header: 'Status',
                accessorKey: 'active',
                cell: ({ row }) => (
                    <button type="button" onClick={() => handleToggleActive(row.original)} className="cursor-pointer">
                        <Badge tone={row.original.active ? 'emerald' : 'slate'} dot>
                            {row.original.active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                    </button>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => handleOpenDetail(row.original)}>Detail</Button>
                        <Button variant="ghost" size="xs" leftIcon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(row.original)}>Hapus</Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Presensi Otomatis" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/timeline' }, { label: 'Presensi Otomatis' }]}>
            <PageHeader
                variant="list"
                icon={Zap}
                title="Presensi Otomatis (Jadwal Khusus)"
                description="Otomatisasi status hadir untuk petugas piket, tugas luar, atau jadwal rutin khusus tanpa tap gerbang."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL ATURAN" value={summary.total_rules ?? 0} unit="Aturan" subtitle="Terjadwal di sistem" color="blue" icon={Calendar} />
                <StatCard title="ATURAN AKTIF" value={summary.active_rules ?? 0} unit="Aktif" subtitle="Berjalan otomatis" color="emerald" icon={CheckCircle2} />
                <StatCard title="MODE TERUS-MENERUS" value={summary.forever_rules ?? 0} unit="Aturan" subtitle="Tanpa batas tanggal" color="purple" icon={InfinityIcon} />
                <StatCard title="TOTAL PESERTA" value={summary.total_participants ?? 0} unit="Orang" subtitle="Siswa / Staf terdaftar" color="orange" icon={Users} />
            </div>

            <DataTable
                title="Daftar Jadwal Presensi Otomatis"
                subtitle="Klik status Aktif/Nonaktif untuk mengaktifkan atau menjeda aturan."
                searchPlaceholder="Cari nama aktivitas piket..."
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
                preferenceKey="presensi_otomatis_columns"
                persistColumns
                exportFilename="presensi-otomatis.csv"
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'active', label: 'Aktif' },
                            { value: 'inactive', label: 'Nonaktif' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setModalOpen(true)}>
                        Tambah Jadwal Khusus
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Jadwal Presensi Otomatis" maxWidth="max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Input label="Nama Aktivitas" required value={form.activity} onChange={(e) => setForm((f) => ({ ...f, activity: e.target.value }))} placeholder="Piket Lab RPL" />
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pilih Hari Berlaku</label>
                        <div className="flex flex-wrap gap-1.5">
                            {DAYS_OPTIONS.map((day) => (
                                <Button
                                    key={day}
                                    type="button"
                                    size="xs"
                                    variant={form.days_json.includes(day) ? 'primary' : 'outline'}
                                    onClick={() => toggleDay(day)}
                                >
                                    {day}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <Checkbox
                        label="Terus-Menerus (Tanpa Batas)"
                        checked={form.is_forever}
                        onChange={(e) => setForm((f) => ({ ...f, is_forever: e.target.checked }))}
                    />
                    {!form.is_forever && (
                        <div className="grid grid-cols-2 gap-3">
                            <Input label="Tanggal Mulai" type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} />
                            <Input label="Tanggal Selesai" type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} />
                        </div>
                    )}
                    <Select
                        label="Efek Status Kehadiran"
                        value={form.status_effect}
                        onChange={(e) => setForm((f) => ({ ...f, status_effect: e.target.value }))}
                        options={[
                            { value: 'AUTO', label: 'AUTO (Hadir Otomatis)' },
                            { value: 'OFFICIAL_DUTY', label: 'OFFICIAL_DUTY (Tugas Dinas)' },
                            { value: 'EXCUSED', label: 'EXCUSED (Dispensasi)' },
                            { value: 'PRESENT', label: 'PRESENT (Hadir)' },
                        ]}
                    />
                    <Combobox
                        label={`Peserta (${form.person_ids.length} dipilih)`}
                        multiple
                        placeholder="Cari & pilih siswa atau guru..."
                        searchPlaceholder="Ketik nama civitas..."
                        value={form.person_ids}
                        onChange={(vals) => setForm((f) => ({ ...f, person_ids: vals }))}
                        options={personOptions.map((p) => ({
                            value: p.id,
                            label: p.full_name,
                            description: p.person_type,
                        }))}
                    />
                    <Textarea label="Catatan" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
                        <Button type="submit">Simpan Jadwal</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen} onClose={() => setDetailModalOpen(false)} title={selectedRule?.activity || 'Detail Aturan'}>
                {selectedRule && (
                    <div className="space-y-3 text-xs text-slate-600">
                        <div>
                            <strong className="text-slate-800">Peserta:</strong>{' '}
                            {(selectedRule.participants || []).map((p) => p.full_name).join(', ') || '-'}
                        </div>
                        <div>
                            <strong className="text-slate-800 block mb-1">Catatan:</strong>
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
